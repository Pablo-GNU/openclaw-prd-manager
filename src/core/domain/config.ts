import { err, ok, type ConfigValidationError, type Result } from './result.js';

export interface RuntimeConfig {
  readonly workspaceRoot: string;
  readonly vaultRoot: string;
  readonly defaultProject?: string;
}

export interface RuntimeConfigInput {
  readonly workspaceRoot?: string;
  readonly vaultRoot?: string;
  readonly defaultProject?: string;
}

export const normalizeRuntimeConfig = (
  input: RuntimeConfigInput,
): Result<RuntimeConfig, ConfigValidationError> => {
  const issues: string[] = [];

  const workspaceRoot = normalizeString(input.workspaceRoot);
  const vaultRoot = normalizeString(input.vaultRoot);
  const defaultProject = normalizeSlug(input.defaultProject);

  if (!workspaceRoot) {
    issues.push('workspaceRoot is required.');
  }

  if (!vaultRoot) {
    issues.push('vaultRoot is required.');
  }

  if (input.defaultProject !== undefined && !defaultProject) {
    issues.push('defaultProject, if provided, must include at least one alphanumeric character.');
  }

  if (issues.length > 0) {
    return err({
      kind: 'config_validation_error',
      issues,
    });
  }

  const normalizedConfig: RuntimeConfig = {
    workspaceRoot,
    vaultRoot,
    ...(defaultProject ? { defaultProject } : {}),
  };

  return ok(normalizedConfig);
};

const normalizeString = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return value.trim();
};

const normalizeSlug = (value: string | undefined): string | undefined => {
  const normalized = normalizeString(value)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '-');

  return normalized.replace(/-+/g, '-').replace(/^-|-$/g, '') || undefined;
};
