import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { InterrogationSource } from '../../core/domain/interrogation.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { asObject, MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  project: Type.String({ minLength: 1 }),
  feature: Type.String({ minLength: 1 }),
  prdInput: asObject,
});

export const createRefreshPrdArtifactsTool = (services: RuntimeServices) => ({
  description: MVP_TOOL_DESCRIPTIONS.refreshPrdArtifacts,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const projectSlug = normalizeSlug(validated.value.project);
    const featureSlug = normalizeSlug(validated.value.feature);
    const source = deriveInterrogationSource(validated.value.prdInput, validated.value.feature);

    const interrogation = await services.interrogateFeature.execute({
      projectSlug,
      featureSlug,
      source,
    });

    if (!interrogation.ok) {
      return toToolResponse(interrogation);
    }

    const refreshResult = await services.refreshPrdArtifacts.execute({
      projectSlug,
      featureSlug,
    });

    if (!refreshResult.ok) {
      return toToolResponse(refreshResult);
    }

    return toToolResponse({
      ok: true,
      value: {
        upserted: true,
        validation: refreshResult.value.validationReport,
        artifacts: ['interrogation.json', 'structured-prd.json', 'validation-report.json'],
      },
    });
  },
});

const deriveInterrogationSource = (prdInput: Record<string, unknown>, feature: string): InterrogationSource => {
  const summary = readString(prdInput.summary) ?? readString(prdInput.problem) ?? `PRD input updated for ${feature.trim()}`;
  const constraints = readStringArray(prdInput.constraints);
  const assumptions = readStringArray(prdInput.assumptions);

  return {
    summary,
    constraints,
    assumptions,
  };
};

const readString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const readStringArray = (value: unknown): readonly string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map(readString).filter((item): item is string => item !== undefined);
};
