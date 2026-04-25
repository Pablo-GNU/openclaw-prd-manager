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
