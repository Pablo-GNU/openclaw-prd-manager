import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createResearchAnalystService } from '../../src/core/application/research-analyst.service.js';

test('service rejects unsupported confidence/evidence/source metadata deterministically', () => {
  const service = createResearchAnalystService();

  const result = service.normalizeFindings([
    {
      dimension: 'risks',
      theme: 'capacity-gap',
      claim: 'Capacity is insufficient for migration wave.',
      confidence: 'certain',
      evidenceType: 'document',
      source: {
        label: 'internal_doc',
        reference: 'doc://ops/capacity-plan-2026-q2',
        capturedAt: '2026-04-24T18:05:00.000Z',
      },
    },
  ]);

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.kind, 'research_analyst_validation_error');
    assert.equal(result.error.issues.some((issue) => issue.includes('confidence')), true);
  }
});

test('service emits additive implications/questions and deterministic ordering with dedupe', () => {
  const service = createResearchAnalystService();

  const normalized = service.normalizeFindings([
    {
      dimension: 'scope',
      theme: 'niche demand',
      claim: 'Demand appears concentrated in one segment.',
      confidence: 'medium',
      evidenceType: 'market_signal',
      source: {
        label: 'analyst_report',
        reference: 'report://market/2026-q2',
        capturedAt: '2026-04-24T18:05:00.000Z',
      },
    },
    {
      dimension: 'constraints',
      theme: 'compliance gap',
      claim: 'Regulatory filing requires stronger audit evidence.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:04:00.000Z',
      },
    },
    {
      dimension: 'constraints',
      theme: 'compliance gap',
      claim: 'Regulatory filing requires stronger audit evidence.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:04:00.000Z',
      },
    },
  ]);

  assert.equal(normalized.ok, true);
  if (!normalized.ok) {
    return;
  }

  assert.equal(normalized.value.findings.length, 2);
  assert.equal(normalized.value.implications.length, 2);
  assert.equal(normalized.value.proposedQuestions.length, 2);
  assert.deepEqual(
    normalized.value.findings.map((finding) => finding.dimension),
    ['scope', 'constraints'],
  );
});
