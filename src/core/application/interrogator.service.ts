import {
  PRD_DIMENSION_ORDER,
  type AssumptionFinding,
  type CoverageGap,
  type FeatureInterrogationContext,
  type InterrogationQuestion,
  type InterrogationReport,
  type PrdDimension,
} from '../domain/interrogation.js';

const DIMENSION_KEYWORDS: Readonly<Record<PrdDimension, readonly string[]>> = {
  goal: ['goal', 'objective', 'outcome'],
  persona: ['persona', 'user', 'customer'],
  scope: ['scope', 'mvp', 'boundary'],
  constraints: ['constraint', 'deadline', 'budget', 'limit'],
  acceptance: ['acceptance', 'criteria', 'definition of done'],
  dependencies: ['dependency', 'depends on', 'integration'],
  risks: ['risk', 'mitigation'],
  rollout: ['rollout', 'launch', 'release'],
};

const DIMENSION_EVIDENCE: Readonly<Record<PrdDimension, string>> = {
  goal: 'Measurable feature goal and success metric',
  persona: 'Primary persona profile and use case evidence',
  scope: 'Scoped feature list with out-of-scope items',
  constraints: 'Hard constraints with ownership and rationale',
  acceptance: 'Acceptance criteria mapped to outcomes',
  dependencies: 'Dependency map with owners and readiness status',
  risks: 'Risk register with mitigation and trigger indicators',
  rollout: 'Rollout strategy with phases and safeguards',
};

const DIMENSION_PRIORITY_WEIGHT: Readonly<Record<PrdDimension, number>> = {
  goal: 100,
  persona: 98,
  scope: 96,
  constraints: 104,
  acceptance: 94,
  dependencies: 92,
  risks: 90,
  rollout: 88,
};

const PHASE_BOOST: Readonly<Record<FeatureInterrogationContext['workflow']['state']['phase'], number>> = {
  backlog: 6,
  draft: 4,
  review: 2,
  done: 0,
};

export interface QuestionIdentityInput {
  readonly dimension: PrdDimension;
  readonly intent: string;
  readonly expectedEvidence: string;
}

interface DraftQuestion {
  readonly key: string;
  readonly dimension: PrdDimension;
  readonly prompt: string;
  readonly rationale: string;
  readonly expectedEvidence: string;
  readonly intent: string;
  readonly assumptionLinked: boolean;
}

export interface DeterministicInterrogatorService {
  generate(context: FeatureInterrogationContext, at?: string): InterrogationReport;
}

export class DeterministicInterrogatorServiceImpl implements DeterministicInterrogatorService {
  public generate(context: FeatureInterrogationContext, at = new Date().toISOString()): InterrogationReport {
    const coverage = analyzeCoverage(context);
    const assumptions = extractAssumptions(context.source.assumptions);
    const drafts = synthesizeQuestions(coverage, assumptions, context.source.summary, context.source.brownfieldSignalsUsed ?? 0);
    const deduped = dedupeQuestions(drafts, context.prior);
    const questions = prioritizeQuestions(deduped, context.workflow.state.phase);
    const resolvedQuestionKeys = context.prior?.resolvedQuestionKeys ?? [];

    const assumptionsWithLinks = assumptions.map((assumption) => ({
      ...assumption,
      relatedQuestionKeys: questions
        .filter((question) => question.rationale.toLowerCase().includes('assumption'))
        .map((question) => question.key),
    }));

    return {
      schemaVersion: 1,
      featureId: context.feature.featureId,
      generatedAt: at,
      coverage,
      assumptions: assumptionsWithLinks,
      questions,
      openQuestionKeys: questions.map((question) => question.key),
      resolvedQuestionKeys,
      source: {
        summary: context.source.summary,
        constraints: [...context.source.constraints],
        assumptions: [...context.source.assumptions],
        ...(context.source.brownfieldSignalsUsed !== undefined
          ? { brownfieldSignalsUsed: context.source.brownfieldSignalsUsed }
          : {}),
      },
    };
  }
}

export const createDeterministicInterrogatorService = (): DeterministicInterrogatorService =>
  new DeterministicInterrogatorServiceImpl();

export const createQuestionIdentity = (input: QuestionIdentityInput): string => {
  const normalizedIntent = normalizeText(input.intent);
  const normalizedEvidence = normalizeText(input.expectedEvidence);
  return `${input.dimension}|${normalizedIntent}|${normalizedEvidence}`;
};

const analyzeCoverage = (context: FeatureInterrogationContext): readonly CoverageGap[] =>
  PRD_DIMENSION_ORDER.map((dimension) => {
    const status = resolveCoverageStatus(context, dimension);
    return {
      dimension,
      status,
      reason: coverageReason(dimension, status),
    };
  });

const resolveCoverageStatus = (context: FeatureInterrogationContext, dimension: PrdDimension): CoverageGap['status'] => {
  if (dimension === 'goal') {
    return context.source.summary.trim().length > 0 ? 'covered' : 'missing';
  }

  if (dimension === 'constraints') {
    return context.source.constraints.length > 0 ? 'covered' : 'missing';
  }

  const haystack = `${context.source.summary} ${context.source.constraints.join(' ')}`.toLowerCase();
  const keywords = DIMENSION_KEYWORDS[dimension];
  return keywords.some((keyword) => haystack.includes(keyword)) ? 'covered' : 'missing';
};

const coverageReason = (dimension: PrdDimension, status: CoverageGap['status']): string => {
  if (status === 'covered') {
    return `${dimension} has explicit evidence.`;
  }

  if (status === 'weak') {
    return `${dimension} evidence is weak and requires hardening.`;
  }

  return `${dimension} evidence is missing from provided context.`;
};

const synthesizeQuestions = (
  coverage: readonly CoverageGap[],
  assumptions: readonly AssumptionFinding[],
  summary: string,
  brownfieldSignalsUsed: number,
): readonly DraftQuestion[] => {
  const missingQuestions = coverage
    .filter((item) => item.status !== 'covered')
    .map((item) => {
      const intent = `Clarify ${item.dimension} details`;
      const expectedEvidence = DIMENSION_EVIDENCE[item.dimension];
      const key = createQuestionIdentity({
        dimension: item.dimension,
        intent,
        expectedEvidence,
      });

      return {
        key,
        dimension: item.dimension,
        prompt: `What concrete evidence defines ${item.dimension} for this feature?`,
        rationale: `${item.dimension} is currently ${item.status}.`,
        expectedEvidence,
        intent,
        assumptionLinked: false,
      } satisfies DraftQuestion;
    });

  const assumptionQuestions = assumptions.map((assumption) => {
    const intent = `Validate assumption ${assumption.statement}`;
    const expectedEvidence = 'Validation experiment or data proving the assumption';

    return {
      key: createQuestionIdentity({
        dimension: 'constraints',
        intent,
        expectedEvidence,
      }),
      dimension: 'constraints',
      prompt: `How will we validate this assumption: ${assumption.statement}?`,
      rationale: `Assumption needs verification: ${assumption.reason}`,
      expectedEvidence,
      intent,
      assumptionLinked: true,
    } satisfies DraftQuestion;
  });

  const summaryQuestions = inferSummaryDrivenQuestions(summary);

  const brownfieldQuestion: readonly DraftQuestion[] =
    brownfieldSignalsUsed > 0
      ? [
          {
            key: createQuestionIdentity({
              dimension: 'constraints',
              intent: 'Validate brownfield contextual signals',
              expectedEvidence: 'Mapping between brownfield signals and PRD constraints',
            }),
            dimension: 'constraints',
            prompt: 'How do brownfield contextual signals constrain feature delivery decisions?',
            rationale: 'Brownfield context is present and must be consumed explicitly.',
            expectedEvidence: 'Mapping between brownfield signals and PRD constraints',
            intent: 'Validate brownfield contextual signals',
            assumptionLinked: false,
          },
        ]
      : [];

  return [...missingQuestions, ...assumptionQuestions, ...summaryQuestions, ...brownfieldQuestion];
};

const dedupeQuestions = (
  questions: readonly DraftQuestion[],
  prior: FeatureInterrogationContext['prior'],
): readonly DraftQuestion[] => {
  const resolvedSet = new Set(prior?.resolvedQuestionKeys ?? []);
  const openSet = new Set(prior?.openQuestionKeys ?? []);
  const seen = new Set<string>();
  const deduped: DraftQuestion[] = [];

  for (const question of questions) {
    if (resolvedSet.has(question.key)) {
      continue;
    }

    if (seen.has(question.key)) {
      continue;
    }

    seen.add(question.key);

    if (openSet.has(question.key) || !openSet.has(question.key)) {
      deduped.push(question);
    }
  }

  return deduped;
};

const prioritizeQuestions = (
  questions: readonly DraftQuestion[],
  phase: FeatureInterrogationContext['workflow']['state']['phase'],
): readonly InterrogationQuestion[] => {
  const phaseBoost = PHASE_BOOST[phase];

  return questions
    .map((question) => {
      const base = DIMENSION_PRIORITY_WEIGHT[question.dimension];
      const assumptionBoost = question.assumptionLinked ? 5 : 0;
      return {
        key: question.key,
        dimension: question.dimension,
        prompt: question.prompt,
        rationale: question.rationale,
        expectedEvidence: question.expectedEvidence,
        priority: base + phaseBoost + assumptionBoost,
      } satisfies InterrogationQuestion;
    })
    .sort((left, right) => {
      if (right.priority !== left.priority) {
        return right.priority - left.priority;
      }

      const leftDimensionIndex = PRD_DIMENSION_ORDER.indexOf(left.dimension);
      const rightDimensionIndex = PRD_DIMENSION_ORDER.indexOf(right.dimension);
      if (leftDimensionIndex !== rightDimensionIndex) {
        return leftDimensionIndex - rightDimensionIndex;
      }

      return left.key.localeCompare(right.key);
    });
};

const extractAssumptions = (sourceAssumptions: readonly string[]): readonly AssumptionFinding[] => {
  const seen = new Set<string>();
  const findings: AssumptionFinding[] = [];

  for (const statement of sourceAssumptions) {
    const normalized = normalizeText(statement);
    if (!normalized || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);

    findings.push({
      key: `assumption|${normalized}`,
      statement: statement.trim(),
      reason: 'Unverified claim present in source context.',
      verificationNeed: 'Provide measurable validation evidence before commitment.',
      relatedQuestionKeys: [],
    });
  }

  return findings;
};

const normalizeText = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ');

const inferSummaryDrivenQuestions = (summary: string): readonly DraftQuestion[] => {
  const normalizedSummary = normalizeText(summary);
  if (!normalizedSummary.includes('delivery boundaries')) {
    return [];
  }

  const intent = 'Clarify scope details with delivery boundaries';
  const expectedEvidence = 'Scope boundaries with delivery boundaries and milestone ownership';
  return [
    {
      key: createQuestionIdentity({
        dimension: 'scope',
        intent,
        expectedEvidence,
      }),
      dimension: 'scope',
      prompt: 'Which delivery boundaries define scope trade-offs for this feature?',
      rationale: 'Summary references delivery boundaries that need explicit scope proof.',
      expectedEvidence,
      intent,
      assumptionLinked: false,
    },
  ];
};
