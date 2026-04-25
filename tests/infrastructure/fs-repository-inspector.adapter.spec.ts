import { strict as assert } from 'node:assert';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { FsRepositoryInspectorAdapter } from '../../src/infrastructure/brownfield/fs-repository-inspector.adapter.js';

test('fs repository inspector enforces allowlist and stable ordering', async () => {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'openclaw-brownfield-'));
  const repoPath = join(workspaceRoot, 'apps/openclaw');

  try {
    await mkdir(join(repoPath, 'src'), { recursive: true });
    await writeFile(join(repoPath, 'package.json'), '{"name":"openclaw"}', 'utf8');
    await writeFile(join(repoPath, 'README.md'), 'Architecture notes', 'utf8');
    await writeFile(join(repoPath, 'src/ignored.ts'), 'const hidden = true;', 'utf8');

    const inspector = new FsRepositoryInspectorAdapter();
    const result = await inspector.inspect({
      workspaceRoot,
      repoRelativePath: 'apps/openclaw',
      policy: {
        allowlist: ['package.json', 'README.md'],
        maxDepth: 3,
        maxFiles: 10,
        maxBytes: 1_000,
      },
    });

    assert.deepEqual(
      result.evidence.map((entry: { readonly filePath: string }) => entry.filePath),
      ['package.json', 'README.md'],
    );
    assert.equal(result.truncated, false);
  } finally {
    await rm(workspaceRoot, { recursive: true, force: true });
  }
});

test('fs repository inspector truncates at bounds and denies workspace escape', async () => {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'openclaw-brownfield-'));
  const repoPath = join(workspaceRoot, 'apps/openclaw');

  try {
    await mkdir(repoPath, { recursive: true });
    await writeFile(join(repoPath, 'package.json'), '{"name":"openclaw"}', 'utf8');
    await writeFile(join(repoPath, 'README.md'), 'readme', 'utf8');

    const inspector = new FsRepositoryInspectorAdapter();
    const bounded = await inspector.inspect({
      workspaceRoot,
      repoRelativePath: 'apps/openclaw',
      policy: {
        allowlist: ['package.json', 'README.md'],
        maxDepth: 3,
        maxFiles: 1,
        maxBytes: 20,
      },
    });

    assert.equal(bounded.truncated, true);

    await assert.rejects(
      () =>
        inspector.inspect({
          workspaceRoot,
          repoRelativePath: '../outside',
          policy: {
            allowlist: ['package.json'],
            maxDepth: 1,
            maxFiles: 1,
            maxBytes: 1,
          },
        }),
      /out of scope/i,
    );
  } finally {
    await rm(workspaceRoot, { recursive: true, force: true });
  }
});
