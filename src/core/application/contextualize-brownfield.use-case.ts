import { BrownfieldDeriverService } from './brownfield-deriver.service.js';
import type { BrownfieldContext } from '../domain/brownfield-context.js';
import { err, type Result } from '../domain/result.js';
import { normalizeRepoBindingPath } from '../domain/metadata.js';
import type { BrownfieldInspectorPort } from '../ports/brownfield-inspector-port.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';

export interface ContextualizeBrownfieldInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
}

export type ContextualizeBrownfieldError = VaultError;

const DEFAULT_POLICY = {
  allowlist: ['package.json', 'package-lock.json', 'tsconfig.json', 'README.md', 'src', 'app'],
  maxDepth: 6,
  maxFiles: 120,
  maxBytes: 1_000_000,
} as const;

export class ContextualizeBrownfieldUseCase {
  private readonly vault: VaultPort;
  private readonly inspector: BrownfieldInspectorPort;
  private readonly workspaceRoot: string;
  private readonly deriver: BrownfieldDeriverService;

  public constructor(
    vault: VaultPort,
    inspector: BrownfieldInspectorPort,
    workspaceRoot: string,
    deriver: BrownfieldDeriverService = new BrownfieldDeriverService(),
  ) {
    this.vault = vault;
    this.inspector = inspector;
    this.workspaceRoot = workspaceRoot;
    this.deriver = deriver;
  }

  public async execute(input: ContextualizeBrownfieldInput): Promise<Result<BrownfieldContext, ContextualizeBrownfieldError>> {
    const project = await this.vault.readProjectMeta(input.projectSlug);
    if (!project.ok) {
      return project;
    }

    const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
    if (!feature.ok) {
      return feature;
    }

    if (!project.value.repoBinding) {
      return err({
        kind: 'repo_binding_validation_error',
        issue: 'Project is missing repo binding.',
      });
    }

    const normalizedBinding = normalizeRepoBindingPath(project.value.repoBinding.relativeRepoPath);
    if (!normalizedBinding.ok) {
      return normalizedBinding;
    }

    let inspection;
    try {
      inspection = await this.inspector.inspect({
        workspaceRoot: this.workspaceRoot,
        repoRelativePath: normalizedBinding.value.relativeRepoPath,
        policy: DEFAULT_POLICY,
      });
    } catch (error: unknown) {
      return err({
        kind: 'brownfield_out_of_scope',
        reason: error instanceof Error ? error.message : 'Inspector failed with an out-of-scope error.',
      });
    }

    const context = this.deriver.derive({
      featureId: feature.value.featureId,
      inspection,
    });

    return this.vault.writeBrownfieldContext(input.projectSlug, input.featureSlug, context);
  }
}
