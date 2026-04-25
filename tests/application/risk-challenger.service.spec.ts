import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createDeterministicRiskChallengerService } from '../../src/core/application/risk-challenger.service.js';
import type {
  RiskChallengeBlockerProposal,
  RiskChallengeQuestionProposal,
  RiskContradiction,
  RiskyAssumptionFinding,
} from '../../src/core/domain/risk-challenge.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';

const baseInterrogation: InterrogationReport = {
  schemaVersion: 1,
  featureId: 'feature:alpha:onboarding',
  generatedAt: '2026-04-24T17:50:00.000Z',
  coverage: [
    { dimension: 'constraints', status: 'covered', reason: 'Budget guardrails are defined.' },
    { dimension: 'risks', status: 'covered', reason: 'Risk register exists.' },
  ],
  assumptions: [
    {
      key: 'assumption|ops-capacity',
      statement: 'Ops team has enough capacity for a migration wave.',
      reason: 'Critical rollout depends on staffing assumptions.',
      verificationNeed: 'Show staffing evidence for migration period.',
      relatedQuestionKeys: ['risks|validate ops capacity|documented staffing evidence for migration'],
    },
    {
      key: 'assumption|known-safe',
      statement: 'Persona assumptions are already validated.',
      reason: 'Historical experiments exist.',
      verificationNeed: 'none',
      relatedQuestionKeys: ['persona|confirm persona signal|interview summary with confidence score'],
    },
  ],
  questions: [
    {
      key: 'risks|validate ops capacity|documented staffing evidence for migration',
      dimension: 'risks',
      prompt: 'What evidence proves migration staffing capacity?',
      rationale: 'Ops capacity assumption is unresolved.',
      expectedEvidence: 'Staffing evidence',
      priority: 90,
    },
    {
      key: 'persona|confirm persona signal|interview summary with confidence score',
      dimension: 'persona',
      prompt: 'What evidence validates the core persona signal?',
      rationale: 'Persona confidence should be verified.',
      expectedEvidence: 'Interview summary',
      priority: 80,
    },
  ],
  openQuestionKeys: ['risks|validate ops capacity|documented staffing evidence for migration'],
  resolvedQuestionKeys: ['persona|confirm persona signal|interview summary with confidence score'],
  source: {
    summary: 'Improve deterministic onboarding quality.',
    constraints: ['Migration must finish in Q3.'],
    assumptions: ['Ops has capacity.'],
  },
};

const baseStructuredPrd: StructuredPrd = {
  schemaVersion: 1,
  featureId: baseInterrogation.featureId,
  prd: {
    problem: 'Activation drops at migration step.',
    goals: ['Increase completion by 20%'],
    personas: ['Operations manager'],
    scope: ['Migration wizard'],
    constraints: ['Budget freeze for infra expansion'],
    acceptance: ['Migration under 10 minutes'],
    dependencies: ['Identity provider'],
    risks: ['Ops bandwidth mismatch'],
    rollout: ['10% canary'],
  },
  context: {
    sourceSummary: 'Improve deterministic onboarding quality.',
    sourceConstraints: ['Migration must finish in Q3.'],
    sourceAssumptions: ['Ops has capacity.'],
    coverage: baseInterrogation.coverage,
  },
  openQuestions: [baseInterrogation.questions[0]!],
  changelog: [{ at: '2026-04-24T17:55:00.000Z', kind: 'merged', summary: 'Merged interrogation report.' }],
  meta: {
    updatedAt: '2026-04-24T17:55:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
    protectedPaths: ['prd.constraints'],
    protectionEvents: [{ path: 'prd.constraints', keptExisting: true }],
  },
};

const baseValidation: PrdValidationReport = {
  schemaVersion: 1,
  featureId: baseInterrogation.featureId,
  dimensionScores: [
    {
      dimension: 'constraints',
      score: 0,
      reasons: ['Constraints evidence is missing.'],
    },
    {
      dimension: 'risks',
      score: 100,
      reasons: ['Risk evidence appears covered.'],
    },
  ],
  readinessScore: 50,
  blockers: [
    {
      dimension: 'constraints',
      reason: 'missing_dimension',
      message: 'constraints is missing required evidence.',
    },
  ],
  recommendedStatus: 'blocked',
  meta: {
    evaluatedAt: '2026-04-24T17:58:00.000Z',
    scoringVersion: 1,
    sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
    sourceStructuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
  },
};

test('challenger detects deterministic contradictions from cross-artifact drift', () => {
  const service = createDeterministicRiskChallengerService();

  const first = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: baseInterrogation,
    structuredPrd: baseStructuredPrd,
    validationReport: baseValidation,
    at: '2026-04-24T18:00:00.000Z',
  });
  const second = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: baseInterrogation,
    structuredPrd: baseStructuredPrd,
    validationReport: baseValidation,
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.deepEqual(first.contradictions, second.contradictions);
  assert.equal(first.contradictions.length, 1);
  assert.equal(first.contradictions[0]?.dimension, 'constraints');
  assert.equal(first.contradictions[0]?.ruleKey, 'coverage-blocker-conflict');
});

test('challenger returns empty contradictions when artifacts are semantically aligned', () => {
  const service = createDeterministicRiskChallengerService();

  const report = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: baseInterrogation,
    structuredPrd: {
      ...baseStructuredPrd,
      meta: {
        ...baseStructuredPrd.meta,
        protectedPaths: [],
        protectionEvents: [],
      },
    },
    validationReport: {
      ...baseValidation,
      blockers: [],
      recommendedStatus: 'needs_clarification',
    },
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.deepEqual(report.contradictions, []);
});

test('challenger risky-assumption rule flags unresolved high-risk and suppresses verified assumptions', () => {
  const service = createDeterministicRiskChallengerService();

  const report = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: baseInterrogation,
    structuredPrd: baseStructuredPrd,
    validationReport: baseValidation,
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.equal(report.riskyAssumptions.length, 1);
  assert.equal(report.riskyAssumptions[0]?.assumptionKey, 'assumption|ops-capacity');
  assert.equal(report.riskyAssumptions[0]?.severity, 'high');
  assert.equal(
    report.riskyAssumptions.some((finding: RiskyAssumptionFinding) => finding.assumptionKey === 'assumption|known-safe'),
    false,
  );
});

test('challenger derives additive proposals and links them to source finding identities', () => {
  const service = createDeterministicRiskChallengerService();

  const report = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: baseInterrogation,
    structuredPrd: baseStructuredPrd,
    validationReport: {
      ...baseValidation,
      blockers: [],
      recommendedStatus: 'ready',
    },
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.equal(report.proposedBlockers.length, 1);
  assert.equal(report.proposedBlockers[0]?.sourceFindingId, report.contradictions[0]?.id);
  assert.equal(report.proposedQuestions.length, 0);
});

test('challenger dedupes semantically equivalent findings and keeps stable deterministic ordering', () => {
  const service = createDeterministicRiskChallengerService();

  const report = service.evaluate({
    featureId: baseInterrogation.featureId,
    interrogation: {
      ...baseInterrogation,
      coverage: [
        ...baseInterrogation.coverage,
        { dimension: 'constraints', status: 'covered', reason: 'Repeated evidence from another parser pass.' },
      ],
    },
    structuredPrd: baseStructuredPrd,
    validationReport: {
      ...baseValidation,
      blockers: [
        ...baseValidation.blockers,
        {
          dimension: 'constraints',
          reason: 'weak_dimension',
          message: 'constraints has weak evidence and needs clarification.',
        },
      ],
    },
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.equal(report.contradictions.length, 1);
  assert.equal(report.proposedBlockers.length, 0);
  assert.deepEqual(
    report.contradictions.map((finding: RiskContradiction) => finding.id),
    ['contradiction|constraints|coverage-blocker-conflict|constraints'],
  );
});

test('challenger keeps stable ordering across repeated runs for proposed blockers and questions', () => {
  const service = createDeterministicRiskChallengerService();

  const input = {
    featureId: baseInterrogation.featureId,
    interrogation: {
      ...baseInterrogation,
      assumptions: [
        {
          key: 'assumption|z-critical-capacity',
          statement: 'Critical capacity depends on an unverified migration plan.',
          reason: 'Capacity risk is unresolved and high impact.',
          verificationNeed: 'Capacity plan evidence.',
          relatedQuestionKeys: ['risks|capacity-plan|migration staffing and timeline evidence'],
        },
        {
          key: 'assumption|a-critical-revenue',
          statement: 'Critical revenue will remain stable during migration.',
          reason: 'Revenue risk is unresolved and high impact.',
          verificationNeed: 'Revenue risk evidence.',
          relatedQuestionKeys: ['risks|revenue-plan|commercial impact evidence'],
        },
      ],
      questions: [],
      openQuestionKeys: [],
      resolvedQuestionKeys: [],
    },
    structuredPrd: baseStructuredPrd,
    validationReport: {
      ...baseValidation,
      blockers: [],
      recommendedStatus: 'ready',
    },
    at: '2026-04-24T18:00:00.000Z',
  } as const;

  const first = service.evaluate(input);
  const second = service.evaluate(input);

  assert.deepEqual(first.proposedBlockers, second.proposedBlockers);
  assert.deepEqual(first.proposedQuestions, second.proposedQuestions);

  assert.deepEqual(first.proposedBlockers.map((proposal: RiskChallengeBlockerProposal) => proposal.id), [
    'blocker|contradiction|constraints|ready-with-protection-conflict|prd.constraints',
  ]);
  assert.deepEqual(first.proposedQuestions.map((proposal: RiskChallengeQuestionProposal) => proposal.id), [
    'question|risky_assumption|risks|assumption-unverified|assumption|a-critical-revenue',
    'question|risky_assumption|risks|assumption-unverified|assumption|z-critical-capacity',
  ]);
});
