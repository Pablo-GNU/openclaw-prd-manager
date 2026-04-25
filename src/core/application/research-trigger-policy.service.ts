import type { InterrogationReport } from '../domain/interrogation.js';
import type { ResearchTriggerDecision, ResearchTriggerReason } from '../domain/research-analyst.js';
import type { RiskChallengeReport } from '../domain/risk-challenge.js';
import type { PrdValidationReport } from '../domain/structured-prd.js';

export interface ResearchTriggerPolicyInput {
  readonly validationReport: PrdValidationReport;
  readonly riskReport: RiskChallengeReport;
  readonly interrogation: InterrogationReport;
}

export interface ResearchTriggerPolicy {
  evaluate(input: ResearchTriggerPolicyInput): ResearchTriggerDecision;
}

const HIGH_PRIORITY_THRESHOLD = 80;

export const createDeterministicResearchTriggerPolicy = (): ResearchTriggerPolicy => ({
  evaluate(input) {
    const reasons: ResearchTriggerReason[] = [];

    if (input.validationReport.recommendedStatus === 'blocked') {
      reasons.push('blocked_validation_status');
    }
    if (input.validationReport.recommendedStatus === 'needs_clarification') {
      reasons.push('needs_clarification_validation_status');
    }

    const hasHighSeverityRisk =
      input.riskReport.contradictions.some((finding) => finding.severity === 'critical' || finding.severity === 'high') ||
      input.riskReport.riskyAssumptions.some((finding) => finding.severity === 'critical' || finding.severity === 'high');
    if (hasHighSeverityRisk) {
      reasons.push('high_severity_risk_signal');
    }

    const unresolvedHighPriorityQuestion = input.interrogation.questions.some(
      (question) => question.priority >= HIGH_PRIORITY_THRESHOLD && input.interrogation.openQuestionKeys.includes(question.key),
    );
    if (unresolvedHighPriorityQuestion) {
      reasons.push('unresolved_high_priority_question_signal');
    }

    if (reasons.length === 0) {
      return {
        decision: 'skipped',
        reasons: ['no_trigger_signal'],
      };
    }

    return {
      decision: 'allowed',
      reasons,
    };
  },
});
