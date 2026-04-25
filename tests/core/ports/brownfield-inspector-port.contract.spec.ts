import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import type {
  BrownfieldInspectionEvidence,
  BrownfieldInspectionInput,
  BrownfieldInspectionOutput,
} from '../../../src/core/ports/brownfield-inspector-port.js';

test('brownfield inspector port enforces one-repo bounded input/output contracts', () => {
  const input: BrownfieldInspectionInput = {
    workspaceRoot: '/workspace',
    repoRelativePath: 'apps/openclaw',
    policy: {
      allowlist: ['package.json', 'tsconfig.json', 'README.md', 'src'],
      maxDepth: 4,
      maxFiles: 100,
      maxBytes: 100_000,
    },
  };

  const evidence: readonly BrownfieldInspectionEvidence[] = [
    {
      filePath: 'package.json',
      fileSizeBytes: 120,
      contentSnippet: '{"name":"openclaw"}',
    },
  ];

  const output: BrownfieldInspectionOutput = {
    repoRelativePath: input.repoRelativePath,
    evidence,
    inspectedFiles: evidence.map((entry) => ({
      filePath: entry.filePath,
      fileSizeBytes: entry.fileSizeBytes,
    })),
    truncated: false,
  };

  assert.equal(output.repoRelativePath, 'apps/openclaw');
  assert.equal(output.evidence.length, 1);
  assert.equal(output.inspectedFiles.length, 1);
  assert.equal(output.truncated, false);
});
