import type { InterrogationReport, PrdDimension } from '../domain/interrogation.js';
import {
  RISK_CHALLENGE_RULES_VERSION,
  RISK_CHALLENGE_SCHEMA_VERSION,
  buildRiskChallengeFindingId,
  compareRiskFindings,
  compareRiskSeverity,
  dedupeRiskFindings,
  type RiskChallengeBlockerProposal,
  type RiskChallengeQuestionProposal,
  type RiskChallengeReport,
  type RiskSeverity,
  type RiskyAssumptionFinding,
  type RiskContradiction,
} from '../domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../domain/structured-prd.js';

export interface RiskChallengerInput {
  readonly featureId: string;
  readonly interrogation: InterrogationReport;
  readonly structuredPrd: StructuredPrd;
  readonly validationReport: PrdValidationReport;
  readonly at: string;
}

export interface RiskChallengerService {
  evaluate(input: RiskChallengerInput): RiskChallengeReport;
}

export const createDeterministicRiskChallengerService = (): RiskChallengerService => ({
  evaluate(input) {
    const contradictions = evaluateContradictions(input);
    const riskyAssumptions = evaluateRiskyAssumptions(input);
    const proposedBlockers = deriveBlockerProposals(input.validationReport, contradictions);
    const proposedQuestions = deriveQuestionProposals(input.interrogation, riskyAssumptions);

    return {
      schemaVersion: RISK_CHALLENGE_SCHEMA_VERSION,
      featureId: input.featureId,
      contradictions,
      riskyAssumptions,
      proposedBlockers,
      proposedQuestions,
      meta: {
        generatedAt: input.at,
        rulesVersion: RISK_CHALLENGE_RULES_VERSION,
        sourceInterrogationGeneratedAt: input.interrogation.generatedAt,
        sourceStructuredPrdUpdatedAt: input.structuredPrd.meta.updatedAt,
        sourceValidationEvaluatedAt: input.validationReport.meta.evaluatedAt,
      },
    };
  },
});

const evaluateContradictions = (input: RiskChallengerInput): readonly RiskContradiction[] => {
  const findings: RiskContradiction[] = [];

  for (const coverage of input.interrogation.coverage) {
    if (coverage.status === 'missing') {
      continue;
    }

    const hasConflict = input.validationReport.blockers.some(
      (blocker) => blocker.dimension === coverage.dimension && blocker.reason !== 'open_questions',
    );
    if (!hasConflict) {
      continue;
    }

    const id = buildRiskChallengeFindingId({
      kind: 'contradiction',
      dimension: coverage.dimension,
      ruleKey: 'coverage-blocker-conflict',
      subjectKey: coverage.dimension,
    });

    findings.push({
      id,
      kind: 'contradiction',
      dimension: coverage.dimension,
      ruleKey: 'coverage-blocker-conflict',
      subjectKey: coverage.dimension,
      severity: coverage.status === 'covered' ? 'high' : 'medium',
      rationale: `Coverage marks ${coverage.dimension} as ${coverage.status} while validation still reports blocker evidence.`,
    });
  }

  if (input.structuredPrd.meta.protectionEvents.length > 0 && input.validationReport.recommendedStatus === 'ready') {
    const protectedPath = input.structuredPrd.meta.protectionEvents[0]!.path;
    const id = buildRiskChallengeFindingId({
      kind: 'contradiction',
      dimension: mapPathToDimension(protectedPath),
      ruleKey: 'ready-with-protection-conflict',
      subjectKey: protectedPath,
    });

    findings.push({
      id,
      kind: 'contradiction',
      dimension: mapPathToDimension(protectedPath),
      ruleKey: 'ready-with-protection-conflict',
      subjectKey: protectedPath,
      severity: 'high',
      rationale: `Validation status is ready while protected path ${protectedPath} still records conflict evidence.`,
    });
  }

  const sorted = findings.slice().sort(compareRiskFindings);
  return dedupeRiskFindings(sorted);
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

const evaluateRiskyAssumptions = (input: RiskChallengerInput): readonly RiskyAssumptionFinding[] => {
  const findings: RiskyAssumptionFinding[] = [];

  for (const assumption of input.interrogation.assumptions) {
    if (!isHighRiskAssumption(assumption.statement, assumption.reason)) {
      continue;
    }

    const isVerified = assumption.relatedQuestionKeys.every((questionKey) =>
      input.interrogation.resolvedQuestionKeys.includes(questionKey),
    );
    if (isVerified) {
      continue;
    }

    const dimension = findAssumptionDimension(input.interrogation, assumption.relatedQuestionKeys);
    const id = buildRiskChallengeFindingId({
      kind: 'risky_assumption',
      dimension,
      ruleKey: 'assumption-unverified',
      subjectKey: assumption.key,
    });

    findings.push({
      id,
      kind: 'risky_assumption',
      dimension,
      ruleKey: 'assumption-unverified',
      subjectKey: assumption.key,
      severity: dimension === 'risks' || dimension === 'constraints' ? 'high' : 'medium',
      rationale: `Assumption ${assumption.key} is high impact and remains unresolved in current artifacts.`,
      assumptionKey: assumption.key,
    });
  }

  const sorted = findings.slice().sort(compareRiskFindings);
  return dedupeRiskFindings(sorted);
};

const deriveBlockerProposals = (
  validationReport: PrdValidationReport,
  contradictions: readonly RiskContradiction[],
): readonly RiskChallengeBlockerProposal[] => {
  const proposals: RiskChallengeBlockerProposal[] = [];

  for (const contradiction of contradictions) {
    const alreadyRepresented = validationReport.blockers.some((blocker) => blocker.dimension === contradiction.dimension);
    if (alreadyRepresented) {
      continue;
    }

    proposals.push({
      id: `blocker|${contradiction.id}`,
      sourceFindingId: contradiction.id,
      dimension: contradiction.dimension,
      severity: contradiction.severity,
      reason: 'coverage_drift',
      message: contradiction.rationale,
    });
  }

  return sortAndDedupeBlockerProposals(proposals);
};

const deriveQuestionProposals = (
  interrogation: InterrogationReport,
  riskyAssumptions: readonly RiskyAssumptionFinding[],
): readonly RiskChallengeQuestionProposal[] => {
  const proposals: RiskChallengeQuestionProposal[] = [];

  for (const finding of riskyAssumptions) {
    const existingQuestion = interrogation.questions.find((question) =>
      question.key.includes(finding.assumptionKey.replace('assumption|', '').replace(/-/g, ' ')),
    );

    const questionKey = existingQuestion?.key ?? `${finding.dimension}|verify ${finding.assumptionKey}|evidence`;
    const alreadyRepresented =
      interrogation.openQuestionKeys.includes(questionKey) || interrogation.resolvedQuestionKeys.includes(questionKey);
    if (alreadyRepresented) {
      continue;
    }

    proposals.push({
      id: `question|${finding.id}`,
      sourceFindingId: finding.id,
      dimension: finding.dimension,
      severity: finding.severity,
      questionKey,
      prompt: `What evidence validates ${finding.assumptionKey.replace('assumption|', '').replace(/-/g, ' ')}?`,
    });
  }

  return sortAndDedupeQuestionProposals(proposals);
};

const sortAndDedupeBlockerProposals = (
  proposals: readonly RiskChallengeBlockerProposal[],
): readonly RiskChallengeBlockerProposal[] => {
  const sorted = proposals.slice().sort((left, right) => {
    const severityDiff = compareRiskSeverity(left.severity, right.severity);
    if (severityDiff !== 0) {
      return severityDiff;
    }

    const dimensionDiff = left.dimension.localeCompare(right.dimension);
    if (dimensionDiff !== 0) {
      return dimensionDiff;
    }

    return left.id.localeCompare(right.id);
  });

  const known = new Set<string>();
  const deduped: RiskChallengeBlockerProposal[] = [];
  for (const proposal of sorted) {
    if (known.has(proposal.id)) {
      continue;
    }
    known.add(proposal.id);
    deduped.push(proposal);
  }
  return deduped;
};

const sortAndDedupeQuestionProposals = (
  proposals: readonly RiskChallengeQuestionProposal[],
): readonly RiskChallengeQuestionProposal[] => {
  const sorted = proposals.slice().sort((left, right) => {
    const severityDiff = compareRiskSeverity(left.severity, right.severity);
    if (severityDiff !== 0) {
      return severityDiff;
    }

    const dimensionDiff = left.dimension.localeCompare(right.dimension);
    if (dimensionDiff !== 0) {
      return dimensionDiff;
    }

    return left.id.localeCompare(right.id);
  });

  const known = new Set<string>();
  const deduped: RiskChallengeQuestionProposal[] = [];
  for (const proposal of sorted) {
    if (known.has(proposal.id)) {
      continue;
    }
    known.add(proposal.id);
    deduped.push(proposal);
  }
  return deduped;
};

const isHighRiskAssumption = (statement: string, reason: string): boolean => {
  const normalized = `${statement} ${reason}`.toLowerCase();
  return (
    normalized.includes('risk') ||
    normalized.includes('critical') ||
    normalized.includes('security') ||
    normalized.includes('compliance') ||
    normalized.includes('revenue') ||
    normalized.includes('capacity')
  );
};

const findAssumptionDimension = (interrogation: InterrogationReport, relatedQuestionKeys: readonly string[]): PrdDimension => {
  for (const questionKey of relatedQuestionKeys) {
    const question = interrogation.questions.find((item) => item.key === questionKey);
    if (question) {
      return question.dimension;
    }
  }

  return 'risks';
};
