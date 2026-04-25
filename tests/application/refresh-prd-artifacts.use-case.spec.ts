import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { RefreshPrdArtifactsUseCase } from '../../src/core/application/refresh-prd-artifacts.use-case.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { ok, type Result } from '../../src/core/domain/result.js';

interface UpsertLikeUseCase {
  execute(input: {
    readonly projectSlug: string;
    readonly featureSlug: string;
    readonly at?: string;
  }): Promise<Result<StructuredPrd, never>>;
}

interface GenerateLikeUseCase {
  execute(input: {
    readonly projectSlug: string;
    readonly featureSlug: string;
    readonly at?: string;
  }): Promise<Result<PrdValidationReport, never>>;
}

class StubUpsertStructuredPrdUseCase implements UpsertLikeUseCase {
  public calls = 0;

  public async execute(): Promise<Result<StructuredPrd, never>> {
    this.calls += 1;
    return ok({
      schemaVersion: 1,
      featureId: 'feature:alpha:onboarding',
      prd: {
        problem: 'Activation is low.',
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
        coverage: [],
      },
      openQuestions: [],
      changelog: [],
      meta: {
        updatedAt: '2026-01-10T12:30:00.000Z',
        mergeVersion: 1,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        protectedPaths: ['prd.problem'],
        protectionEvents: [],
      },
    });
  }
}

class StubGenerateValidationUseCase implements GenerateLikeUseCase {
  public calls = 0;

  public async execute(): Promise<Result<PrdValidationReport, never>> {
    this.calls += 1;
    return ok({
      schemaVersion: 1,
      featureId: 'feature:alpha:onboarding',
      dimensionScores: [],
      readinessScore: 100,
      blockers: [],
      recommendedStatus: 'ready',
      meta: {
        evaluatedAt: '2026-01-10T12:45:00.000Z',
        scoringVersion: 1,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        sourceStructuredPrdUpdatedAt: '2026-01-10T12:30:00.000Z',
      },
    });
  }
}

test('refresh use-case orchestrates structurer then validator sequentially', async () => {
  const upsert = new StubUpsertStructuredPrdUseCase();
  const generate = new StubGenerateValidationUseCase();
  const useCase = new RefreshPrdArtifactsUseCase(upsert, generate);

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
    at: '2026-01-10T13:00:00.000Z',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(upsert.calls, 1);
  assert.equal(generate.calls, 1);
  assert.equal(result.value.structuredPrd.schemaVersion, 1);
  assert.equal(result.value.validationReport.schemaVersion, 1);
  assert.equal('riskChallengeReport' in result.value, false);
});

test('refresh use-case remains bounded and does not auto-mutate downstream artifacts', async () => {
  const upsert = new StubUpsertStructuredPrdUseCase();
  const generate = new StubGenerateValidationUseCase();
  const useCase = new RefreshPrdArtifactsUseCase(upsert, generate);

  const result = await useCase.execute({
    projectSlug: 'alpha',
    featureSlug: 'onboarding',
  });

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.equal(Object.hasOwn(result.value, 'riskChallengeReport'), false);
  assert.equal(Object.hasOwn(result.value, 'researchAnalystReport'), false);
  assert.equal(Object.hasOwn(result.value, 'brownfieldContext'), false);
});
