import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createFsPathPolicy } from '../../src/infrastructure/vault/fs/path-policy.js';

test('path policy exposes deterministic research analyst artifact path', () => {
  const policy = createFsPathPolicy('/vault');

  const path = policy.researchAnalystMetaPath('Core Foundation', 'Routing');
  assert.equal(path, '/vault/projects/core-foundation/features/routing/research-analyst.json');
});

test('path policy exposes deterministic brownfield context artifact path', () => {
  const policy = createFsPathPolicy('/vault');

  const path = policy.brownfieldContextMetaPath('Core Foundation', 'Routing');
  assert.equal(path, '/vault/projects/core-foundation/features/routing/brownfield-context.json');
});
