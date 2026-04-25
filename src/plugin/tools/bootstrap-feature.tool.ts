import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  project: Type.String({ minLength: 1 }),
  feature: Type.String({ minLength: 1 }),
  intent: Type.Optional(Type.String({ minLength: 1 })),
});

export const createBootstrapFeatureTool = (services: RuntimeServices) => ({
  description: MVP_TOOL_DESCRIPTIONS.bootstrapFeature,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const projectSlug = normalizeSlug(validated.value.project);
    const featureSlug = normalizeSlug(validated.value.feature);

    if (projectSlug.length === 0 || featureSlug.length === 0) {
      return toToolErrorResponse({ kind: 'validation_error', issues: ['project and feature are required.'] });
    }

    const result = await services.bootstrapFeature.execute({
      projectSlug,
      slug: featureSlug,
      title: validated.value.feature.trim(),
    });

    if (!result.ok) {
      return toToolResponse(result);
    }

    return toToolResponse({
      ok: true,
      value: {
        project: projectSlug,
        feature: featureSlug,
        created: result.value.created,
        artifactPaths: [result.value.featurePath],
      },
    });
  },
});
