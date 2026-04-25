import { Type } from '@sinclair/typebox';

import { normalizeSlug } from '../../core/domain/metadata.js';
import type { WorkflowDecision } from '../../core/domain/workflow.js';
import type { RuntimeServices } from '../runtime.js';
import { toToolErrorResponse, toToolResponse } from './result-adapter.js';
import { asObject, MVP_TOOL_DESCRIPTIONS, validateWithTypeBox } from './tool-contracts.js';

const schema = Type.Object({
  project: Type.String({ minLength: 1 }),
  feature: Type.String({ minLength: 1 }),
  signals: asObject,
});

export const createDecideWorkflowTransitionTool = (services: RuntimeServices) => ({
  description: MVP_TOOL_DESCRIPTIONS.decideWorkflowTransition,
  optional: false,
  async execute(args: unknown) {
    const validated = validateWithTypeBox(schema, args);
    if (!validated.ok) {
      return toToolErrorResponse(validated.error);
    }

    const decision = toWorkflowDecision(validated.value.signals);
    if (!decision.ok) {
      return toToolErrorResponse(decision.error);
    }

    const result = await services.decideWorkflowTransition.execute({
      projectSlug: normalizeSlug(validated.value.project),
      featureSlug: normalizeSlug(validated.value.feature),
      decision: decision.value,
    });

    if (!result.ok) {
      return toToolResponse(result);
    }

    return toToolResponse({
      ok: true,
      value: {
        decision: result.value.next.phase,
        reasons: [decision.value.reason],
        nextActions: [`Workflow moved to ${result.value.next.phase}.`],
      },
    });
  },
});

const toWorkflowDecision = (signals: Record<string, unknown>) => {
  const toPhase = readString(signals.toPhase);
  const reason = readString(signals.reason);

  if (!toPhase || !reason) {
    return {
      ok: false as const,
      error: {
        kind: 'validation_error',
        issues: ['signals.toPhase and signals.reason are required.'],
      },
    };
  }

  const decision: WorkflowDecision = {
    toPhase: toPhase as WorkflowDecision['toPhase'],
    reason,
  };

  return {
    ok: true as const,
    value: decision,
  };
};

const readString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};
