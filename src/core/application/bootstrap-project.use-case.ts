import type { Result } from '../domain/result.js';
import type { EnsureProjectOutput, VaultError, VaultPort } from '../ports/vault-port.js';

export interface BootstrapProjectInput {
  readonly slug: string;
  readonly name: string;
}

export class BootstrapProjectUseCase {
  private readonly vault: VaultPort;

  public constructor(vault: VaultPort) {
    this.vault = vault;
  }

  public execute(input: BootstrapProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    return this.vault.ensureProject({
      slug: input.slug,
      name: input.name,
    });
  }
}
