import { createPrdValidatorService, type PrdValidatorService } from './prd-validator.service.js';
import { err, type PrdValidationError, type Result } from '../domain/result.js';
import type { PrdValidationReport } from '../domain/structured-prd.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';

export interface GeneratePrdValidationReportInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly at?: string;
}

export type GeneratePrdValidationReportError = VaultError | PrdValidationError;

export class GeneratePrdValidationReportUseCase {
  private readonly vault: VaultPort;
  private readonly validator: PrdValidatorService;

  public constructor(vault: VaultPort, validator: PrdValidatorService = createPrdValidatorService()) {
    this.vault = vault;
    this.validator = validator;
  }

  public async execute(
    input: GeneratePrdValidationReportInput,
  ): Promise<Result<PrdValidationReport, GeneratePrdValidationReportError>> {
    const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
    if (!feature.ok) {
      return feature;
    }

    const structuredPrd = await this.vault.readStructuredPrd(input.projectSlug, input.featureSlug);
    if (!structuredPrd.ok) {
      return structuredPrd;
    }

    const interrogation = await this.vault.readInterrogationReport(input.projectSlug, input.featureSlug);
    if (!interrogation.ok) {
      return interrogation;
    }

    if (structuredPrd.value.featureId !== feature.value.featureId) {
      return err({
        kind: 'prd_validation_error',
        issues: ['structured PRD featureId does not match feature metadata.'],
      });
    }

    const report = this.validator.evaluate({
      structuredPrd: structuredPrd.value,
      interrogationReport: interrogation.value,
      at: input.at ?? new Date().toISOString(),
    });

    return this.vault.writePrdValidationReport(input.projectSlug, input.featureSlug, report);
  }
}
