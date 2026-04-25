import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  BROWNFIELD_CONTEXT_RULES_VERSION,
  BROWNFIELD_CONTEXT_SCHEMA_VERSION,
  type BrownfieldContext,
} from '../../src/core/domain/brownfield-context.js';

test('brownfield context contract is typed and versioned', () => {
  const context: BrownfieldContext = {
    schemaVersion: BROWNFIELD_CONTEXT_SCHEMA_VERSION,
    rulesVersion: BROWNFIELD_CONTEXT_RULES_VERSION,
    featureId: 'feature:alpha:onboarding',
    stack: [],
    architectureHints: [],
    constraints: [],
    risks: [],
    unknowns: [],
    provenance: {
      repoPath: 'apps/openclaw',
      inspectedFiles: [],
      truncated: false,
    },
  };

  assert.equal(context.schemaVersion, 1);
  assert.equal(context.rulesVersion, 1);
  assert.deepEqual(Object.keys(context).sort(), [
    'architectureHints',
    'constraints',
    'featureId',
    'provenance',
    'risks',
    'rulesVersion',
    'schemaVersion',
    'stack',
    'unknowns',
  ]);
});
