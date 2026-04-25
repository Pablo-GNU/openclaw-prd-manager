import type { Result } from '../domain/result.js';
import type { EnsureFeatureOutput, VaultError, VaultPort } from '../ports/vault-port.js';

export interface BootstrapFeatureInput {
  readonly projectSlug: string;
  readonly slug: string;
  readonly title: string;
}

export class BootstrapFeatureUseCase {
  private readonly vault: VaultPort;

  public constructor(vault: VaultPort) {
    this.vault = vault;
  }

  public async execute(input: BootstrapFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    // Validate required fields
    if (!input.projectSlug?.trim()) {
      return { ok: false, error: { kind: 'validation_error', issues: ['projectSlug is required.'] } };
    }
    if (!input.slug?.trim()) {
      return { ok: false, error: { kind: 'validation_error', issues: ['slug is required.'] } };
    }
    if (!input.title?.trim()) {
      return { ok: false, error: { kind: 'validation_error', issues: ['title is required.'] } };
    }

    const project = await this.vault.readProjectMeta(input.projectSlug);
    if (!project.ok) {
      return project;
    }

    return this.vault.ensureFeature({
      projectSlug: input.projectSlug,
      projectId: project.value.projectId,
      slug: input.slug,
      title: input.title,
    });
  }
}
