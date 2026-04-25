import { PRD_DIMENSION_ORDER, type InterrogationReport, type PrdDimension } from '../domain/interrogation.js';
import {
  PRD_SCORING_VERSION,
  PRD_VALIDATION_SCHEMA_VERSION,
  type PrdDimensionScore,
  type PrdDimensionScoreValue,
  type PrdValidationBlocker,
  type PrdValidationReport,
  type StructuredPrd,
  type ValidationRecommendation,
} from '../domain/structured-prd.js';

const DIMENSION_WEIGHT: Readonly<Record<PrdDimension, number>> = {
  goal: 100,
  persona: 98,
  scope: 96,
  constraints: 104,
  acceptance: 94,
  dependencies: 92,
  risks: 90,
  rollout: 88,
};

export interface PrdValidatorInput {
  readonly structuredPrd: StructuredPrd;
  readonly interrogationReport: InterrogationReport;
  readonly at: string;
}

export interface PrdValidatorService {
  evaluate(input: PrdValidatorInput): PrdValidationReport;
}

export const createPrdValidatorService = (): PrdValidatorService => ({
  evaluate(input) {
    const dimensionScores = PRD_DIMENSION_ORDER.map((dimension) => {
      const coverage = input.structuredPrd.context.coverage.find((item) => item.dimension === dimension);
      const score = scoreFromCoverageStatus(coverage?.status ?? 'missing');
      const reason = coverage?.reason ?? `${dimension} evidence is missing from structured PRD coverage.`;
      return {
        dimension,
        score,
        reasons: [reason],
      } satisfies PrdDimensionScore;
    });

    const blockers = buildBlockers(input.structuredPrd, dimensionScores);
    const readinessScore = calculateReadinessScore(dimensionScores);
    const recommendedStatus = mapRecommendation(blockers);

    return {
      schemaVersion: PRD_VALIDATION_SCHEMA_VERSION,
      featureId: input.structuredPrd.featureId,
      dimensionScores,
      readinessScore,
      blockers,
      recommendedStatus,
      meta: {
        evaluatedAt: input.at,
        scoringVersion: PRD_SCORING_VERSION,
        sourceInterrogationGeneratedAt: input.interrogationReport.generatedAt,
        sourceStructuredPrdUpdatedAt: input.structuredPrd.meta.updatedAt,
      },
    };
  },
});

const buildBlockers = (
  structuredPrd: StructuredPrd,
  scores: readonly PrdDimensionScore[],
): readonly PrdValidationBlocker[] => {
  const blockers: PrdValidationBlocker[] = [];

  for (const score of scores) {
    if (score.score === 0) {
      blockers.push({
        dimension: score.dimension,
        reason: 'missing_dimension',
        message: `${score.dimension} is missing required evidence.`,
      });
      continue;
    }

    if (score.score === 50) {
      blockers.push({
        dimension: score.dimension,
        reason: 'weak_dimension',
        message: `${score.dimension} has weak evidence and needs clarification.`,
      });
    }
  }

  if (structuredPrd.openQuestions.length > 0) {
    blockers.push({
      dimension: structuredPrd.openQuestions[0]!.dimension,
      reason: 'open_questions',
      message: `${structuredPrd.openQuestions.length} open questions remain unresolved.`,
    });
  }

  if (structuredPrd.meta.protectionEvents.length > 0) {
    for (const event of structuredPrd.meta.protectionEvents) {
      blockers.push({
        dimension: mapPathToDimension(event.path),
        reason: 'protected_conflict',
        message: `Protected path ${event.path} blocked incoming content changes.`,
      });
    }
  }

  return blockers.sort((left, right) => {
    const dimensionDiff = PRD_DIMENSION_ORDER.indexOf(left.dimension) - PRD_DIMENSION_ORDER.indexOf(right.dimension);
    if (dimensionDiff !== 0) {
      return dimensionDiff;
    }

    return left.message.localeCompare(right.message);
  });
};

const calculateReadinessScore = (scores: readonly PrdDimensionScore[]): number => {
  let totalWeight = 0;
  let weightedScore = 0;

  for (const score of scores) {
    const weight = DIMENSION_WEIGHT[score.dimension];
    totalWeight += weight;
    weightedScore += score.score * weight;
  }

  if (totalWeight === 0) {
    return 0;
  }

  return Math.round(weightedScore / totalWeight);
};

const mapRecommendation = (blockers: readonly PrdValidationBlocker[]): ValidationRecommendation => {
  if (blockers.some((blocker) => blocker.reason === 'missing_dimension' || blocker.reason === 'protected_conflict')) {
    return 'blocked';
  }

  if (blockers.length > 0) {
    return 'needs_clarification';
  }

  return 'ready';
};

const scoreFromCoverageStatus = (status: 'covered' | 'weak' | 'missing'): PrdDimensionScoreValue => {
  if (status === 'covered') {
    return 100;
  }

  if (status === 'weak') {
    return 50;
  }

  return 0;
};

const mapPathToDimension = (path: string): PrdDimension => {
  if (path.startsWith('prd.personas')) {
    return 'persona';
  }

  if (path.startsWith('prd.scope')) {
    return 'scope';
  }

  if (path.startsWith('prd.constraints')) {
    return 'constraints';
  }

  if (path.startsWith('prd.acceptance')) {
    return 'acceptance';
  }

  if (path.startsWith('prd.dependencies')) {
    return 'dependencies';
  }

  if (path.startsWith('prd.risks')) {
    return 'risks';
  }

  if (path.startsWith('prd.rollout')) {
    return 'rollout';
  }

  return 'goal';
};
