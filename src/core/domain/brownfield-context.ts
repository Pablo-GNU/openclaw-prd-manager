export const BROWNFIELD_CONTEXT_SCHEMA_VERSION = 1 as const;
export const BROWNFIELD_CONTEXT_RULES_VERSION = 1 as const;

export type BrownfieldSignalCategory = 'stack' | 'architectureHints' | 'constraints' | 'risks';

export interface BrownfieldSignal {
  readonly id: string;
  readonly label: string;
  readonly evidence: string;
  readonly provenance: readonly string[];
}

export interface BrownfieldUnknown {
  readonly id: string;
  readonly description: string;
  readonly provenance: readonly string[];
}

export interface BrownfieldProvenanceFile {
  readonly filePath: string;
  readonly fileSizeBytes: number;
}

export interface BrownfieldContext {
  readonly schemaVersion: typeof BROWNFIELD_CONTEXT_SCHEMA_VERSION;
  readonly rulesVersion: typeof BROWNFIELD_CONTEXT_RULES_VERSION;
  readonly featureId: string;
  readonly stack: readonly BrownfieldSignal[];
  readonly architectureHints: readonly BrownfieldSignal[];
  readonly constraints: readonly BrownfieldSignal[];
  readonly risks: readonly BrownfieldSignal[];
  readonly unknowns: readonly BrownfieldUnknown[];
  readonly provenance: {
    readonly repoPath: string;
    readonly inspectedFiles: readonly BrownfieldProvenanceFile[];
    readonly truncated: boolean;
  };
}

export interface BrownfieldSignalIdentityInput {
  readonly category: BrownfieldSignalCategory;
  readonly label: string;
  readonly evidence: string;
}

export const buildBrownfieldSignalId = (input: BrownfieldSignalIdentityInput): string =>
  [input.category, toCanonicalToken(input.label), toCanonicalToken(input.evidence)].join('|');

export const compareBrownfieldSignals = (left: BrownfieldSignal, right: BrownfieldSignal): number =>
  left.id.localeCompare(right.id);

export const dedupeBrownfieldSignals = <T extends BrownfieldSignal>(signals: readonly T[]): readonly T[] => {
  const dedupedById = new Map<string, T>();
  for (const signal of signals) {
    const existing = dedupedById.get(signal.id);
    if (!existing) {
      dedupedById.set(signal.id, {
        ...signal,
        provenance: [...new Set(signal.provenance)].sort((left, right) => left.localeCompare(right)),
      });
      continue;
    }

    dedupedById.set(signal.id, {
      ...existing,
      provenance: [...new Set([...existing.provenance, ...signal.provenance])].sort((left, right) =>
        left.localeCompare(right),
      ),
    });
  }

  return [...dedupedById.values()];
};

const toCanonicalToken = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
