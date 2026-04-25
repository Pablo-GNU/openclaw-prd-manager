import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  createResearchAnalystReportFixture,
  createResearchArtifactsFixtureBundle,
} from './research-analyst.fixture.js';

test('research fixture creates deterministic report defaults and allows bounded overrides', () => {
  const report = createResearchAnalystReportFixture({
    featureId: 'feature:beta:notifications',
    triggerDecision: 'skipped',
    triggerReasons: ['no_trigger_signal'],
  });

  assert.equal(report.featureId, 'feature:beta:notifications');
  assert.equal(report.meta.trigger.decision, 'skipped');
  assert.deepEqual(report.meta.trigger.reasons, ['no_trigger_signal']);
  assert.equal(report.findings.length, 1);
  assert.equal(report.proposedQuestions.length, 1);
});

test('research fixture bundle keeps cross-artifact feature identity aligned', () => {
  const bundle = createResearchArtifactsFixtureBundle();

  assert.equal(bundle.feature.featureId, bundle.interrogation.featureId);
  assert.equal(bundle.feature.featureId, bundle.structuredPrd.featureId);
  assert.equal(bundle.feature.featureId, bundle.validation.featureId);
  assert.equal(bundle.feature.featureId, bundle.risk.featureId);
});
