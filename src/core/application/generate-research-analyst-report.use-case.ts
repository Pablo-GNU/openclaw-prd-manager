import { createResearchAnalystService, type ResearchAnalystService } from './research-analyst.service.js';
import {
  createDeterministicResearchTriggerPolicy,
  type ResearchTriggerPolicy,
} from './research-trigger-policy.service.js';
import {
  RESEARCH_ANALYST_RULES_VERSION,
  RESEARCH_ANALYST_SCHEMA_VERSION,
  type ResearchAnalystReport,
} from '../domain/research-analyst.js';
import { err, type ResearchAnalystValidationError, type Result } from '../domain/result.js';
import type { ResearchPort } from '../ports/research-port.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';

export interface GenerateResearchAnalystReportInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly at?: string;
}

export type GenerateResearchAnalystReportError =
  | VaultError
  | ResearchAnalystValidationError
  | { readonly kind: 'research_provider_error'; readonly message: string };

export class GenerateResearchAnalystReportUseCase {
  private readonly vault: VaultPort;
  private readonly researchPort: ResearchPort;
  private readonly triggerPolicy: ResearchTriggerPolicy;
  private readonly analyst: ResearchAnalystService;

  public constructor(
    vault: VaultPort,
    researchPort: ResearchPort,
    triggerPolicy: ResearchTriggerPolicy = createDeterministicResearchTriggerPolicy(),
    analyst: ResearchAnalystService = createResearchAnalystService(),
  ) {
    this.vault = vault;
    this.researchPort = researchPort;
    this.triggerPolicy = triggerPolicy;
    this.analyst = analyst;
  }

  public async execute(
    input: GenerateResearchAnalystReportInput,
  ): Promise<Result<ResearchAnalystReport, GenerateResearchAnalystReportError>> {
    const at = input.at ?? new Date().toISOString();

    const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
    if (!feature.ok) {
      return feature;
    }

    const interrogation = await this.vault.readInterrogationReport(input.projectSlug, input.featureSlug);
    if (!interrogation.ok) {
      return interrogation;
    }

    const structuredPrd = await this.vault.readStructuredPrd(input.projectSlug, input.featureSlug);
    if (!structuredPrd.ok) {
      return structuredPrd;
    }

    const validationReport = await this.vault.readPrdValidationReport(input.projectSlug, input.featureSlug);
    if (!validationReport.ok) {
      return validationReport;
    }

    const riskChallenge = await this.vault.readRiskChallengeReport(input.projectSlug, input.featureSlug);
    if (!riskChallenge.ok) {
      return riskChallenge;
    }

    const issues = collectFeatureIdIssues({
      featureId: feature.value.featureId,
      interrogationFeatureId: interrogation.value.featureId,
      structuredPrdFeatureId: structuredPrd.value.featureId,
      validationFeatureId: validationReport.value.featureId,
      riskFeatureId: riskChallenge.value.featureId,
    });
    if (issues.length > 0) {
      return err({ kind: 'research_analyst_validation_error', issues });
    }

    const trigger = this.triggerPolicy.evaluate({
      validationReport: validationReport.value,
      riskReport: riskChallenge.value,
      interrogation: interrogation.value,
    });

    if (trigger.decision === 'skipped') {
      const skipped: ResearchAnalystReport = {
        schemaVersion: RESEARCH_ANALYST_SCHEMA_VERSION,
        featureId: feature.value.featureId,
        findings: [],
        implications: [],
        proposedQuestions: [],
        meta: {
          generatedAt: at,
          rulesVersion: RESEARCH_ANALYST_RULES_VERSION,
          trigger,
          sourceSnapshots: {
            interrogationGeneratedAt: interrogation.value.generatedAt,
            structuredPrdUpdatedAt: structuredPrd.value.meta.updatedAt,
            validationEvaluatedAt: validationReport.value.meta.evaluatedAt,
            riskChallengeGeneratedAt: riskChallenge.value.meta.generatedAt,
          },
        },
      };
      return this.vault.writeResearchAnalystReport(input.projectSlug, input.featureSlug, skipped);
    }

    const intent = this.analyst.buildIntent({
      featureId: feature.value.featureId,
      at,
      validationReport: validationReport.value,
      riskReport: riskChallenge.value,
      interrogation: interrogation.value,
    });

    const lookup = await this.researchPort.lookup(intent);
    if (!lookup.ok) {
      return lookup;
    }

    const normalized = this.analyst.normalizeFindings(lookup.value);
    if (!normalized.ok) {
      return normalized;
    }

    const report: ResearchAnalystReport = {
      schemaVersion: RESEARCH_ANALYST_SCHEMA_VERSION,
      featureId: feature.value.featureId,
      findings: normalized.value.findings,
      implications: normalized.value.implications,
      proposedQuestions: normalized.value.proposedQuestions,
      meta: {
        generatedAt: at,
        rulesVersion: RESEARCH_ANALYST_RULES_VERSION,
        trigger,
        sourceSnapshots: {
          interrogationGeneratedAt: interrogation.value.generatedAt,
          structuredPrdUpdatedAt: structuredPrd.value.meta.updatedAt,
          validationEvaluatedAt: validationReport.value.meta.evaluatedAt,
          riskChallengeGeneratedAt: riskChallenge.value.meta.generatedAt,
        },
      },
    };

    return this.vault.writeResearchAnalystReport(input.projectSlug, input.featureSlug, report);
  }
}

const collectFeatureIdIssues = (input: {
  readonly featureId: string;
  readonly interrogationFeatureId: string;
  readonly structuredPrdFeatureId: string;
  readonly validationFeatureId: string;
  readonly riskFeatureId: string;
}): readonly string[] => {
  const issues: string[] = [];
  if (input.interrogationFeatureId !== input.featureId) {
    issues.push('interrogation featureId does not match feature metadata.');
  }
  if (input.structuredPrdFeatureId !== input.featureId) {
    issues.push('structured PRD featureId does not match feature metadata.');
  }
  if (input.validationFeatureId !== input.featureId) {
    issues.push('validation report featureId does not match feature metadata.');
  }
  if (input.riskFeatureId !== input.featureId) {
    issues.push('risk challenge featureId does not match feature metadata.');
  }
  return issues;
};
