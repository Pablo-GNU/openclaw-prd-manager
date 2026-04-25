import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { err, ok } from '../../src/core/domain/result.js';
import { createPluginEntry } from '../../src/index.js';
import { resolvePluginConfig } from '../../src/plugin/config.js';
import type { RuntimeServices } from '../../src/plugin/runtime.js';

type ToolRegistration = {
  readonly description: string;
  readonly optional: boolean;
  readonly execute: (args: unknown) => Promise<{ isError?: boolean; content: readonly { type: 'text'; text: string }[] }>;
};

type FakePluginApi = {
  readonly config?: Record<string, unknown>;
  readonly env?: NodeJS.ProcessEnv;
  readonly registrations: Map<string, ToolRegistration>;
  registerTool: (name: string, tool: ToolRegistration) => void;
};

const createFakeApi = (options: { config?: Record<string, unknown>; env?: NodeJS.ProcessEnv } = {}): FakePluginApi => {
  const registrations = new Map<string, ToolRegistration>();

  return {
    ...(options.config ? { config: options.config } : {}),
    ...(options.env ? { env: options.env } : {}),
    registrations,
    registerTool(name, tool) {
      registrations.set(name, tool);
    },
  };
};

const EMPTY_SERVICES: RuntimeServices = {
  bootstrapProject: { execute: async () => ok({ project: { slug: 'demo' }, created: true, projectPath: '/vault/projects/demo' }) } as never,
  bootstrapFeature: {
    execute: async () => ok({ feature: { slug: 'feature' }, created: true, featurePath: '/vault/projects/demo/features/feature' }),
  } as never,
  resolveTarget: { execute: async () => ({ kind: 'not_found' }) } as never,
  decideWorkflowTransition: {
    execute: async () => ok({ previous: { phase: 'backlog', status: 'idle', updatedAt: '2026-01-01T00:00:00.000Z' }, next: { phase: 'draft', status: 'in_progress', updatedAt: '2026-01-01T00:00:00.000Z' } }),
  } as never,
  interrogateFeature: {
    execute: async () =>
      ok({
        schemaVersion: 1,
        featureId: 'feature:demo:feature',
        generatedAt: '2026-01-01T00:00:00.000Z',
        coverage: [],
        assumptions: [],
        questions: [],
        openQuestionKeys: [],
        resolvedQuestionKeys: [],
        source: { summary: 'summary', constraints: [], assumptions: [] },
      }),
  } as never,
  upsertStructuredPrd: { execute: async () => err({ kind: 'dependency_error', dependency: 'unused', message: 'unused' }) } as never,
  generatePrdValidationReport: { execute: async () => err({ kind: 'dependency_error', dependency: 'unused', message: 'unused' }) } as never,
  generateRiskChallengeReport: { execute: async () => err({ kind: 'dependency_error', dependency: 'unused', message: 'unused' }) } as never,
  generateResearchAnalystReport: { execute: async () => err({ kind: 'dependency_error', dependency: 'unused', message: 'unused' }) } as never,
  refreshPrdArtifacts: {
    execute: async () =>
      ok({
        structuredPrd: {
          schemaVersion: 1,
          featureId: 'feature:demo:feature',
          prd: {
            problem: '',
            goals: [],
            personas: [],
            scope: [],
            constraints: [],
            acceptance: [],
            dependencies: [],
            risks: [],
            rollout: [],
          },
          context: { sourceSummary: '', sourceConstraints: [], sourceAssumptions: [], coverage: [] },
          openQuestions: [],
          changelog: [],
          meta: {
            updatedAt: '2026-01-01T00:00:00.000Z',
            mergeVersion: 1,
            sourceInterrogationGeneratedAt: '2026-01-01T00:00:00.000Z',
            protectedPaths: [],
            protectionEvents: [],
          },
        },
        validationReport: {
          schemaVersion: 1,
          featureId: 'feature:demo:feature',
          dimensionScores: [],
          readinessScore: 0,
          blockers: [],
          recommendedStatus: 'ready',
          meta: {
            evaluatedAt: '2026-01-01T00:00:00.000Z',
            scoringVersion: 1,
            sourceInterrogationGeneratedAt: '2026-01-01T00:00:00.000Z',
            sourceStructuredPrdUpdatedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      }),
  } as never,
  contextualizeBrownfield: { execute: async () => err({ kind: 'dependency_error', dependency: 'unused', message: 'unused' }) } as never,
};

test('native plugin metadata exposes openclaw entry + manifest', () => {
  const packageJsonRaw = readFileSync(new URL('../../package.json', import.meta.url), 'utf8');
  const packageJson = JSON.parse(packageJsonRaw) as {
    openclaw?: {
      extensions?: string[];
      compat?: {
        pluginApi?: string;
        minGatewayVersion?: string;
      };
      build?: {
        openclawVersion?: string;
        pluginSdkVersion?: string;
      };
    };
  };

  assert.deepEqual(packageJson.openclaw?.extensions, ['./src/index.ts']);
  assert.equal(typeof packageJson.openclaw?.compat?.pluginApi, 'string');
  assert.equal(typeof packageJson.openclaw?.compat?.minGatewayVersion, 'string');
  assert.equal(typeof packageJson.openclaw?.build?.openclawVersion, 'string');
  assert.equal(typeof packageJson.openclaw?.build?.pluginSdkVersion, 'string');

  const manifestRaw = readFileSync(new URL('../../openclaw.plugin.json', import.meta.url), 'utf8');
  const manifest = JSON.parse(manifestRaw) as {
    entry?: string;
    contracts?: { tools?: string[] };
    configSchema?: { required?: string[] };
  };

  assert.equal(manifest.entry, undefined);

  assert.deepEqual(manifest.contracts?.tools, [
    'prd_manager.bootstrap_project',
    'prd_manager.bootstrap_feature',
    'prd_manager.resolve_target',
    'prd_manager.interrogate_feature',
    'prd_manager.refresh_prd_artifacts',
    'prd_manager.decide_workflow_transition',
  ]);
  assert.deepEqual(manifest.configSchema?.required, ['vaultRoot', 'workspaceRoot', 'projectsFolder']);
});

test('plugin entrypoint imports definePluginEntry from OpenClaw SDK subpath', () => {
  const indexSource = readFileSync(new URL('../../src/index.ts', import.meta.url), 'utf8');

  assert.match(indexSource, /import\s+\{\s*definePluginEntry\s*\}\s+from\s+['"]openclaw\/plugin-sdk\/plugin-entry['"];?/);
  assert.doesNotMatch(indexSource, /import\s+\{\s*definePluginEntry[^}]*\}\s+from\s+['"]\.\/plugin\/openclaw\.js['"];?/);
});

test('plugin entry remains bounded and does not import core modules directly', () => {
  const indexSource = readFileSync(new URL('../../src/index.ts', import.meta.url), 'utf8');

  assert.doesNotMatch(indexSource, /['"].*\/core\/.*['"]/);
});

test('plugin entry fails fast when required config is missing in plugin and env fallback', async () => {
  let runtimeFactoryCalls = 0;
  const entry = createPluginEntry({
    runtimeFactory: () => {
      runtimeFactoryCalls += 1;
      return ok({ services: EMPTY_SERVICES });
    },
  });
  const api = createFakeApi({ config: {}, env: {} });

  await assert.rejects(() => entry.register(api), /projectsFolder is required\./);
  assert.equal(runtimeFactoryCalls, 0);
  assert.equal(api.registrations.size, 0);
});

test('plugin config resolution prefers openclaw config over env fallback', () => {
  const resolved = resolvePluginConfig(
    {
      vaultRoot: '/plugin/vault',
      workspaceRoot: '/plugin/workspace',
      projectsFolder: 'projects',
      defaultProject: 'Plugin Project',
    },
    {
      OPENCLAW_VAULT_ROOT: '/env/vault',
      OPENCLAW_WORKSPACE_ROOT: '/env/workspace',
      OPENCLAW_PROJECTS_FOLDER: 'env-projects',
      OPENCLAW_DEFAULT_PROJECT: 'Env Project',
    },
  );

  assert.equal(resolved.ok, true);
  if (!resolved.ok) {
    return;
  }

  assert.deepEqual(resolved.value, {
    vaultRoot: '/plugin/vault',
    workspaceRoot: '/plugin/workspace',
    projectsFolder: 'projects',
    defaultProject: 'plugin-project',
  });
});

test('plugin entry registers exactly six required tools with approved descriptions', async () => {
  const entry = createPluginEntry({ runtimeFactory: () => ok({ services: EMPTY_SERVICES }) });
  const api = createFakeApi({
    config: {
      vaultRoot: '/vault',
      workspaceRoot: '/workspace',
      projectsFolder: 'projects',
    },
  });

  await entry.register(api);

  assert.equal(api.registrations.size, 6);
  for (const registration of api.registrations.values()) {
    assert.equal(registration.optional, false);
  }

  assert.equal(
    api.registrations.get('prd_manager.bootstrap_project')?.description,
    'Initialize a new project structure in the Obsidian vault when the user mentions a project that does not exist yet. Creates project-meta.md and folder structure. Use at the start of the PRD workflow before creating features or when the user says things like "vamos a trabajar en el proyecto X" and X doesn\'t exist in the vault.',
  );
  assert.equal(
    api.registrations.get('prd_manager.bootstrap_feature')?.description,
    'Create a new feature workspace in an existing project when the user wants to define a new feature, requirement, or capability. Initializes the PRD structure, meta.md, context.md, and open-questions.md. Use after bootstrap_project when the user mentions a specific feature to implement.',
  );
  assert.equal(
    api.registrations.get('prd_manager.resolve_target')?.description,
    'Use first when user input does not clearly identify project/feature, or when you need to resolve ambiguous references. Returns the canonical project slug, feature slug, and paths. Call this before any other tool when unsure about which project/feature the user is referring to.',
  );
  assert.equal(
    api.registrations.get('prd_manager.interrogate_feature')?.description,
    'Ask structured clarification questions for a feature before drafting or updating PRD artifacts. Use when scope, requirements, dependencies, user definitions, or key decisions are still incomplete. This tool generates questions that help fill gaps before structuring the PRD. Call before refresh_prd_artifacts if the feature lacks clarity.',
  );
  assert.equal(
    api.registrations.get('prd_manager.refresh_prd_artifacts')?.description,
    'Write or update PRD artifacts in the vault and validate their state in one step. This tool upserts PRD.md, context.md, open-questions.md, changelog.md, and meta.md based on current information. Use immediately after gathering new information from the user, after interrogation, or whenever the PRD content has changed. Also runs validation and returns readiness signals.',
  );
  assert.equal(
    api.registrations.get('prd_manager.decide_workflow_transition')?.description,
    'Determine the next PRD workflow stage from current artifact state, open questions, and validation signals. Use after interrogation, refresh_prd_artifacts, or any significant change to decide whether to: continue clarifying, research external dependencies, challenge risks, or mark as ready-for-sdd. Returns the recommended next action.',
  );
});

test('tool validation short-circuits service calls and returns explicit isError response', async () => {
  let bootstrapCalls = 0;
  const services: RuntimeServices = {
    ...EMPTY_SERVICES,
    bootstrapProject: {
      execute: async () => {
        bootstrapCalls += 1;
        return ok({ project: { slug: 'demo' }, created: true, projectPath: '/vault/projects/demo' });
      },
    } as never,
  };

  const entry = createPluginEntry({ runtimeFactory: () => ok({ services }) });
  const api = createFakeApi({
    config: {
      vaultRoot: '/vault',
      workspaceRoot: '/workspace',
      projectsFolder: 'projects',
    },
  });

  await entry.register(api);
  const response = await api.registrations.get('prd_manager.bootstrap_project')!.execute({ project: '   ' });

  assert.equal(bootstrapCalls, 0);
  assert.equal(response.isError, true);
  assert.equal(response.content.length, 1);
  assert.equal(response.content[0]?.type, 'text');
  assert.match(response.content[0]?.text ?? '', /validation_error/);
});

test('tool result mapping returns isError true with normalized code/message', async () => {
  const services: RuntimeServices = {
    ...EMPTY_SERVICES,
    bootstrapProject: {
      execute: async () => err({ kind: 'vault_not_found', entity: 'project', identifier: 'missing' }),
    } as never,
  };

  const entry = createPluginEntry({ runtimeFactory: () => ok({ services }) });
  const api = createFakeApi({
    config: {
      vaultRoot: '/vault',
      workspaceRoot: '/workspace',
      projectsFolder: 'projects',
    },
  });

  await entry.register(api);

  const response = await api.registrations.get('prd_manager.bootstrap_project')!.execute({ project: 'demo' });

  assert.equal(response.isError, true);
  assert.equal(response.content.length, 1);
  assert.equal(response.content[0]?.type, 'text');
  assert.match(response.content[0]?.text ?? '', /^vault_not_found:/);
});

test('tool result mapping returns explicit isError false on success payloads', async () => {
  const entry = createPluginEntry({ runtimeFactory: () => ok({ services: EMPTY_SERVICES }) });
  const api = createFakeApi({
    config: {
      vaultRoot: '/vault',
      workspaceRoot: '/workspace',
      projectsFolder: 'projects',
    },
  });

  await entry.register(api);

  const response = await api.registrations.get('prd_manager.bootstrap_project')!.execute({ project: 'demo' });

  assert.equal(response.isError, false);
});

test('resolve_target returns object-shaped target for ambiguous and not_found branches', async () => {
  const ambiguousAndMissingServices: RuntimeServices = {
    ...EMPTY_SERVICES,
    resolveTarget: {
      execute: async ({ featureQuery }: { featureQuery?: string }) => {
        if (featureQuery === 'missing-feature') {
          return { kind: 'not_found' };
        }

        return {
          kind: 'ambiguous',
          candidates: [
            { projectSlug: 'alpha', featureSlug: 'roadmap' },
            { projectSlug: 'beta', featureSlug: 'roadmap' },
          ],
        };
      },
    } as never,
  };

  const entry = createPluginEntry({ runtimeFactory: () => ok({ services: ambiguousAndMissingServices }) });
  const api = createFakeApi({
    config: {
      vaultRoot: '/vault',
      workspaceRoot: '/workspace',
      projectsFolder: 'projects',
      defaultProject: 'alpha',
    },
  });

  await entry.register(api);
  const tool = api.registrations.get('prd_manager.resolve_target');
  assert.ok(tool);

  const ambiguousResponse = await tool.execute({ targetInput: 'roadmap' });
  assert.equal(ambiguousResponse.isError, false);
  const ambiguousPayload = JSON.parse(ambiguousResponse.content[0]?.text ?? '{}') as {
    target?: { project?: string; feature?: string };
    diagnostics?: string[];
  };

  assert.deepEqual(ambiguousPayload.target, { project: 'alpha', feature: 'roadmap' });
  assert.deepEqual(ambiguousPayload.diagnostics, ['alpha/roadmap', 'beta/roadmap']);

  const notFoundResponse = await tool.execute({ targetInput: 'missing-feature' });
  assert.equal(notFoundResponse.isError, false);
  const notFoundPayload = JSON.parse(notFoundResponse.content[0]?.text ?? '{}') as {
    target?: { project?: string; feature?: string };
    diagnostics?: string[];
  };

  assert.deepEqual(notFoundPayload.target, { project: 'alpha', feature: 'missing-feature' });
  assert.deepEqual(notFoundPayload.diagnostics, ['No matching project/feature target found.']);
});
