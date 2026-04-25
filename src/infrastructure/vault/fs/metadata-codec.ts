import {
  BROWNFIELD_CONTEXT_RULES_VERSION,
  BROWNFIELD_CONTEXT_SCHEMA_VERSION,
  type BrownfieldContext,
  type BrownfieldSignal,
  type BrownfieldUnknown,
} from '../../../core/domain/brownfield-context.js';
import {
  assertFeatureArtifactId,
  assertVersionSpec,
  buildVersionMismatchError,
  type ArtifactVersionSpec,
} from '../../../core/domain/artifact-contract.js';
import {
  normalizeRepoBindingPath,
  type FeatureMeta,
  type ProjectMeta,
  type RepoBinding,
  type WorkflowMeta,
} from '../../../core/domain/metadata.js';
import {
  INTERROGATION_SCHEMA_VERSION,
  type AssumptionFinding,
  type CoverageGap,
  type InterrogationQuestion,
  type InterrogationReport,
  type InterrogationSource,
  type PrdDimension,
} from '../../../core/domain/interrogation.js';
import {
  RISK_CHALLENGE_RULES_VERSION,
  RISK_CHALLENGE_SCHEMA_VERSION,
  type RiskChallengeBlockerProposal,
  type RiskChallengeQuestionProposal,
  type RiskContradiction,
  type RiskChallengeReport,
  type RiskChallengeReportMeta,
  type RiskChallengeFinding,
  type RiskyAssumptionFinding,
} from '../../../core/domain/risk-challenge.js';
import {
  RESEARCH_ANALYST_RULES_VERSION,
  RESEARCH_ANALYST_SCHEMA_VERSION,
  type ResearchAnalystReport,
  type ResearchFinding,
  type ResearchImplication,
  type ResearchPriority,
  type ResearchQuestion,
  type ResearchTriggerDecision,
  type ResearchTriggerReason,
} from '../../../core/domain/research-analyst.js';
import {
  PRD_SCORING_VERSION,
  PRD_VALIDATION_SCHEMA_VERSION,
  STRUCTURED_PRD_SCHEMA_VERSION,
  type PrdValidationBlocker,
  type PrdValidationReport,
  type StructuredPrd,
  type StructuredPrdPath,
  type ValidationRecommendation,
} from '../../../core/domain/structured-prd.js';
import {
  err,
  ok,
  type MetadataParseError,
  type MetadataSerializeError,
  type MetadataVersionMismatchError,
  type Result,
} from '../../../core/domain/result.js';
import type { WorkflowState } from '../../../core/domain/workflow.js';

export interface MetadataCodec {
  serializeProject(meta: ProjectMeta): Result<string, MetadataSerializeError>;
  parseProject(raw: string): Result<ProjectMeta, MetadataParseError>;
  serializeFeature(meta: FeatureMeta): Result<string, MetadataSerializeError>;
  parseFeature(raw: string): Result<FeatureMeta, MetadataParseError>;
  serializeWorkflow(meta: WorkflowMeta): Result<string, MetadataSerializeError>;
  parseWorkflow(raw: string): Result<WorkflowMeta, MetadataParseError>;
  serializeInterrogation(
    report: InterrogationReport,
  ): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parseInterrogation(raw: string): Result<InterrogationReport, MetadataParseError | MetadataVersionMismatchError>;
  serializeStructuredPrd(value: StructuredPrd): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parseStructuredPrd(raw: string): Result<StructuredPrd, MetadataParseError | MetadataVersionMismatchError>;
  serializePrdValidationReport(
    value: PrdValidationReport,
  ): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parsePrdValidationReport(raw: string): Result<PrdValidationReport, MetadataParseError | MetadataVersionMismatchError>;
  serializeRiskChallengeReport(
    value: RiskChallengeReport,
  ): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parseRiskChallengeReport(raw: string): Result<RiskChallengeReport, MetadataParseError | MetadataVersionMismatchError>;
  serializeResearchAnalystReport(
    value: ResearchAnalystReport,
  ): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parseResearchAnalystReport(
    raw: string,
  ): Result<ResearchAnalystReport, MetadataParseError | MetadataVersionMismatchError>;
  serializeBrownfieldContext(
    value: BrownfieldContext,
  ): Result<string, MetadataSerializeError | MetadataVersionMismatchError>;
  parseBrownfieldContext(raw: string): Result<BrownfieldContext, MetadataParseError | MetadataVersionMismatchError>;
}

export const createJsonMetadataCodec = (): MetadataCodec => ({
  serializeProject: (meta) => serialize(meta),
  parseProject: (raw) => parseProjectMeta(raw),
  serializeFeature: (meta) => serialize(meta),
  parseFeature: (raw) => parseFeatureMeta(raw),
  serializeWorkflow: (meta) => serialize(meta),
  parseWorkflow: (raw) => parseWorkflowMeta(raw),
  serializeInterrogation: (report) => serializeInterrogation(report),
  parseInterrogation: (raw) => parseInterrogationReport(raw),
  serializeStructuredPrd: (value) => serializeStructuredPrd(value),
  parseStructuredPrd: (raw) => parseStructuredPrd(raw),
  serializePrdValidationReport: (value) => serializePrdValidationReport(value),
  parsePrdValidationReport: (raw) => parsePrdValidationReport(raw),
  serializeRiskChallengeReport: (value) => serializeRiskChallengeReport(value),
  parseRiskChallengeReport: (raw) => parseRiskChallengeReport(raw),
  serializeResearchAnalystReport: (value) => serializeResearchAnalystReport(value),
  parseResearchAnalystReport: (raw) => parseResearchAnalystReport(raw),
  serializeBrownfieldContext: (value) => serializeBrownfieldContext(value),
  parseBrownfieldContext: (raw) => parseBrownfieldContext(raw),
});

const INTERROGATION_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'interrogation',
  field: 'schemaVersion',
  expected: INTERROGATION_SCHEMA_VERSION,
};

const STRUCTURED_PRD_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'structured_prd',
  field: 'schemaVersion',
  expected: STRUCTURED_PRD_SCHEMA_VERSION,
};

const PRD_VALIDATION_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'prd_validation',
  field: 'schemaVersion',
  expected: PRD_VALIDATION_SCHEMA_VERSION,
};

const PRD_SCORING_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'prd_validation',
  field: 'scoringVersion',
  expected: PRD_SCORING_VERSION,
};

const RISK_CHALLENGE_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'risk_challenge',
  field: 'schemaVersion',
  expected: RISK_CHALLENGE_SCHEMA_VERSION,
};

const RISK_CHALLENGE_RULES_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'risk_challenge',
  field: 'rulesVersion',
  expected: RISK_CHALLENGE_RULES_VERSION,
};

const RESEARCH_ANALYST_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'research_analyst',
  field: 'schemaVersion',
  expected: RESEARCH_ANALYST_SCHEMA_VERSION,
};

const RESEARCH_ANALYST_RULES_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'research_analyst',
  field: 'rulesVersion',
  expected: RESEARCH_ANALYST_RULES_VERSION,
};

const BROWNFIELD_SCHEMA_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'brownfield_context',
  field: 'schemaVersion',
  expected: BROWNFIELD_CONTEXT_SCHEMA_VERSION,
};

const BROWNFIELD_RULES_VERSION_SPEC: ArtifactVersionSpec = {
  artifact: 'brownfield_context',
  field: 'rulesVersion',
  expected: BROWNFIELD_CONTEXT_RULES_VERSION,
};

const assertSerializeVersion = (
  spec: ArtifactVersionSpec,
  received: number,
): Result<true, MetadataVersionMismatchError> => {
  if (received !== spec.expected) {
    return err(buildVersionMismatchError(spec, received));
  }

  return ok(true);
};

const serialize = <T extends object>(value: T): Result<string, MetadataSerializeError> => {
  try {
    return ok(`${JSON.stringify(value, null, 2)}\n`);
  } catch (error: unknown) {
    return err({
      kind: 'metadata_serialize_error',
      message: error instanceof Error ? error.message : 'Unable to serialize metadata.',
    });
  }
};

const parseProjectMeta = (raw: string): Result<ProjectMeta, MetadataParseError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  if (!isString(payload.projectId) || !isString(payload.slug) || !isString(payload.name)) {
    return parseError('Project metadata missing required fields.');
  }

  if (!isString(payload.createdAt) || !isString(payload.updatedAt)) {
    return parseError('Project metadata timestamps are invalid.');
  }

  let repoBinding: RepoBinding | undefined;
  if ('repoBinding' in payload && payload.repoBinding !== undefined) {
    const candidate = payload.repoBinding;
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      return parseError('Project metadata repo binding is invalid.');
    }

    const pathCandidate = (candidate as Record<string, unknown>).relativeRepoPath;
    if (!isString(pathCandidate)) {
      return parseError('Project metadata repo binding relativeRepoPath is invalid.');
    }

    const normalizedBinding = normalizeRepoBindingPath(pathCandidate);
    if (!normalizedBinding.ok) {
      return parseError(`Project metadata repo binding is invalid: ${normalizedBinding.error.issue}`);
    }

    repoBinding = normalizedBinding.value;
  }

  return ok({
    projectId: payload.projectId,
    slug: payload.slug,
    name: payload.name,
    ...(repoBinding ? { repoBinding } : {}),
    createdAt: payload.createdAt,
    updatedAt: payload.updatedAt,
  });
};

const parseFeatureMeta = (raw: string): Result<FeatureMeta, MetadataParseError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  if (
    !isString(payload.featureId) ||
    !isString(payload.projectId) ||
    !isString(payload.slug) ||
    !isString(payload.title)
  ) {
    return parseError('Feature metadata missing required fields.');
  }

  if (!isString(payload.createdAt) || !isString(payload.updatedAt)) {
    return parseError('Feature metadata timestamps are invalid.');
  }

  return ok({
    featureId: payload.featureId,
    projectId: payload.projectId,
    slug: payload.slug,
    title: payload.title,
    createdAt: payload.createdAt,
    updatedAt: payload.updatedAt,
  });
};

const parseWorkflowMeta = (raw: string): Result<WorkflowMeta, MetadataParseError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  if (!isString(payload.featureId) || !isString(payload.updatedAt)) {
    return parseError('Workflow metadata missing required fields.');
  }

  const state = payload.state;
  if (!isWorkflowState(state)) {
    return parseError('Workflow state is invalid.');
  }

  return ok({
    featureId: payload.featureId,
    state,
    updatedAt: payload.updatedAt,
  });
};

const serializeInterrogation = (
  report: InterrogationReport,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(INTERROGATION_SCHEMA_VERSION_SPEC, report.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  return serialize(report);
};

const parseInterrogationReport = (
  raw: string,
): Result<InterrogationReport, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    INTERROGATION_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'Interrogation report schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'Interrogation report featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }

  if (!isString(payload.generatedAt)) {
    return parseError('Interrogation report generatedAt is invalid.');
  }

  if (!isCoverage(payload.coverage) || !isAssumptions(payload.assumptions) || !isQuestions(payload.questions)) {
    return parseError('Interrogation report collections are invalid.');
  }

  if (!isStringArray(payload.openQuestionKeys) || !isStringArray(payload.resolvedQuestionKeys)) {
    return parseError('Interrogation report question key summaries are invalid.');
  }

  if (!isInterrogationSource(payload.source)) {
    return parseError('Interrogation report source snapshot is invalid.');
  }

  return ok({
    schemaVersion: INTERROGATION_SCHEMA_VERSION,
    featureId: featureId.value,
    generatedAt: payload.generatedAt,
    coverage: payload.coverage,
    assumptions: payload.assumptions,
    questions: payload.questions,
    openQuestionKeys: payload.openQuestionKeys,
    resolvedQuestionKeys: payload.resolvedQuestionKeys,
    source: payload.source,
  });
};

const serializeStructuredPrd = (
  value: StructuredPrd,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(STRUCTURED_PRD_SCHEMA_VERSION_SPEC, value.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  return serialize(value);
};

const parseStructuredPrd = (
  raw: string,
): Result<StructuredPrd, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    STRUCTURED_PRD_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'Structured PRD schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'Structured PRD featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }

  if (!isStructuredPrdCore(payload.prd)) {
    return parseError('Structured PRD core fields are invalid.');
  }

  if (!isStructuredPrdContext(payload.context)) {
    return parseError('Structured PRD context is invalid.');
  }

  if (!isQuestions(payload.openQuestions)) {
    return parseError('Structured PRD openQuestions are invalid.');
  }

  if (!isStructuredPrdChangelog(payload.changelog)) {
    return parseError('Structured PRD changelog is invalid.');
  }

  if (!isStructuredPrdMeta(payload.meta)) {
    return parseError('Structured PRD meta is invalid.');
  }

  return ok({
    schemaVersion: STRUCTURED_PRD_SCHEMA_VERSION,
    featureId: featureId.value,
    prd: payload.prd,
    context: payload.context,
    openQuestions: payload.openQuestions,
    changelog: payload.changelog,
    meta: payload.meta,
  });
};

const serializePrdValidationReport = (
  value: PrdValidationReport,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(PRD_VALIDATION_SCHEMA_VERSION_SPEC, value.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const scoringCheck = assertSerializeVersion(PRD_SCORING_VERSION_SPEC, value.meta.scoringVersion);
  if (!scoringCheck.ok) {
    return scoringCheck;
  }

  return serialize(value);
};

const parsePrdValidationReport = (
  raw: string,
): Result<PrdValidationReport, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    PRD_VALIDATION_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'PRD validation report schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'PRD validation report featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }

  if (typeof payload.readinessScore !== 'number') {
    return parseError('PRD validation report readinessScore is invalid.');
  }

  if (!isPrdDimensionScores(payload.dimensionScores)) {
    return parseError('PRD validation report dimensionScores are invalid.');
  }

  if (!isPrdValidationBlockers(payload.blockers)) {
    return parseError('PRD validation report blockers are invalid.');
  }

  if (!isValidationRecommendation(payload.recommendedStatus)) {
    return parseError('PRD validation report recommendedStatus is invalid.');
  }

  const metaPayload = payload.meta;
  if (typeof metaPayload !== 'object' || metaPayload === null || Array.isArray(metaPayload)) {
    return parseError('PRD validation report meta is invalid.');
  }

  const scoringCheck = assertVersionSpec(
    PRD_SCORING_VERSION_SPEC,
    (metaPayload as Record<string, unknown>).scoringVersion,
    'PRD validation report scoringVersion is invalid.',
  );
  if (!scoringCheck.ok) {
    return scoringCheck;
  }

  if (!isPrdValidationMeta(payload.meta)) {
    return parseError('PRD validation report meta is invalid.');
  }

  return ok({
    schemaVersion: PRD_VALIDATION_SCHEMA_VERSION,
    featureId: featureId.value,
    dimensionScores: payload.dimensionScores,
    readinessScore: payload.readinessScore,
    blockers: payload.blockers,
    recommendedStatus: payload.recommendedStatus,
    meta: payload.meta,
  });
};

const serializeRiskChallengeReport = (
  value: RiskChallengeReport,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(RISK_CHALLENGE_SCHEMA_VERSION_SPEC, value.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const rulesCheck = assertSerializeVersion(RISK_CHALLENGE_RULES_VERSION_SPEC, value.meta.rulesVersion);
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  return serialize(value);
};

const parseRiskChallengeReport = (
  raw: string,
): Result<RiskChallengeReport, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    RISK_CHALLENGE_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'Risk challenge report schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'Risk challenge report featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }

  const contradictions = payload.contradictions;
  if (!isRiskContradictions(contradictions)) {
    return parseError('Risk challenge contradictions are invalid.');
  }

  const riskyAssumptions = payload.riskyAssumptions;
  if (!isRiskyAssumptions(riskyAssumptions)) {
    return parseError('Risk challenge riskyAssumptions are invalid.');
  }

  if (!isRiskChallengeBlockerProposals(payload.proposedBlockers)) {
    return parseError('Risk challenge proposedBlockers are invalid.');
  }

  if (!isRiskChallengeQuestionProposals(payload.proposedQuestions)) {
    return parseError('Risk challenge proposedQuestions are invalid.');
  }

  const metaCandidate = payload.meta;
  if (typeof metaCandidate !== 'object' || metaCandidate === null || Array.isArray(metaCandidate)) {
    return parseError('Risk challenge report meta is invalid.');
  }

  const rulesCheck = assertVersionSpec(
    RISK_CHALLENGE_RULES_VERSION_SPEC,
    (metaCandidate as Record<string, unknown>).rulesVersion,
    'Risk challenge report rulesVersion is invalid.',
  );
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  if (!isRiskChallengeMeta(payload.meta)) {
    return parseError('Risk challenge report meta is invalid.');
  }

  return ok({
    schemaVersion: RISK_CHALLENGE_SCHEMA_VERSION,
    featureId: featureId.value,
    contradictions,
    riskyAssumptions,
    proposedBlockers: payload.proposedBlockers,
    proposedQuestions: payload.proposedQuestions,
    meta: payload.meta,
  });
};

const serializeResearchAnalystReport = (
  value: ResearchAnalystReport,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(RESEARCH_ANALYST_SCHEMA_VERSION_SPEC, value.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const rulesCheck = assertSerializeVersion(RESEARCH_ANALYST_RULES_VERSION_SPEC, value.meta.rulesVersion);
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  return serialize(value);
};

const parseResearchAnalystReport = (
  raw: string,
): Result<ResearchAnalystReport, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    RESEARCH_ANALYST_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'Research analyst report schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'Research analyst report featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }

  if (!isResearchFindings(payload.findings)) {
    return parseError('Research analyst report findings are invalid.');
  }

  const findings = payload.findings.map((finding) => ({
    id: finding.id,
    dimension: finding.dimension,
    theme: finding.theme,
    claim: finding.claim,
    confidence: finding.confidence,
    evidenceType: finding.evidenceType,
    source: {
      label: finding.source.label,
      reference: finding.source.reference,
      capturedAt: finding.source.capturedAt,
    },
  }));
  if (!isResearchImplications(payload.implications)) {
    return parseError('Research analyst report implications are invalid.');
  }

  const implications = payload.implications.map((implication) => ({
    id: implication.id,
    findingId: implication.findingId,
    dimension: implication.dimension,
    priority: implication.priority,
    statement: implication.statement,
  }));
  if (!isResearchQuestions(payload.proposedQuestions)) {
    return parseError('Research analyst report proposedQuestions are invalid.');
  }

  const proposedQuestions = payload.proposedQuestions.map((question) => ({
    id: question.id,
    findingId: question.findingId,
    dimension: question.dimension,
    priority: question.priority,
    questionKey: question.questionKey,
    prompt: question.prompt,
  }));
  const metaCandidate = payload.meta;
  if (typeof metaCandidate !== 'object' || metaCandidate === null || Array.isArray(metaCandidate)) {
    return parseError('Research analyst report meta is invalid.');
  }

  const rulesCheck = assertVersionSpec(
    RESEARCH_ANALYST_RULES_VERSION_SPEC,
    (metaCandidate as Record<string, unknown>).rulesVersion,
    'Research analyst report rulesVersion is invalid.',
  );
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  if (!isResearchMeta(payload.meta)) {
    return parseError('Research analyst report meta is invalid.');
  }

  const meta = {
    generatedAt: payload.meta.generatedAt,
    rulesVersion: RESEARCH_ANALYST_RULES_VERSION,
    trigger: {
      decision: payload.meta.trigger.decision,
      reasons: [...payload.meta.trigger.reasons],
    },
    sourceSnapshots: {
      interrogationGeneratedAt: payload.meta.sourceSnapshots.interrogationGeneratedAt,
      structuredPrdUpdatedAt: payload.meta.sourceSnapshots.structuredPrdUpdatedAt,
      validationEvaluatedAt: payload.meta.sourceSnapshots.validationEvaluatedAt,
      riskChallengeGeneratedAt: payload.meta.sourceSnapshots.riskChallengeGeneratedAt,
    },
  };

  return ok({
    schemaVersion: RESEARCH_ANALYST_SCHEMA_VERSION,
    featureId: featureId.value,
    findings,
    implications,
    proposedQuestions,
    meta,
  });
};

const serializeBrownfieldContext = (
  value: BrownfieldContext,
): Result<string, MetadataSerializeError | MetadataVersionMismatchError> => {
  const schemaCheck = assertSerializeVersion(BROWNFIELD_SCHEMA_VERSION_SPEC, value.schemaVersion);
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const rulesCheck = assertSerializeVersion(BROWNFIELD_RULES_VERSION_SPEC, value.rulesVersion);
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  return serialize(value);
};

const parseBrownfieldContext = (
  raw: string,
): Result<BrownfieldContext, MetadataParseError | MetadataVersionMismatchError> => {
  const parsed = parseUnknown(raw);
  if (!parsed.ok) {
    return parsed;
  }

  const payload = parsed.value;
  const schemaCheck = assertVersionSpec(
    BROWNFIELD_SCHEMA_VERSION_SPEC,
    payload.schemaVersion,
    'Brownfield context schemaVersion is invalid.',
  );
  if (!schemaCheck.ok) {
    return schemaCheck;
  }

  const rulesCheck = assertVersionSpec(BROWNFIELD_RULES_VERSION_SPEC, payload.rulesVersion, 'Brownfield context rulesVersion is invalid.');
  if (!rulesCheck.ok) {
    return rulesCheck;
  }

  const featureId = assertFeatureArtifactId(payload.featureId, 'Brownfield context featureId is invalid.');
  if (!featureId.ok) {
    return featureId;
  }
  if (!isBrownfieldSignals(payload.stack)) {
    return parseError('Brownfield context stack is invalid.');
  }
  if (!isBrownfieldSignals(payload.architectureHints)) {
    return parseError('Brownfield context architectureHints is invalid.');
  }
  if (!isBrownfieldSignals(payload.constraints)) {
    return parseError('Brownfield context constraints is invalid.');
  }
  if (!isBrownfieldSignals(payload.risks)) {
    return parseError('Brownfield context risks is invalid.');
  }
  if (!isBrownfieldUnknowns(payload.unknowns)) {
    return parseError('Brownfield context unknowns is invalid.');
  }
  if (!isBrownfieldProvenance(payload.provenance)) {
    return parseError('Brownfield context provenance is invalid.');
  }

  return ok({
    schemaVersion: BROWNFIELD_CONTEXT_SCHEMA_VERSION,
    rulesVersion: BROWNFIELD_CONTEXT_RULES_VERSION,
    featureId: featureId.value,
    stack: payload.stack,
    architectureHints: payload.architectureHints,
    constraints: payload.constraints,
    risks: payload.risks,
    unknowns: payload.unknowns,
    provenance: payload.provenance,
  });
};

const parseUnknown = (raw: string): Result<Record<string, unknown>, MetadataParseError> => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return parseError('Metadata must be a JSON object.');
    }

    return ok(parsed as Record<string, unknown>);
  } catch (error: unknown) {
    return parseError(error instanceof Error ? error.message : 'Malformed JSON metadata.');
  }
};

const parseError = (message: string): Result<never, MetadataParseError> =>
  err({
    kind: 'metadata_parse_error',
    message,
  });

const isString = (value: unknown): value is string => typeof value === 'string';

const isStringArray = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => isString(item));

const isPrdDimension = (value: unknown): value is PrdDimension =>
  value === 'goal' ||
  value === 'persona' ||
  value === 'scope' ||
  value === 'constraints' ||
  value === 'acceptance' ||
  value === 'dependencies' ||
  value === 'risks' ||
  value === 'rollout';

const isCoverageStatus = (value: unknown): value is CoverageGap['status'] =>
  value === 'covered' || value === 'weak' || value === 'missing';

const isCoverage = (value: unknown): value is readonly CoverageGap[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      isPrdDimension((item as Record<string, unknown>).dimension) &&
      isCoverageStatus((item as Record<string, unknown>).status) &&
      isString((item as Record<string, unknown>).reason),
  );
};

const isQuestions = (value: unknown): value is readonly InterrogationQuestion[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.key) &&
      isPrdDimension(candidate.dimension) &&
      isString(candidate.prompt) &&
      isString(candidate.rationale) &&
      isString(candidate.expectedEvidence) &&
      typeof candidate.priority === 'number'
    );
  });
};

const isAssumptions = (value: unknown): value is readonly AssumptionFinding[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.key) &&
      isString(candidate.statement) &&
      isString(candidate.reason) &&
      isString(candidate.verificationNeed) &&
      isStringArray(candidate.relatedQuestionKeys)
    );
  });
};

const isInterrogationSource = (value: unknown): value is InterrogationSource => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (!isString(candidate.summary) || !isStringArray(candidate.constraints) || !isStringArray(candidate.assumptions)) {
    return false;
  }

  if ('brownfieldSignalsUsed' in candidate && typeof candidate.brownfieldSignalsUsed !== 'number') {
    return false;
  }

  return true;
};

const isStructuredPrdPath = (value: unknown): value is StructuredPrdPath =>
  value === 'prd.problem' ||
  value === 'prd.goals' ||
  value === 'prd.personas' ||
  value === 'prd.scope' ||
  value === 'prd.constraints' ||
  value === 'prd.acceptance' ||
  value === 'prd.dependencies' ||
  value === 'prd.risks' ||
  value === 'prd.rollout';

const isStructuredPrdCore = (value: unknown): value is StructuredPrd['prd'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isString(candidate.problem) &&
    isStringArray(candidate.goals) &&
    isStringArray(candidate.personas) &&
    isStringArray(candidate.scope) &&
    isStringArray(candidate.constraints) &&
    isStringArray(candidate.acceptance) &&
    isStringArray(candidate.dependencies) &&
    isStringArray(candidate.risks) &&
    isStringArray(candidate.rollout)
  );
};

const isStructuredPrdContext = (value: unknown): value is StructuredPrd['context'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isString(candidate.sourceSummary) &&
    isStringArray(candidate.sourceConstraints) &&
    isStringArray(candidate.sourceAssumptions) &&
    isCoverage(candidate.coverage)
  );
};

const isStructuredPrdChangelog = (value: unknown): value is StructuredPrd['changelog'] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.at) &&
      (candidate.kind === 'initialized' || candidate.kind === 'merged' || candidate.kind === 'protected_conflict') &&
      isString(candidate.summary)
    );
  });
};

const isStructuredPrdMeta = (value: unknown): value is StructuredPrd['meta'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (
    !isString(candidate.updatedAt) ||
    candidate.mergeVersion !== 1 ||
    !isString(candidate.sourceInterrogationGeneratedAt) ||
    !Array.isArray(candidate.protectedPaths) ||
    !Array.isArray(candidate.protectionEvents)
  ) {
    return false;
  }

  const protectedPaths = candidate.protectedPaths;
  const protectionEvents = candidate.protectionEvents;

  return (
    protectedPaths.every((path) => isStructuredPrdPath(path)) &&
    protectionEvents.every((event) => {
      if (typeof event !== 'object' || event === null || Array.isArray(event)) {
        return false;
      }
      const typed = event as Record<string, unknown>;
      return isStructuredPrdPath(typed.path) && typed.keptExisting === true;
    })
  );
};

const isPrdDimensionScores = (value: unknown): value is PrdValidationReport['dimensionScores'] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    const score = candidate.score;
    return (
      isPrdDimension(candidate.dimension) &&
      (score === 0 || score === 50 || score === 100) &&
      isStringArray(candidate.reasons)
    );
  });
};

const isPrdValidationBlockers = (value: unknown): value is readonly PrdValidationBlocker[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isPrdDimension(candidate.dimension) &&
      (candidate.reason === 'missing_dimension' ||
        candidate.reason === 'weak_dimension' ||
        candidate.reason === 'open_questions' ||
        candidate.reason === 'protected_conflict') &&
      isString(candidate.message)
    );
  });
};

const isValidationRecommendation = (value: unknown): value is ValidationRecommendation =>
  value === 'ready' || value === 'needs_clarification' || value === 'blocked';

const isRiskSeverity = (value: unknown): value is RiskChallengeFinding['severity'] =>
  value === 'critical' || value === 'high' || value === 'medium' || value === 'low';

const isRiskFindingBase = (value: unknown): value is RiskChallengeFinding => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isString(candidate.id) &&
    (candidate.kind === 'contradiction' || candidate.kind === 'risky_assumption') &&
    isPrdDimension(candidate.dimension) &&
    isString(candidate.ruleKey) &&
    isString(candidate.subjectKey) &&
    isRiskSeverity(candidate.severity) &&
    isString(candidate.rationale)
  );
};

const isRiskContradictions = (
  value: unknown,
): value is readonly RiskContradiction[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (!isRiskFindingBase(item)) {
      return false;
    }
    return item.kind === 'contradiction';
  });
};

const isRiskyAssumptions = (value: unknown): value is readonly RiskyAssumptionFinding[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (!isRiskFindingBase(item)) {
      return false;
    }
    if (item.kind !== 'risky_assumption') {
      return false;
    }
    return isString((item as unknown as Record<string, unknown>).assumptionKey);
  });
};

const isRiskChallengeBlockerProposals = (value: unknown): value is readonly RiskChallengeBlockerProposal[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }
    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.id) &&
      isString(candidate.sourceFindingId) &&
      isPrdDimension(candidate.dimension) &&
      isRiskSeverity(candidate.severity) &&
      (candidate.reason === 'coverage_drift' || candidate.reason === 'assumption_unverified') &&
      isString(candidate.message)
    );
  });
};

const isRiskChallengeQuestionProposals = (value: unknown): value is readonly RiskChallengeQuestionProposal[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.id) &&
      isString(candidate.sourceFindingId) &&
      isPrdDimension(candidate.dimension) &&
      isRiskSeverity(candidate.severity) &&
      isString(candidate.questionKey) &&
      isString(candidate.prompt)
    );
  });
};

const isRiskChallengeMeta = (value: unknown): value is RiskChallengeReportMeta => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isString(candidate.generatedAt) &&
    candidate.rulesVersion === 1 &&
    isString(candidate.sourceInterrogationGeneratedAt) &&
    isString(candidate.sourceStructuredPrdUpdatedAt) &&
    isString(candidate.sourceValidationEvaluatedAt)
  );
};

const isResearchConfidence = (value: unknown): value is ResearchFinding['confidence'] =>
  value === 'high' || value === 'medium' || value === 'low';

const isResearchEvidenceType = (value: unknown): value is ResearchFinding['evidenceType'] =>
  value === 'document' || value === 'market_signal' || value === 'regulatory_note';

const isResearchSourceLabel = (value: unknown): value is ResearchFinding['source']['label'] =>
  value === 'internal_doc' || value === 'analyst_report' || value === 'regulatory_filing';

const isResearchFindings = (value: unknown): value is readonly ResearchFinding[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    const source = candidate.source;
    if (typeof source !== 'object' || source === null || Array.isArray(source)) {
      return false;
    }

    const sourceCandidate = source as Record<string, unknown>;
    return (
      isString(candidate.id) &&
      isPrdDimension(candidate.dimension) &&
      isString(candidate.theme) &&
      isString(candidate.claim) &&
      isResearchConfidence(candidate.confidence) &&
      isResearchEvidenceType(candidate.evidenceType) &&
      isResearchSourceLabel(sourceCandidate.label) &&
      isString(sourceCandidate.reference) &&
      isString(sourceCandidate.capturedAt)
    );
  });
};

const isResearchPriority = (value: unknown): value is ResearchPriority =>
  value === 'high' || value === 'medium' || value === 'low';

const isResearchImplications = (value: unknown): value is readonly ResearchImplication[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.id) &&
      isString(candidate.findingId) &&
      isPrdDimension(candidate.dimension) &&
      isResearchPriority(candidate.priority) &&
      isString(candidate.statement)
    );
  });
};

const isResearchQuestions = (value: unknown): value is readonly ResearchQuestion[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }

    const candidate = item as Record<string, unknown>;
    return (
      isString(candidate.id) &&
      isString(candidate.findingId) &&
      isPrdDimension(candidate.dimension) &&
      isResearchPriority(candidate.priority) &&
      isString(candidate.questionKey) &&
      isString(candidate.prompt)
    );
  });
};

const isResearchTriggerReason = (value: unknown): value is ResearchTriggerReason =>
  value === 'blocked_validation_status' ||
  value === 'needs_clarification_validation_status' ||
  value === 'high_severity_risk_signal' ||
  value === 'unresolved_high_priority_question_signal' ||
  value === 'no_trigger_signal';

const isResearchTriggerDecision = (value: unknown): value is ResearchTriggerDecision => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const trigger = value as Record<string, unknown>;
  return (
    (trigger.decision === 'allowed' || trigger.decision === 'skipped') &&
    Array.isArray(trigger.reasons) &&
    trigger.reasons.every((reason) => isResearchTriggerReason(reason))
  );
};

const isBrownfieldSignals = (value: unknown): value is readonly BrownfieldSignal[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }
    const signal = item as Record<string, unknown>;
    return isString(signal.id) && isString(signal.label) && isString(signal.evidence) && isStringArray(signal.provenance);
  });
};

const isBrownfieldUnknowns = (value: unknown): value is readonly BrownfieldUnknown[] => {
  if (!Array.isArray(value)) {
    return false;
  }

  return value.every((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return false;
    }
    const unknown = item as Record<string, unknown>;
    return isString(unknown.id) && isString(unknown.description) && isStringArray(unknown.provenance);
  });
};

const isBrownfieldProvenance = (value: unknown): value is BrownfieldContext['provenance'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const provenance = value as Record<string, unknown>;
  if (!isString(provenance.repoPath) || typeof provenance.truncated !== 'boolean' || !Array.isArray(provenance.inspectedFiles)) {
    return false;
  }

  return provenance.inspectedFiles.every((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return false;
    }
    const file = entry as Record<string, unknown>;
    return isString(file.filePath) && typeof file.fileSizeBytes === 'number';
  });
};

const isResearchMeta = (value: unknown): value is ResearchAnalystReport['meta'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (!isString(candidate.generatedAt) || candidate.rulesVersion !== 1 || !isResearchTriggerDecision(candidate.trigger)) {
    return false;
  }
  if (typeof candidate.sourceSnapshots !== 'object' || candidate.sourceSnapshots === null || Array.isArray(candidate.sourceSnapshots)) {
    return false;
  }

  const sourceSnapshots = candidate.sourceSnapshots as Record<string, unknown>;

  return (
    isString(sourceSnapshots.interrogationGeneratedAt) &&
    isString(sourceSnapshots.structuredPrdUpdatedAt) &&
    isString(sourceSnapshots.validationEvaluatedAt) &&
    isString(sourceSnapshots.riskChallengeGeneratedAt)
  );
};

const isPrdValidationMeta = (value: unknown): value is PrdValidationReport['meta'] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isString(candidate.evaluatedAt) &&
    candidate.scoringVersion === 1 &&
    isString(candidate.sourceInterrogationGeneratedAt) &&
    isString(candidate.sourceStructuredPrdUpdatedAt)
  );
};

const isWorkflowState = (value: unknown): value is WorkflowState => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return isString(candidate.phase) && isString(candidate.status) && isString(candidate.updatedAt);
};
