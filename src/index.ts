import { createRuntime, type RuntimeFactoryOptions } from './plugin/runtime.js';
import { resolvePluginConfig } from './plugin/config.js';
import { definePluginEntry } from 'openclaw/plugin-sdk/plugin-entry';
import type { OpenClawPluginApi, PluginEntry, RegisteredTool } from './plugin/openclaw.js';
import { registerPrdManagerTools } from './plugin/tools/register-tools.js';
import { asObject } from './plugin/tools/tool-contracts.js';

type RuntimeFactory = (options: RuntimeFactoryOptions) => ReturnType<typeof createRuntime>;

export interface CreatePluginEntryOptions {
  readonly runtimeFactory?: RuntimeFactory;
}

export const createPluginEntry = (options: CreatePluginEntryOptions = {}): PluginEntry => {
  const runtimeFactory = options.runtimeFactory ?? createRuntime;

  return definePluginEntry({
    id: 'openclaw-prd-manager',
    name: 'OpenClaw PRD Manager',
    description: 'MVP plugin surface for PRD workflow tooling over bounded runtime services.',
    register: (api) => {
      const pluginApi = toLegacyPluginApi(api);
      // Extract plugin-specific config from the global config structure
      // Support both: direct config (tests) and nested config (OpenClaw runtime)
      const globalConfig = (api as any).config;
      const pluginConfig = globalConfig?.plugins?.entries?.['openclaw-prd-manager']?.config 
        ?? globalConfig;
      const resolvedConfig = resolvePluginConfig(pluginConfig, pluginApi.env ?? process.env);
      if (!resolvedConfig.ok) {
        throw new Error(resolvedConfig.error.issues.join(' '));
      }

      const runtime = runtimeFactory({
        resolvedConfig: {
          workspaceRoot: resolvedConfig.value.workspaceRoot,
          vaultRoot: resolvedConfig.value.vaultRoot,
          ...(resolvedConfig.value.defaultProject ? { defaultProject: resolvedConfig.value.defaultProject } : {}),
        },
      });

      if (!runtime.ok) {
        throw new Error(`${runtime.error.kind}: ${runtime.error.message}`);
      }

      registerPrdManagerTools(pluginApi, runtime.value.services, {
        ...(resolvedConfig.value.defaultProject ? { defaultProject: resolvedConfig.value.defaultProject } : {}),
      });
    },
  }) as unknown as PluginEntry;
};

const pluginEntry = createPluginEntry();

export default pluginEntry;

const isSdkRegisterApi = (value: unknown): value is {
  readonly registrationMode: unknown;
  readonly config?: Record<string, unknown>;
  readonly registerTool: (tool: {
    readonly name: string;
    readonly description: string;
    readonly parameters: unknown;
    execute(toolCallId: string, params: unknown): Promise<unknown>;
  }, opts?: { optional?: boolean }) => void;
} => typeof value === 'object' && value !== null && 'registrationMode' in value && 'registerTool' in value;

const isLegacyRegisterApi = (value: unknown): value is {
  readonly config?: Record<string, unknown>;
  readonly env?: NodeJS.ProcessEnv;
  readonly registerTool: (name: string, tool: RegisteredTool) => void;
} => typeof value === 'object' && value !== null && 'registerTool' in value;

const toLegacyPluginApi = (api: unknown): OpenClawPluginApi => {
  if (isSdkRegisterApi(api)) {
    return {
      ...(api.config ? { config: api.config } : {}),
      registerTool(name, tool) {
        api.registerTool(
          {
            name,
            description: tool.description,
            parameters: asObject,
            async execute(_toolCallId, params) {
              return tool.execute(params);
            },
          },
          { optional: tool.optional },
        );
      },
    };
  }

  if (isLegacyRegisterApi(api)) {
    return {
      ...(api.config ? { config: api.config } : {}),
      ...(api.env ? { env: api.env } : {}),
      registerTool: api.registerTool,
    };
  }

  throw new Error('Invalid OpenClaw plugin API: missing registerTool surface.');
};
