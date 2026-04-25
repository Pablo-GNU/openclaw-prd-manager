import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createStructuredPrdMergerService } from '../../src/core/application/structured-prd-merger.service.js';
import type { InterrogationQuestion } from '../../src/core/domain/interrogation.js';
import type { StructuredPrd, StructuredPrdMergeInput } from '../../src/core/domain/structured-prd.js';

const baseQuestions: readonly InterrogationQuestion[] = [
  {
    key: 'scope|clarify scope details|scoped feature list with out-of-scope items',
    dimension: 'scope',
    prompt: 'Which onboarding areas are out of scope?',
    rationale: 'Scope evidence is currently weak.',
    expectedEvidence: 'Scoped feature list with out-of-scope items',
    priority: 96,
  },
  {
    key: 'constraints|clarify constraints details|hard constraints with ownership and rationale',
    dimension: 'constraints',
    prompt: 'Which hard constraints apply to launch?',
    rationale: 'Constraints are missing ownership.',
    expectedEvidence: 'Hard constraints with ownership and rationale',
    priority: 104,
  },
];
const [scopeQuestion, constraintsQuestion] = baseQuestions;

if (!scopeQuestion || !constraintsQuestion) {
  throw new Error('baseQuestions fixtures must provide scope and constraints questions.');
}

const existingStructured: StructuredPrd = {
  schemaVersion: 1,
  featureId: 'feature:alpha:onboarding',
  prd: {
    problem: 'Current onboarding conversion is too low.',
    goals: ['Increase day-1 conversion by 20%.'],
    personas: ['First-time PM'],
    scope: ['Wizard step 1'],
    constraints: ['Must stay under Q3 budget'],
    acceptance: ['Under 5 minute completion'],
    dependencies: ['Identity provider API'],
    risks: ['Drop-off at profile setup'],
    rollout: ['10% canary cohort'],
  },
  context: {
    sourceSummary: 'Initial summary',
    sourceConstraints: ['Constraint A'],
    sourceAssumptions: ['Assumption A'],
    coverage: [
      {
        dimension: 'goal',
        status: 'covered',
        reason: 'Goal is explicit.',
      },
      {
        dimension: 'scope',
        status: 'weak',
        reason: 'Scope is partial.',
      },
    ],
  },
  openQuestions: [scopeQuestion],
  changelog: [
    {
      at: '2026-01-08T00:00:00.000Z',
      kind: 'initialized',
      summary: 'Structured PRD initialized.',
    },
  ],
  meta: {
    updatedAt: '2026-01-08T00:00:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: '2026-01-08T00:00:00.000Z',
    protectedPaths: ['prd.problem'],
    protectionEvents: [],
  },
};

const incomingMerge: StructuredPrdMergeInput = {
  featureId: 'feature:alpha:onboarding',
  generatedAt: '2026-01-10T12:00:00.000Z',
  sourceSummary: 'Refined summary from interrogation',
  sourceConstraints: ['Constraint B'],
  sourceAssumptions: ['Assumption B'],
  coverage: [
    {
      dimension: 'goal',
      status: 'covered',
      reason: 'Goal remains covered.',
    },
    {
      dimension: 'scope',
      status: 'covered',
      reason: 'Scope now includes clear boundaries.',
    },
  ],
  questions: baseQuestions,
  openQuestionKeys: [constraintsQuestion.key, scopeQuestion.key],
};

test('merger is deterministic and byte-stable for identical inputs', () => {
  const merger = createStructuredPrdMergerService();

  const first = merger.merge(existingStructured, incomingMerge, {
    at: '2026-01-10T12:30:00.000Z',
  });
  const second = merger.merge(existingStructured, incomingMerge, {
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.deepEqual(first, second);
  assert.equal(first.meta.updatedAt, '2026-01-10T12:30:00.000Z');
  assert.equal(first.changelog.length, existingStructured.changelog.length + 1);
});

test('merger preserves protected paths unless explicitly unlocked and records protection events', () => {
  const merger = createStructuredPrdMergerService();

  const keptProtected = merger.merge(existingStructured, {
    ...incomingMerge,
    sourceSummary: 'summary with protected rewrite attempt',
  }, {
    at: '2026-01-10T12:30:00.000Z',
    incomingPrd: {
      ...existingStructured.prd,
      problem: 'Incoming problem should be blocked by protection.',
    },
  });

  assert.equal(keptProtected.prd.problem, existingStructured.prd.problem);
  assert.equal(keptProtected.meta.protectionEvents.length, 1);
  assert.equal(keptProtected.meta.protectionEvents[0]?.path, 'prd.problem');

  const unlocked = merger.merge(existingStructured, incomingMerge, {
    at: '2026-01-10T12:30:00.000Z',
    unlockedPaths: ['prd.problem'],
    incomingPrd: {
      ...existingStructured.prd,
      problem: 'Unlocked replacement is now allowed.',
    },
  });

  assert.equal(unlocked.prd.problem, 'Unlocked replacement is now allowed.');
  assert.equal(unlocked.meta.protectionEvents.length, 0);
});

test('merger rebuilds context/openQuestions deterministically and appends changelog only on content change', () => {
  const merger = createStructuredPrdMergerService();

  const merged = merger.merge(existingStructured, incomingMerge, {
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.equal(merged.context.sourceSummary, incomingMerge.sourceSummary);
  assert.deepEqual(
    merged.openQuestions.map((question: InterrogationQuestion) => question.key),
    incomingMerge.openQuestionKeys,
  );
  assert.equal(merged.changelog.at(-1)?.kind, 'merged');

  const rerun = merger.merge(merged, {
    ...incomingMerge,
    generatedAt: merged.meta.sourceInterrogationGeneratedAt,
    sourceSummary: merged.context.sourceSummary,
    sourceConstraints: merged.context.sourceConstraints,
    sourceAssumptions: merged.context.sourceAssumptions,
    coverage: merged.context.coverage,
    questions: merged.openQuestions,
    openQuestionKeys: merged.openQuestions.map((question: InterrogationQuestion) => question.key),
  }, {
    at: '2026-01-10T12:31:00.000Z',
  });

  assert.equal(rerun.changelog.length, merged.changelog.length);
  assert.equal(rerun.meta.updatedAt, merged.meta.updatedAt);
});
