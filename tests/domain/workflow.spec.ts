import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import { decideWorkflowTransition, initialWorkflowState } from '../../src/core/domain/workflow.js';

test('initialWorkflowState starts in backlog/idle', () => {
  const at = '2026-01-01T00:00:00.000Z';
  const state = initialWorkflowState(at);

  assert.deepEqual(state, {
    phase: 'backlog',
    status: 'idle',
    updatedAt: at,
  });
});

test('decideWorkflowTransition accepts valid transition', () => {
  const result = decideWorkflowTransition(
    {
      phase: 'draft',
      status: 'in_progress',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      toPhase: 'review',
      reason: 'ready for review',
      at: '2026-01-01T00:05:00.000Z',
    },
  );

  assert.equal(result.ok, true);
  if (!result.ok) {
    return;
  }

  assert.deepEqual(result.value, {
    phase: 'review',
    status: 'in_progress',
    updatedAt: '2026-01-01T00:05:00.000Z',
  });
});

test('decideWorkflowTransition rejects disallowed transition', () => {
  const current = {
    phase: 'backlog' as const,
    status: 'idle' as const,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const result = decideWorkflowTransition(current, {
    toPhase: 'done',
    reason: 'skip directly',
    at: '2026-01-01T00:10:00.000Z',
  });

  assert.equal(result.ok, false);
  if (result.ok) {
    return;
  }

  assert.equal(result.error.kind, 'workflow_decision_error');
  assert.match(result.error.reason, /not allowed/i);
});
