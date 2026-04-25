import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  BROWNFIELD_CONTEXT_METADATA_FILENAME,
  RESEARCH_ANALYST_METADATA_FILENAME,
  RISK_CHALLENGE_METADATA_FILENAME,
  STRUCTURED_PRD_METADATA_FILENAME,
  VALIDATION_REPORT_METADATA_FILENAME,
} from '../../src/core/domain/metadata.js';

import { createJsonMetadataCodec } from '../../src/infrastructure/vault/fs/metadata-codec.js';
import { createFsVaultAdapter } from '../../src/infrastructure/vault/fs/fs-vault.adapter.js';
import { createResearchAnalystReportFixture } from '../fixtures/research-analyst.fixture.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';

test('fs vault bootstrap is idempotent for project and feature', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const firstProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });

    assert.equal(firstProject.ok, true);
    if (!firstProject.ok) {
      return;
    }
    assert.equal(firstProject.value.created, true);

    const secondProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation Renamed',
    });
    assert.equal(secondProject.ok, true);
    if (!secondProject.ok) {
      return;
    }
    assert.equal(secondProject.value.created, false);
    assert.equal(secondProject.value.project.name, 'Core Foundation');

    const firstFeature = await vault.ensureFeature({
      projectSlug: 'Core Foundation',
      projectId: firstProject.value.project.projectId,
      slug: 'Routing',
      title: 'Deterministic Routing',
    });
    assert.equal(firstFeature.ok, true);
    if (!firstFeature.ok) {
      return;
    }
    assert.equal(firstFeature.value.created, true);

    const secondFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: firstProject.value.project.projectId,
      slug: 'Routing',
      title: 'Should not overwrite existing title',
    });
    assert.equal(secondFeature.ok, true);
    if (!secondFeature.ok) {
      return;
    }
    assert.equal(secondFeature.value.created, false);
    assert.equal(secondFeature.value.feature.title, 'Deterministic Routing');

    const workflow = await vault.readWorkflowMeta('core-foundation', 'routing');
    assert.equal(workflow.ok, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault supports interrogation read/write and missing-file fallback', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const missing = await vault.readInterrogationReport('core-foundation', 'routing');
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.equal(missing.error.kind, 'vault_not_found');
      assert.equal(missing.error.entity, 'interrogation');
    }

    const report = {
      schemaVersion: 1 as const,
      featureId: createdFeature.value.feature.featureId,
      generatedAt: '2026-01-10T12:00:00.000Z',
      coverage: [
        {
          dimension: 'goal' as const,
          status: 'covered' as const,
          reason: 'goal has explicit evidence.',
        },
      ],
      assumptions: [],
      questions: [],
      openQuestionKeys: [],
      resolvedQuestionKeys: [],
      source: {
        summary: 'Routing report summary',
        constraints: [],
        assumptions: [],
      },
    };

    const written = await vault.writeInterrogationReport('core-foundation', 'routing', report);
    assert.equal(written.ok, true);
    if (!written.ok) {
      return;
    }

    const roundTrip = await vault.readInterrogationReport('core-foundation', 'routing');
    assert.equal(roundTrip.ok, true);
    if (!roundTrip.ok) {
      return;
    }

    assert.deepEqual(roundTrip.value, report);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault supports structured PRD and validation report round-trip with canonical paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const missingStructured = await vault.readStructuredPrd('core-foundation', 'routing');
    assert.equal(missingStructured.ok, false);
    if (!missingStructured.ok) {
      assert.equal(missingStructured.error.kind, 'vault_not_found');
      assert.equal(missingStructured.error.entity, 'structured_prd');
    }

    const missingValidation = await vault.readPrdValidationReport('core-foundation', 'routing');
    assert.equal(missingValidation.ok, false);
    if (!missingValidation.ok) {
      assert.equal(missingValidation.error.kind, 'vault_not_found');
      assert.equal(missingValidation.error.entity, 'prd_validation');
    }

    const structured = {
      schemaVersion: 1 as const,
      featureId: createdFeature.value.feature.featureId,
      prd: {
        problem: 'Routing onboarding is unclear.',
        goals: ['Reduce setup time by 20%.'],
        personas: ['Platform engineer'],
        scope: ['Route editor'],
        constraints: ['No dynamic imports'],
        acceptance: ['Route save under 2 seconds'],
        dependencies: ['Policy service'],
        risks: ['Migration regressions'],
        rollout: ['5% canary rollout'],
      },
      context: {
        sourceSummary: 'Improve routing setup reliability.',
        sourceConstraints: ['No dynamic imports'],
        sourceAssumptions: ['Teams can adopt guided migration'],
        coverage: [
          {
            dimension: 'goal' as const,
            status: 'covered' as const,
            reason: 'Goal has explicit evidence.',
          },
        ],
      },
      openQuestions: [],
      changelog: [{ at: '2026-01-10T12:30:00.000Z', kind: 'initialized' as const, summary: 'Initial merge.' }],
      meta: {
        updatedAt: '2026-01-10T12:30:00.000Z',
        mergeVersion: 1 as const,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        protectedPaths: ['prd.problem' as const],
        protectionEvents: [],
      },
    };

    const validation = {
      schemaVersion: 1 as const,
      featureId: createdFeature.value.feature.featureId,
      dimensionScores: [{ dimension: 'goal' as const, score: 100 as const, reasons: ['goal explicit'] }],
      readinessScore: 100,
      blockers: [],
      recommendedStatus: 'ready' as const,
      meta: {
        evaluatedAt: '2026-01-10T12:45:00.000Z',
        scoringVersion: 1 as const,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        sourceStructuredPrdUpdatedAt: '2026-01-10T12:30:00.000Z',
      },
    };

    const writtenStructured = await vault.writeStructuredPrd('core-foundation', 'routing', structured);
    const writtenValidation = await vault.writePrdValidationReport('core-foundation', 'routing', validation);
    assert.equal(writtenStructured.ok, true);
    assert.equal(writtenValidation.ok, true);

    const readStructured = await vault.readStructuredPrd('core-foundation', 'routing');
    const readValidation = await vault.readPrdValidationReport('core-foundation', 'routing');
    assert.equal(readStructured.ok, true);
    assert.equal(readValidation.ok, true);
    if (!readStructured.ok || !readValidation.ok) {
      return;
    }

    assert.deepEqual(readStructured.value, structured);
    assert.deepEqual(readValidation.value, validation);

    assert.match(createdFeature.value.featurePath, /projects\/core-foundation\/features\/routing$/);
    assert.match(createdFeature.value.featurePath, new RegExp(`${STRUCTURED_PRD_METADATA_FILENAME}$`) === null ? /./ : /routing$/);

    const structuredPath = `${createdFeature.value.featurePath}/${STRUCTURED_PRD_METADATA_FILENAME}`;
    const validationPath = `${createdFeature.value.featurePath}/${VALIDATION_REPORT_METADATA_FILENAME}`;
    assert.match(structuredPath, /structured-prd\.json$/);
    assert.match(validationPath, /validation-report\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault supports risk challenge report round-trip with canonical path and not-found behavior', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const missing = await vault.readRiskChallengeReport('core-foundation', 'routing');
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.equal(missing.error.kind, 'vault_not_found');
      assert.equal(missing.error.entity, 'risk_challenge');
    }

    const report = {
      schemaVersion: 1 as const,
      featureId: createdFeature.value.feature.featureId,
      contradictions: [
        {
          id: 'contradiction|constraints|coverage-blocker-conflict|constraints',
          kind: 'contradiction' as const,
          dimension: 'constraints' as const,
          ruleKey: 'coverage-blocker-conflict',
          subjectKey: 'constraints',
          severity: 'high' as const,
          rationale: 'Coverage and blockers disagree for constraints.',
        },
      ],
      riskyAssumptions: [],
      proposedBlockers: [],
      proposedQuestions: [],
      meta: {
        generatedAt: '2026-04-24T18:00:00.000Z',
        rulesVersion: 1 as const,
        sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
        sourceStructuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
        sourceValidationEvaluatedAt: '2026-04-24T17:58:00.000Z',
      },
    };

    const written = await vault.writeRiskChallengeReport('core-foundation', 'routing', report);
    assert.equal(written.ok, true);
    if (!written.ok) {
      return;
    }

    const read = await vault.readRiskChallengeReport('core-foundation', 'routing');
    assert.equal(read.ok, true);
    if (!read.ok) {
      return;
    }
    assert.deepEqual(read.value, report);

    const challengePath = `${createdFeature.value.featurePath}/${RISK_CHALLENGE_METADATA_FILENAME}`;
    assert.match(challengePath, /risk-challenge\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault supports research analyst report round-trip with canonical path and not-found behavior', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const missing = await vault.readResearchAnalystReport('core-foundation', 'routing');
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.equal(missing.error.kind, 'vault_not_found');
      assert.equal(missing.error.entity, 'research_analyst');
    }

    const report = createResearchAnalystReportFixture({ featureId: createdFeature.value.feature.featureId });

    const written = await vault.writeResearchAnalystReport('core-foundation', 'routing', report);
    assert.equal(written.ok, true);
    if (!written.ok) {
      return;
    }

    const read = await vault.readResearchAnalystReport('core-foundation', 'routing');
    assert.equal(read.ok, true);
    if (!read.ok) {
      return;
    }
    assert.deepEqual(read.value, report);

    const researchPath = `${createdFeature.value.featurePath}/${RESEARCH_ANALYST_METADATA_FILENAME}`;
    assert.match(researchPath, /research-analyst\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault supports brownfield context round-trip with canonical path and not-found behavior', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const missing = await vault.readBrownfieldContext('core-foundation', 'routing');
    assert.equal(missing.ok, false);
    if (!missing.ok) {
      assert.equal(missing.error.kind, 'vault_not_found');
      assert.equal(missing.error.entity, 'brownfield_context');
    }

    const context: BrownfieldContext = {
      schemaVersion: 1,
      rulesVersion: 1,
      featureId: createdFeature.value.feature.featureId,
      stack: [],
      architectureHints: [],
      constraints: [],
      risks: [],
      unknowns: [],
      provenance: {
        repoPath: 'apps/openclaw',
        inspectedFiles: [],
        truncated: false,
      },
    };

    const written = await vault.writeBrownfieldContext('core-foundation', 'routing', context);
    assert.equal(written.ok, true);
    if (!written.ok) {
      return;
    }

    const read = await vault.readBrownfieldContext('core-foundation', 'routing');
    assert.equal(read.ok, true);
    if (!read.ok) {
      return;
    }
    assert.deepEqual(read.value, context);

    const contextPath = `${createdFeature.value.featurePath}/${BROWNFIELD_CONTEXT_METADATA_FILENAME}`;
    assert.match(contextPath, /brownfield-context\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fs vault preserves featureId invariant across structured PRD file IO', async () => {
  const root = await mkdtemp(join(tmpdir(), 'openclaw-prd-manager-'));

  try {
    const vault = createFsVaultAdapter(root, createJsonMetadataCodec());

    const createdProject = await vault.ensureProject({
      slug: 'Core Foundation',
      name: 'Core Foundation',
    });
    assert.equal(createdProject.ok, true);
    if (!createdProject.ok) {
      return;
    }

    const createdFeature = await vault.ensureFeature({
      projectSlug: 'core-foundation',
      projectId: createdProject.value.project.projectId,
      slug: 'routing',
      title: 'Routing',
    });
    assert.equal(createdFeature.ok, true);
    if (!createdFeature.ok) {
      return;
    }

    const structured = {
      schemaVersion: 1 as const,
      featureId: createdFeature.value.feature.featureId,
      prd: {
        problem: 'Routing onboarding is unclear.',
        goals: ['Reduce setup time by 20%.'],
        personas: ['Platform engineer'],
        scope: ['Route editor'],
        constraints: ['No dynamic imports'],
        acceptance: ['Route save under 2 seconds'],
        dependencies: ['Policy service'],
        risks: ['Migration regressions'],
        rollout: ['5% canary rollout'],
      },
      context: {
        sourceSummary: 'Improve routing setup reliability.',
        sourceConstraints: ['No dynamic imports'],
        sourceAssumptions: ['Teams can adopt guided migration'],
        coverage: [
          {
            dimension: 'goal' as const,
            status: 'covered' as const,
            reason: 'Goal has explicit evidence.',
          },
        ],
      },
      openQuestions: [],
      changelog: [{ at: '2026-01-10T12:30:00.000Z', kind: 'initialized' as const, summary: 'Initial merge.' }],
      meta: {
        updatedAt: '2026-01-10T12:30:00.000Z',
        mergeVersion: 1 as const,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        protectedPaths: ['prd.problem' as const],
        protectionEvents: [],
      },
    };

    const written = await vault.writeStructuredPrd('core-foundation', 'routing', structured);
    assert.equal(written.ok, true);
    if (!written.ok) {
      return;
    }

    const read = await vault.readStructuredPrd('core-foundation', 'routing');
    assert.equal(read.ok, true);
    if (!read.ok) {
      return;
    }

    assert.equal(read.value.featureId, createdFeature.value.feature.featureId);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
