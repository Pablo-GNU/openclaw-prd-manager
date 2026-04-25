import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { InterrogationSource } from '../../core/domain/interrogation.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  project: Type.String({ minLength: 1 }),
  feature: Type.String({ minLength: 1 }),
  mode: Type.Optional(Type.Union([Type.Literal('quick'), Type.Literal('deep')])),
});

export const createInterrogateFeatureTool = (services: RuntimeServices) => ({
  description: MVP_TOOL_DESCRIPTIONS.interrogateFeature,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const source = buildInterrogationSource(validated.value.project, validated.value.feature);

    const result = await services.interrogateFeature.execute({
      projectSlug: normalizeSlug(validated.value.project),
      featureSlug: normalizeSlug(validated.value.feature),
      source,
    });

    if (!result.ok) {
      return toToolResponse(result);
    }

    const questions = result.value.questions.map((question) => question.prompt);
    const selectedQuestions = validated.value.mode === 'quick' ? questions.slice(0, 5) : questions;

    return toToolResponse({
      ok: true,
      value: {
        questions: selectedQuestions,
        suggestedNextSteps: selectedQuestions.map((_, index) => `Answer question ${index + 1} before refreshing PRD artifacts.`),
      },
    });
  },
});

export const buildInterrogationSource = (project: string, feature: string): InterrogationSource => ({
  summary: `Feature ${feature.trim()} in project ${project.trim()}`,
  constraints: [],
  assumptions: [],
});
