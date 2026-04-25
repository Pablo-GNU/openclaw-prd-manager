import { PRD_DIMENSION_ORDER, type PrdDimension } from './interrogation.js';

export const RISK_CHALLENGE_SCHEMA_VERSION = 1 as const;
export const RISK_CHALLENGE_RULES_VERSION = 1 as const;

export type RiskChallengeSchemaVersion = typeof RISK_CHALLENGE_SCHEMA_VERSION;
export type RiskChallengeRulesVersion = typeof RISK_CHALLENGE_RULES_VERSION;

export const RISK_SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'] as const;
export type RiskSeverity = (typeof RISK_SEVERITY_ORDER)[number];

export type RiskChallengeFindingKind = 'contradiction' | 'risky_assumption';

export interface RiskChallengeFindingIdentityInput {
  readonly kind: RiskChallengeFindingKind;
  readonly dimension: PrdDimension;
  readonly ruleKey: string;
  readonly subjectKey: string;
}

export interface RiskChallengeFindingBase {
  readonly id: string;
  readonly kind: RiskChallengeFindingKind;
  readonly dimension: PrdDimension;
  readonly ruleKey: string;
  readonly subjectKey: string;
  readonly severity: RiskSeverity;
  readonly rationale: string;
}

export interface RiskContradiction extends RiskChallengeFindingBase {
  readonly kind: 'contradiction';
}

export interface RiskyAssumptionFinding extends RiskChallengeFindingBase {
  readonly kind: 'risky_assumption';
  readonly assumptionKey: string;
}

export type RiskChallengeFinding = RiskContradiction | RiskyAssumptionFinding;

export interface RiskChallengeBlockerProposal {
  readonly id: string;
  readonly sourceFindingId: string;
  readonly dimension: PrdDimension;
  readonly severity: RiskSeverity;
  readonly reason: 'coverage_drift' | 'assumption_unverified';
  readonly message: string;
}

export interface RiskChallengeQuestionProposal {
  readonly id: string;
  readonly sourceFindingId: string;
  readonly dimension: PrdDimension;
  readonly severity: RiskSeverity;
  readonly questionKey: string;
  readonly prompt: string;
}

export interface RiskChallengeReportMeta {
  readonly generatedAt: string;
  readonly rulesVersion: RiskChallengeRulesVersion;
  readonly sourceInterrogationGeneratedAt: string;
  readonly sourceStructuredPrdUpdatedAt: string;
  readonly sourceValidationEvaluatedAt: string;
}

export interface RiskChallengeReport {
  readonly schemaVersion: RiskChallengeSchemaVersion;
  readonly featureId: string;
  readonly contradictions: readonly RiskContradiction[];
  readonly riskyAssumptions: readonly RiskyAssumptionFinding[];
  readonly proposedBlockers: readonly RiskChallengeBlockerProposal[];
  readonly proposedQuestions: readonly RiskChallengeQuestionProposal[];
  readonly meta: RiskChallengeReportMeta;
}

export const buildRiskChallengeFindingId = ({
  kind,
  dimension,
  ruleKey,
  subjectKey,
}: RiskChallengeFindingIdentityInput): string => `${kind}|${dimension}|${ruleKey}|${subjectKey}`;

export const compareRiskFindings = (left: RiskChallengeFinding, right: RiskChallengeFinding): number => {
  const severityDiff = compareRiskSeverity(left.severity, right.severity);
  if (severityDiff !== 0) {
    return severityDiff;
  }

  const dimensionDiff = PRD_DIMENSION_ORDER.indexOf(left.dimension) - PRD_DIMENSION_ORDER.indexOf(right.dimension);
  if (dimensionDiff !== 0) {
    return dimensionDiff;
  }

  const ruleDiff = left.ruleKey.localeCompare(right.ruleKey);
  if (ruleDiff !== 0) {
    return ruleDiff;
  }

  return left.id.localeCompare(right.id);
};

export const compareRiskSeverity = (left: RiskSeverity, right: RiskSeverity): number =>
  RISK_SEVERITY_ORDER.indexOf(left) - RISK_SEVERITY_ORDER.indexOf(right);

export const dedupeRiskFindings = <T extends RiskChallengeFinding>(findings: readonly T[]): readonly T[] => {
  const known = new Set<string>();
  const deduped: T[] = [];

  for (const finding of findings) {
    if (known.has(finding.id)) {
      continue;
    }

    known.add(finding.id);
    deduped.push(finding);
  }

  return deduped;
};
