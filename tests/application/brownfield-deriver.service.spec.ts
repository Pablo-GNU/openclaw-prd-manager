import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { BrownfieldDeriverService } from '../../src/core/application/brownfield-deriver.service.js';
import type { BrownfieldInspectionOutput } from '../../src/core/ports/brownfield-inspector-port.js';

test('brownfield deriver is deterministic for same inputs and ordering', () => {
  const service = new BrownfieldDeriverService();
  const inspection: BrownfieldInspectionOutput = {
    repoRelativePath: 'apps/openclaw',
    evidence: [
      {
        filePath: 'tsconfig.json',
        fileSizeBytes: 120,
        contentSnippet: '{"compilerOptions":{"strict":true}}',
      },
      {
        filePath: 'package.json',
        fileSizeBytes: 90,
        contentSnippet: '{"type":"module"}',
      },
    ],
    inspectedFiles: [
      { filePath: 'package.json', fileSizeBytes: 90 },
      { filePath: 'tsconfig.json', fileSizeBytes: 120 },
    ],
    truncated: false,
  };

  const first = service.derive({
    featureId: 'feature:alpha:onboarding',
    inspection,
  });
  const second = service.derive({
    featureId: 'feature:alpha:onboarding',
    inspection,
  });

  assert.deepEqual(first, second);
  assert.equal(first.stack.length > 0, true);
  assert.equal(first.constraints.length > 0, true);
});

test('brownfield deriver maps unsupported evidence into unknowns', () => {
  const service = new BrownfieldDeriverService();
  const derived = service.derive({
    featureId: 'feature:alpha:onboarding',
    inspection: {
      repoRelativePath: 'apps/openclaw',
      evidence: [
        {
          filePath: 'docs/legacy.md',
          fileSizeBytes: 30,
          contentSnippet: 'Legacy behavior without deterministic classifier keyword',
        },
      ],
      inspectedFiles: [{ filePath: 'docs/legacy.md', fileSizeBytes: 30 }],
      truncated: false,
    },
  });

  assert.equal(derived.unknowns.length, 1);
  assert.match(derived.unknowns[0]?.description ?? '', /unsupported evidence/i);
});
