import {
  RESEARCH_CONFIDENCE_ORDER,
  RESEARCH_EVIDENCE_TYPE_ORDER,
  RESEARCH_SOURCE_LABEL_ORDER,
  buildResearchFindingId,
  compareResearchFindings,
  dedupeResearchFindings,
  type ResearchConfidence,
  type ResearchFinding,
  type ResearchImplication,
  type ResearchPriority,
  type ResearchQuestion,
} from '../domain/research-analyst.js';
import { err, ok, type ResearchAnalystValidationError, type Result } from '../domain/result.js';
import type { InterrogationReport } from '../domain/interrogation.js';
import type { RiskChallengeReport } from '../domain/risk-challenge.js';
import type { PrdValidationReport } from '../domain/structured-prd.js';
import type { ResearchEvidenceCandidate, ResearchIntent } from '../ports/research-port.js';

export interface ResearchAnalystNormalizedOutput {
  readonly findings: readonly ResearchFinding[];
  readonly implications: readonly ResearchImplication[];
  readonly proposedQuestions: readonly ResearchQuestion[];
}

export interface ResearchAnalystService {
  buildIntent(input: {
    readonly featureId: string;
    readonly at: string;
    readonly validationReport: PrdValidationReport;
    readonly riskReport: RiskChallengeReport;
    readonly interrogation: InterrogationReport;
  }): ResearchIntent;
  normalizeFindings(
    candidates: readonly ResearchEvidenceCandidate[],
  ): Result<ResearchAnalystNormalizedOutput, ResearchAnalystValidationError>;
}

export const createResearchAnalystService = (): ResearchAnalystService => ({
  buildIntent(input) {
    const dimensions = new Set(input.validationReport.dimensionScores.map((score) => score.dimension));
    for (const contradiction of input.riskReport.contradictions) {
      dimensions.add(contradiction.dimension);
    }
    for (const assumption of input.riskReport.riskyAssumptions) {
      dimensions.add(assumption.dimension);
    }
    for (const question of input.interrogation.questions) {
      if (input.interrogation.openQuestionKeys.includes(question.key)) {
        dimensions.add(question.dimension);
      }
    }

    const signals: ResearchIntent['signals'] = [
      ...input.validationReport.blockers.map((blocker) => ({
        kind: 'validation' as const,
        key: `${blocker.dimension}|${blocker.reason}`,
        summary: blocker.message,
      })),
      ...input.riskReport.contradictions.map((finding) => ({
        kind: 'risk' as const,
        key: finding.id,
        summary: finding.rationale,
      })),
      ...input.interrogation.questions
        .filter((question) => input.interrogation.openQuestionKeys.includes(question.key))
        .map((question) => ({
          kind: 'question' as const,
          key: question.key,
          summary: question.prompt,
        })),
    ];

    const queries = signals.map((signal) => signal.summary);

    return {
      featureId: input.featureId,
      generatedAt: input.at,
      dimensions: [...dimensions],
      signals,
      queries,
    };
  },

  normalizeFindings(candidates) {
    const issues: string[] = [];
    const normalized: ResearchFinding[] = [];

    for (const candidate of candidates) {
      if (!isResearchConfidence(candidate.confidence)) {
        issues.push(`Unsupported confidence value: ${candidate.confidence}`);
        continue;
      }
      if (!isResearchEvidenceType(candidate.evidenceType)) {
        issues.push(`Unsupported evidenceType value: ${candidate.evidenceType}`);
        continue;
      }
      if (!isResearchSourceLabel(candidate.source.label)) {
        issues.push(`Unsupported source label value: ${candidate.source.label}`);
        continue;
      }

      const id = buildResearchFindingId({
        dimension: candidate.dimension,
        theme: candidate.theme,
        evidenceType: candidate.evidenceType,
        sourceLabel: candidate.source.label,
        sourceReference: candidate.source.reference,
        claim: candidate.claim,
      });

      normalized.push({
        id,
        dimension: candidate.dimension,
        theme: toCanonicalText(candidate.theme),
        claim: candidate.claim.trim(),
        confidence: candidate.confidence,
        evidenceType: candidate.evidenceType,
        source: {
          label: candidate.source.label,
          reference: candidate.source.reference.trim(),
          capturedAt: candidate.source.capturedAt,
        },
      });
    }

    if (issues.length > 0) {
      return err({
        kind: 'research_analyst_validation_error',
        issues,
      });
    }

    const findings = dedupeResearchFindings(normalized.slice().sort(compareResearchFindings));
    const implications = findings.map(toImplication).sort(compareByPriorityThenId);
    const proposedQuestions = findings.map(toQuestion).sort(compareByPriorityThenId);

    return ok({
      findings,
      implications,
      proposedQuestions,
    });
  },
});

const compareByPriorityThenId = <T extends { readonly priority: ResearchPriority; readonly id: string }>(
  left: T,
  right: T,
): number => {
  const leftRank = priorityRank(left.priority);
  const rightRank = priorityRank(right.priority);
  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }

  return left.id.localeCompare(right.id);
};

const toImplication = (finding: ResearchFinding): ResearchImplication => ({
  id: `implication|${finding.id}`,
  findingId: finding.id,
  dimension: finding.dimension,
  priority: mapConfidenceToPriority(finding.confidence),
  statement: `Evidence for ${finding.theme} indicates: ${finding.claim}`,
});

const toQuestion = (finding: ResearchFinding): ResearchQuestion => ({
  id: `question|${finding.id}`,
  findingId: finding.id,
  dimension: finding.dimension,
  priority: mapConfidenceToPriority(finding.confidence),
  questionKey: `${finding.dimension}|clarify ${finding.theme}|validated evidence for ${finding.theme}`,
  prompt: `What additional evidence validates ${finding.theme}?`,
});

const mapConfidenceToPriority = (confidence: ResearchConfidence): ResearchPriority => {
  if (confidence === 'high') {
    return 'high';
  }
  if (confidence === 'medium') {
    return 'medium';
  }
  return 'low';
};

const priorityRank = (priority: ResearchPriority): number => {
  if (priority === 'high') {
    return 0;
  }
  if (priority === 'medium') {
    return 1;
  }
  return 2;
};

const isResearchConfidence = (value: string): value is ResearchConfidence =>
  RESEARCH_CONFIDENCE_ORDER.includes(value as ResearchConfidence);

const isResearchEvidenceType = (value: string): value is ResearchFinding['evidenceType'] =>
  RESEARCH_EVIDENCE_TYPE_ORDER.includes(value as ResearchFinding['evidenceType']);

const isResearchSourceLabel = (value: string): value is ResearchFinding['source']['label'] =>
  RESEARCH_SOURCE_LABEL_ORDER.includes(value as ResearchFinding['source']['label']);

const toCanonicalText = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, '-');
