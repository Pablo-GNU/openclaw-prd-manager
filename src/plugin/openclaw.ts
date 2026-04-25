export interface ToolResponse {
  readonly content: readonly {
    readonly type: 'text';
    readonly text: string;
  }[];
  readonly isError?: boolean;
}

export interface RegisteredTool {
  readonly description: string;
  readonly optional: boolean;
  execute(args: unknown): Promise<ToolResponse>;
}

export interface OpenClawPluginApi {
  readonly config?: Record<string, unknown>;
  readonly env?: NodeJS.ProcessEnv;
  registerTool(name: string, tool: RegisteredTool): void;
}

export interface PluginEntry {
  register(api: OpenClawPluginApi): Promise<void>;
}

export const definePluginEntry = (entry: PluginEntry): PluginEntry => entry;
