import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { normalizeRepoBindingPath } from '../../src/core/domain/metadata.js';

test('repo binding accepts normalized relative paths', () => {
  const result = normalizeRepoBindingPath('apps/prd-manager');
  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.relativeRepoPath, 'apps/prd-manager');
});

test('repo binding rejects malformed, escaping, and absolute paths', () => {
  const malformed = normalizeRepoBindingPath('   ');
  assert.equal(malformed.ok, false);

  const escaping = normalizeRepoBindingPath('../outside');
  assert.equal(escaping.ok, false);

  const absolute = normalizeRepoBindingPath('/workspace/repo');
  assert.equal(absolute.ok, false);
});
