import type { RuntimeConfig } from '../domain/config.js';
import type { ConfigSourceError, ConfigValidationError, Result } from '../domain/result.js';

export type ConfigLoadError = ConfigSourceError | ConfigValidationError;

export interface ConfigPort {
  load(): Result<RuntimeConfig, ConfigLoadError>;
}
