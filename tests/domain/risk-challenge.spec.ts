import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  RISK_CHALLENGE_RULES_VERSION,
  RISK_CHALLENGE_SCHEMA_VERSION,
  RISK_SEVERITY_ORDER,
  buildRiskChallengeFindingId,
  compareRiskFindings,
  type RiskChallengeFinding,
  type RiskChallengeReport,
} from '../../src/core/domain/risk-challenge.js';

test('risk challenge report contract is strongly typed and versioned', () => {
  const report: RiskChallengeReport = {
    schemaVersion: RISK_CHALLENGE_SCHEMA_VERSION,
    featureId: 'feature:alpha:onboarding',
    contradictions: [
      {
        id: 'contradiction|constraints|coverage-drift|constraint-budget',
        kind: 'contradiction',
        dimension: 'constraints',
        ruleKey: 'coverage-drift',
        subjectKey: 'constraint-budget',
        severity: 'high',
        rationale: 'Constraints are marked covered but blocker says missing.',
      },
    ],
    riskyAssumptions: [
      {
        id: 'risky_assumption|risks|assumption-unverified|assumption|ops-has-time',
        kind: 'risky_assumption',
        dimension: 'risks',
        ruleKey: 'assumption-unverified',
        subjectKey: 'assumption|ops-has-time',
        severity: 'medium',
        rationale: 'Assumption has no verification evidence in current artifacts.',
        assumptionKey: 'assumption|ops-has-time',
      },
    ],
    proposedBlockers: [
      {
        id: 'blocker|contradiction|constraints|coverage-drift|constraint-budget',
        sourceFindingId: 'contradiction|constraints|coverage-drift|constraint-budget',
        dimension: 'constraints',
        severity: 'high',
        reason: 'coverage_drift',
        message: 'Constraint evidence conflicts with current validation blocker state.',
      },
    ],
    proposedQuestions: [
      {
        id: 'question|risky_assumption|risks|assumption-unverified|assumption|ops-has-time',
        sourceFindingId: 'risky_assumption|risks|assumption-unverified|assumption|ops-has-time',
        dimension: 'risks',
        severity: 'medium',
        questionKey: 'risks|verify assumption ops has time|measured staffing data for migration period',
        prompt: 'What staffing evidence proves ops has capacity during migration?',
      },
    ],
    meta: {
      generatedAt: '2026-04-24T18:00:00.000Z',
      rulesVersion: RISK_CHALLENGE_RULES_VERSION,
      sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
      sourceStructuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
      sourceValidationEvaluatedAt: '2026-04-24T17:58:00.000Z',
    },
  };

  assert.equal(report.schemaVersion, 1);
  assert.equal(report.meta.rulesVersion, 1);
  assert.equal(report.contradictions.length, 1);
  assert.equal(report.riskyAssumptions.length, 1);
});

test('risk challenge identity helper produces deterministic key format', () => {
  const first = buildRiskChallengeFindingId({
    kind: 'contradiction',
    dimension: 'constraints',
    ruleKey: 'coverage-drift',
    subjectKey: 'constraint-budget',
  });

  const second = buildRiskChallengeFindingId({
    kind: 'contradiction',
    dimension: 'constraints',
    ruleKey: 'coverage-drift',
    subjectKey: 'constraint-budget',
  });

  assert.equal(first, 'contradiction|constraints|coverage-drift|constraint-budget');
  assert.equal(first, second);
});

test('risk finding comparator sorts by severity then dimension then rule key then id', () => {
  const findings: RiskChallengeFinding[] = [
    {
      id: 'risky_assumption|rollout|assumption-unverified|assumption|pilot-capacity',
      kind: 'risky_assumption',
      dimension: 'rollout',
      ruleKey: 'assumption-unverified',
      subjectKey: 'assumption|pilot-capacity',
      severity: 'medium',
      rationale: 'Rollout staffing assumption is unresolved.',
      assumptionKey: 'assumption|pilot-capacity',
    },
    {
      id: 'contradiction|constraints|coverage-drift|constraint-budget',
      kind: 'contradiction',
      dimension: 'constraints',
      ruleKey: 'coverage-drift',
      subjectKey: 'constraint-budget',
      severity: 'high',
      rationale: 'Constraint drift detected.',
    },
    {
      id: 'contradiction|constraints|coverage-drift|constraint-time',
      kind: 'contradiction',
      dimension: 'constraints',
      ruleKey: 'coverage-drift',
      subjectKey: 'constraint-time',
      severity: 'high',
      rationale: 'Constraint timeline drift detected.',
    },
  ];

  const sorted = findings.slice().sort(compareRiskFindings);
  assert.deepEqual(
    sorted.map((finding) => finding.id),
    [
      'contradiction|constraints|coverage-drift|constraint-budget',
      'contradiction|constraints|coverage-drift|constraint-time',
      'risky_assumption|rollout|assumption-unverified|assumption|pilot-capacity',
    ],
  );
  assert.deepEqual(RISK_SEVERITY_ORDER, ['critical', 'high', 'medium', 'low']);
});
