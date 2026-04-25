import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createPrdValidatorService } from '../../src/core/application/prd-validator.service.js';
import { GeneratePrdValidationReportUseCase } from '../../src/core/application/generate-prd-validation-report.use-case.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { err, ok, type Result } from '../../src/core/domain/result.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';

class InMemoryValidationVault implements VaultPort {
  private readonly feature: FeatureMeta;
  private readonly structured: StructuredPrd;
  private readonly interrogation: InterrogationReport;
  private report: PrdValidationReport | undefined;

  public writeValidationCalls = 0;

  public constructor(options: {
    readonly feature: FeatureMeta;
    readonly structured: StructuredPrd;
    readonly interrogation: InterrogationReport;
    readonly report?: PrdValidationReport;
  }) {
    this.feature = options.feature;
    this.structured = options.structured;
    this.interrogation = options.interrogation;
    this.report = options.report;
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    if (projectSlug === 'alpha' && featureSlug === this.feature.slug) {
      return Promise.resolve(ok(this.feature));
    }
    return Promise.resolve(
      err({ kind: 'vault_not_found', entity: 'feature', identifier: `${projectSlug}/${featureSlug}` }),
    );
  }
  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readWorkflowMeta(_projectSlug: string, _featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    return Promise.resolve(ok(this.interrogation));
  }
  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    return Promise.resolve(ok(this.structured));
  }
  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    if (!this.report) {
      return Promise.resolve(
        err({
          kind: 'vault_not_found',
          entity: 'prd_validation',
          identifier: 'validation-report',
        }),
      );
    }

    return Promise.resolve(ok(this.report));
  }
  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    this.writeValidationCalls += 1;
    this.report = report;
    return Promise.resolve(ok(report));
  }
  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }

  public readBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    return Promise.resolve(
      err({ kind: 'vault_not_found', entity: 'brownfield_context', identifier: 'alpha/onboarding' }),
    );
  }

  public writeBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
    _context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    throw new Error('Not implemented in validation report tests.');
  }
}

const feature: FeatureMeta = {
  featureId: 'feature:alpha:onboarding',
  projectId: 'project:alpha',
  slug: 'onboarding',
  title: 'Onboarding',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const structured: StructuredPrd = {
  schemaVersion: 1,
  featureId: feature.featureId,
  prd: {
    problem: 'Activation is low.',
    goals: ['Raise activation by 20%.'],
    personas: ['First-time PM'],
    scope: ['Guided setup'],
    constraints: ['Q3 deadline'],
    acceptance: ['Setup under 5 minutes'],
    dependencies: ['Identity provider'],
    risks: ['Drop-off at profile step'],
    rollout: ['10% canary'],
  },
  context: {
    sourceSummary: 'Improve onboarding activation.',
    sourceConstraints: ['Q3 deadline'],
    sourceAssumptions: ['Users accept prompts'],
    coverage: [
      { dimension: 'goal', status: 'covered', reason: 'goal covered' },
      { dimension: 'persona', status: 'covered', reason: 'persona covered' },
      { dimension: 'scope', status: 'covered', reason: 'scope covered' },
      { dimension: 'constraints', status: 'covered', reason: 'constraints covered' },
      { dimension: 'acceptance', status: 'covered', reason: 'acceptance covered' },
      { dimension: 'dependencies', status: 'covered', reason: 'dependencies covered' },
      { dimension: 'risks', status: 'covered', reason: 'risks covered' },
      { dimension: 'rollout', status: 'covered', reason: 'rollout covered' },
    ],
  },
  openQuestions: [],
  changelog: [{ at: '2026-01-10T12:30:00.000Z', kind: 'merged', summary: 'Merged interrogation output.' }],
  meta: {
    updatedAt: '2026-01-10T12:30:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
    protectedPaths: ['prd.problem'],
    protectionEvents: [],
  },
};

const interrogation: InterrogationReport = {
  schemaVersion: 1,
  featureId: feature.featureId,
  generatedAt: '2026-01-10T12:00:00.000Z',
  coverage: structured.context.coverage,
  assumptions: [],
  questions: [],
  openQuestionKeys: [],
  resolvedQuestionKeys: [],
  source: {
    summary: structured.context.sourceSummary,
    constraints: structured.context.sourceConstraints,
    assumptions: structured.context.sourceAssumptions,
  },
};

test('validation report use-case persists deterministic recommendation report', async () => {
  const vault = new InMemoryValidationVault({ feature, structured, interrogation });
  const useCase = new GeneratePrdValidationReportUseCase(vault, createPrdValidatorService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.schemaVersion, 1);
  assert.equal(result.value.recommendedStatus, 'ready');
  assert.equal(vault.writeValidationCalls, 1);
});

test('validation report use-case remains recommendation-only (no workflow mutation)', async () => {
  const vault = new InMemoryValidationVault({ feature, structured, interrogation });
  const useCase = new GeneratePrdValidationReportUseCase(vault, createPrdValidatorService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T12:45:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal('state' in result.value, false);
  assert.equal(result.value.meta.evaluatedAt, '2026-01-10T12:45:00.000Z');
});
