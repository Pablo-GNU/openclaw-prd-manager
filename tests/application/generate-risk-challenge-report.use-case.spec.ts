import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { GenerateRiskChallengeReportUseCase } from '../../src/core/application/generate-risk-challenge-report.use-case.js';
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

class InMemoryRiskChallengeVault implements VaultPort {
  private readonly feature: FeatureMeta;
  private readonly interrogation: InterrogationReport;
  private readonly structuredPrd: StructuredPrd;
  private readonly validationReport: PrdValidationReport;
  private persisted: RiskChallengeReport | undefined;
  public writeCalls = 0;

  public constructor(input: {
    readonly feature: FeatureMeta;
    readonly interrogation: InterrogationReport;
    readonly structuredPrd: StructuredPrd;
    readonly validationReport: PrdValidationReport;
  }) {
    this.feature = input.feature;
    this.interrogation = input.interrogation;
    this.structuredPrd = input.structuredPrd;
    this.validationReport = input.validationReport;
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    if (projectSlug === 'alpha' && featureSlug === 'onboarding') {
      return Promise.resolve(ok(this.feature));
    }
    return Promise.resolve(err({ kind: 'vault_not_found', entity: 'feature', identifier: `${projectSlug}/${featureSlug}` }));
  }
  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readWorkflowMeta(_projectSlug: string, _featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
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
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    return Promise.resolve(ok(this.structuredPrd));
  }
  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    return Promise.resolve(ok(this.validationReport));
  }
  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }
  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    if (!this.persisted) {
      return Promise.resolve(err({ kind: 'vault_not_found', entity: 'risk_challenge', identifier: 'risk-challenge' }));
    }
    return Promise.resolve(ok(this.persisted));
  }
  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    this.writeCalls += 1;
    this.persisted = report;
    return Promise.resolve(ok(report));
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in risk challenger tests.');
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
    throw new Error('Not implemented in risk challenger tests.');
  }
}

const feature: FeatureMeta = {
  featureId: 'feature:alpha:onboarding',
  projectId: 'project:alpha',
  slug: 'onboarding',
  title: 'Onboarding',
  createdAt: '2026-04-24T17:00:00.000Z',
  updatedAt: '2026-04-24T17:00:00.000Z',
};

const interrogation: InterrogationReport = {
  schemaVersion: 1,
  featureId: feature.featureId,
  generatedAt: '2026-04-24T17:50:00.000Z',
  coverage: [{ dimension: 'constraints', status: 'covered', reason: 'budget defined' }],
  assumptions: [],
  questions: [],
  openQuestionKeys: [],
  resolvedQuestionKeys: [],
  source: { summary: 'summary', constraints: [], assumptions: [] },
};

const structuredPrd: StructuredPrd = {
  schemaVersion: 1,
  featureId: feature.featureId,
  prd: {
    problem: 'problem',
    goals: [],
    personas: [],
    scope: [],
    constraints: [],
    acceptance: [],
    dependencies: [],
    risks: [],
    rollout: [],
  },
  context: {
    sourceSummary: 'summary',
    sourceConstraints: [],
    sourceAssumptions: [],
    coverage: interrogation.coverage,
  },
  openQuestions: [],
  changelog: [],
  meta: {
    updatedAt: '2026-04-24T17:55:00.000Z',
    mergeVersion: 1,
    sourceInterrogationGeneratedAt: interrogation.generatedAt,
    protectedPaths: ['prd.problem'],
    protectionEvents: [],
  },
};

const validationReport: PrdValidationReport = {
  schemaVersion: 1,
  featureId: feature.featureId,
  dimensionScores: [{ dimension: 'constraints', score: 100, reasons: ['ok'] }],
  readinessScore: 100,
  blockers: [],
  recommendedStatus: 'ready',
  meta: {
    evaluatedAt: '2026-04-24T17:58:00.000Z',
    scoringVersion: 1,
    sourceInterrogationGeneratedAt: interrogation.generatedAt,
    sourceStructuredPrdUpdatedAt: structuredPrd.meta.updatedAt,
  },
};

test('risk challenge use-case validates aligned feature ids and persists deterministic report', async () => {
  const vault = new InMemoryRiskChallengeVault({ feature, interrogation, structuredPrd, validationReport });
  const useCase = new GenerateRiskChallengeReportUseCase(vault);

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(result.value.schemaVersion, 1);
  assert.equal(vault.writeCalls, 1);
  assert.equal(result.value.meta.generatedAt, '2026-04-24T18:00:00.000Z');
});

test('risk challenge use-case rejects cross-artifact featureId mismatch and does not persist', async () => {
  const vault = new InMemoryRiskChallengeVault({
    feature,
    interrogation: { ...interrogation, featureId: 'feature:alpha:wrong' },
    structuredPrd,
    validationReport,
  });
  const useCase = new GenerateRiskChallengeReportUseCase(vault);

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-04-24T18:00:00.000Z',
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.kind, 'risk_challenge_validation_error');
  }
  assert.equal(vault.writeCalls, 0);
});
