import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createDeterministicResearchTriggerPolicy } from '../../src/core/application/research-trigger-policy.service.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport } from '../../src/core/domain/structured-prd.js';
import { createResearchArtifactsFixtureBundle } from '../fixtures/research-analyst.fixture.js';

const baseBundle = createResearchArtifactsFixtureBundle();
const interrogation: InterrogationReport = baseBundle.interrogation;
const validationReady: PrdValidationReport = baseBundle.validation;
const riskWithoutHigh: RiskChallengeReport = baseBundle.risk;

test('policy allows research when validation is blocked', () => {
  const policy = createDeterministicResearchTriggerPolicy();

  const result = policy.evaluate({
    validationReport: {
      ...validationReady,
      recommendedStatus: 'blocked',
    },
    riskReport: riskWithoutHigh,
    interrogation,
  });

  assert.equal(result.decision, 'allowed');
  assert.equal(result.reasons.includes('blocked_validation_status'), true);
});

test('policy allows research when risk challenge has high-severity signal', () => {
  const policy = createDeterministicResearchTriggerPolicy();

  const result = policy.evaluate({
    validationReport: validationReady,
    riskReport: {
      ...riskWithoutHigh,
      contradictions: [
        {
          id: 'contradiction|constraints|coverage-blocker-conflict|constraints',
          kind: 'contradiction',
          dimension: 'constraints',
          ruleKey: 'coverage-blocker-conflict',
          subjectKey: 'constraints',
          severity: 'high',
          rationale: 'Coverage and blockers disagree for constraints.',
        },
      ],
    },
    interrogation: {
      ...interrogation,
      openQuestionKeys: [],
    },
  });

  assert.equal(result.decision, 'allowed');
  assert.equal(result.reasons.includes('high_severity_risk_signal'), true);
});

test('policy denies research when no deterministic signal exists', () => {
  const policy = createDeterministicResearchTriggerPolicy();

  const result = policy.evaluate({
    validationReport: validationReady,
    riskReport: riskWithoutHigh,
    interrogation: {
      ...interrogation,
      openQuestionKeys: [],
      questions: [],
    },
  });

  assert.equal(result.decision, 'skipped');
  assert.deepEqual(result.reasons, ['no_trigger_signal']);
});
