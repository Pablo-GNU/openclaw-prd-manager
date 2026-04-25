import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  buildResearchFindingId,
  compareResearchFindings,
  dedupeResearchFindings,
  type ResearchFinding,
} from '../../src/core/domain/research-analyst.js';

test('research finding identity helper is canonical and deterministic', () => {
  const first = buildResearchFindingId({
    dimension: 'constraints',
    theme: 'regulatory alignment',
    evidenceType: 'regulatory_note',
    sourceLabel: 'regulatory_filing',
    sourceReference: 'https://regulator.example/rule-123',
    claim: 'Rule 123 requires explicit approval logs.',
  });

  const second = buildResearchFindingId({
    dimension: 'constraints',
    theme: 'Regulatory  alignment',
    evidenceType: 'regulatory_note',
    sourceLabel: 'regulatory_filing',
    sourceReference: 'https://regulator.example/rule-123',
    claim: 'Rule 123 requires explicit approval logs.',
  });

  assert.equal(first, second);
  assert.equal(first, 'constraints|regulatory-alignment|regulatory_note|regulatory_filing|rule-123-requires-explicit-approval-logs');
});

test('research findings dedupe and sort deterministically', () => {
  const findings: ResearchFinding[] = [
    {
      id: 'scope|market-fit|market_signal|analyst_report|niche-demand-is-limited',
      dimension: 'scope',
      theme: 'market-fit',
      claim: 'Niche demand is limited.',
      confidence: 'medium',
      evidenceType: 'market_signal',
      source: {
        label: 'analyst_report',
        reference: 'report://market/2026-q2',
        capturedAt: '2026-04-24T18:00:00.000Z',
      },
    },
    {
      id: 'constraints|compliance-gap|regulatory_note|regulatory_filing|audit-trail-required',
      dimension: 'constraints',
      theme: 'compliance-gap',
      claim: 'Audit trail required.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:01:00.000Z',
      },
    },
    {
      id: 'constraints|compliance-gap|regulatory_note|regulatory_filing|audit-trail-required',
      dimension: 'constraints',
      theme: 'compliance-gap',
      claim: 'Audit trail required.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:01:00.000Z',
      },
    },
  ];

  const ordered = dedupeResearchFindings(findings).slice().sort(compareResearchFindings);
  assert.deepEqual(
    ordered.map((item) => item.id),
    [
      'scope|market-fit|market_signal|analyst_report|niche-demand-is-limited',
      'constraints|compliance-gap|regulatory_note|regulatory_filing|audit-trail-required',
    ],
  );
});
