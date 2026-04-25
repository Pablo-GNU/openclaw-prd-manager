import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  buildBrownfieldSignalId,
  compareBrownfieldSignals,
  dedupeBrownfieldSignals,
  type BrownfieldSignal,
} from '../../src/core/domain/brownfield-context.js';

test('brownfield signal identity is canonical and deterministic', () => {
  const first = buildBrownfieldSignalId({
    category: 'constraints',
    label: 'TypeScript Strict',
    evidence: 'tsconfig strict true',
  });
  const second = buildBrownfieldSignalId({
    category: 'constraints',
    label: '  typescript strict ',
    evidence: 'tsconfig strict true',
  });

  assert.equal(first, second);
  assert.equal(first, 'constraints|typescript-strict|tsconfig-strict-true');
});

test('brownfield signals dedupe with provenance merge and stable ordering', () => {
  const duplicateId = 'constraints|typescript-strict|tsconfig-strict-true';
  const signals: readonly BrownfieldSignal[] = [
    {
      id: 'stack|nodejs|package-json-type-module',
      label: 'Node.js',
      evidence: 'package.json type module',
      provenance: ['package.json'],
    },
    {
      id: duplicateId,
      label: 'TypeScript strict',
      evidence: 'tsconfig strict true',
      provenance: ['tsconfig.json'],
    },
    {
      id: duplicateId,
      label: 'TypeScript strict',
      evidence: 'tsconfig strict true',
      provenance: ['tsconfig.base.json'],
    },
  ];

  const deduped = dedupeBrownfieldSignals(signals).slice().sort(compareBrownfieldSignals);
  assert.deepEqual(
    deduped.map((signal) => signal.id),
    [duplicateId, 'stack|nodejs|package-json-type-module'],
  );
  assert.deepEqual(deduped[0]?.provenance, ['tsconfig.base.json', 'tsconfig.json']);
});
