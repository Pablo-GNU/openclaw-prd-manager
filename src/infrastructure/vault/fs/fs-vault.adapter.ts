import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import {
  createFeatureId,
  createProjectId,
  normalizeSlug,
  type FeatureMeta,
  type ProjectMeta,
  type WorkflowMeta,
} from '../../../core/domain/metadata.js';
import type { BrownfieldContext } from '../../../core/domain/brownfield-context.js';
import type { InterrogationReport } from '../../../core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../../core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../../core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../../core/domain/structured-prd.js';
import { err, ok, type Result, type VaultIoError, type VaultNotFoundError } from '../../../core/domain/result.js';
import { initialWorkflowState } from '../../../core/domain/workflow.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../../core/ports/vault-port.js';
import type { MetadataCodec } from './metadata-codec.js';
import { createFsPathPolicy, type FsPathPolicy } from './path-policy.js';

export interface FsVaultAdapterOptions {
  readonly pathPolicy: FsPathPolicy;
  readonly codec: MetadataCodec;
}

export class FsVaultAdapter implements VaultPort {
  private readonly policy: FsPathPolicy;
  private readonly codec: MetadataCodec;

  public constructor(options: FsVaultAdapterOptions) {
    this.policy = options.pathPolicy;
    this.codec = options.codec;
  }

  public async ensureProject(input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    const slug = normalizeSlug(input.slug);
    const now = new Date().toISOString();
    const projectPath = this.policy.projectDir(slug);

    const mkdirResult = await this.ensureDir(projectPath);
    if (!mkdirResult.ok) {
      return mkdirResult;
    }

    const featuresDirResult = await this.ensureDir(this.policy.projectFeaturesDir(slug));
    if (!featuresDirResult.ok) {
      return featuresDirResult;
    }

    const existing = await this.readProjectMeta(slug);
    if (existing.ok) {
      return ok({
        project: existing.value,
        created: false,
        projectPath,
      });
    }

    if (existing.error.kind !== 'vault_not_found') {
      return existing;
    }

    const metadata: ProjectMeta = {
      projectId: input.projectId ?? createProjectId(slug),
      slug,
      name: input.name.trim(),
      createdAt: now,
      updatedAt: now,
    };

    const writeResult = await this.writeProjectMeta(slug, metadata);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok({
      project: writeResult.value,
      created: true,
      projectPath,
    });
  }

  public async ensureFeature(input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    const projectSlug = normalizeSlug(input.projectSlug);
    const featureSlug = normalizeSlug(input.slug);
    const now = new Date().toISOString();

    const project = await this.readProjectMeta(projectSlug);
    if (!project.ok) {
      return project;
    }

    const projectFeaturesDirResult = await this.ensureDir(this.policy.projectFeaturesDir(projectSlug));
    if (!projectFeaturesDirResult.ok) {
      return projectFeaturesDirResult;
    }

    const featurePath = this.policy.featureDir(projectSlug, featureSlug);
    const mkdirResult = await this.ensureDir(featurePath);
    if (!mkdirResult.ok) {
      return mkdirResult;
    }

    const existingFeature = await this.readFeatureMeta(projectSlug, featureSlug);
    if (existingFeature.ok) {
      await this.ensureWorkflow(projectSlug, featureSlug, existingFeature.value.featureId, now);
      return ok({
        feature: existingFeature.value,
        created: false,
        featurePath,
      });
    }

    if (existingFeature.error.kind !== 'vault_not_found') {
      return existingFeature;
    }

    const feature: FeatureMeta = {
      featureId: input.featureId ?? createFeatureId(projectSlug, featureSlug),
      projectId: input.projectId,
      slug: featureSlug,
      title: input.title.trim(),
      createdAt: now,
      updatedAt: now,
    };

    const writtenFeature = await this.writeFeatureMeta(projectSlug, featureSlug, feature);
    if (!writtenFeature.ok) {
      return writtenFeature;
    }

    const workflowResult = await this.ensureWorkflow(projectSlug, featureSlug, feature.featureId, now);
    if (!workflowResult.ok) {
      return workflowResult;
    }

    return ok({
      feature: writtenFeature.value,
      created: true,
      featurePath,
    });
  }

  public async listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    const dirEntries = await this.readDirectory(this.policy.projectsRoot);
    if (!dirEntries.ok) {
      if (dirEntries.error.kind === 'vault_not_found') {
        return ok([]);
      }

      return dirEntries;
    }

    const projects: ProjectMeta[] = [];
    for (const entry of dirEntries.value) {
      const project = await this.readProjectMeta(entry);
      if (project.ok) {
        projects.push(project.value);
      }
    }

    projects.sort((left, right) => left.slug.localeCompare(right.slug));
    return ok(projects);
  }

  public async listFeatures(projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    const normalizedProject = normalizeSlug(projectSlug);
    const dirEntries = await this.readDirectory(this.policy.projectFeaturesDir(normalizedProject));
    if (!dirEntries.ok) {
      if (dirEntries.error.kind === 'vault_not_found') {
        return ok([]);
      }

      return dirEntries;
    }

    const features: FeatureMeta[] = [];
    for (const entry of dirEntries.value) {
      const feature = await this.readFeatureMeta(normalizedProject, entry);
      if (feature.ok) {
        features.push(feature.value);
      }
    }

    features.sort((left, right) => left.slug.localeCompare(right.slug));
    return ok(features);
  }

  public async readProjectMeta(projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    const path = this.policy.projectMetaPath(projectSlug);
    const raw = await this.readMetadataFile(path, 'project', projectSlug);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseProject(raw.value);
  }

  public async writeProjectMeta(projectSlug: string, metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    const path = this.policy.projectMetaPath(projectSlug);
    const serialized = this.codec.serializeProject(metadata);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(metadata);
  }

  public async readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    const path = this.policy.featureMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'feature', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseFeature(raw.value);
  }

  public async writeFeatureMeta(
    projectSlug: string,
    featureSlug: string,
    metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    const path = this.policy.featureMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeFeature(metadata);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(metadata);
  }

  public async readWorkflowMeta(projectSlug: string, featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    const path = this.policy.workflowMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'workflow', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseWorkflow(raw.value);
  }

  public async writeWorkflowMeta(
    projectSlug: string,
    featureSlug: string,
    metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    const path = this.policy.workflowMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeWorkflow(metadata);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(metadata);
  }

  public async readInterrogationReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    const path = this.policy.interrogationMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'interrogation', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseInterrogation(raw.value);
  }

  public async writeInterrogationReport(
    projectSlug: string,
    featureSlug: string,
    report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    const path = this.policy.interrogationMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeInterrogation(report);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(report);
  }

  public async readStructuredPrd(projectSlug: string, featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    const path = this.policy.structuredPrdMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'structured_prd', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseStructuredPrd(raw.value);
  }

  public async writeStructuredPrd(
    projectSlug: string,
    featureSlug: string,
    structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    const path = this.policy.structuredPrdMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeStructuredPrd(structuredPrd);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(structuredPrd);
  }

  public async readPrdValidationReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    const path = this.policy.validationReportMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'prd_validation', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parsePrdValidationReport(raw.value);
  }

  public async writePrdValidationReport(
    projectSlug: string,
    featureSlug: string,
    report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    const path = this.policy.validationReportMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializePrdValidationReport(report);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(report);
  }

  public async readRiskChallengeReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    const path = this.policy.riskChallengeMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'risk_challenge', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseRiskChallengeReport(raw.value);
  }

  public async writeRiskChallengeReport(
    projectSlug: string,
    featureSlug: string,
    report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    const path = this.policy.riskChallengeMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeRiskChallengeReport(report);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(report);
  }

  public async readResearchAnalystReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    const path = this.policy.researchAnalystMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'research_analyst', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseResearchAnalystReport(raw.value);
  }

  public async writeResearchAnalystReport(
    projectSlug: string,
    featureSlug: string,
    report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    const path = this.policy.researchAnalystMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeResearchAnalystReport(report);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(report);
  }

  public async readBrownfieldContext(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    const path = this.policy.brownfieldContextMetaPath(projectSlug, featureSlug);
    const raw = await this.readMetadataFile(path, 'brownfield_context', `${projectSlug}/${featureSlug}`);
    if (!raw.ok) {
      return raw;
    }

    return this.codec.parseBrownfieldContext(raw.value);
  }

  public async writeBrownfieldContext(
    projectSlug: string,
    featureSlug: string,
    context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    const path = this.policy.brownfieldContextMetaPath(projectSlug, featureSlug);
    const serialized = this.codec.serializeBrownfieldContext(context);
    if (!serialized.ok) {
      return serialized;
    }

    const writeResult = await this.writeMetadataFile(path, serialized.value);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok(context);
  }

  private async ensureWorkflow(
    projectSlug: string,
    featureSlug: string,
    featureId: string,
    at: string,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    const existing = await this.readWorkflowMeta(projectSlug, featureSlug);
    if (existing.ok) {
      return existing;
    }

    if (existing.error.kind !== 'vault_not_found') {
      return existing;
    }

    const workflow: WorkflowMeta = {
      featureId,
      state: initialWorkflowState(at),
      updatedAt: at,
    };

    return this.writeWorkflowMeta(projectSlug, featureSlug, workflow);
  }

  private async ensureDir(path: string): Promise<Result<void, VaultIoError>> {
    try {
      await mkdir(path, { recursive: true });
      return ok(undefined);
    } catch (error: unknown) {
      return err(this.asIoError(error, path));
    }
  }

  private async readMetadataFile(
    path: string,
    entity: VaultNotFoundError['entity'],
    identifier: string,
  ): Promise<Result<string, VaultError>> {
    try {
      const raw = await readFile(path, 'utf8');
      return ok(raw);
    } catch (error: unknown) {
      if (isNodeError(error) && error.code === 'ENOENT') {
        return err({
          kind: 'vault_not_found',
          entity,
          identifier,
        });
      }

      return err(this.asIoError(error, path));
    }
  }

  private async writeMetadataFile(path: string, content: string): Promise<Result<void, VaultIoError>> {
    const ensureParent = path.split('/').slice(0, -1).join('/');
    if (ensureParent.length > 0) {
      const parentResult = await this.ensureDir(ensureParent);
      if (!parentResult.ok) {
        return parentResult;
      }
    }

    try {
      await writeFile(path, content, 'utf8');
      return ok(undefined);
    } catch (error: unknown) {
      return err(this.asIoError(error, path));
    }
  }

  private async readDirectory(path: string): Promise<Result<readonly string[], VaultError>> {
    try {
      const entries = await readdir(path, { withFileTypes: true });
      const directoryNames = entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right));
      return ok(directoryNames);
    } catch (error: unknown) {
      if (isNodeError(error) && error.code === 'ENOENT') {
        return err({
          kind: 'vault_not_found',
          entity: 'project',
          identifier: path,
        });
      }

      return err(this.asIoError(error, path));
    }
  }

  private asIoError(error: unknown, path: string): VaultIoError {
    return {
      kind: 'vault_io_error',
      path,
      message: error instanceof Error ? error.message : 'Filesystem operation failed.',
    };
  }
}

export const createFsVaultAdapter = (vaultRoot: string, codec: MetadataCodec): FsVaultAdapter =>
  new FsVaultAdapter({
    pathPolicy: createFsPathPolicy(vaultRoot),
    codec,
  });

interface NodeError extends Error {
  readonly code?: string;
}

const isNodeError = (error: unknown): error is NodeError =>
  typeof error === 'object' && error !== null && 'code' in error;
