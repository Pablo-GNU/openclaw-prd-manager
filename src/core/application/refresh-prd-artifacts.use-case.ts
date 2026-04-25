import { err, type Result } from '../domain/result.js';
import type { PrdValidationReport, StructuredPrd } from '../domain/structured-prd.js';
import { GeneratePrdValidationReportUseCase, type GeneratePrdValidationReportInput } from './generate-prd-validation-report.use-case.js';
import { UpsertStructuredPrdUseCase, type UpsertStructuredPrdInput } from './upsert-structured-prd.use-case.js';

export interface RefreshPrdArtifactsInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly at?: string;
  readonly unlockedPaths?: UpsertStructuredPrdInput['unlockedPaths'];
}

export interface RefreshPrdArtifactsOutput {
  readonly structuredPrd: StructuredPrd;
  readonly validationReport: PrdValidationReport;
}

export type RefreshPrdArtifactsError =
  | Awaited<ReturnType<UpsertStructuredPrdUseCase['execute']>> extends Result<StructuredPrd, infer E1>
    ? E1
    : never
  | Awaited<ReturnType<GeneratePrdValidationReportUseCase['execute']>> extends Result<PrdValidationReport, infer E2>
    ? E2
    : never;

export class RefreshPrdArtifactsUseCase {
  private readonly upsertStructuredPrd: Pick<UpsertStructuredPrdUseCase, 'execute'>;
  private readonly generateValidationReport: Pick<GeneratePrdValidationReportUseCase, 'execute'>;

  public constructor(
    upsertStructuredPrd: Pick<UpsertStructuredPrdUseCase, 'execute'>,
    generateValidationReport: Pick<GeneratePrdValidationReportUseCase, 'execute'>,
  ) {
    this.upsertStructuredPrd = upsertStructuredPrd;
    this.generateValidationReport = generateValidationReport;
  }

  public async execute(
    input: RefreshPrdArtifactsInput,
  ): Promise<Result<RefreshPrdArtifactsOutput, RefreshPrdArtifactsError>> {
    const upsertInput: UpsertStructuredPrdInput = {
      projectSlug: input.projectSlug,
      featureSlug: input.featureSlug,
      ...(input.at ? { at: input.at } : {}),
      ...(input.unlockedPaths ? { unlockedPaths: input.unlockedPaths } : {}),
    };

    const structuredPrd = await this.upsertStructuredPrd.execute(upsertInput);
    if (!structuredPrd.ok) {
      return err(structuredPrd.error);
    }

    const validationInput: GeneratePrdValidationReportInput = {
      projectSlug: input.projectSlug,
      featureSlug: input.featureSlug,
      ...(input.at ? { at: input.at } : {}),
    };

    const validationReport = await this.generateValidationReport.execute(validationInput);
    if (!validationReport.ok) {
      return err(validationReport.error);
    }

    return {
      ok: true,
      value: {
        structuredPrd: structuredPrd.value,
        validationReport: validationReport.value,
      },
    };
  }
}
