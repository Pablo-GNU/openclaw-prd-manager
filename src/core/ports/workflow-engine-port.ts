import type { WorkflowDecision, WorkflowState } from '../domain/workflow.js';
import type { Result, WorkflowDecisionError } from '../domain/result.js';

export interface WorkflowEngineInput {
  readonly current: WorkflowState;
  readonly decision: WorkflowDecision;
}

export interface WorkflowEnginePort {
  decide(input: WorkflowEngineInput): Result<WorkflowState, WorkflowDecisionError>;
}
