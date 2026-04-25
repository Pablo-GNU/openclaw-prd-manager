import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createPrdValidatorService } from '../../src/core/application/prd-validator.service.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { PrdDimensionScore, StructuredPrd } from '../../src/core/domain/structured-prd.js';

const structured: StructuredPrd = {
  schemaVersion: 1,
  featureId: 'feature:alpha:onboarding',
  prd: {
    problem: 'Activation is low for first-time users.',
    goals: ['Raise day-1 activation by 20%.'],
    personas: [],
    scope: ['Guided setup wizard'],
    constraints: ['Q3 deadline'],
    acceptance: [],
    dependencies: ['Identity provider API'],
    risks: [],
    rollout: ['10% canary'],
  },
  context: {
    sourceSummary: 'Improve onboarding activation.',
    sourceConstraints: ['Q3 deadline'],
    sourceAssumptions: ['Users accept prompts'],
    coverage: [
      { dimension: 'goal', status: 'covered', reason: 'Goal is explicit.' },
      { dimension: 'persona', status: 'missing', reason: 'Persona is missing.' },
      { dimension: 'scope', status: 'covered', reason: 'Scope has evidence.' },
      { dimension: 'constraints', status: 'covered', reason: 'Constraints are explicit.' },
      { dimension: 'acceptance', status: 'weak', reason: 'Acceptance criteria are weak.' },
      { dimension: 'dependencies', status: 'covered', reason: 'Dependency map exists.' },
      { dimension: 'risks', status: 'missing', reason: 'Risk register is missing.' },
      { dimension: 'rollout', status: 'covered', reason: 'Rollout has phased plan.' },
    ],
  },
  openQuestions: [
    {
      key: 'acceptance|clarify acceptance details|acceptance criteria mapped to outcomes',
      dimension: 'acceptance',
      prompt: 'Which acceptance criteria are mandatory?',
      rationale: 'Acceptance is weak.',
      expectedEvidence: 'Acceptance criteria mapped to outcomes',
      priority: 94,
    },
  ],
  changelog: [
    {
      at: '2026-01-10T12:30:00.000Z',
      kind: 'merged',
      summary: 'Merged interrogation output.',
    },
  ],
  meta: {
    updatedAt: '2026-01-10T12:30:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
    protectedPaths: ['prd.problem'],
    protectionEvents: [],
  },
};

const interrogation: InterrogationReport = {
  schemaVersion: 1,
  featureId: structured.featureId,
  generatedAt: '2026-01-10T12:00:00.000Z',
  coverage: structured.context.coverage,
  assumptions: [],
  questions: structured.openQuestions,
  openQuestionKeys: structured.openQuestions.map((question) => question.key),
  resolvedQuestionKeys: [],
  source: {
    summary: structured.context.sourceSummary,
    constraints: structured.context.sourceConstraints,
    assumptions: structured.context.sourceAssumptions,
  },
};

test('validator computes deterministic dimension scores, weighted readiness, and stable ordering', () => {
  const validator = createPrdValidatorService();
  const first = validator.evaluate({
    structuredPrd: structured,
    interrogationReport: interrogation,
    at: '2026-01-10T12:45:00.000Z',
  });
  const second = validator.evaluate({
    structuredPrd: structured,
    interrogationReport: interrogation,
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.deepEqual(first, second);
  assert.deepEqual(
    first.dimensionScores.map((score: PrdDimensionScore) => score.dimension),
    ['goal', 'persona', 'scope', 'constraints', 'acceptance', 'dependencies', 'risks', 'rollout'],
  );
  assert.equal(first.readinessScore, 69);
});

test('validator maps missing/weak/open-question evidence into blockers deterministically', () => {
  const validator = createPrdValidatorService();
  const report = validator.evaluate({
    structuredPrd: structured,
    interrogationReport: interrogation,
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.equal(report.blockers.length, 4);
  assert.equal(report.blockers[0]?.dimension, 'persona');
  assert.equal(report.blockers[0]?.reason, 'missing_dimension');
  assert.equal(report.blockers[1]?.dimension, 'acceptance');
  assert.equal(report.blockers[1]?.reason, 'open_questions');
  assert.equal(report.blockers[2]?.dimension, 'acceptance');
  assert.equal(report.blockers[2]?.reason, 'weak_dimension');
  assert.equal(report.blockers[3]?.dimension, 'risks');
  assert.equal(report.blockers[3]?.reason, 'missing_dimension');
});

test('validator recommendation status is deterministic and recommendation-only', () => {
  const validator = createPrdValidatorService();
  const blocked = validator.evaluate({
    structuredPrd: structured,
    interrogationReport: interrogation,
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.equal(blocked.recommendedStatus, 'blocked');

  const ready = validator.evaluate({
    structuredPrd: {
      ...structured,
      context: {
        ...structured.context,
        coverage: structured.context.coverage.map((item) => ({ ...item, status: 'covered' as const })),
      },
      openQuestions: [],
    },
    interrogationReport: {
      ...interrogation,
      coverage: interrogation.coverage.map((item) => ({ ...item, status: 'covered' as const })),
      openQuestionKeys: [],
      questions: [],
    },
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.equal(ready.recommendedStatus, 'ready');
  assert.equal(ready.blockers.length, 0);
});
