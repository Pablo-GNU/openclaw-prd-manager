import {
  BROWNFIELD_CONTEXT_RULES_VERSION,
  BROWNFIELD_CONTEXT_SCHEMA_VERSION,
  buildBrownfieldSignalId,
  compareBrownfieldSignals,
  dedupeBrownfieldSignals,
  type BrownfieldContext,
  type BrownfieldSignal,
  type BrownfieldUnknown,
} from '../domain/brownfield-context.js';
import type { BrownfieldInspectionEvidence, BrownfieldInspectionOutput } from '../ports/brownfield-inspector-port.js';

export interface BrownfieldDeriveInput {
  readonly featureId: string;
  readonly inspection: BrownfieldInspectionOutput;
}

export class BrownfieldDeriverService {
  public derive(input: BrownfieldDeriveInput): BrownfieldContext {
    const stack: BrownfieldSignal[] = [];
    const architectureHints: BrownfieldSignal[] = [];
    const constraints: BrownfieldSignal[] = [];
    const risks: BrownfieldSignal[] = [];
    const unknowns: BrownfieldUnknown[] = [];

    const orderedEvidence = input.inspection.evidence
      .slice()
      .sort((left, right) => left.filePath.localeCompare(right.filePath));

    for (const evidence of orderedEvidence) {
      const lowerPath = evidence.filePath.toLowerCase();
      const snippet = evidence.contentSnippet.toLowerCase();

      if (lowerPath.endsWith('package.json')) {
        stack.push(this.createSignal('stack', 'Node.js', 'package-json-type-module', evidence));
        continue;
      }

      if (lowerPath.endsWith('tsconfig.json')) {
        constraints.push(this.createSignal('constraints', 'TypeScript strict', 'tsconfig-strict-true', evidence));
        continue;
      }

      if (lowerPath.endsWith('readme.md')) {
        architectureHints.push(this.createSignal('architectureHints', 'Documented architecture', 'readme-architecture-notes', evidence));
        continue;
      }

      if (snippet.includes('todo') || snippet.includes('hack')) {
        risks.push(this.createSignal('risks', 'Potential technical debt', 'todo-or-hack-marker', evidence));
        continue;
      }

      unknowns.push({
        id: `unknown|${this.toToken(evidence.filePath)}`,
        description: `Unsupported evidence at ${evidence.filePath}.`,
        provenance: [evidence.filePath],
      });
    }

    return {
      schemaVersion: BROWNFIELD_CONTEXT_SCHEMA_VERSION,
      rulesVersion: BROWNFIELD_CONTEXT_RULES_VERSION,
      featureId: input.featureId,
      stack: dedupeBrownfieldSignals(stack).slice().sort(compareBrownfieldSignals),
      architectureHints: dedupeBrownfieldSignals(architectureHints).slice().sort(compareBrownfieldSignals),
      constraints: dedupeBrownfieldSignals(constraints).slice().sort(compareBrownfieldSignals),
      risks: dedupeBrownfieldSignals(risks).slice().sort(compareBrownfieldSignals),
      unknowns: dedupeUnknowns(unknowns),
      provenance: {
        repoPath: input.inspection.repoRelativePath,
        inspectedFiles: input.inspection.inspectedFiles
          .slice()
          .sort((left, right) => left.filePath.localeCompare(right.filePath)),
        truncated: input.inspection.truncated,
      },
    };
  }

  private createSignal(
    category: 'stack' | 'architectureHints' | 'constraints' | 'risks',
    label: string,
    evidenceLabel: string,
    evidence: BrownfieldInspectionEvidence,
  ): BrownfieldSignal {
    return {
      id: buildBrownfieldSignalId({
        category,
        label,
        evidence: evidenceLabel,
      }),
      label,
      evidence: evidenceLabel,
      provenance: [evidence.filePath],
    };
  }

  private toToken(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-+/g, '-');
  }
}

const dedupeUnknowns = (unknowns: readonly BrownfieldUnknown[]): readonly BrownfieldUnknown[] => {
  const byId = new Map<string, BrownfieldUnknown>();
  for (const unknown of unknowns) {
    byId.set(unknown.id, {
      ...unknown,
      provenance: [...new Set(unknown.provenance)].sort((left, right) => left.localeCompare(right)),
    });
  }
  return [...byId.values()].sort((left, right) => left.id.localeCompare(right.id));
};
