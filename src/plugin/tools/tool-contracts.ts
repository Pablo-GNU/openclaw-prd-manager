import { Type, type Static, type TSchema } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';

import { err, ok, type Result } from '../../core/domain/result.js';

export const MVP_TOOL_DESCRIPTIONS = {
  bootstrapProject:
    'Initialize a new project structure in the Obsidian vault when the user mentions a project that does not exist yet. Creates project-meta.md and folder structure. Use at the start of the PRD workflow before creating features or when the user says things like "vamos a trabajar en el proyecto X" and X doesn\'t exist in the vault.',
  bootstrapFeature:
    'Create a new feature workspace in an existing project when the user wants to define a new feature, requirement, or capability. Initializes the PRD structure, meta.md, context.md, and open-questions.md. Use after bootstrap_project when the user mentions a specific feature to implement.',
  resolveTarget:
    'Use first when user input does not clearly identify project/feature, or when you need to resolve ambiguous references. Returns the canonical project slug, feature slug, and paths. Call this before any other tool when unsure about which project/feature the user is referring to.',
  interrogateFeature:
    'Ask structured clarification questions for a feature before drafting or updating PRD artifacts. Use when scope, requirements, dependencies, user definitions, or key decisions are still incomplete. This tool generates questions that help fill gaps before structuring the PRD. Call before refresh_prd_artifacts if the feature lacks clarity.',
  refreshPrdArtifacts:
    'Write or update PRD artifacts in the vault and validate their state in one step. This tool upserts PRD.md, context.md, open-questions.md, changelog.md, and meta.md based on current information. Use immediately after gathering new information from the user, after interrogation, or whenever the PRD content has changed. Also runs validation and returns readiness signals.',
  decideWorkflowTransition:
    'Determine the next PRD workflow stage from current artifact state, open questions, and validation signals. Use after interrogation, refresh_prd_artifacts, or any significant change to decide whether to: continue clarifying, research external dependencies, challenge risks, or mark as ready-for-sdd. Returns the recommended next action.',
} as const;

export type ValidationError = {
  readonly kind: 'validation_error';
  readonly issues: readonly string[];
};

export const validateWithTypeBox = <S extends TSchema>(schema: S, input: unknown): Result<Static<S>, ValidationError> => {
  if (Value.Check(schema, input)) {
    return ok(input as Static<S>);
  }

  const issues = [...Value.Errors(schema, input)].map((issue) => issue.message ?? 'Invalid input.');
  return err({
    kind: 'validation_error',
    issues,
  });
};

export const asObject = Type.Object({}, { additionalProperties: true });
