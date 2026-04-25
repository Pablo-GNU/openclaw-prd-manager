import type { BrownfieldContext } from '../domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../domain/metadata.js';
import type { InterrogationReport } from '../domain/interrogation.js';
import type { ResearchAnalystReport } from '../domain/research-analyst.js';
import type { RiskChallengeReport } from '../domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../domain/structured-prd.js';
import type {
  InterrogationValidationError,
  BrownfieldOutOfScopeError,
  MetadataVersionMismatchError,
  MetadataParseError,
  MetadataSerializeError,
  PrdValidationError,
  ResearchAnalystValidationError,
  RepoBindingValidationError,
  RiskChallengeValidationError,
  Result,
  StructuredPrdValidationError,
  VaultIoError,
  VaultNotFoundError,
  WorkflowDecisionError,
} from '../domain/result.js';

export type VaultError =
  | VaultIoError
  | VaultNotFoundError
  | MetadataParseError
  | MetadataSerializeError
  | WorkflowDecisionError
  | InterrogationValidationError
  | StructuredPrdValidationError
  | PrdValidationError
  | RiskChallengeValidationError
  | ResearchAnalystValidationError
  | MetadataVersionMismatchError
  | RepoBindingValidationError
  | BrownfieldOutOfScopeError;

export interface EnsureProjectInput {
  readonly slug: string;
  readonly name: string;
  readonly projectId?: string;
}

export interface EnsureFeatureInput {
  readonly projectSlug: string;
  readonly projectId: string;
  readonly slug: string;
  readonly title: string;
  readonly featureId?: string;
}

export interface EnsureProjectOutput {
  readonly project: ProjectMeta;
  readonly created: boolean;
  readonly projectPath: string;
}

export interface EnsureFeatureOutput {
  readonly feature: FeatureMeta;
  readonly created: boolean;
  readonly featurePath: string;
}

export interface VaultPort {
  ensureProject(input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>>;
  ensureFeature(input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>>;
  listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>>;
  listFeatures(projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>>;
  readProjectMeta(projectSlug: string): Promise<Result<ProjectMeta, VaultError>>;
  writeProjectMeta(projectSlug: string, metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>>;
  readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>>;
  writeFeatureMeta(
    projectSlug: string,
    featureSlug: string,
    metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>>;
  readWorkflowMeta(projectSlug: string, featureSlug: string): Promise<Result<WorkflowMeta, VaultError>>;
  writeWorkflowMeta(
    projectSlug: string,
    featureSlug: string,
    metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>>;
  readInterrogationReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>>;
  writeInterrogationReport(
    projectSlug: string,
    featureSlug: string,
    report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>>;
  readStructuredPrd(projectSlug: string, featureSlug: string): Promise<Result<StructuredPrd, VaultError>>;
  writeStructuredPrd(
    projectSlug: string,
    featureSlug: string,
    structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>>;
  readPrdValidationReport(projectSlug: string, featureSlug: string): Promise<Result<PrdValidationReport, VaultError>>;
  writePrdValidationReport(
    projectSlug: string,
    featureSlug: string,
    report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>>;
  readRiskChallengeReport(projectSlug: string, featureSlug: string): Promise<Result<RiskChallengeReport, VaultError>>;
  writeRiskChallengeReport(
    projectSlug: string,
    featureSlug: string,
    report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>>;
  readResearchAnalystReport(projectSlug: string, featureSlug: string): Promise<Result<ResearchAnalystReport, VaultError>>;
  writeResearchAnalystReport(
    projectSlug: string,
    featureSlug: string,
    report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>>;
  readBrownfieldContext(projectSlug: string, featureSlug: string): Promise<Result<BrownfieldContext, VaultError>>;
  writeBrownfieldContext(
    projectSlug: string,
    featureSlug: string,
    context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>>;
}
