import { decideWorkflowTransition } from '../domain/workflow.js';
import type { Result } from '../domain/result.js';
import type { WorkflowDecisionError } from '../domain/result.js';
import type { WorkflowState } from '../domain/workflow.js';
import type { WorkflowEngineInput, WorkflowEnginePort } from '../ports/workflow-engine-port.js';

export class GuardedWorkflowEngine implements WorkflowEnginePort {
  public decide(input: WorkflowEngineInput): Result<WorkflowState, WorkflowDecisionError> {
    return decideWorkflowTransition(input.current, input.decision);
  }
}
