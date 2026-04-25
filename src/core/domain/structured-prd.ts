import type { CoverageGap, InterrogationQuestion, PrdDimension } from './interrogation.js';

export const STRUCTURED_PRD_SCHEMA_VERSION = 1 as const;
export const PRD_VALIDATION_SCHEMA_VERSION = 1 as const;
export const PRD_MERGE_VERSION = 1 as const;
export const PRD_SCORING_VERSION = 1 as const;

export type StructuredPrdSchemaVersion = typeof STRUCTURED_PRD_SCHEMA_VERSION;
export type PrdValidationSchemaVersion = typeof PRD_VALIDATION_SCHEMA_VERSION;
export type PrdMergeVersion = typeof PRD_MERGE_VERSION;
export type PrdScoringVersion = typeof PRD_SCORING_VERSION;

export type StructuredPrdPath =
  | 'prd.problem'
  | 'prd.goals'
  | 'prd.personas'
  | 'prd.scope'
  | 'prd.constraints'
  | 'prd.acceptance'
  | 'prd.dependencies'
  | 'prd.risks'
  | 'prd.rollout';

export type StructuredPrdChangelogKind = 'initialized' | 'merged' | 'protected_conflict';

export interface StructuredPrdCore {
  readonly problem: string;
  readonly goals: readonly string[];
  readonly personas: readonly string[];
  readonly scope: readonly string[];
  readonly constraints: readonly string[];
  readonly acceptance: readonly string[];
  readonly dependencies: readonly string[];
  readonly risks: readonly string[];
  readonly rollout: readonly string[];
}

export interface StructuredPrdContext {
  readonly sourceSummary: string;
  readonly sourceConstraints: readonly string[];
  readonly sourceAssumptions: readonly string[];
  readonly coverage: readonly CoverageGap[];
}

export interface StructuredPrdChangelogEntry {
  readonly at: string;
  readonly kind: StructuredPrdChangelogKind;
  readonly summary: string;
}

export interface StructuredPrdProtectionEvent {
  readonly path: StructuredPrdPath;
  readonly keptExisting: true;
}

export interface StructuredPrdMeta {
  readonly updatedAt: string;
  readonly mergeVersion: PrdMergeVersion;
  readonly sourceInterrogationGeneratedAt: string;
  readonly protectedPaths: readonly StructuredPrdPath[];
  readonly protectionEvents: readonly StructuredPrdProtectionEvent[];
}

export interface StructuredPrd {
  readonly schemaVersion: StructuredPrdSchemaVersion;
  readonly featureId: string;
  readonly prd: StructuredPrdCore;
  readonly context: StructuredPrdContext;
  readonly openQuestions: readonly InterrogationQuestion[];
  readonly changelog: readonly StructuredPrdChangelogEntry[];
  readonly meta: StructuredPrdMeta;
}

export interface StructuredPrdMergeInput {
  readonly featureId: string;
  readonly generatedAt: string;
  readonly sourceSummary: string;
  readonly sourceConstraints: readonly string[];
  readonly sourceAssumptions: readonly string[];
  readonly coverage: readonly CoverageGap[];
  readonly questions: readonly InterrogationQuestion[];
  readonly openQuestionKeys: readonly string[];
  readonly unlockedPaths?: readonly StructuredPrdPath[];
  readonly defaultProtectedPaths?: readonly StructuredPrdPath[];
}

export type PrdDimensionScoreValue = 0 | 50 | 100;

export interface PrdDimensionScore {
  readonly dimension: PrdDimension;
  readonly score: PrdDimensionScoreValue;
  readonly reasons: readonly string[];
}

export type PrdValidationBlockerReason =
  | 'missing_dimension'
  | 'weak_dimension'
  | 'open_questions'
  | 'protected_conflict';

export interface PrdValidationBlocker {
  readonly dimension: PrdDimension;
  readonly reason: PrdValidationBlockerReason;
  readonly message: string;
}

export const VALIDATION_RECOMMENDATION_ORDER = ['ready', 'needs_clarification', 'blocked'] as const;
export type ValidationRecommendation = (typeof VALIDATION_RECOMMENDATION_ORDER)[number];

export interface PrdValidationMeta {
  readonly evaluatedAt: string;
  readonly scoringVersion: PrdScoringVersion;
  readonly sourceInterrogationGeneratedAt: string;
  readonly sourceStructuredPrdUpdatedAt: string;
}

export interface PrdValidationReport {
  readonly schemaVersion: PrdValidationSchemaVersion;
  readonly featureId: string;
  readonly dimensionScores: readonly PrdDimensionScore[];
  readonly readinessScore: number;
  readonly blockers: readonly PrdValidationBlocker[];
  readonly recommendedStatus: ValidationRecommendation;
  readonly meta: PrdValidationMeta;
}
