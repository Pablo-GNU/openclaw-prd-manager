import { normalizeRuntimeConfig, type RuntimeConfigInput } from '../../core/domain/config.js';
import { err, type ConfigSourceError } from '../../core/domain/result.js';
import type { ConfigPort } from '../../core/ports/config-port.js';

export interface EnvConfigAdapterOptions {
  readonly env?: NodeJS.ProcessEnv;
}

/**
 * Deterministic source order: environment only for foundation slice.
 */
export class EnvConfigAdapter implements ConfigPort {
  private readonly env: NodeJS.ProcessEnv;

  public constructor(options: EnvConfigAdapterOptions = {}) {
    this.env = options.env ?? process.env;
  }

  public load() {
    const input: RuntimeConfigInput = {
      ...(this.env.OPENCLAW_WORKSPACE_ROOT !== undefined
        ? { workspaceRoot: this.env.OPENCLAW_WORKSPACE_ROOT }
        : {}),
      ...(this.env.OPENCLAW_VAULT_ROOT !== undefined ? { vaultRoot: this.env.OPENCLAW_VAULT_ROOT } : {}),
      ...(this.env.OPENCLAW_DEFAULT_PROJECT !== undefined
        ? { defaultProject: this.env.OPENCLAW_DEFAULT_PROJECT }
        : {}),
    };

    try {
      return normalizeRuntimeConfig(input);
    } catch (error: unknown) {
      const sourceError: ConfigSourceError = {
        kind: 'config_source_error',
        message:
          error instanceof Error
            ? `Failed to load environment configuration: ${error.message}`
            : 'Failed to load environment configuration.',
      };

      return err(sourceError);
    }
  }
}
