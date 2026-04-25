import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { DecideWorkflowTransitionUseCase } from '../../src/core/application/decide-workflow-transition.use-case.js';
import { GuardedWorkflowEngine } from '../../src/core/application/workflow-engine.service.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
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

class InMemoryWorkflowVault implements VaultPort {
  private readonly feature: FeatureMeta;
  private readonly workflowByKey = new Map<string, WorkflowMeta>();

  public readonly writeWorkflowCalls: WorkflowMeta[] = [];

  public constructor(params: { feature: FeatureMeta; workflow?: WorkflowMeta }) {
    this.feature = params.feature;

    if (params.workflow) {
      this.workflowByKey.set(this.buildWorkflowKey(this.feature.slug), params.workflow);
    }
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readProjectMeta(_projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readFeatureMeta(projectSlug: string, featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    if (projectSlug !== 'alpha' || featureSlug !== this.feature.slug) {
      const notFound: VaultNotFoundError = {
        kind: 'vault_not_found',
        entity: 'feature',
        identifier: `${projectSlug}/${featureSlug}`,
      };
      return Promise.resolve(err(notFound));
    }

    return Promise.resolve(ok(this.feature));
  }

  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readWorkflowMeta(projectSlug: string, featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    const key = this.buildWorkflowKey(featureSlug, projectSlug);
    const workflow = this.workflowByKey.get(key);

    if (!workflow) {
      const notFound: VaultNotFoundError = {
        kind: 'vault_not_found',
        entity: 'workflow',
        identifier: key,
      };
      return Promise.resolve(err(notFound));
    }

    return Promise.resolve(ok(workflow));
  }

  public writeWorkflowMeta(
    projectSlug: string,
    featureSlug: string,
    metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    const key = this.buildWorkflowKey(featureSlug, projectSlug);
    this.workflowByKey.set(key, metadata);
    this.writeWorkflowCalls.push(metadata);
    return Promise.resolve(ok(metadata));
  }

  public getStoredWorkflow(projectSlug: string, featureSlug: string): WorkflowMeta | undefined {
    return this.workflowByKey.get(this.buildWorkflowKey(featureSlug, projectSlug));
  }

  public readInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  public readBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    return Promise.resolve(
      err({ kind: 'vault_not_found', entity: 'brownfield_context', identifier: 'alpha/routing' }),
    );
  }

  public writeBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
    _context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    throw new Error('Not implemented in workflow transition tests.');
  }

  private buildWorkflowKey(featureSlug: string, projectSlug = 'alpha'): string {
    return `${projectSlug}/${featureSlug}`;
  }
}

const featureMeta: FeatureMeta = {
  featureId: 'feature:alpha:routing',
  projectId: 'project:alpha',
  slug: 'routing',
  title: 'Routing',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('workflow transition persists next state for valid decision', async () => {
  const existingWorkflow: WorkflowMeta = {
    featureId: featureMeta.featureId,
    state: {
      phase: 'draft',
      status: 'in_progress',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const vault = new InMemoryWorkflowVault({
    feature: featureMeta,
    workflow: existingWorkflow,
  });

  const useCase = new DecideWorkflowTransitionUseCase(vault, new GuardedWorkflowEngine());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'routing',
    decision: {
      toPhase: 'review',
      reason: 'Ready for review',
      at: '2026-01-01T00:05:00.000Z',
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.deepEqual(result.value.previous, existingWorkflow.state);
  assert.deepEqual(result.value.next, {
    phase: 'review',
    status: 'in_progress',
    updatedAt: '2026-01-01T00:05:00.000Z',
  });

  assert.equal(vault.writeWorkflowCalls.length, 1);
  assert.deepEqual(vault.getStoredWorkflow('alpha', 'routing')?.state, {
    phase: 'review',
    status: 'in_progress',
    updatedAt: '2026-01-01T00:05:00.000Z',
  });
});

test('workflow transition rejects invalid decision without mutating persisted state', async () => {
  const existingWorkflow: WorkflowMeta = {
    featureId: featureMeta.featureId,
    state: {
      phase: 'backlog',
      status: 'idle',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const vault = new InMemoryWorkflowVault({
    feature: featureMeta,
    workflow: existingWorkflow,
  });

  const useCase = new DecideWorkflowTransitionUseCase(vault, new GuardedWorkflowEngine());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'routing',
    decision: {
      toPhase: 'done',
      reason: 'skip directly',
      at: '2026-01-01T00:10:00.000Z',
    },
  });

  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }

  assert.equal(result.error.kind, 'workflow_decision_error');
  assert.equal(vault.writeWorkflowCalls.length, 0);
  assert.deepEqual(vault.getStoredWorkflow('alpha', 'routing'), existingWorkflow);
});

test('missing workflow metadata initializes once then persists valid transition', async () => {
  const vault = new InMemoryWorkflowVault({ feature: featureMeta });
  const useCase = new DecideWorkflowTransitionUseCase(vault, new GuardedWorkflowEngine());

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'routing',
    decision: {
      toPhase: 'draft',
      reason: 'start draft',
      at: '2026-01-01T00:15:00.000Z',
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.deepEqual(result.value.previous, {
    phase: 'backlog',
    status: 'idle',
    updatedAt: '2026-01-01T00:15:00.000Z',
  });
  assert.deepEqual(result.value.next, {
    phase: 'draft',
    status: 'in_progress',
    updatedAt: '2026-01-01T00:15:00.000Z',
  });

  assert.equal(vault.writeWorkflowCalls.length, 2);
  assert.deepEqual(vault.getStoredWorkflow('alpha', 'routing')?.state, {
    phase: 'draft',
    status: 'in_progress',
    updatedAt: '2026-01-01T00:15:00.000Z',
  });
});
