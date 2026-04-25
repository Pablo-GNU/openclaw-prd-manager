import { err, type InterrogationValidationError, type Result } from '../domain/result.js';
import type { InterrogationSource, InterrogationReport } from '../domain/interrogation.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';
import type { DeterministicInterrogatorService } from './interrogator.service.js';
import { createDeterministicInterrogatorService } from './interrogator.service.js';

export interface GenerateInterrogationReportInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly source: InterrogationSource;
  readonly at?: string;
}

export type GenerateInterrogationReportError = VaultError | InterrogationValidationError;

export class GenerateInterrogationReportUseCase {
  private readonly vault: VaultPort;
  private readonly interrogator: DeterministicInterrogatorService;

  public constructor(vault: VaultPort, interrogator: DeterministicInterrogatorService = createDeterministicInterrogatorService()) {
    this.vault = vault;
    this.interrogator = interrogator;
  }

  public async execute(
    input: GenerateInterrogationReportInput,
  ): Promise<Result<InterrogationReport, GenerateInterrogationReportError>> {
    const validationIssues = validateInput(input.source);
    if (validationIssues.length > 0) {
      return err({
        kind: 'interrogation_validation_error',
        issues: validationIssues,
      });
    }

    const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
    if (!feature.ok) {
      return feature;
    }

    const workflow = await this.vault.readWorkflowMeta(input.projectSlug, input.featureSlug);
    if (!workflow.ok) {
      return workflow;
    }

    const priorResult = await this.vault.readInterrogationReport(input.projectSlug, input.featureSlug);
    const prior = priorResult.ok
      ? {
          openQuestionKeys: priorResult.value.openQuestionKeys,
          resolvedQuestionKeys: priorResult.value.resolvedQuestionKeys,
        }
      : priorResult.error.kind === 'vault_not_found' && priorResult.error.entity === 'interrogation'
        ? undefined
        : null;

    if (prior === null) {
      return priorResult;
    }

    const context = {
      projectSlug: input.projectSlug,
      feature: feature.value,
      workflow: workflow.value,
      source: {
        ...input.source,
        brownfieldSignalsUsed: 0,
      },
      ...(prior ? { prior } : {}),
    };

    const brownfield = await this.vault.readBrownfieldContext(input.projectSlug, input.featureSlug);
    if (brownfield.ok) {
      context.source.brownfieldSignalsUsed =
        brownfield.value.stack.length +
        brownfield.value.architectureHints.length +
        brownfield.value.constraints.length +
        brownfield.value.risks.length +
        brownfield.value.unknowns.length;
    } else if (!(brownfield.error.kind === 'vault_not_found' && brownfield.error.entity === 'brownfield_context')) {
      return brownfield;
    }

    const report = this.interrogator.generate(context, input.at);

    return this.vault.writeInterrogationReport(input.projectSlug, input.featureSlug, report);
  }
}

const validateInput = (source: InterrogationSource): readonly string[] => {
  const issues: string[] = [];

  if (source.summary.trim().length === 0) {
    issues.push('source.summary is required.');
  }

  return issues;
};
