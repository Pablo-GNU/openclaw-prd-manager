import { normalizeRuntimeConfig } from '../core/domain/config.js';
import { err, ok, type ConfigValidationError, type Result } from '../core/domain/result.js';

export interface PluginConfigInput {
  readonly workspaceRoot?: string;
  readonly vaultRoot?: string;
  readonly projectsFolder?: string;
  readonly defaultProject?: string;
}

export interface ResolvedPluginConfig {
  readonly workspaceRoot: string;
  readonly vaultRoot: string;
  readonly projectsFolder: string;
  readonly defaultProject?: string;
}

export const resolvePluginConfig = (
  pluginConfig: Record<string, unknown> | undefined,
  env: NodeJS.ProcessEnv,
): Result<ResolvedPluginConfig, ConfigValidationError> => {
  const configInput = toPluginInput(pluginConfig);

  const workspaceRoot = firstString(configInput.workspaceRoot, env.OPENCLAW_WORKSPACE_ROOT);
  const vaultRoot = firstString(configInput.vaultRoot, env.OPENCLAW_VAULT_ROOT);
  const defaultProject = firstString(configInput.defaultProject, env.OPENCLAW_DEFAULT_PROJECT);

  const runtimeResult = normalizeRuntimeConfig({
    ...(workspaceRoot ? { workspaceRoot } : {}),
    ...(vaultRoot ? { vaultRoot } : {}),
    ...(defaultProject ? { defaultProject } : {}),
  });

  const projectsFolder = normalizeString(firstString(configInput.projectsFolder, env.OPENCLAW_PROJECTS_FOLDER));
  const issues = runtimeResult.ok ? [] : [...runtimeResult.error.issues];

  if (!projectsFolder) {
    issues.push('projectsFolder is required.');
  }

  if (issues.length > 0) {
    return err({
      kind: 'config_validation_error',
      issues,
    });
  }

  if (!runtimeResult.ok) {
    return runtimeResult;
  }

  return ok({
    workspaceRoot: runtimeResult.value.workspaceRoot,
    vaultRoot: runtimeResult.value.vaultRoot,
    projectsFolder,
    ...(runtimeResult.value.defaultProject ? { defaultProject: runtimeResult.value.defaultProject } : {}),
  });
};

const toPluginInput = (config: Record<string, unknown> | undefined): PluginConfigInput => {
  if (!config) {
    return {};
  }

  return {
    ...(typeof config.workspaceRoot === 'string' ? { workspaceRoot: config.workspaceRoot } : {}),
    ...(typeof config.vaultRoot === 'string' ? { vaultRoot: config.vaultRoot } : {}),
    ...(typeof config.projectsFolder === 'string' ? { projectsFolder: config.projectsFolder } : {}),
    ...(typeof config.defaultProject === 'string' ? { defaultProject: config.defaultProject } : {}),
  };
};

const firstString = (preferred: string | undefined, fallback: string | undefined): string | undefined => {
  const normalizedPreferred = normalizeString(preferred);
  if (normalizedPreferred) {
    return normalizedPreferred;
  }

  const normalizedFallback = normalizeString(fallback);
  return normalizedFallback || undefined;
};

const normalizeString = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return value.trim();
};
