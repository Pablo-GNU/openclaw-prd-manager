import { err, ok, type Result } from '../domain/result.js';
import { initialWorkflowState, type WorkflowDecision, type WorkflowState } from '../domain/workflow.js';
import type { VaultError, VaultPort } from '../ports/vault-port.js';
import type { WorkflowEnginePort } from '../ports/workflow-engine-port.js';

export interface DecideWorkflowTransitionInput {
  readonly projectSlug: string;
  readonly featureSlug: string;
  readonly decision: WorkflowDecision;
}

export interface DecideWorkflowTransitionOutput {
  readonly previous: WorkflowState;
  readonly next: WorkflowState;
}

export type DecideWorkflowTransitionError = VaultError;

export class DecideWorkflowTransitionUseCase {
  private readonly vault: VaultPort;
  private readonly workflowEngine: WorkflowEnginePort;

  public constructor(vault: VaultPort, workflowEngine: WorkflowEnginePort) {
    this.vault = vault;
    this.workflowEngine = workflowEngine;
  }

  public async execute(
    input: DecideWorkflowTransitionInput,
  ): Promise<Result<DecideWorkflowTransitionOutput, DecideWorkflowTransitionError>> {
    const workflow = await this.vault.readWorkflowMeta(input.projectSlug, input.featureSlug);
    if (!workflow.ok) {
      if (workflow.error.kind !== 'vault_not_found') {
        return workflow;
      }

      const feature = await this.vault.readFeatureMeta(input.projectSlug, input.featureSlug);
      if (!feature.ok) {
        return feature;
      }

      const now = input.decision.at ?? new Date().toISOString();
      const initialized = await this.vault.writeWorkflowMeta(input.projectSlug, input.featureSlug, {
        featureId: feature.value.featureId,
        state: initialWorkflowState(now),
        updatedAt: now,
      });

      if (!initialized.ok) {
        return initialized;
      }

      return this.transitionFrom(input, initialized.value.state);
    }

    return this.transitionFrom(input, workflow.value.state);
  }

  private async transitionFrom(
    input: DecideWorkflowTransitionInput,
    current: WorkflowState,
  ): Promise<Result<DecideWorkflowTransitionOutput, DecideWorkflowTransitionError>> {
    const decision = this.workflowEngine.decide({
      current,
      decision: input.decision,
    });

    if (!decision.ok) {
      return err(decision.error);
    }

    const existing = await this.vault.readWorkflowMeta(input.projectSlug, input.featureSlug);
    if (!existing.ok) {
      return existing;
    }

    const updatedWorkflow = {
      ...existing.value,
      state: decision.value,
      updatedAt: decision.value.updatedAt,
    };

    const writeResult = await this.vault.writeWorkflowMeta(input.projectSlug, input.featureSlug, updatedWorkflow);
    if (!writeResult.ok) {
      return writeResult;
    }

    return ok({
      previous: current,
      next: decision.value,
    });
  }
}
