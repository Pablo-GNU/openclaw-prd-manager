import { err, ok, type Result, type WorkflowDecisionError } from './result.js';

export type WorkflowPhase = 'backlog' | 'draft' | 'review' | 'done';

export type WorkflowStatus = 'idle' | 'in_progress' | 'blocked' | 'completed';

export interface WorkflowState {
  readonly phase: WorkflowPhase;
  readonly status: WorkflowStatus;
  readonly updatedAt: string;
}

export interface WorkflowDecision {
  readonly toPhase: WorkflowPhase;
  readonly reason: string;
  readonly at?: string;
}

const ALLOWED_TRANSITIONS: Readonly<Record<WorkflowPhase, readonly WorkflowPhase[]>> = {
  backlog: ['draft'],
  draft: ['review', 'backlog'],
  review: ['draft', 'done'],
  done: [],
};

export const initialWorkflowState = (at: string): WorkflowState => ({
  phase: 'backlog',
  status: 'idle',
  updatedAt: at,
});

export const decideWorkflowTransition = (
  current: WorkflowState,
  decision: WorkflowDecision,
): Result<WorkflowState, WorkflowDecisionError> => {
  const allowed = ALLOWED_TRANSITIONS[current.phase];
  if (!allowed.includes(decision.toPhase)) {
    return err({
      kind: 'workflow_decision_error',
      reason: `Transition from '${current.phase}' to '${decision.toPhase}' is not allowed.`,
    });
  }

  const updatedAt = decision.at ?? new Date().toISOString();

  const nextState: WorkflowState = {
    phase: decision.toPhase,
    status: decision.toPhase === 'done' ? 'completed' : 'in_progress',
    updatedAt,
  };

  return ok(nextState);
};
