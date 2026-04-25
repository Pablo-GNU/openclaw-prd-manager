import {
  createInitialStructuredPrd,
  createStructuredPrdMergerService,
  type StructuredPrdMergerService,
} from './structured-prd-merger.service.js';
import type { StructuredPrd, StructuredPrdMergeInput } from '../domain/structured-prd.js';
import type {
  StructuredPrdValidationError,
  Result,
  VaultNotFoundError,
} from '../domain/result.js';
import { err } from '../domain/result.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';

export interface UpsertStructuredPrdInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly at?: string;
  readonly unlockedPaths?: readonly (
    | 'prd.problem'
    | 'prd.goals'
    | 'prd.personas'
    | 'prd.scope'
    | 'prd.constraints'
    | 'prd.acceptance'
    | 'prd.dependencies'
    | 'prd.risks'
    | 'prd.rollout'
  )[];
}

export type UpsertStructuredPrdError = VaultError | StructuredPrdValidationError;

export class UpsertStructuredPrdUseCase {
  private readonly vault: VaultPort;
  private readonly merger: StructuredPrdMergerService;

  public constructor(vault: VaultPort, merger: StructuredPrdMergerService = createStructuredPrdMergerService()) {
    this.vault = vault;
    this.merger = merger;
  }

  public async execute(input: UpsertStructuredPrdInput): Promise<Result<StructuredPrd, UpsertStructuredPrdError>> {
    const at = input.at ?? new Date().toISOString();

    const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
    if (!feature.ok) {
      return feature;
    }

    const interrogation = await this.vault.readInterrogationReport(input.projectSlug, input.featureSlug);
    if (!interrogation.ok) {
      return interrogation;
    }

    const mergeInput: StructuredPrdMergeInput = {
      featureId: feature.value.featureId,
      generatedAt: interrogation.value.generatedAt,
      sourceSummary: interrogation.value.source.summary,
      sourceConstraints: interrogation.value.source.constraints,
      sourceAssumptions: interrogation.value.source.assumptions,
      coverage: interrogation.value.coverage,
      questions: interrogation.value.questions,
      openQuestionKeys: interrogation.value.openQuestionKeys,
      ...(input.unlockedPaths ? { unlockedPaths: input.unlockedPaths } : {}),
    };

    const existing = await this.vault.readStructuredPrd(input.projectSlug, input.featureSlug);
    let nextStructured: StructuredPrd;
    if (existing.ok) {
      nextStructured = this.merger.merge(existing.value, mergeInput, {
        at,
        ...(input.unlockedPaths ? { unlockedPaths: input.unlockedPaths } : {}),
      });
    } else if (isStructuredPrdNotFound(existing.error)) {
      nextStructured = createInitialStructuredPrd(mergeInput, { at });
    } else {
      return existing;
    }

    const validationIssues = validateStructuredPrd(nextStructured);
    if (validationIssues.length > 0) {
      return err({
        kind: 'structured_prd_validation_error',
        issues: validationIssues,
      });
    }

    return this.vault.writeStructuredPrd(input.projectSlug, input.featureSlug, nextStructured);
  }
}

const isStructuredPrdNotFound = (error: VaultError): error is VaultNotFoundError =>
  error.kind === 'vault_not_found' && error.entity === 'structured_prd';

const validateStructuredPrd = (value: StructuredPrd): readonly string[] => {
  const issues: string[] = [];

  if (value.featureId.trim().length === 0) {
    issues.push('featureId is required.');
  }

  if (value.prd.problem.trim().length === 0) {
    issues.push('prd.problem is required.');
  }

  if (value.meta.updatedAt.trim().length === 0) {
    issues.push('meta.updatedAt is required.');
  }

  return issues;
};
