import type { InterrogationQuestion } from '../domain/interrogation.js';
import {
  PRD_MERGE_VERSION,
  STRUCTURED_PRD_SCHEMA_VERSION,
  type StructuredPrd,
  type StructuredPrdCore,
  type StructuredPrdMergeInput,
  type StructuredPrdPath,
} from '../domain/structured-prd.js';

const DEFAULT_PROTECTED_PATHS: readonly StructuredPrdPath[] = ['prd.problem'];

const PRD_PATH_ORDER: readonly StructuredPrdPath[] = [
  'prd.problem',
  'prd.goals',
  'prd.personas',
  'prd.scope',
  'prd.constraints',
  'prd.acceptance',
  'prd.dependencies',
  'prd.risks',
  'prd.rollout',
];

export interface StructuredPrdMergeOptions {
  readonly at: string;
  readonly unlockedPaths?: readonly StructuredPrdPath[];
  readonly incomingPrd?: StructuredPrdCore;
}

export interface StructuredPrdMergerService {
  merge(existing: StructuredPrd, input: StructuredPrdMergeInput, options: StructuredPrdMergeOptions): StructuredPrd;
}

export const createStructuredPrdMergerService = (): StructuredPrdMergerService => ({
  merge(existing, input, options) {
    const unlockedSet = new Set(options.unlockedPaths ?? input.unlockedPaths ?? []);
    const priorProtectedPaths = existing.meta.protectedPaths;
    const nextProtectedPaths = dedupeAndSortPaths([
      ...(input.defaultProtectedPaths ?? DEFAULT_PROTECTED_PATHS),
      ...priorProtectedPaths,
    ]);

    const incomingPrd = options.incomingPrd ?? createDefaultIncomingPrd(existing, input);
    const appliedPrd = applyPrdMerge(existing.prd, incomingPrd, nextProtectedPaths, unlockedSet);

    const context = {
      sourceSummary: input.sourceSummary,
      sourceConstraints: [...input.sourceConstraints],
      sourceAssumptions: [...input.sourceAssumptions],
      coverage: [...input.coverage],
    };

    const openQuestionSet = new Set(input.openQuestionKeys);
    const questionByKey = new Map(input.questions.map((question) => [question.key, question]));
    const orderedOpenQuestions: InterrogationQuestion[] = [];
    for (const key of input.openQuestionKeys) {
      if (!openQuestionSet.has(key)) {
        continue;
      }
      const question = questionByKey.get(key);
      if (question) {
        orderedOpenQuestions.push(question);
      }
    }

    const candidate: StructuredPrd = {
      schemaVersion: STRUCTURED_PRD_SCHEMA_VERSION,
      featureId: existing.featureId,
      prd: appliedPrd.value,
      context,
      openQuestions: orderedOpenQuestions,
      changelog: existing.changelog,
      meta: {
        updatedAt: options.at,
        mergeVersion: PRD_MERGE_VERSION,
        sourceInterrogationGeneratedAt: input.generatedAt,
        protectedPaths: nextProtectedPaths,
        protectionEvents: appliedPrd.protectionEvents,
      },
    };

    const changed = fingerprintContent(existing) !== fingerprintContent(candidate);

    if (!changed) {
      return {
        ...existing,
        meta: {
          ...existing.meta,
          protectionEvents: appliedPrd.protectionEvents,
          protectedPaths: nextProtectedPaths,
        },
      };
    }

    const changelogKind = appliedPrd.protectionEvents.length > 0 ? 'protected_conflict' : existing.changelog.length === 0 ? 'initialized' : 'merged';
    const summary =
      changelogKind === 'protected_conflict'
        ? 'Merge kept protected content from previous structured PRD state.'
        : existing.changelog.length === 0
          ? 'Structured PRD initialized from interrogation context.'
          : 'Structured PRD merged from latest interrogation context.';

    return {
      ...candidate,
      changelog: [...existing.changelog, { at: options.at, kind: changelogKind, summary }],
    };
  },
});

export const createInitialStructuredPrd = (input: StructuredPrdMergeInput, options: { readonly at: string }): StructuredPrd => {
  const protectedPaths = dedupeAndSortPaths(input.defaultProtectedPaths ?? DEFAULT_PROTECTED_PATHS);
  const emptyPrd: StructuredPrdCore = {
    problem: input.sourceSummary,
    goals: [],
    personas: [],
    scope: [],
    constraints: [...input.sourceConstraints],
    acceptance: [],
    dependencies: [],
    risks: [],
    rollout: [],
  };

  const openQuestionSet = new Set(input.openQuestionKeys);
  const openQuestions = input.questions.filter((question) => openQuestionSet.has(question.key));

  return {
    schemaVersion: STRUCTURED_PRD_SCHEMA_VERSION,
    featureId: input.featureId,
    prd: emptyPrd,
    context: {
      sourceSummary: input.sourceSummary,
      sourceConstraints: [...input.sourceConstraints],
      sourceAssumptions: [...input.sourceAssumptions],
      coverage: [...input.coverage],
    },
    openQuestions,
    changelog: [
      {
        at: options.at,
        kind: 'initialized',
        summary: 'Structured PRD initialized from interrogation context.',
      },
    ],
    meta: {
      updatedAt: options.at,
      mergeVersion: PRD_MERGE_VERSION,
      sourceInterrogationGeneratedAt: input.generatedAt,
      protectedPaths,
      protectionEvents: [],
    },
  };
};

const createDefaultIncomingPrd = (existing: StructuredPrd, input: StructuredPrdMergeInput): StructuredPrdCore => ({
  ...existing.prd,
  problem: existing.prd.problem,
  constraints: input.sourceConstraints.length > 0 ? [...input.sourceConstraints] : existing.prd.constraints,
});

const applyPrdMerge = (
  existing: StructuredPrdCore,
  incoming: StructuredPrdCore,
  protectedPaths: readonly StructuredPrdPath[],
  unlockedSet: ReadonlySet<string>,
): {
  readonly value: StructuredPrdCore;
  readonly protectionEvents: StructuredPrd['meta']['protectionEvents'];
} => {
  type MutableStructuredPrdCore = {
    -readonly [Key in keyof StructuredPrdCore]: StructuredPrdCore[Key];
  };

  const protectionEvents: StructuredPrd['meta']['protectionEvents'][number][] = [];
  const protectedSet = new Set(protectedPaths);
  const nextPrd: MutableStructuredPrdCore = {
    problem: existing.problem,
    goals: existing.goals,
    personas: existing.personas,
    scope: existing.scope,
    constraints: existing.constraints,
    acceptance: existing.acceptance,
    dependencies: existing.dependencies,
    risks: existing.risks,
    rollout: existing.rollout,
  };

  for (const path of PRD_PATH_ORDER) {
    const key = path.replace('prd.', '') as keyof StructuredPrdCore;
    const existingValue = existing[key];
    const incomingValue = incoming[key];
    const isProtected = protectedSet.has(path) && !unlockedSet.has(path);

    if (isProtected && !isEqual(existingValue, incomingValue)) {
      protectionEvents.push({ path, keptExisting: true });
      continue;
    }

    const cloned = clonePrdValue(incomingValue);
    switch (key) {
      case 'problem':
        nextPrd.problem = cloned as string;
        break;
      case 'goals':
        nextPrd.goals = cloned as readonly string[];
        break;
      case 'personas':
        nextPrd.personas = cloned as readonly string[];
        break;
      case 'scope':
        nextPrd.scope = cloned as readonly string[];
        break;
      case 'constraints':
        nextPrd.constraints = cloned as readonly string[];
        break;
      case 'acceptance':
        nextPrd.acceptance = cloned as readonly string[];
        break;
      case 'dependencies':
        nextPrd.dependencies = cloned as readonly string[];
        break;
      case 'risks':
        nextPrd.risks = cloned as readonly string[];
        break;
      case 'rollout':
        nextPrd.rollout = cloned as readonly string[];
        break;
    }
  }

  return {
    value: nextPrd,
    protectionEvents,
  };
};

const clonePrdValue = (value: string | readonly string[]): string | readonly string[] =>
  Array.isArray(value) ? [...value] : value;

const isEqual = (left: string | readonly string[], right: string | readonly string[]): boolean => {
  if (typeof left === 'string' && typeof right === 'string') {
    return left === right;
  }

  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => value === right[index]);
};

const fingerprintContent = (value: StructuredPrd): string =>
  JSON.stringify({
    schemaVersion: value.schemaVersion,
    featureId: value.featureId,
    prd: value.prd,
    context: value.context,
    openQuestions: value.openQuestions,
    protectedPaths: value.meta.protectedPaths,
    sourceInterrogationGeneratedAt: value.meta.sourceInterrogationGeneratedAt,
  });

const dedupeAndSortPaths = (paths: readonly StructuredPrdPath[]): readonly StructuredPrdPath[] => {
  const unique = [...new Set(paths)];
  unique.sort((left, right) => PRD_PATH_ORDER.indexOf(left) - PRD_PATH_ORDER.indexOf(right));
  return unique;
};
