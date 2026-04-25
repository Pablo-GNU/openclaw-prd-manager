import { PRD_DIMENSION_ORDER, type PrdDimension } from './interrogation.js';

export const RESEARCH_ANALYST_SCHEMA_VERSION = 1 as const;
export const RESEARCH_ANALYST_RULES_VERSION = 1 as const;

export type ResearchAnalystSchemaVersion = typeof RESEARCH_ANALYST_SCHEMA_VERSION;
export type ResearchAnalystRulesVersion = typeof RESEARCH_ANALYST_RULES_VERSION;

export const RESEARCH_CONFIDENCE_ORDER = ['high', 'medium', 'low'] as const;
export const RESEARCH_EVIDENCE_TYPE_ORDER = ['document', 'market_signal', 'regulatory_note'] as const;
export const RESEARCH_SOURCE_LABEL_ORDER = ['internal_doc', 'analyst_report', 'regulatory_filing'] as const;
export const RESEARCH_IMPLICATION_PRIORITY_ORDER = ['high', 'medium', 'low'] as const;

export type ResearchConfidence = (typeof RESEARCH_CONFIDENCE_ORDER)[number];
export type ResearchEvidenceType = (typeof RESEARCH_EVIDENCE_TYPE_ORDER)[number];
export type ResearchSourceLabel = (typeof RESEARCH_SOURCE_LABEL_ORDER)[number];
export type ResearchPriority = (typeof RESEARCH_IMPLICATION_PRIORITY_ORDER)[number];

export type ResearchTriggerReason =
  | 'blocked_validation_status'
  | 'needs_clarification_validation_status'
  | 'high_severity_risk_signal'
  | 'unresolved_high_priority_question_signal'
  | 'no_trigger_signal';

export interface ResearchTriggerDecision {
  readonly decision: 'allowed' | 'skipped';
  readonly reasons: readonly ResearchTriggerReason[];
}

export interface ResearchFindingSource {
  readonly label: ResearchSourceLabel;
  readonly reference: string;
  readonly capturedAt: string;
}

export interface ResearchFinding {
  readonly id: string;
  readonly dimension: PrdDimension;
  readonly theme: string;
  readonly claim: string;
  readonly confidence: ResearchConfidence;
  readonly evidenceType: ResearchEvidenceType;
  readonly source: ResearchFindingSource;
}

export interface ResearchImplication {
  readonly id: string;
  readonly findingId: string;
  readonly dimension: PrdDimension;
  readonly priority: ResearchPriority;
  readonly statement: string;
}

export interface ResearchQuestion {
  readonly id: string;
  readonly findingId: string;
  readonly dimension: PrdDimension;
  readonly priority: ResearchPriority;
  readonly questionKey: string;
  readonly prompt: string;
}

export interface ResearchAnalystSourceSnapshots {
  readonly interrogationGeneratedAt: string;
  readonly structuredPrdUpdatedAt: string;
  readonly validationEvaluatedAt: string;
  readonly riskChallengeGeneratedAt: string;
}

export interface ResearchAnalystMeta {
  readonly generatedAt: string;
  readonly rulesVersion: ResearchAnalystRulesVersion;
  readonly trigger: ResearchTriggerDecision;
  readonly sourceSnapshots: ResearchAnalystSourceSnapshots;
}

export interface ResearchAnalystReport {
  readonly schemaVersion: ResearchAnalystSchemaVersion;
  readonly featureId: string;
  readonly findings: readonly ResearchFinding[];
  readonly implications: readonly ResearchImplication[];
  readonly proposedQuestions: readonly ResearchQuestion[];
  readonly meta: ResearchAnalystMeta;
}

export interface ResearchFindingIdentityInput {
  readonly dimension: PrdDimension;
  readonly theme: string;
  readonly evidenceType: ResearchEvidenceType;
  readonly sourceLabel: ResearchSourceLabel;
  readonly sourceReference: string;
  readonly claim: string;
}

export const buildResearchFindingId = (input: ResearchFindingIdentityInput): string => {
  const sourceTail = input.sourceReference.split('/').filter((chunk) => chunk.length > 0).at(-1) ?? input.sourceReference;
  return [
    input.dimension,
    toCanonicalToken(input.theme),
    input.evidenceType,
    input.sourceLabel,
    toCanonicalToken(input.claim.length > 0 ? input.claim : sourceTail),
  ].join('|');
};

export const compareResearchFindings = (left: ResearchFinding, right: ResearchFinding): number => {
  const dimensionDiff = PRD_DIMENSION_ORDER.indexOf(left.dimension) - PRD_DIMENSION_ORDER.indexOf(right.dimension);
  if (dimensionDiff !== 0) {
    return dimensionDiff;
  }

  const confidenceDiff = RESEARCH_CONFIDENCE_ORDER.indexOf(left.confidence) - RESEARCH_CONFIDENCE_ORDER.indexOf(right.confidence);
  if (confidenceDiff !== 0) {
    return confidenceDiff;
  }

  const evidenceTypeDiff =
    RESEARCH_EVIDENCE_TYPE_ORDER.indexOf(left.evidenceType) - RESEARCH_EVIDENCE_TYPE_ORDER.indexOf(right.evidenceType);
  if (evidenceTypeDiff !== 0) {
    return evidenceTypeDiff;
  }

  const sourceDiff = RESEARCH_SOURCE_LABEL_ORDER.indexOf(left.source.label) - RESEARCH_SOURCE_LABEL_ORDER.indexOf(right.source.label);
  if (sourceDiff !== 0) {
    return sourceDiff;
  }

  return left.id.localeCompare(right.id);
};

export const dedupeResearchFindings = <T extends ResearchFinding>(findings: readonly T[]): readonly T[] => {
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

const toCanonicalToken = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
