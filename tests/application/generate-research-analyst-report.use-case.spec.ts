import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { GenerateResearchAnalystReportUseCase } from '../../src/core/application/generate-research-analyst-report.use-case.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import { err, ok, type Result } from '../../src/core/domain/result.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';
import {
  createResearchArtifactsFixtureBundle,
  StubResearchPort,
} from '../fixtures/research-analyst.fixture.js';

class InMemoryResearchVault implements VaultPort {
  public writeResearchCalls = 0;
  public writeStructuredCalls = 0;
  public writeValidationCalls = 0;
  public writeRiskCalls = 0;
  public lastWrittenResearchReport: ResearchAnalystReport | null = null;

  public constructor(
    private readonly feature: FeatureMeta,
    private readonly interrogation: InterrogationReport,
    private readonly structuredPrd: StructuredPrd,
    private readonly validationReport: PrdValidationReport,
    private readonly riskChallenge: RiskChallengeReport,
  ) {}

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public readFeatureMeta(_projectSlug: string, _featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    return Promise.resolve(ok(this.feature));
  }
  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public readWorkflowMeta(_projectSlug: string, _featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public readInterrogationReport(_projectSlug: string, _featureSlug: string): Promise<Result<InterrogationReport, VaultError>> {
    return Promise.resolve(ok(this.interrogation));
  }
  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in research tests.');
  }
  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    return Promise.resolve(ok(this.structuredPrd));
  }
  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    this.writeStructuredCalls += 1;
    return Promise.resolve(ok(this.structuredPrd));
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
    this.writeValidationCalls += 1;
    return Promise.resolve(ok(this.validationReport));
  }
  public readRiskChallengeReport(_projectSlug: string, _featureSlug: string): Promise<Result<RiskChallengeReport, VaultError>> {
    return Promise.resolve(ok(this.riskChallenge));
  }
  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    this.writeRiskCalls += 1;
    return Promise.resolve(ok(this.riskChallenge));
  }
  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    return Promise.resolve(err({ kind: 'vault_not_found', entity: 'research_analyst', identifier: 'alpha/onboarding' }));
  }
  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    this.writeResearchCalls += 1;
    this.lastWrittenResearchReport = report;
    return Promise.resolve(ok(report));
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
    throw new Error('Not implemented in research tests.');
  }
}

const baseBundle = createResearchArtifactsFixtureBundle({ includeOpenQuestionSignal: false });
const feature: FeatureMeta = baseBundle.feature;
const interrogation: InterrogationReport = baseBundle.interrogation;
const structuredPrd: StructuredPrd = baseBundle.structuredPrd;
const validation: PrdValidationReport = baseBundle.validation;
const risk: RiskChallengeReport = baseBundle.risk;

test('use-case skips external lookup when policy denies and still writes deterministic report', async () => {
  const vault = new InMemoryResearchVault(feature, interrogation, structuredPrd, validation, risk);
  const port = new StubResearchPort();
  const useCase = new GenerateResearchAnalystReportUseCase(vault, port);

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-04-24T18:10:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(port.calls, 0);
  assert.equal(vault.writeResearchCalls, 1);
  assert.equal(result.value.meta.trigger.decision, 'skipped');
  assert.equal(result.value.findings.length, 0);
  assert.equal(vault.writeStructuredCalls, 0);
  assert.equal(vault.writeValidationCalls, 0);
  assert.equal(vault.writeRiskCalls, 0);
});

test('use-case rejects featureId mismatch and does not persist report', async () => {
  const vault = new InMemoryResearchVault(
    feature,
    { ...interrogation, featureId: 'feature:alpha:wrong' },
    structuredPrd,
    validation,
    risk,
  );
  const useCase = new GenerateResearchAnalystReportUseCase(vault, new StubResearchPort());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-04-24T18:10:00.000Z',
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.kind, 'research_analyst_validation_error');
  }
  assert.equal(vault.writeResearchCalls, 0);
});

test('use-case invokes external research on allowed trigger and persists normalized deterministic output', async () => {
  const allowedBundle = createResearchArtifactsFixtureBundle({
    includeOpenQuestionSignal: true,
    includeHighRiskSignal: true,
    recommendedStatus: 'blocked',
  });
  const vault = new InMemoryResearchVault(
    allowedBundle.feature,
    allowedBundle.interrogation,
    allowedBundle.structuredPrd,
    allowedBundle.validation,
    allowedBundle.risk,
  );

  const port = new StubResearchPort([
    {
      dimension: 'scope',
      theme: 'Regional Demand',
      claim: 'Demand is concentrated in one launch region.',
      confidence: 'medium',
      evidenceType: 'market_signal',
      source: {
        label: 'analyst_report',
        reference: 'report://market/2026-q2',
        capturedAt: '2026-04-24T18:07:00.000Z',
      },
    },
    {
      dimension: 'constraints',
      theme: 'Compliance Gap',
      claim: 'Regulatory filing requires stronger audit evidence.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:04:00.000Z',
      },
    },
    {
      dimension: 'constraints',
      theme: 'Compliance Gap',
      claim: 'Regulatory filing requires stronger audit evidence.',
      confidence: 'high',
      evidenceType: 'regulatory_note',
      source: {
        label: 'regulatory_filing',
        reference: 'https://regulator.example/audit-rule',
        capturedAt: '2026-04-24T18:04:00.000Z',
      },
    },
  ]);

  const useCase = new GenerateResearchAnalystReportUseCase(vault, port);
  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-04-24T18:10:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(port.calls, 1);
  assert.equal(vault.writeResearchCalls, 1);
  assert.deepEqual(vault.lastWrittenResearchReport, result.value);
  assert.equal(result.value.meta.trigger.decision, 'allowed');
  assert.deepEqual(result.value.meta.trigger.reasons, [
    'blocked_validation_status',
    'high_severity_risk_signal',
    'unresolved_high_priority_question_signal',
  ]);
  assert.deepEqual(
    result.value.findings.map((finding: ResearchAnalystReport['findings'][number]) => finding.id),
    [
      'scope|regional-demand|market_signal|analyst_report|demand-is-concentrated-in-one-launch-region',
      'constraints|compliance-gap|regulatory_note|regulatory_filing|regulatory-filing-requires-stronger-audit-evidence',
    ],
  );
  assert.equal(result.value.findings.length, 2);
  assert.equal(result.value.implications.length, 2);
  assert.equal(result.value.proposedQuestions.length, 2);
});
