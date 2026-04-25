import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { UpsertStructuredPrdUseCase } from '../../src/core/application/upsert-structured-prd.use-case.js';
import { createStructuredPrdMergerService } from '../../src/core/application/structured-prd-merger.service.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationQuestion, InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd, StructuredPrdMergeInput } from '../../src/core/domain/structured-prd.js';
import { err, ok, type Result, type VaultNotFoundError } from '../../src/core/domain/result.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';

class InMemoryStructuredPrdVault implements VaultPort {
  private readonly feature: FeatureMeta;
  private readonly workflow: WorkflowMeta;
  private interrogationReport: InterrogationReport;
  private structuredPrd: StructuredPrd | undefined;

  public writeStructuredCalls = 0;

  public constructor(options: {
    readonly feature: FeatureMeta;
    readonly workflow: WorkflowMeta;
    readonly interrogationReport: InterrogationReport;
    readonly structuredPrd?: StructuredPrd;
  }) {
    this.feature = options.feature;
    this.workflow = options.workflow;
    this.interrogationReport = options.interrogationReport;
    this.structuredPrd = options.structuredPrd;
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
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
    throw new Error('Not implemented in structured PRD use-case tests.');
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
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public readInterrogationReport(
    projectSlug: string,
    featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    if (projectSlug === 'alpha' && featureSlug === this.feature.slug) {
      return Promise.resolve(ok(this.interrogationReport));
    }

    const notFound: VaultNotFoundError = {
      kind: 'vault_not_found',
      entity: 'interrogation',
      identifier: `${projectSlug}/${featureSlug}`,
    };
    return Promise.resolve(err(notFound));
  }

  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    this.interrogationReport = report;
    return Promise.resolve(ok(report));
  }

  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    if (!this.structuredPrd) {
      return Promise.resolve(
        err({
          kind: 'vault_not_found',
          entity: 'structured_prd',
          identifier: 'structured-prd',
        }),
      );
    }

    return Promise.resolve(ok(this.structuredPrd));
  }

  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    this.writeStructuredCalls += 1;
    this.structuredPrd = structuredPrd;
    return Promise.resolve(ok(structuredPrd));
  }

  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in structured PRD use-case tests.');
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
    throw new Error('Not implemented in structured PRD use-case tests.');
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
    phase: 'draft',
    status: 'in_progress',
    updatedAt: '2026-01-09T00:00:00.000Z',
  },
  updatedAt: '2026-01-09T00:00:00.000Z',
};

const report: InterrogationReport = {
  schemaVersion: 1,
  featureId: feature.featureId,
  generatedAt: '2026-01-10T12:00:00.000Z',
  coverage: [
    {
      dimension: 'goal',
      status: 'covered',
      reason: 'Goal is explicit.',
    },
    {
      dimension: 'scope',
      status: 'weak',
      reason: 'Scope still needs boundary evidence.',
    },
  ],
  assumptions: [],
  questions: [
    {
      key: 'scope|clarify scope details|scoped feature list with out-of-scope items',
      dimension: 'scope',
      prompt: 'What is explicitly out of scope?',
      rationale: 'Scope is weak.',
      expectedEvidence: 'Scoped feature list with out-of-scope items',
      priority: 96,
    },
  ],
  openQuestionKeys: ['scope|clarify scope details|scoped feature list with out-of-scope items'],
  resolvedQuestionKeys: [],
  source: {
    summary: 'Improve onboarding activation.',
    constraints: ['Q3 deadline'],
    assumptions: ['Users accept guided prompts'],
  },
};

test('upsert structured PRD bootstraps deterministically when artifact is missing', async () => {
  const vault = new InMemoryStructuredPrdVault({ feature, workflow, interrogationReport: report });
  const useCase = new UpsertStructuredPrdUseCase(vault, createStructuredPrdMergerService());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T12:30:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.schemaVersion, 1);
  assert.equal(result.value.changelog[0]?.kind, 'initialized');
  assert.equal(vault.writeStructuredCalls, 1);
});

test('upsert structured PRD runs deterministic merge and persists byte-stable reruns', async () => {
  const vault = new InMemoryStructuredPrdVault({ feature, workflow, interrogationReport: report });
  const useCase = new UpsertStructuredPrdUseCase(vault, createStructuredPrdMergerService());

  const first = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T12:30:00.000Z',
  });
  const second = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T12:31:00.000Z',
  });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || !second.ok) {
    return;
  }

  const fingerprint = (inputValue: StructuredPrdMergeInput): string =>
    JSON.stringify({
      sourceSummary: inputValue.sourceSummary,
      sourceConstraints: inputValue.sourceConstraints,
      sourceAssumptions: inputValue.sourceAssumptions,
      coverage: inputValue.coverage,
      openQuestionKeys: inputValue.openQuestionKeys,
    });

  const firstFingerprint = fingerprint({
    featureId: first.value.featureId,
    generatedAt: first.value.meta.sourceInterrogationGeneratedAt,
    sourceSummary: first.value.context.sourceSummary,
    sourceConstraints: first.value.context.sourceConstraints,
    sourceAssumptions: first.value.context.sourceAssumptions,
    coverage: first.value.context.coverage,
    questions: first.value.openQuestions,
    openQuestionKeys: first.value.openQuestions.map((question: InterrogationQuestion) => question.key),
  });

  const secondFingerprint = fingerprint({
    featureId: second.value.featureId,
    generatedAt: second.value.meta.sourceInterrogationGeneratedAt,
    sourceSummary: second.value.context.sourceSummary,
    sourceConstraints: second.value.context.sourceConstraints,
    sourceAssumptions: second.value.context.sourceAssumptions,
    coverage: second.value.context.coverage,
    questions: second.value.openQuestions,
    openQuestionKeys: second.value.openQuestions.map((question: InterrogationQuestion) => question.key),
  });

  assert.equal(firstFingerprint, secondFingerprint);
  assert.equal(second.value.meta.updatedAt, first.value.meta.updatedAt);
  assert.equal(second.value.changelog.length, first.value.changelog.length);
});
