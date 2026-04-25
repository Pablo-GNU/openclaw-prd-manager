import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { err, ok, type Result, type VaultNotFoundError } from '../../src/core/domain/result.js';
import { DeterministicProjectRouter } from '../../src/core/application/project-router.service.js';
import { ResolveTargetUseCase } from '../../src/core/application/resolve-target.use-case.js';
import type {
  EnsureFeatureInput,
  EnsureFeatureOutput,
  EnsureProjectInput,
  EnsureProjectOutput,
  VaultError,
  VaultPort,
} from '../../src/core/ports/vault-port.js';

class InMemoryRoutingVault implements VaultPort {
  private readonly projects: readonly ProjectMeta[];
  private readonly featuresByProject: Readonly<Record<string, readonly FeatureMeta[]>>;

  public constructor(options: {
    projects: readonly ProjectMeta[];
    featuresByProject: Readonly<Record<string, readonly FeatureMeta[]>>;
  }) {
    this.projects = options.projects;
    this.featuresByProject = options.featuresByProject;
  }

  public ensureProject(_input: EnsureProjectInput): Promise<Result<EnsureProjectOutput, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public ensureFeature(_input: EnsureFeatureInput): Promise<Result<EnsureFeatureOutput, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public listProjects(): Promise<Result<readonly ProjectMeta[], VaultError>> {
    return Promise.resolve(ok(this.projects));
  }

  public listFeatures(projectSlug: string): Promise<Result<readonly FeatureMeta[], VaultError>> {
    return Promise.resolve(ok(this.featuresByProject[projectSlug] ?? []));
  }

  public readProjectMeta(projectSlug: string): Promise<Result<ProjectMeta, VaultError>> {
    const match = this.projects.find((project) => project.slug === projectSlug);
    if (!match) {
      const notFound: VaultNotFoundError = {
        kind: 'vault_not_found',
        entity: 'project',
        identifier: projectSlug,
      };
      return Promise.resolve(err(notFound));
    }

    return Promise.resolve(ok(match));
  }

  public writeProjectMeta(_projectSlug: string, _metadata: ProjectMeta): Promise<Result<ProjectMeta, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readFeatureMeta(_projectSlug: string, _featureSlug: string): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeFeatureMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: FeatureMeta,
  ): Promise<Result<FeatureMeta, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readWorkflowMeta(_projectSlug: string, _featureSlug: string): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeWorkflowMeta(
    _projectSlug: string,
    _featureSlug: string,
    _metadata: WorkflowMeta,
  ): Promise<Result<WorkflowMeta, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeInterrogationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: InterrogationReport,
  ): Promise<Result<InterrogationReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readStructuredPrd(_projectSlug: string, _featureSlug: string): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeStructuredPrd(
    _projectSlug: string,
    _featureSlug: string,
    _structuredPrd: StructuredPrd,
  ): Promise<Result<StructuredPrd, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readPrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writePrdValidationReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: PrdValidationReport,
  ): Promise<Result<PrdValidationReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeRiskChallengeReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: RiskChallengeReport,
  ): Promise<Result<RiskChallengeReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public writeResearchAnalystReport(
    _projectSlug: string,
    _featureSlug: string,
    _report: ResearchAnalystReport,
  ): Promise<Result<ResearchAnalystReport, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }

  public readBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    return Promise.resolve(
      err({ kind: 'vault_not_found', entity: 'brownfield_context', identifier: 'routing-context' }),
    );
  }

  public writeBrownfieldContext(
    _projectSlug: string,
    _featureSlug: string,
    _context: BrownfieldContext,
  ): Promise<Result<BrownfieldContext, VaultError>> {
    throw new Error('Not implemented in routing tests.');
  }
}

const baseProjects: readonly ProjectMeta[] = [
  {
    projectId: 'project:alpha',
    slug: 'alpha',
    name: 'Alpha',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    projectId: 'project:alpha-api',
    slug: 'alpha-api',
    name: 'Alpha API',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    projectId: 'project:beta',
    slug: 'beta',
    name: 'Beta',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const baseFeatures: Readonly<Record<string, readonly FeatureMeta[]>> = {
  alpha: [
    {
      featureId: 'feature:alpha:routing',
      projectId: 'project:alpha',
      slug: 'routing',
      title: 'Routing',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  'alpha-api': [
    {
      featureId: 'feature:alpha-api:routing',
      projectId: 'project:alpha-api',
      slug: 'routing',
      title: 'Routing API',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  beta: [
    {
      featureId: 'feature:beta:analytics',
      projectId: 'project:beta',
      slug: 'analytics',
      title: 'Analytics',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
};

const buildUseCase = (): ResolveTargetUseCase => {
  const vault = new InMemoryRoutingVault({
    projects: baseProjects,
    featuresByProject: baseFeatures,
  });
  const router = new DeterministicProjectRouter(vault);
  return new ResolveTargetUseCase(router);
};

test('resolve-target returns resolved for single deterministic match', async () => {
  const useCase = buildUseCase();

  const result = await useCase.execute({ projectQuery: 'beta', featureQuery: 'analytics' });

  assert.deepEqual(result, {
    kind: 'resolved',
    target: {
      projectSlug: 'beta',
      featureSlug: 'analytics',
    },
  });
});

test('resolve-target returns ambiguous when multiple deterministic candidates exist', async () => {
  const useCase = buildUseCase();

  const result = await useCase.execute({ projectQuery: 'alpha', featureQuery: 'routing' });

  assert.equal(result.kind, 'ambiguous');
  if (result.kind !== 'ambiguous') {
    return;
  }

  assert.deepEqual(result.candidates, [
    {
      projectSlug: 'alpha-api',
      featureSlug: 'routing',
    },
    {
      projectSlug: 'alpha',
      featureSlug: 'routing',
    },
  ]);
});

test('resolve-target returns not_found when no candidates match', async () => {
  const useCase = buildUseCase();

  const result = await useCase.execute({ projectQuery: 'gamma', featureQuery: 'routing' });

  assert.deepEqual(result, { kind: 'not_found' });
});
