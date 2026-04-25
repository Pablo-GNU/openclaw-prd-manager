import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import { normalizeRuntimeConfig } from '../../src/core/domain/config.js';
import { EnvConfigAdapter } from '../../src/infrastructure/config/env-config.adapter.js';

test('normalizeRuntimeConfig returns normalized config for valid input', () => {
  const result = normalizeRuntimeConfig({
    workspaceRoot: ' /workspace ',
    vaultRoot: ' /vault ',
    defaultProject: '  PRD Core!   ',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.deepEqual(result.value, {
    workspaceRoot: '/workspace',
    vaultRoot: '/vault',
    defaultProject: 'prd-core',
  });
});

test('normalizeRuntimeConfig fails fast when required fields are missing', () => {
  const result = normalizeRuntimeConfig({
    workspaceRoot: ' ',
  });

  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }

  assert.equal(result.error.kind, 'config_validation_error');
  assert.deepEqual(result.error.issues, ['workspaceRoot is required.', 'vaultRoot is required.']);
});

test('EnvConfigAdapter loads from deterministic env source and validates', () => {
  const adapter = new EnvConfigAdapter({
    env: {
      OPENCLAW_WORKSPACE_ROOT: '/workspaces/main',
      OPENCLAW_VAULT_ROOT: '/vault/root',
      OPENCLAW_DEFAULT_PROJECT: ' Roadmap Core ',
    },
  });

  const result = adapter.load();

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.deepEqual(result.value, {
    workspaceRoot: '/workspaces/main',
    vaultRoot: '/vault/root',
    defaultProject: 'roadmap-core',
  });
});
