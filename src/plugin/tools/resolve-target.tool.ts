import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { RouteQuery } from '../../core/ports/router-port.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  targetInput: Type.String({ minLength: 1 }),
  defaultProject: Type.Optional(Type.String({ minLength: 1 })),
});

export interface ResolveTargetToolOptions {
  readonly defaultProject?: string;
}

export const createResolveTargetTool = (services: RuntimeServices, options: ResolveTargetToolOptions = {}) => ({
  description: MVP_TOOL_DESCRIPTIONS.resolveTarget,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const query = parseTargetInput(validated.value.targetInput, validated.value.defaultProject ?? options.defaultProject);
    const fallbackTarget = toContractTarget(query);
    const resolved = await services.resolveTarget.execute(query);

    if (resolved.kind === 'resolved') {
      return toToolResponse({
        ok: true,
        value: {
          target: {
            project: resolved.target.projectSlug,
            ...(resolved.target.featureSlug ? { feature: resolved.target.featureSlug } : {}),
          },
        },
      });
    }

    if (resolved.kind === 'ambiguous') {
      return toToolResponse({
        ok: true,
        value: {
          target: fallbackTarget,
          diagnostics: resolved.candidates.map((candidate) => `${candidate.projectSlug}/${candidate.featureSlug ?? ''}`),
        },
      });
    }

    return toToolResponse({
      ok: true,
      value: {
        target: fallbackTarget,
        diagnostics: ['No matching project/feature target found.'],
      },
    });
  },
});

const toContractTarget = (query: RouteQuery): { project: string; feature?: string } => {
  const project = query.projectQuery ?? 'unknown';

  return {
    project,
    ...(query.featureQuery ? { feature: query.featureQuery } : {}),
  };
};

const parseTargetInput = (targetInput: string, defaultProject: string | undefined): RouteQuery => {
  const trimmed = targetInput.trim();
  if (!trimmed) {
    return {};
  }

  const segments = trimmed.split('/');
  const rawProject = segments[0] ?? '';
  const rawFeature = segments[1];

  if (rawFeature !== undefined && rawFeature.length > 0) {
    return {
      projectQuery: normalizeSlug(rawProject),
      featureQuery: normalizeSlug(rawFeature),
    };
  }

  if (defaultProject) {
    return {
      projectQuery: normalizeSlug(defaultProject),
      featureQuery: normalizeSlug(rawProject),
    };
  }

  return {
    projectQuery: normalizeSlug(rawProject),
  };
};
