import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  RESEARCH_ANALYST_RULES_VERSION,
  RESEARCH_ANALYST_SCHEMA_VERSION,
  type ResearchAnalystReport,
} from '../../src/core/domain/research-analyst.js';
import { createResearchAnalystReportFixture } from '../fixtures/research-analyst.fixture.js';

test('research analyst report contract is strongly typed and versioned', () => {
  const report: ResearchAnalystReport = createResearchAnalystReportFixture({
    triggerReasons: ['blocked_validation_status', 'high_severity_risk_signal'],
  });

  assert.equal(report.schemaVersion, 1);
  assert.equal(report.meta.rulesVersion, 1);
  assert.equal(report.findings.length, 1);
  assert.equal(report.findings[0]?.source.label, 'regulatory_filing');
});
