import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { ContextualizeBrownfieldUseCase } from '../../src/core/application/contextualize-brownfield.use-case.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { err, ok, type Result } from '../../src/core/domain/result.js';
import type { BrownfieldInspectorPort } from '../../src/core/ports/brownfield-inspector-port.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';

class StubInspector implements BrownfieldInspectorPort {
  public calls = 0;

  public async inspect() {
    this.calls += 1;
    return {
      repoRelativePath: 'apps/openclaw',
      evidence: [
        {
          filePath: 'package.json',
          fileSizeBytes: 120,
          contentSnippet: '{"type":"module"}',
        },
      ],
      inspectedFiles: [{ filePath: 'package.json', fileSizeBytes: 120 }],
      truncated: false,
    };
  }
}

class InMemoryBrownfieldVault implements VaultPort {
  public lastWrittenContext: BrownfieldContext | null = null;
  public constructor(private readonly project: ProjectMeta, private readonly feature: FeatureMeta) {}

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('not implemented');
  }
  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('not implemented');
  }
  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    throw new Error('not implemented');
  }
  public listFeatures(_projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    throw new Error('not implemented');
  }
  public readProjectMeta(): Promise<Result<ProjectMeta, VaultError>> {
    return Promise.resolve(ok(this.project));
  }
  public writeProjectMeta(_projectSlug: string, metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    return Promise.resolve(ok(metadata));
  }
  public readFeatureMeta(): Promise<Result<FeatureMeta, VaultError>> {
    return Promise.resolve(ok(this.feature));
  }
  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    return Promise.resolve(ok(metadata));
  }
  public readWorkflowMeta(): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('not implemented');
  }
  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    return Promise.resolve(ok(metadata));
  }
  public readInterrogationReport(): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('not implemented');
  }
  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    return Promise.resolve(ok(report));
  }
  public readStructuredPrd(): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('not implemented');
  }
  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    value: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    return Promise.resolve(ok(value));
  }
  public readPrdValidationReport(): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('not implemented');
  }
  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    return Promise.resolve(ok(report));
  }
  public readRiskChallengeReport(): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('not implemented');
  }
  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    return Promise.resolve(ok(report));
  }
  public readResearchAnalystReport(): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('not implemented');
  }
  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    return Promise.resolve(ok(report));
  }
  public readBrownfieldContext(): Promise<Result<BrownfieldContext, VaultError>> {
    return Promise.resolve(err({ kind: 'vault_not_found', entity: 'brownfield_context', identifier: 'missing' }));
  }
  public writeBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
    context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    this.lastWrittenContext = context;
    return Promise.resolve(ok(context));
  }
}

const baseProject = {
  projectId: 'project:alpha',
  slug: 'alpha',
  name: 'Alpha',
  repoBinding: {
    relativeRepoPath: 'apps/openclaw',
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} satisfies ProjectMeta;

const baseFeature: FeatureMeta = {
  featureId: 'feature:alpha:onboarding',
  projectId: 'project:alpha',
  slug: 'onboarding',
  title: 'Onboarding',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('use-case rejects missing project repo binding and does not inspect', async () => {
  const vault = new InMemoryBrownfieldVault(
    (({ repoBinding: _repoBinding, ...projectWithoutBinding }) => projectWithoutBinding)(baseProject),
    baseFeature,
  );
  const inspector = new StubInspector();
  const useCase = new ContextualizeBrownfieldUseCase(vault, inspector, '/workspace');

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.kind, 'repo_binding_validation_error');
  }
  assert.equal(inspector.calls, 0);
});

test('use-case enforces deterministic no-cross-repo boundary and writes context', async () => {
  const vault = new InMemoryBrownfieldVault(baseProject, baseFeature);
  const inspector = new StubInspector();
  const useCase = new ContextualizeBrownfieldUseCase(vault, inspector, '/workspace');

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(inspector.calls, 1);
  assert.equal(result.value.provenance.repoPath, 'apps/openclaw');
  assert.deepEqual(vault.lastWrittenContext, result.value);
});
