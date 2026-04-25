import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import type { FeatureMeta, ProjectMeta, WorkflowMeta } from '../../src/core/domain/metadata.js';
import type { BrownfieldContext } from '../../src/core/domain/brownfield-context.js';
import type { InterrogationReport } from '../../src/core/domain/interrogation.js';
import type { ResearchAnalystReport } from '../../src/core/domain/research-analyst.js';
import type { RiskChallengeReport } from '../../src/core/domain/risk-challenge.js';
import type { PrdValidationReport, StructuredPrd } from '../../src/core/domain/structured-prd.js';
import { createJsonMetadataCodec } from '../../src/infrastructure/vault/fs/metadata-codec.js';
import { createResearchAnalystReportFixture } from '../fixtures/research-analyst.fixture.js';

test('metadata codec round-trips project/feature/workflow semantically', () => {
  const codec = createJsonMetadataCodec();

  const project: ProjectMeta = {
    projectId: 'project:core-foundation',
    slug: 'core-foundation',
    name: 'Core Foundation',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const feature: FeatureMeta = {
    featureId: 'feature:core-foundation:routing',
    projectId: project.projectId,
    slug: 'routing',
    title: 'Routing',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const workflow: WorkflowMeta = {
    featureId: feature.featureId,
    state: {
      phase: 'draft',
      status: 'in_progress',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const serializedProject = codec.serializeProject(project);
  const serializedFeature = codec.serializeFeature(feature);
  const serializedWorkflow = codec.serializeWorkflow(workflow);

  assert.equal(serializedProject.ok, true);
  assert.equal(serializedFeature.ok, true);
  assert.equal(serializedWorkflow.ok, true);

  if (!serializedProject.ok || !serializedFeature.ok || !serializedWorkflow.ok) {
    return;
  }

  const parsedProject = codec.parseProject(serializedProject.value);
  const parsedFeature = codec.parseFeature(serializedFeature.value);
  const parsedWorkflow = codec.parseWorkflow(serializedWorkflow.value);

  assert.equal(parsedProject.ok, true);
  assert.equal(parsedFeature.ok, true);
  assert.equal(parsedWorkflow.ok, true);

  if (!parsedProject.ok || !parsedFeature.ok || !parsedWorkflow.ok) {
    return;
  }

  assert.deepEqual(parsedProject.value, project);
  assert.deepEqual(parsedFeature.value, feature);
  assert.deepEqual(parsedWorkflow.value, workflow);
});

test('metadata codec rejects corrupt payload deterministically', () => {
  const codec = createJsonMetadataCodec();

  const malformed = codec.parseFeature('{ bad json');
  assert.equal(malformed.ok, false);
  if (!malformed.ok) {
    assert.equal(malformed.error.kind, 'metadata_parse_error');
  }

  const schemaMismatch = codec.parseProject(
    JSON.stringify({
      slug: 'core-foundation',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }),
  );

  assert.equal(schemaMismatch.ok, false);
  if (!schemaMismatch.ok) {
    assert.equal(schemaMismatch.error.kind, 'metadata_parse_error');
    assert.match(schemaMismatch.error.message, /required fields/i);
  }
});

test('metadata codec round-trips repoBinding and rejects invalid persisted repoBinding', () => {
  const codec = createJsonMetadataCodec();

  const project: ProjectMeta = {
    projectId: 'project:core-foundation',
    slug: 'core-foundation',
    name: 'Core Foundation',
    repoBinding: {
      relativeRepoPath: 'apps/core-foundation',
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const serialized = codec.serializeProject(project);
  assert.equal(serialized.ok, true);
  if (!serialized.ok) {
    return;
  }

  const parsed = codec.parseProject(serialized.value);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) {
    return;
  }

  assert.deepEqual(parsed.value, project);

  const invalidBinding = codec.parseProject(
    JSON.stringify({
      ...project,
      repoBinding: {
        relativeRepoPath: '../escape',
      },
    }),
  );
  assert.equal(invalidBinding.ok, false);
  if (!invalidBinding.ok) {
    assert.equal(invalidBinding.error.kind, 'metadata_parse_error');
    assert.match(invalidBinding.error.message, /repo binding/i);
  }
});

test('metadata codec round-trips interrogation report and enforces schema version', () => {
  const codec = createJsonMetadataCodec();

  const report: InterrogationReport = {
    schemaVersion: 1,
    featureId: 'feature:core-foundation:routing',
    generatedAt: '2026-01-01T00:00:00.000Z',
    coverage: [
      {
        dimension: 'goal',
        status: 'covered',
        reason: 'goal has explicit evidence.',
      },
    ],
    assumptions: [
      {
        key: 'assumption|users-need-audit-log',
        statement: 'Users need audit logs for routing changes.',
        reason: 'Claim is unverified.',
        verificationNeed: 'Collect validation data from pilot users.',
        relatedQuestionKeys: ['constraints|validate assumption users need audit log|validation experiment or data proving the assumption'],
      },
    ],
    questions: [
      {
        key: 'goal|clarify goal details|measurable feature goal and success metric',
        dimension: 'goal',
        prompt: 'What concrete evidence defines goal for this feature?',
        rationale: 'goal is currently covered.',
        expectedEvidence: 'Measurable feature goal and success metric',
        priority: 100,
      },
    ],
    openQuestionKeys: ['goal|clarify goal details|measurable feature goal and success metric'],
    resolvedQuestionKeys: [],
    source: {
      summary: 'Define deterministic routing behavior.',
      constraints: ['No dynamic runtime plugin loading.'],
      assumptions: ['Operators can adopt static route maps quickly.'],
    },
  };

  const serialized = codec.serializeInterrogation(report);
  assert.equal(serialized.ok, true);
  if (!serialized.ok) {
    return;
  }

  const parsed = codec.parseInterrogation(serialized.value);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) {
    return;
  }

  assert.deepEqual(parsed.value, report);

  const invalidSchemaVersion = codec.parseInterrogation(
    JSON.stringify({
      ...report,
      schemaVersion: 2,
    }),
  );

  assert.equal(invalidSchemaVersion.ok, false);
  if (!invalidSchemaVersion.ok) {
    assert.equal(invalidSchemaVersion.error.kind, 'metadata_version_mismatch');
    assert.equal(invalidSchemaVersion.error.field, 'schemaVersion');
  }
});

test('metadata codec round-trips structured PRD and validation report', () => {
  const codec = createJsonMetadataCodec();

  const structured: StructuredPrd = {
    schemaVersion: 1,
    featureId: 'feature:core-foundation:routing',
    prd: {
      problem: 'Routing onboarding is unclear.',
      goals: ['Reduce setup time by 20%.'],
      personas: ['Platform engineer'],
      scope: ['Route editor'],
      constraints: ['No runtime dynamic imports'],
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
          dimension: 'goal',
          status: 'covered',
          reason: 'goal has explicit evidence.',
        },
      ],
    },
    openQuestions: [],
    changelog: [{ at: '2026-01-10T12:30:00.000Z', kind: 'initialized', summary: 'Initial merge.' }],
    meta: {
      updatedAt: '2026-01-10T12:30:00.000Z',
      mergeVersion: 1,
      sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
      protectedPaths: ['prd.problem'],
      protectionEvents: [],
    },
  };

  const validation: PrdValidationReport = {
    schemaVersion: 1,
    featureId: structured.featureId,
    dimensionScores: [
      {
        dimension: 'goal',
        score: 100,
        reasons: ['goal is explicit'],
      },
    ],
    readinessScore: 100,
    blockers: [],
    recommendedStatus: 'ready',
    meta: {
      evaluatedAt: '2026-01-10T12:45:00.000Z',
      scoringVersion: 1,
      sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
      sourceStructuredPrdUpdatedAt: '2026-01-10T12:30:00.000Z',
    },
  };

  const serializedStructured = codec.serializeStructuredPrd(structured);
  const serializedValidation = codec.serializePrdValidationReport(validation);
  assert.equal(serializedStructured.ok, true);
  assert.equal(serializedValidation.ok, true);
  if (!serializedStructured.ok || !serializedValidation.ok) {
    return;
  }

  const parsedStructured = codec.parseStructuredPrd(serializedStructured.value);
  const parsedValidation = codec.parsePrdValidationReport(serializedValidation.value);
  assert.equal(parsedStructured.ok, true);
  assert.equal(parsedValidation.ok, true);
  if (!parsedStructured.ok || !parsedValidation.ok) {
    return;
  }

  assert.deepEqual(parsedStructured.value, structured);
  assert.deepEqual(parsedValidation.value, validation);
});

test('metadata codec rejects invalid structured/validation schemas', () => {
  const codec = createJsonMetadataCodec();

  const invalidStructuredVersion = codec.parseStructuredPrd(
    JSON.stringify({
      schemaVersion: 2,
      featureId: 'feature:alpha:onboarding',
    }),
  );
  assert.equal(invalidStructuredVersion.ok, false);

  const invalidValidationShape = codec.parsePrdValidationReport(
    JSON.stringify({
      schemaVersion: 1,
      featureId: 'feature:alpha:onboarding',
      readinessScore: 42,
      dimensionScores: [{ dimension: 'goal', score: 77, reasons: [] }],
      blockers: [],
      recommendedStatus: 'ready',
      meta: {
        evaluatedAt: '2026-01-10T12:45:00.000Z',
        scoringVersion: 1,
        sourceInterrogationGeneratedAt: '2026-01-10T12:00:00.000Z',
        sourceStructuredPrdUpdatedAt: '2026-01-10T12:30:00.000Z',
      },
    }),
  );
  assert.equal(invalidValidationShape.ok, false);
});

test('metadata codec round-trips risk challenge report and enforces schema/rules versions', () => {
  const codec = createJsonMetadataCodec();

  const report: RiskChallengeReport = {
    schemaVersion: 1,
    featureId: 'feature:alpha:onboarding',
    contradictions: [
      {
        id: 'contradiction|constraints|coverage-blocker-conflict|constraints',
        kind: 'contradiction',
        dimension: 'constraints',
        ruleKey: 'coverage-blocker-conflict',
        subjectKey: 'constraints',
        severity: 'high',
        rationale: 'Coverage and blockers disagree for constraints.',
      },
    ],
    riskyAssumptions: [],
    proposedBlockers: [],
    proposedQuestions: [],
    meta: {
      generatedAt: '2026-04-24T18:00:00.000Z',
      rulesVersion: 1,
      sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
      sourceStructuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
      sourceValidationEvaluatedAt: '2026-04-24T17:58:00.000Z',
    },
  };

  const serialized = codec.serializeRiskChallengeReport(report);
  assert.equal(serialized.ok, true);
  if (!serialized.ok) {
    return;
  }

  const parsed = codec.parseRiskChallengeReport(serialized.value);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) {
    return;
  }

  assert.deepEqual(parsed.value, report);

  const invalidSchema = codec.parseRiskChallengeReport(
    JSON.stringify({
      ...report,
      schemaVersion: 2,
    }),
  );
  assert.equal(invalidSchema.ok, false);
  if (!invalidSchema.ok) {
    assert.equal(invalidSchema.error.kind, 'metadata_version_mismatch');
    assert.equal(invalidSchema.error.field, 'schemaVersion');
  }

  const invalidRules = codec.parseRiskChallengeReport(
    JSON.stringify({
      ...report,
      meta: {
        ...report.meta,
        rulesVersion: 3,
      },
    }),
  );
  assert.equal(invalidRules.ok, false);
  if (!invalidRules.ok) {
    assert.equal(invalidRules.error.kind, 'metadata_version_mismatch');
    assert.equal(invalidRules.error.field, 'rulesVersion');
  }
});

test('metadata codec rejects shape-incomplete risk challenge payloads at persistence boundary', () => {
  const codec = createJsonMetadataCodec();

  const invalidShape = codec.parseRiskChallengeReport(
    JSON.stringify({
      schemaVersion: 1,
      featureId: 'feature:alpha:onboarding',
      contradictions: [],
      riskyAssumptions: [],
      proposedBlockers: [
        {
          id: 'blocker|contradiction|constraints|coverage-blocker-conflict|constraints',
          sourceFindingId: 'contradiction|constraints|coverage-blocker-conflict|constraints',
          dimension: 'constraints',
          severity: 'high',
          reason: 'coverage_drift',
          message: 'Coverage and blockers disagree for constraints.',
        },
      ],
      proposedQuestions: [
        {
          id: 'question|risky_assumption|risks|assumption-unverified|assumption|ops-capacity',
          sourceFindingId: 'risky_assumption|risks|assumption-unverified|assumption|ops-capacity',
          dimension: 'risks',
          severity: 'high',
          questionKey: 'risks|verify assumption|evidence',
        },
      ],
      meta: {
        generatedAt: '2026-04-24T18:00:00.000Z',
        rulesVersion: 1,
        sourceInterrogationGeneratedAt: '2026-04-24T17:50:00.000Z',
        sourceStructuredPrdUpdatedAt: '2026-04-24T17:55:00.000Z',
        sourceValidationEvaluatedAt: '2026-04-24T17:58:00.000Z',
      },
    }),
  );

  assert.equal(invalidShape.ok, false);
  if (!invalidShape.ok) {
    assert.equal(invalidShape.error.kind, 'metadata_parse_error');
    assert.match(invalidShape.error.message, /proposedQuestions/i);
  }
});

test('metadata codec round-trips research analyst report and enforces schema/rules versions', () => {
  const codec = createJsonMetadataCodec();

  const report: ResearchAnalystReport = createResearchAnalystReportFixture();

  const serialized = codec.serializeResearchAnalystReport(report);
  assert.equal(serialized.ok, true);
  if (!serialized.ok) {
    return;
  }

  const parsed = codec.parseResearchAnalystReport(serialized.value);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) {
    return;
  }

  assert.deepEqual(parsed.value, report);

  const invalidSchema = codec.parseResearchAnalystReport(
    JSON.stringify({
      ...report,
      schemaVersion: 2,
    }),
  );
  assert.equal(invalidSchema.ok, false);
  if (!invalidSchema.ok) {
    assert.equal(invalidSchema.error.kind, 'metadata_version_mismatch');
  }

  const invalidRules = codec.parseResearchAnalystReport(
    JSON.stringify({
      ...report,
      meta: {
        ...report.meta,
        rulesVersion: 2,
      },
    }),
  );
  assert.equal(invalidRules.ok, false);
  if (!invalidRules.ok) {
    assert.equal(invalidRules.error.kind, 'metadata_version_mismatch');
  }
});

test('metadata codec ignores unknown fields in research analyst payloads at persistence boundary', () => {
  const codec = createJsonMetadataCodec();
  const report = createResearchAnalystReportFixture();

  const withUnknownFields = codec.parseResearchAnalystReport(
    JSON.stringify({
      ...report,
      unexpectedRoot: 'should-not-pass',
      findings: report.findings.map((finding) => ({
        ...finding,
        unexpectedNested: true,
      })),
    }),
  );

  assert.equal(withUnknownFields.ok, true);
  if (!withUnknownFields.ok) {
    return;
  }

  assert.deepEqual(withUnknownFields.value, report);
});

test('metadata codec round-trips brownfield context and enforces schema/rules versions', () => {
  const codec = createJsonMetadataCodec();

  const context: BrownfieldContext = {
    schemaVersion: 1,
    rulesVersion: 1,
    featureId: 'feature:alpha:onboarding',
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

  const serialized = codec.serializeBrownfieldContext(context);
  assert.equal(serialized.ok, true);
  if (!serialized.ok) {
    return;
  }

  const parsed = codec.parseBrownfieldContext(serialized.value);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) {
    return;
  }

  assert.deepEqual(parsed.value, context);

  const invalidSchema = codec.parseBrownfieldContext(
    JSON.stringify({
      ...context,
      schemaVersion: 2,
    }),
  );
  assert.equal(invalidSchema.ok, false);
  if (!invalidSchema.ok) {
    assert.equal(invalidSchema.error.kind, 'metadata_version_mismatch');
  }

  const invalidRules = codec.parseBrownfieldContext(
    JSON.stringify({
      ...context,
      rulesVersion: 3,
    }),
  );
  assert.equal(invalidRules.ok, false);
  if (!invalidRules.ok) {
    assert.equal(invalidRules.error.kind, 'metadata_version_mismatch');
  }
});

test('metadata codec enforces contract mismatch taxonomy and serialize preflight for all feature artifacts', () => {
  const codec = createJsonMetadataCodec();
  const featureId = 'feature:alpha:onboarding';

  const interrogation: InterrogationReport = {
    schemaVersion: 1,
    featureId,
    generatedAt: '2026-01-01T00:00:00.000Z',
    coverage: [
      {
        dimension: 'goal',
        status: 'covered',
        reason: 'Goal is explicit.',
      },
    ],
    assumptions: [],
    questions: [],
    openQuestionKeys: [],
    resolvedQuestionKeys: [],
    source: {
      summary: 'Summary',
      constraints: [],
      assumptions: [],
    },
  };

  const structuredPrd: StructuredPrd = {
    schemaVersion: 1,
    featureId,
    prd: {
      problem: 'Problem',
      goals: ['Goal'],
      personas: ['Persona'],
      scope: ['Scope'],
      constraints: ['Constraint'],
      acceptance: ['Acceptance'],
      dependencies: ['Dependency'],
      risks: ['Risk'],
      rollout: ['Rollout'],
    },
    context: {
      sourceSummary: 'Source',
      sourceConstraints: [],
      sourceAssumptions: [],
      coverage: interrogation.coverage,
    },
    openQuestions: [],
    changelog: [{ at: '2026-01-01T00:00:00.000Z', kind: 'initialized', summary: 'Init' }],
    meta: {
      updatedAt: '2026-01-01T00:00:00.000Z',
      mergeVersion: 1,
      sourceInterrogationGeneratedAt: '2026-01-01T00:00:00.000Z',
      protectedPaths: ['prd.problem'],
      protectionEvents: [],
    },
  };

  const validation: PrdValidationReport = {
    schemaVersion: 1,
    featureId,
    dimensionScores: [{ dimension: 'goal', score: 100, reasons: ['ok'] }],
    readinessScore: 100,
    blockers: [],
    recommendedStatus: 'ready',
    meta: {
      evaluatedAt: '2026-01-01T00:00:00.000Z',
      scoringVersion: 1,
      sourceInterrogationGeneratedAt: '2026-01-01T00:00:00.000Z',
      sourceStructuredPrdUpdatedAt: '2026-01-01T00:00:00.000Z',
    },
  };

  const risk: RiskChallengeReport = {
    schemaVersion: 1,
    featureId,
    contradictions: [],
    riskyAssumptions: [],
    proposedBlockers: [],
    proposedQuestions: [],
    meta: {
      generatedAt: '2026-01-01T00:00:00.000Z',
      rulesVersion: 1,
      sourceInterrogationGeneratedAt: '2026-01-01T00:00:00.000Z',
      sourceStructuredPrdUpdatedAt: '2026-01-01T00:00:00.000Z',
      sourceValidationEvaluatedAt: '2026-01-01T00:00:00.000Z',
    },
  };

  const research = createResearchAnalystReportFixture({ featureId });

  const brownfield: BrownfieldContext = {
    schemaVersion: 1,
    rulesVersion: 1,
    featureId,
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

  const parseInterrogationMismatch = codec.parseInterrogation(JSON.stringify({ ...interrogation, schemaVersion: 2 }));
  assert.equal(parseInterrogationMismatch.ok, false);
  if (!parseInterrogationMismatch.ok) {
    assert.equal(parseInterrogationMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseInterrogationMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'interrogation');
    assert.equal(mismatch.field, 'schemaVersion');
  }

  const parseStructuredMismatch = codec.parseStructuredPrd(JSON.stringify({ ...structuredPrd, schemaVersion: 2 }));
  assert.equal(parseStructuredMismatch.ok, false);
  if (!parseStructuredMismatch.ok) {
    assert.equal(parseStructuredMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseStructuredMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'structured_prd');
    assert.equal(mismatch.field, 'schemaVersion');
  }

  const parseValidationMismatch = codec.parsePrdValidationReport(
    JSON.stringify({
      ...validation,
      meta: {
        ...validation.meta,
        scoringVersion: 2,
      },
    }),
  );
  assert.equal(parseValidationMismatch.ok, false);
  if (!parseValidationMismatch.ok) {
    assert.equal(parseValidationMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseValidationMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'prd_validation');
    assert.equal(mismatch.field, 'scoringVersion');
  }

  const parseRiskMismatch = codec.parseRiskChallengeReport(
    JSON.stringify({
      ...risk,
      meta: {
        ...risk.meta,
        rulesVersion: 2,
      },
    }),
  );
  assert.equal(parseRiskMismatch.ok, false);
  if (!parseRiskMismatch.ok) {
    assert.equal(parseRiskMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseRiskMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'risk_challenge');
    assert.equal(mismatch.field, 'rulesVersion');
  }

  const parseResearchMismatch = codec.parseResearchAnalystReport(JSON.stringify({ ...research, schemaVersion: 2 }));
  assert.equal(parseResearchMismatch.ok, false);
  if (!parseResearchMismatch.ok) {
    assert.equal(parseResearchMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseResearchMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'research_analyst');
    assert.equal(mismatch.field, 'schemaVersion');
  }

  const parseBrownfieldMismatch = codec.parseBrownfieldContext(JSON.stringify({ ...brownfield, rulesVersion: 3 }));
  assert.equal(parseBrownfieldMismatch.ok, false);
  if (!parseBrownfieldMismatch.ok) {
    assert.equal(parseBrownfieldMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = parseBrownfieldMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'brownfield_context');
    assert.equal(mismatch.field, 'rulesVersion');
  }

  const serializeInterrogationMismatch = codec.serializeInterrogation({
    ...interrogation,
    schemaVersion: 2,
  } as unknown as InterrogationReport);
  assert.equal(serializeInterrogationMismatch.ok, false);
  if (!serializeInterrogationMismatch.ok) {
    assert.equal(serializeInterrogationMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = serializeInterrogationMismatch.error as { readonly artifact?: string };
    assert.equal(mismatch.artifact, 'interrogation');
  }

  const serializeStructuredMismatch = codec.serializeStructuredPrd({
    ...structuredPrd,
    schemaVersion: 2,
  } as unknown as StructuredPrd);
  assert.equal(serializeStructuredMismatch.ok, false);
  if (!serializeStructuredMismatch.ok) {
    assert.equal(serializeStructuredMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = serializeStructuredMismatch.error as { readonly artifact?: string };
    assert.equal(mismatch.artifact, 'structured_prd');
  }

  const serializeValidationMismatch = codec.serializePrdValidationReport({
    ...validation,
    meta: {
      ...validation.meta,
      scoringVersion: 2,
    },
  } as unknown as PrdValidationReport);
  assert.equal(serializeValidationMismatch.ok, false);
  if (!serializeValidationMismatch.ok) {
    assert.equal(serializeValidationMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = serializeValidationMismatch.error as { readonly artifact?: string; readonly field?: string };
    assert.equal(mismatch.artifact, 'prd_validation');
    assert.equal(mismatch.field, 'scoringVersion');
  }

  const serializeRiskMismatch = codec.serializeRiskChallengeReport({
    ...risk,
    meta: {
      ...risk.meta,
      rulesVersion: 2,
    },
  } as unknown as RiskChallengeReport);
  assert.equal(serializeRiskMismatch.ok, false);
  if (!serializeRiskMismatch.ok) {
    assert.equal(serializeRiskMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = serializeRiskMismatch.error as { readonly artifact?: string };
    assert.equal(mismatch.artifact, 'risk_challenge');
  }

  const serializeResearchMismatch = codec.serializeResearchAnalystReport({
    ...research,
    schemaVersion: 2,
  } as unknown as ResearchAnalystReport);
  assert.equal(serializeResearchMismatch.ok, false);
  if (!serializeResearchMismatch.ok) {
    assert.equal(serializeResearchMismatch.error.kind, 'metadata_version_mismatch');
    const mismatch = serializeResearchMismatch.error as { readonly artifact?: string };
    assert.equal(mismatch.artifact, 'research_analyst');
  }

  const serializeBrownfieldMismatch = codec.serializeBrownfieldContext({
    ...brownfield,
    rulesVersion: 3,
  } as unknown as BrownfieldContext);
  assert.equal(serializeBrownfieldMismatch.ok, false);
  if (!serializeBrownfieldMismatch.ok) {
    assert.equal(serializeBrownfieldMismatch.error.kind, 'metadata_version_mismatch');
    assert.equal(serializeBrownfieldMismatch.error.artifact, 'brownfield_context');
  }
});

test('metadata codec enforces featureId invariant and permissive unknown policy across feature artifacts', () => {
  const codec = createJsonMetadataCodec();
  const featureId = 'feature:alpha:onboarding';

  const interrogationPayload = {
    schemaVersion: 1,
    featureId,
    generatedAt: '2026-01-01T00:00:00.000Z',
    coverage: [{ dimension: 'goal', status: 'covered', reason: 'ok' }],
    assumptions: [],
    questions: [],
    openQuestionKeys: [],
    resolvedQuestionKeys: [],
    source: { summary: 'summary', constraints: [], assumptions: [] },
  };

  const researchPayload = {
    ...createResearchAnalystReportFixture({ featureId }),
    unknownRoot: true,
  };

  const brownfieldPayload = {
    schemaVersion: 1,
    rulesVersion: 1,
    featureId,
    stack: [],
    architectureHints: [],
    constraints: [],
    risks: [],
    unknowns: [],
    provenance: { repoPath: 'apps/openclaw', inspectedFiles: [], truncated: false },
    unknownRoot: true,
  };

  const missingFeatureId = codec.parseInterrogation(JSON.stringify({ ...interrogationPayload, featureId: undefined }));
  assert.equal(missingFeatureId.ok, false);
  if (!missingFeatureId.ok) {
    assert.equal(missingFeatureId.error.kind, 'metadata_parse_error');
    assert.match(missingFeatureId.error.message, /featureId/i);
  }

  const unknownResearch = codec.parseResearchAnalystReport(JSON.stringify(researchPayload));
  assert.equal(unknownResearch.ok, true);
  if (!unknownResearch.ok) {
    return;
  }
  assert.equal(unknownResearch.value.featureId, featureId);

  const unknownBrownfield = codec.parseBrownfieldContext(JSON.stringify(brownfieldPayload));
  assert.equal(unknownBrownfield.ok, true);
  if (!unknownBrownfield.ok) {
    return;
  }
  assert.equal(unknownBrownfield.value.featureId, featureId);
});
