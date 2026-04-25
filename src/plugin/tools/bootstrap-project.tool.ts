import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  project: Type.String({ minLength: 1 }),
  description: Type.Optional(Type.String({ minLength: 1 })),
});

export const createBootstrapProjectTool = (services: RuntimeServices) => ({
  description: MVP_TOOL_DESCRIPTIONS.bootstrapProject,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const inputProject = validated.value.project.trim();
    if (inputProject.length === 0) {
      return toToolErrorResponse({ kind: 'validation_error', issues: ['project is required.'] });
    }

    const result = await services.bootstrapProject.execute({
      slug: normalizeSlug(inputProject),
      name: inputProject,
    });

    if (!result.ok) {
      return toToolResponse(result);
    }

    return toToolResponse({
      ok: true,
      value: {
        project: result.value.project.slug,
        created: result.value.created,
        paths: [result.value.projectPath],
      },
    });
  },
});
