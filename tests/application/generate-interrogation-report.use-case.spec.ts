import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { GenerateInterrogationReportUseCase } from '../../src/core/application/generate-interrogation-report.use-case.js';
import { createDeterministicInterrogatorService, createQuestionIdentity } from '../../src/core/application/interrogator.service.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { err, ok, type Result, type VaultNotFoundError } from '../../src/core/domain/result.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';

class InMemoryInterrogationVault implements VaultPort {
  private readonly feature: FeatureMeta;
  private readonly workflow: WorkflowMeta;
  private report: InterrogationReport | undefined;
  private brownfieldContext: BrownfieldContext | undefined;

  public writeInterrogationCalls = 0;
  public readBrownfieldCalls = 0;
  public lastReadBrownfieldRequest: { projectSlug: string; featureSlug: string } | undefined;

  public constructor(
    feature: FeatureMeta,
    workflow: WorkflowMeta,
    report?: InterrogationReport,
    brownfieldContext?: BrownfieldContext,
  ) {
    this.feature = feature;
    this.workflow = workflow;
    this.report = report;
    this.brownfieldContext = brownfieldContext;
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    if (projectSlug === 'alpha' && featureSlug === this.feature.slug) {
      return Promise.resolve(ok(this.feature));
    }

    const notFound: VaultNotFoundError = {
      kind: 'vault_not_found',
      entity: 'feature',
      identifier: `${projectSlug}/${featureSlug}`,
    };
    return Promise.resolve(err(notFound));
  }

  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readWorkflowMeta(projectSlug: string, featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    if (projectSlug === 'alpha' && featureSlug === this.feature.slug) {
      return Promise.resolve(ok(this.workflow));
    }

    const notFound: VaultNotFoundError = {
      kind: 'vault_not_found',
      entity: 'workflow',
      identifier: `${projectSlug}/${featureSlug}`,
    };
    return Promise.resolve(err(notFound));
  }

  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    if (!this.report) {
      return Promise.resolve(
        err({
          kind: 'vault_not_found',
          entity: 'interrogation',
          identifier: 'interrogation',
        }),
      );
    }

    return Promise.resolve(ok(this.report));
  }

  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    this.report = report;
    this.writeInterrogationCalls += 1;
    return Promise.resolve(ok(report));
  }

  public getReport(): InterrogationReport | undefined {
    return this.report;
  }

  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in interrogation tests.');
  }

  public readBrownfieldContext(projectSlug: string, featureSlug: string): Promise<Result<BrownfieldContext, VaultError>> {
    this.readBrownfieldCalls += 1;
    this.lastReadBrownfieldRequest = { projectSlug, featureSlug };
    if (!this.brownfieldContext) {
      return Promise.resolve(err({ kind: 'vault_not_found', entity: 'brownfield_context', identifier: 'alpha/onboarding' }));
    }
    return Promise.resolve(ok(this.brownfieldContext));
  }

  public writeBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
    context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    this.brownfieldContext = context;
    return Promise.resolve(ok(context));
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

const workflow: WorkflowMeta = {
  featureId: feature.featureId,
  state: {
    phase: 'backlog',
    status: 'idle',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('use case rejects invalid interrogation input and does not persist', async () => {
  const vault = new InMemoryInterrogationVault(feature, workflow);
  const useCase = new GenerateInterrogationReportUseCase(vault, createDeterministicInterrogatorService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    source: {
      summary: ' ',
      constraints: [],
      assumptions: [],
    },
  });

  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }

  assert.equal(result.error.kind, 'interrogation_validation_error');
  assert.equal(vault.writeInterrogationCalls, 0);
});

test('use case dedupes against prior resolved/open keys deterministically', async () => {
  const resolvedKey = createQuestionIdentity({
    dimension: 'constraints',
    intent: 'Validate assumption users will accept email-only onboarding invitations',
    expectedEvidence: 'Validation experiment or data proving the assumption',
  });

  const prior: InterrogationReport = {
    schemaVersion: 1,
    featureId: feature.featureId,
    generatedAt: '2026-01-09T00:00:00.000Z',
    coverage: [],
    assumptions: [],
    questions: [],
    openQuestionKeys: [],
    resolvedQuestionKeys: [resolvedKey],
    source: {
      summary: 'prior',
      constraints: [],
      assumptions: [],
    },
  };

  const vault = new InMemoryInterrogationVault(feature, workflow, prior);
  const useCase = new GenerateInterrogationReportUseCase(vault, createDeterministicInterrogatorService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    source: {
      summary: 'Goal is stated and we need constraints clarity.',
      constraints: [],
      assumptions: ['Users will accept email-only onboarding invitations.'],
    },
    at: '2026-01-10T12:00:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.questions.some((question) => question.key === resolvedKey), false);
  assert.equal(vault.writeInterrogationCalls, 1);
});

test('use case orchestrates read-generate-write and returns persisted report', async () => {
  const vault = new InMemoryInterrogationVault(feature, workflow);
  const useCase = new GenerateInterrogationReportUseCase(vault, createDeterministicInterrogatorService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    source: {
      summary: 'Ship onboarding with staged rollout and acceptance criteria.',
      constraints: ['Deadline is Q3'],
      assumptions: ['Users will engage with guided tour prompts.'],
    },
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.featureId, feature.featureId);
  assert.equal(result.value.generatedAt, '2026-01-10T12:30:00.000Z');
  assert.deepEqual(vault.getReport(), result.value);
});

test('use case reads optional brownfield context deterministically and keeps fallback behavior when missing', async () => {
  const brownfieldContext: BrownfieldContext = {
    schemaVersion: 1,
    rulesVersion: 1,
    featureId: feature.featureId,
    stack: [
      {
        id: 'stack|nodejs|package-json-type-module',
        label: 'Node.js',
        evidence: 'package-json-type-module',
        provenance: ['package.json'],
      },
    ],
    architectureHints: [],
    constraints: [],
    risks: [],
    unknowns: [],
    provenance: {
      repoPath: 'apps/openclaw',
      inspectedFiles: [{ filePath: 'package.json', fileSizeBytes: 120 }],
      truncated: false,
    },
  };

  const withContextVault = new InMemoryInterrogationVault(feature, workflow, undefined, brownfieldContext);
  const withContextUseCase = new GenerateInterrogationReportUseCase(withContextVault, createDeterministicInterrogatorService());

  const withContext = await withContextUseCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    source: {
      summary: 'Ship onboarding with staged rollout and acceptance criteria.',
      constraints: ['Deadline is Q3'],
      assumptions: ['Users will engage with guided tour prompts.'],
    },
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.equal(withContext.ok, true);
  if (withContext.ok) {
    assert.equal(withContext.value.source.brownfieldSignalsUsed, 1);
    assert.deepEqual(withContextVault.lastReadBrownfieldRequest, {
      projectSlug: 'alpha',
      featureSlug: 'onboarding',
    });
  }

  const withoutContextVault = new InMemoryInterrogationVault(feature, workflow);
  const withoutContextUseCase = new GenerateInterrogationReportUseCase(
    withoutContextVault,
    createDeterministicInterrogatorService(),
  );

  const withoutContext = await withoutContextUseCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    source: {
      summary: 'Ship onboarding with staged rollout and acceptance criteria.',
      constraints: ['Deadline is Q3'],
      assumptions: ['Users will engage with guided tour prompts.'],
    },
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.equal(withoutContext.ok, true);
  if (withoutContext.ok) {
    assert.equal(withoutContext.value.source.brownfieldSignalsUsed, 0);
    assert.deepEqual(withoutContextVault.lastReadBrownfieldRequest, {
      projectSlug: 'alpha',
      featureSlug: 'onboarding',
    });
  }
});
