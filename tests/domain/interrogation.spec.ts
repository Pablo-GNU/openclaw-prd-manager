import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createDeterministicInterrogatorService, createQuestionIdentity } from '../../src/core/application/interrogator.service.js';
import {
  PRD_DIMENSION_ORDER,
  type FeatureInterrogationContext,
  type PrdDimension,
} from '../../src/core/domain/interrogation.js';

const buildContext = (overrides: Partial<FeatureInterrogationContext> = {}): FeatureInterrogationContext => {
  const base: FeatureInterrogationContext & {
    readonly prior: NonNullable<FeatureInterrogationContext['prior']>;
  } = {
    projectSlug: 'alpha',
    feature: {
      featureId: 'feature:alpha:onboarding',
      projectId: 'project:alpha',
      slug: 'onboarding',
      title: 'Onboarding',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    workflow: {
      featureId: 'feature:alpha:onboarding',
      state: {
        phase: 'backlog',
        status: 'idle',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    source: {
      summary: 'Ship onboarding for new users with a phased rollout.',
      constraints: ['Deadline must stay within Q3.'],
      assumptions: ['Users will accept email-only onboarding invitations.'],
    },
    prior: {
      openQuestionKeys: [],
      resolvedQuestionKeys: [],
    },
  };

  const mergedBase: Omit<FeatureInterrogationContext, 'prior'> = {
    projectSlug: overrides.projectSlug ?? base.projectSlug,
    feature: overrides.feature ?? base.feature,
    workflow: overrides.workflow ?? base.workflow,
    source: {
      ...base.source,
      ...(overrides.source ?? {}),
    },
  };

  if (overrides.prior) {
    return {
      ...mergedBase,
      prior: {
        ...base.prior,
        ...overrides.prior,
      },
    };
  }

  return {
    ...mergedBase,
    prior: base.prior,
  };
};

test('interrogator report has deterministic shape and coverage order', () => {
  const service = createDeterministicInterrogatorService();
  const report = service.generate(buildContext(), '2026-01-10T09:00:00.000Z');

  assert.equal(report.schemaVersion, 1);
  assert.equal(report.featureId, 'feature:alpha:onboarding');
  assert.equal(report.generatedAt, '2026-01-10T09:00:00.000Z');

  assert.deepEqual(
    report.coverage.map((item) => item.dimension),
    PRD_DIMENSION_ORDER,
  );

  assert.ok(
    report.questions.length > 0,
    'report.questions must be non-empty so per-question assertions execute',
  );

  for (const question of report.questions) {
    assert.equal(typeof question.key, 'string');
    assert.equal(typeof question.prompt, 'string');
    assert.equal(typeof question.rationale, 'string');
    assert.equal(typeof question.expectedEvidence, 'string');
    assert.equal(typeof question.priority, 'number');
  }
});

test('createQuestionIdentity is stable for formatting differences and changes with semantic differences', () => {
  const a = createQuestionIdentity({
    dimension: 'scope',
    intent: 'Define MVP scope for onboarding',
    expectedEvidence: 'Scope matrix',
  });

  const b = createQuestionIdentity({
    dimension: 'scope',
    intent: '  define   mvp SCOPE for onboarding ',
    expectedEvidence: ' scope   matrix ',
  });

  const c = createQuestionIdentity({
    dimension: 'acceptance',
    intent: 'Define MVP scope for onboarding',
    expectedEvidence: 'Scope matrix',
  });

  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('interrogator service deterministically surfaces coverage gaps, assumptions, and sorted questions', () => {
  const service = createDeterministicInterrogatorService();
  const context = buildContext({
    source: {
      summary: 'Ship onboarding safely.',
      constraints: [],
      assumptions: [
        'Users will accept email-only onboarding invitations.',
        'users will accept EMAIL-only onboarding invitations',
      ],
    },
  });

  const first = service.generate(context, '2026-01-10T09:00:00.000Z');
  const second = service.generate(context, '2026-01-10T09:00:00.000Z');

  assert.deepEqual(first, second);

  const missingDimensions = first.coverage
    .filter((item) => item.status !== 'covered')
    .map((item) => item.dimension);

  assert.deepEqual(missingDimensions, [
    'persona',
    'scope',
    'constraints',
    'acceptance',
    'dependencies',
    'risks',
    'rollout',
  ] satisfies readonly PrdDimension[]);

  assert.equal(first.assumptions.length, 1);
  assert.equal(first.assumptions[0]?.statement, 'Users will accept email-only onboarding invitations.');
  assert.ok(first.questions.length > 0);
  assert.equal(first.questions[0]?.dimension, 'constraints');
});

test('interrogator ranking is deterministic when same-dimension questions tie on priority', () => {
  const service = createDeterministicInterrogatorService();

  const report = service.generate(
    buildContext({
      source: {
        summary: 'Goal is clear. Delivery boundaries need explicit definition.',
        constraints: ['Budget cap is fixed.'],
        assumptions: [],
      },
    }),
    '2026-01-10T09:00:00.000Z',
  );

  const scopeQuestions = report.questions.filter((question) => question.dimension === 'scope');
  assert.ok(scopeQuestions.length >= 2, 'fixture must create at least two tied scope questions');

  const scopeKeys = scopeQuestions.map((question) => question.key);
  const expectedScopeKeyOrder = [...scopeKeys].sort((left, right) => left.localeCompare(right));
  assert.deepEqual(scopeKeys, expectedScopeKeyOrder);
});

test('interrogator dedupes in-batch and excludes resolved prior keys while keeping distinct evidence intents', () => {
  const service = createDeterministicInterrogatorService();

  const resolvedKey = createQuestionIdentity({
    dimension: 'scope',
    intent: 'Clarify scope details',
    expectedEvidence: 'Scoped feature list with out-of-scope items',
  });

  const report = service.generate(
    buildContext({
      source: {
        summary:
          'Goal and persona are defined. Clarify scope details. Also clarify scope details with delivery boundaries.',
        constraints: ['Budget cap is fixed.'],
        assumptions: [],
      },
      prior: {
        openQuestionKeys: [],
        resolvedQuestionKeys: [resolvedKey],
      },
    }),
    '2026-01-10T09:00:00.000Z',
  );

  assert.equal(report.questions.some((question) => question.key === resolvedKey), false);
  const scopeQuestions = report.questions.filter((question) => question.dimension === 'scope');
  assert.equal(scopeQuestions.length, 1);
  assert.equal(scopeQuestions[0]?.expectedEvidence.includes('delivery boundaries'), true);
});
