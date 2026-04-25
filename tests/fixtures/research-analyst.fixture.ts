import { ok, type ResearchProviderError, type Result } from '../../src/core/domain/result.js';
import type { FeatureMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import type { ResearchEvidenceCandidate, ResearchIntent, ResearchPort } from '../../src/core/ports/research-port.js';

type TriggerDecision = ResearchAnalystReport['meta']['trigger']['decision'];
type TriggerReason = ResearchAnalystReport['meta']['trigger']['reasons'][number];

export interface ResearchAnalystReportFixtureOptions {
  readonly featureId?: string;
  readonly generatedAt?: string;
  readonly triggerDecision?: TriggerDecision;
  readonly triggerReasons?: readonly TriggerReason[];
}

export interface ResearchArtifactsFixtureBundle {
  readonly feature: FeatureMeta;
  readonly interrogation: InterrogationReport;
  readonly structuredPrd: StructuredPrd;
  readonly validation: PrdValidationReport;
  readonly risk: RiskChallengeReport;
}

export interface ResearchArtifactsFixtureBundleOptions {
  readonly featureId?: string;
  readonly includeOpenQuestionSignal?: boolean;
  readonly includeHighRiskSignal?: boolean;
  readonly recommendedStatus?: PrdValidationReport['recommendedStatus'];
}

export function createResearchAnalystReportFixture(
  options: ResearchAnalystReportFixtureOptions = {},
): ResearchAnalystReport {
  const featureId = options.featureId ?? 'feature:alpha:onboarding';
  const generatedAt = options.generatedAt ?? '2026-04-24T18:10:00.000Z';
  const triggerDecision = options.triggerDecision ?? 'allowed';
  const triggerReasons = options.triggerReasons ?? ['high_severity_risk_signal'];

  const findingId = 'constraints|compliance-gap|regulatory_note|regulatory_filing|audit-trail-required';

  return {
    schemaVersion: 1,
    featureId,
    findings: [
      {
        id: findingId,
        dimension: 'constraints',
        theme: 'compliance-gap',
        claim: 'Audit trail required by regulatory filing.',
        confidence: 'high',
        evidenceType: 'regulatory_note',
        source: {
          label: 'regulatory_filing',
          reference: 'https://regulator.example/audit-rule',
          capturedAt: '2026-04-24T18:02:00.000Z',
        },
      },
    ],
    implications: [
      {
        id: `implication|${findingId}`,
        findingId,
        dimension: 'constraints',
        priority: 'high',
        statement: 'Compliance confidence is limited without explicit audit controls.',
      },
    ],
    proposedQuestions: [
      {
        id: `question|${findingId}`,
        findingId,
        dimension: 'constraints',
        priority: 'high',
        questionKey: 'constraints|verify audit control|signed control evidence for regulator rule',
        prompt: 'What signed audit-control evidence satisfies the regulator requirement?',
      },
    ],
    meta: {
      generatedAt,
      rulesVersion: 1,
      trigger: {
        decision: triggerDecision,
        reasons: [...triggerReasons],
      },
      sourceSnapshots: {
        interrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
        structuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
        validationEvaluatedAt: '2026-04-24T17:58:00.000Z',
        riskChallengeGeneratedAt: '2026-04-24T18:00:00.000Z',
      },
    },
  };
}

export function createResearchArtifactsFixtureBundle(
  options: ResearchArtifactsFixtureBundleOptions = {},
): ResearchArtifactsFixtureBundle {
  const featureId = options.featureId ?? 'feature:alpha:onboarding';
  const includeOpenQuestionSignal = options.includeOpenQuestionSignal ?? true;
  const includeHighRiskSignal = options.includeHighRiskSignal ?? false;

  const feature: FeatureMeta = {
    featureId,
    projectId: 'project:alpha',
    slug: 'onboarding',
    title: 'Onboarding',
    createdAt: '2026-04-24T17:00:00.000Z',
    updatedAt: '2026-04-24T17:00:00.000Z',
  };

  const openQuestionKey = 'risks|clarify vendor SLA|signed SLA appendix';

  const interrogation: InterrogationReport = {
    schemaVersion: 1,
    featureId,
    generatedAt: '2026-04-24T17:50:00.000Z',
    coverage: [],
    assumptions: [],
    questions: includeOpenQuestionSignal
      ? [
          {
            key: openQuestionKey,
            dimension: 'risks',
            prompt: 'Which signed SLA covers migration support?',
            rationale: 'SLA confidence is currently weak.',
            expectedEvidence: 'Signed SLA appendix',
            priority: 95,
          },
        ]
      : [],
    openQuestionKeys: includeOpenQuestionSignal ? [openQuestionKey] : [],
    resolvedQuestionKeys: [],
    source: { summary: 'summary', constraints: [], assumptions: [] },
  };

  const structuredPrd: StructuredPrd = {
    schemaVersion: 1,
    featureId,
    prd: {
      problem: 'problem',
      goals: [],
      personas: [],
      scope: [],
      constraints: [],
      acceptance: [],
      dependencies: [],
      risks: [],
      rollout: [],
    },
    context: { sourceSummary: 'summary', sourceConstraints: [], sourceAssumptions: [], coverage: [] },
    openQuestions: [],
    changelog: [],
    meta: {
      updatedAt: '2026-04-24T17:55:00.000Z',
      mergeVersion: 1,
      sourceInterrogationGeneratedAt: interrogation.generatedAt,
      protectedPaths: [],
      protectionEvents: [],
    },
  };

  const validation: PrdValidationReport = {
    schemaVersion: 1,
    featureId,
    dimensionScores: [],
    readinessScore: 100,
    blockers: [],
    recommendedStatus: options.recommendedStatus ?? 'ready',
    meta: {
      evaluatedAt: '2026-04-24T17:58:00.000Z',
      scoringVersion: 1,
      sourceInterrogationGeneratedAt: interrogation.generatedAt,
      sourceStructuredPrdUpdatedAt: structuredPrd.meta.updatedAt,
    },
  };

  const risk: RiskChallengeReport = {
    schemaVersion: 1,
    featureId,
    contradictions: includeHighRiskSignal
      ? [
          {
            id: 'contradiction|constraints|coverage-blocker-conflict|constraints',
            kind: 'contradiction',
            dimension: 'constraints',
            ruleKey: 'coverage-blocker-conflict',
            subjectKey: 'constraints',
            severity: 'high',
            rationale: 'Coverage and blockers disagree for constraints.',
          },
        ]
      : [],
    riskyAssumptions: [],
    proposedBlockers: [],
    proposedQuestions: [],
    meta: {
      generatedAt: '2026-04-24T18:00:00.000Z',
      rulesVersion: 1,
      sourceInterrogationGeneratedAt: interrogation.generatedAt,
      sourceStructuredPrdUpdatedAt: structuredPrd.meta.updatedAt,
      sourceValidationEvaluatedAt: validation.meta.evaluatedAt,
    },
  };

  return {
    feature,
    interrogation,
    structuredPrd,
    validation,
    risk,
  };
}

export class StubResearchPort implements ResearchPort {
  public calls = 0;

  public constructor(private readonly response: readonly ResearchEvidenceCandidate[] = []) {}

  public lookup(
    _intent: ResearchIntent,
  ): Promise<Result<readonly ResearchEvidenceCandidate[], ResearchProviderError>> {
    this.calls += 1;
    return Promise.resolve(ok(this.response));
  }
}
