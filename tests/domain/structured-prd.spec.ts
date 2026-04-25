import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  PRD_MERGE_VERSION,
  PRD_VALIDATION_SCHEMA_VERSION,
  STRUCTURED_PRD_SCHEMA_VERSION,
  VALIDATION_RECOMMENDATION_ORDER,
  type PrdValidationReport,
  type StructuredPrd,
  type ValidationRecommendation,
} from '../../src/core/domain/structured-prd.js';

const buildStructuredPrd = (): StructuredPrd => ({
  schemaVersion: 1,
  featureId: 'feature:alpha:onboarding',
  prd: {
    problem: 'Onboarding activation is too slow for first-time users.',
    goals: ['Increase day-1 activation by 20%.'],
    personas: ['First-time product manager'],
    scope: ['Guided setup wizard'],
    constraints: ['Must ship within Q3.'],
    acceptance: ['Wizard completion in under 5 minutes.'],
    dependencies: ['Identity provider API'],
    risks: ['Drop-off at profile step'],
    rollout: ['10% beta cohort for week one'],
  },
  context: {
    sourceSummary: 'Ship onboarding improvements with explicit milestones.',
    sourceConstraints: ['Q3 timeline'],
    sourceAssumptions: ['Users accept guided prompts.'],
    coverage: [
      {
        dimension: 'goal',
        status: 'covered',
        reason: 'Goal has measurable metric.',
      },
    ],
  },
  openQuestions: [
    {
      key: 'scope|clarify scope details|scoped feature list with out-of-scope items',
      dimension: 'scope',
      prompt: 'Which onboarding steps are out of scope in v1?',
      rationale: 'Scope boundary is still partial.',
      expectedEvidence: 'Scoped feature list with out-of-scope items',
      priority: 96,
    },
  ],
  changelog: [
    {
      at: '2026-01-10T12:00:00.000Z',
      kind: 'initialized',
      summary: 'Structured PRD initialized from interrogation report.',
    },
  ],
  meta: {
    updatedAt: '2026-01-10T12:00:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
    protectedPaths: ['prd.problem'],
    protectionEvents: [],
  },
});

const buildValidationReport = (
  recommendation: ValidationRecommendation = 'needs_clarification',
): PrdValidationReport => ({
  schemaVersion: 1,
  featureId: 'feature:alpha:onboarding',
  dimensionScores: [
    {
      dimension: 'goal',
      score: 100,
      reasons: ['Goal includes measurable success metric.'],
    },
  ],
  readinessScore: 72,
  blockers: [
    {
      dimension: 'scope',
      reason: 'weak_dimension',
      message: 'Scope lacks explicit out-of-scope boundaries.',
    },
  ],
  recommendedStatus: recommendation,
  meta: {
    evaluatedAt: '2026-01-10T12:15:00.000Z',
    scoringVersion: 1,
    sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
    sourceStructuredPrdUpdatedAt: '2026-01-10T12:00:00.000Z',
  },
});

test('structured PRD contract keeps deterministic lifecycle fields and shape invariants', () => {
  const structured = buildStructuredPrd();

  assert.equal(structured.schemaVersion, 1);
  assert.equal(structured.schemaVersion, STRUCTURED_PRD_SCHEMA_VERSION);
  assert.equal(structured.meta.mergeVersion, PRD_MERGE_VERSION);
  assert.deepEqual(structured.meta.protectedPaths, ['prd.problem']);
  assert.equal(structured.changelog[0]?.kind, 'initialized');
  assert.ok(structured.openQuestions.length > 0);
});

test('validation report contract keeps deterministic score and blocker shape', () => {
  const report = buildValidationReport();

  assert.equal(report.schemaVersion, 1);
  assert.equal(report.schemaVersion, PRD_VALIDATION_SCHEMA_VERSION);
  assert.equal(report.dimensionScores[0]?.score, 100);
  assert.equal(report.blockers[0]?.reason, 'weak_dimension');
  assert.equal(report.recommendedStatus, 'needs_clarification');
  assert.equal(report.meta.scoringVersion, 1);
});

test('validation recommendation enum allows only bounded statuses', () => {
  const ready = buildValidationReport('ready');
  const blocked = buildValidationReport('blocked');

  assert.equal(ready.recommendedStatus, 'ready');
  assert.equal(blocked.recommendedStatus, 'blocked');
  assert.deepEqual(VALIDATION_RECOMMENDATION_ORDER, ['ready', 'needs_clarification', 'blocked']);
});
