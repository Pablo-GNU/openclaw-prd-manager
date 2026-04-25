import type { FeatureMeta, WorkflowMeta } from './metadata.js';

export const INTERROGATION_SCHEMA_VERSION = 1 as const;
export type InterrogationSchemaVersion = typeof INTERROGATION_SCHEMA_VERSION;

export type PrdDimension =
  | 'goal'
  | 'persona'
  | 'scope'
  | 'constraints'
  | 'acceptance'
  | 'dependencies'
  | 'risks'
  | 'rollout';

export const PRD_DIMENSION_ORDER: readonly PrdDimension[] = [
  'goal',
  'persona',
  'scope',
  'constraints',
  'acceptance',
  'dependencies',
  'risks',
  'rollout',
];

export type CoverageStatus = 'covered' | 'weak' | 'missing';

export interface InterrogationSource {
  readonly summary: string;
  readonly constraints: readonly string[];
  readonly assumptions: readonly string[];
  readonly brownfieldSignalsUsed?: number;
}

export interface FeatureInterrogationPriorState {
  readonly openQuestionKeys: readonly string[];
  readonly resolvedQuestionKeys: readonly string[];
}

export interface FeatureInterrogationContext {
  readonly projectSlug: string;
  readonly feature: FeatureMeta;
  readonly workflow: WorkflowMeta;
  readonly source: InterrogationSource;
  readonly prior?: FeatureInterrogationPriorState;
}

export interface CoverageGap {
  readonly dimension: PrdDimension;
  readonly status: CoverageStatus;
  readonly reason: string;
}

export interface InterrogationQuestion {
  readonly key: string;
  readonly dimension: PrdDimension;
  readonly prompt: string;
  readonly rationale: string;
  readonly expectedEvidence: string;
  readonly priority: number;
}

export interface AssumptionFinding {
  readonly key: string;
  readonly statement: string;
  readonly reason: string;
  readonly verificationNeed: string;
  readonly relatedQuestionKeys: readonly string[];
}

export interface InterrogationReport {
  readonly schemaVersion: InterrogationSchemaVersion;
  readonly featureId: string;
  readonly generatedAt: string;
  readonly coverage: readonly CoverageGap[];
  readonly assumptions: readonly AssumptionFinding[];
  readonly questions: readonly InterrogationQuestion[];
  readonly openQuestionKeys: readonly string[];
  readonly resolvedQuestionKeys: readonly string[];
  readonly source: InterrogationSource;
}
