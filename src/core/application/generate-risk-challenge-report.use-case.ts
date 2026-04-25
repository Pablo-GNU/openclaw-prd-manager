import {
  createDeterministicRiskChallengerService,
  type RiskChallengerService,
} from './risk-challenger.service.js';
import { err, type Result, type RiskChallengeValidationError } from '../domain/result.js';
import type { RiskChallengeReport } from '../domain/risk-challenge.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';

export interface GenerateRiskChallengeReportInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly at?: string;
}

export type GenerateRiskChallengeReportError = VaultError | RiskChallengeValidationError;

export class GenerateRiskChallengeReportUseCase {
  private readonly vault: VaultPort;
  private readonly challenger: RiskChallengerService;

  public constructor(vault: VaultPort, challenger: RiskChallengerService = createDeterministicRiskChallengerService()) {
    this.vault = vault;
    this.challenger = challenger;
  }

  public async execute(
    input: GenerateRiskChallengeReportInput,
  ): Promise<Result<RiskChallengeReport, GenerateRiskChallengeReportError>> {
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

    const issues = collectFeatureIdIssues({
      featureId: feature.value.featureId,
      interrogationFeatureId: interrogation.value.featureId,
      structuredPrdFeatureId: structuredPrd.value.featureId,
      validationFeatureId: validationReport.value.featureId,
    });

    if (issues.length > 0) {
      return err({ kind: 'risk_challenge_validation_error', issues });
    }

    const report = this.challenger.evaluate({
      featureId: feature.value.featureId,
      interrogation: interrogation.value,
      structuredPrd: structuredPrd.value,
      validationReport: validationReport.value,
      at: input.at ?? new Date().toISOString(),
    });

    return this.vault.writeRiskChallengeReport(input.projectSlug, input.featureSlug, report);
  }
}

const collectFeatureIdIssues = (input: {
  readonly featureId: string;
  readonly interrogationFeatureId: string;
  readonly structuredPrdFeatureId: string;
  readonly validationFeatureId: string;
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

  return issues;
};
