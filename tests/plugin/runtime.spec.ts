import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import { createRuntime } from '../../src/plugin/runtime.js';
import { StubResearchPort } from '../fixtures/research-analyst.fixture.js';

test('runtime composition wires all required services', () => {
  const runtime = createRuntime({
    config: {
      env: {
        OPENCLAW_WORKSPACE_ROOT: '/workspace',
        OPENCLAW_VAULT_ROOT: '/vault',
      },
    },
  });

  assert.equal(runtime.ok, true);
  if (!runtime.ok) {
    return;
  }

  assert.ok(runtime.value.services.bootstrapProject);
  assert.ok(runtime.value.services.bootstrapFeature);
  assert.ok(runtime.value.services.resolveTarget);
  assert.ok(runtime.value.services.decideWorkflowTransition);
  assert.ok(runtime.value.services.interrogateFeature);
  assert.ok(runtime.value.services.upsertStructuredPrd);
  assert.ok(runtime.value.services.generatePrdValidationReport);
  assert.ok(runtime.value.services.generateRiskChallengeReport);
  assert.ok(runtime.value.services.generateResearchAnalystReport);
  assert.ok(runtime.value.services.refreshPrdArtifacts);
  assert.ok(runtime.value.services.contextualizeBrownfield);

  assert.equal('challenger' in runtime.value.services, false);
  assert.equal('research' in runtime.value.services, false);
  assert.equal('brownfield' in runtime.value.services, false);
});

test('runtime accepts optional injected research port and keeps service bounded', () => {
  const researchPort = new StubResearchPort();

  const runtime = createRuntime({
    config: {
      env: {
        OPENCLAW_WORKSPACE_ROOT: '/workspace',
        OPENCLAW_VAULT_ROOT: '/vault',
      },
    },
    researchPort,
  });

  assert.equal(runtime.ok, true);
  if (!runtime.ok) {
    return;
  }

  assert.ok(runtime.value.services.generateResearchAnalystReport);
  assert.equal(researchPort.calls, 0);
});

test('runtime composition fails fast when config dependency is missing', () => {
  const runtime = createRuntime({
    config: {
      env: {
        OPENCLAW_WORKSPACE_ROOT: '/workspace',
      },
    },
  });

  assert.equal(runtime.ok, false);
  if (runtime.ok) {
    return;
  }

  assert.equal(runtime.error.kind, 'dependency_error');
  assert.equal(runtime.error.dependency, 'config');
});
