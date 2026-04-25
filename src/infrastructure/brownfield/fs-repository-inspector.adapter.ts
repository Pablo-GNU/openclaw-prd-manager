import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

import type {
  BrownfieldInspectionInput,
  BrownfieldInspectionOutput,
  BrownfieldInspectorPort,
} from '../../core/ports/brownfield-inspector-port.js';

export class FsRepositoryInspectorAdapter implements BrownfieldInspectorPort {
  public async inspect(input: BrownfieldInspectionInput): Promise<BrownfieldInspectionOutput> {
    const workspaceRoot = resolve(input.workspaceRoot);
    const repoAbsolutePath = resolve(workspaceRoot, input.repoRelativePath);

    if (!repoAbsolutePath.startsWith(`${workspaceRoot}/`) && repoAbsolutePath !== workspaceRoot) {
      throw new Error('Repository path is out of scope for workspace boundary.');
    }

    const allowlist = [...input.policy.allowlist].sort((left, right) => left.localeCompare(right));
    const evidence: Array<BrownfieldInspectionOutput['evidence'][number]> = [];
    const inspectedFiles: Array<BrownfieldInspectionOutput['inspectedFiles'][number]> = [];
    let truncated = false;
    let consumedBytes = 0;

    for (const allowedPath of allowlist) {
      if (evidence.length >= input.policy.maxFiles || consumedBytes >= input.policy.maxBytes) {
        truncated = true;
        break;
      }

      const absolutePath = resolve(repoAbsolutePath, allowedPath);
      if (!absolutePath.startsWith(`${repoAbsolutePath}/`) && absolutePath !== repoAbsolutePath) {
        throw new Error('Allowlist path escapes repository boundary and is out of scope.');
      }

      const maybeDirectory = await this.tryReadDirectory(absolutePath);
      if (maybeDirectory) {
        const nested = await this.collectDirectoryEvidence({
          absoluteDirectoryPath: absolutePath,
          repoAbsolutePath,
          maxDepth: input.policy.maxDepth,
          maxFiles: input.policy.maxFiles - evidence.length,
          maxBytes: input.policy.maxBytes - consumedBytes,
        });

        evidence.push(...nested.evidence);
        inspectedFiles.push(...nested.inspectedFiles);
        consumedBytes += nested.bytes;
        truncated = truncated || nested.truncated;
        continue;
      }

      const fileStat = await this.tryStat(absolutePath);
      if (!fileStat || !fileStat.isFile()) {
        continue;
      }

      if (consumedBytes + fileStat.size > input.policy.maxBytes) {
        truncated = true;
        break;
      }

      const content = await readFile(absolutePath, 'utf8');
      const filePath = absolutePath.replace(`${repoAbsolutePath}/`, '');
      evidence.push({
        filePath,
        fileSizeBytes: fileStat.size,
        contentSnippet: content.slice(0, 500),
      });
      inspectedFiles.push({
        filePath,
        fileSizeBytes: fileStat.size,
      });
      consumedBytes += fileStat.size;
    }

    const orderedEvidence = evidence.slice().sort((left, right) => left.filePath.localeCompare(right.filePath));
    const orderedInspected = inspectedFiles.slice().sort((left, right) => left.filePath.localeCompare(right.filePath));

    return {
      repoRelativePath: input.repoRelativePath,
      evidence: orderedEvidence,
      inspectedFiles: orderedInspected,
      truncated,
    };
  }

  private async collectDirectoryEvidence(input: {
    readonly absoluteDirectoryPath: string;
    readonly repoAbsolutePath: string;
    readonly maxDepth: number;
    readonly maxFiles: number;
    readonly maxBytes: number;
  }): Promise<{
    readonly evidence: BrownfieldInspectionOutput['evidence'];
    readonly inspectedFiles: BrownfieldInspectionOutput['inspectedFiles'];
    readonly bytes: number;
    readonly truncated: boolean;
  }> {
    const queue: readonly { path: string; depth: number }[] = [{ path: input.absoluteDirectoryPath, depth: 0 }];
    const pending: { path: string; depth: number }[] = [...queue];
    const evidence: Array<BrownfieldInspectionOutput['evidence'][number]> = [];
    const inspectedFiles: Array<BrownfieldInspectionOutput['inspectedFiles'][number]> = [];
    let bytes = 0;
    let truncated = false;

    while (pending.length > 0) {
      const current = pending.shift();
      if (!current) {
        break;
      }
      if (current.depth > input.maxDepth) {
        truncated = true;
        continue;
      }

      const entries = await readdir(current.path, { withFileTypes: true });
      const ordered = entries.slice().sort((left, right) => left.name.localeCompare(right.name));
      for (const entry of ordered) {
        if (evidence.length >= input.maxFiles || bytes >= input.maxBytes) {
          truncated = true;
          break;
        }

        const absolute = resolve(current.path, entry.name);
        if (!absolute.startsWith(`${input.repoAbsolutePath}/`) && absolute !== input.repoAbsolutePath) {
          truncated = true;
          continue;
        }

        if (entry.isDirectory()) {
          pending.push({ path: absolute, depth: current.depth + 1 });
          continue;
        }

        const fileStat = await stat(absolute);
        if (!fileStat.isFile()) {
          continue;
        }

        if (bytes + fileStat.size > input.maxBytes) {
          truncated = true;
          break;
        }

        const content = await readFile(absolute, 'utf8');
        const filePath = absolute.replace(`${input.repoAbsolutePath}/`, '');
        evidence.push({
          filePath,
          fileSizeBytes: fileStat.size,
          contentSnippet: content.slice(0, 500),
        });
        inspectedFiles.push({
          filePath,
          fileSizeBytes: fileStat.size,
        });
        bytes += fileStat.size;
      }
    }

    return {
      evidence,
      inspectedFiles,
      bytes,
      truncated,
    };
  }

  private async tryReadDirectory(path: string): Promise<boolean> {
    try {
      const value = await stat(path);
      return value.isDirectory();
    } catch {
      return false;
    }
  }

  private async tryStat(path: string): Promise<import('node:fs').Stats | null> {
    try {
      return await stat(path);
    } catch {
      return null;
    }
  }
}
