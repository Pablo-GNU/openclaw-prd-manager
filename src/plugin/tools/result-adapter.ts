import type { Result } from '../../core/domain/result.js';
import type { ToolResponse } from '../openclaw.js';

type ErrorLike = {
  readonly kind?: string;
  readonly message?: string;
  readonly reason?: string;
  readonly issues?: readonly string[];
  readonly issue?: string;
};

export const toToolResponse = <T, E>(result: Result<T, E>): ToolResponse => {
  if (result.ok) {
    return {
      isError: false,
      content: [{ type: 'text', text: JSON.stringify(result.value, null, 2) }],
    };
  }

  return toToolErrorResponse(result.error);
};

export const toToolErrorResponse = (error: unknown): ToolResponse => {
  const normalized = normalizeError(error);

  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: `${normalized.code}: ${normalized.message}`,
      },
    ],
  };
};

const normalizeError = (error: unknown): { code: string; message: string } => {
  if (!isErrorLike(error)) {
    return {
      code: 'unknown_error',
      message: 'An unknown error occurred.',
    };
  }

  const code = error.kind ?? 'unknown_error';
  const message = error.message ?? error.reason ?? formatIssues(error.issues) ?? error.issue ?? 'Request failed.';

  return { code, message };
};

const formatIssues = (issues: readonly string[] | undefined): string | undefined => {
  if (!issues || issues.length === 0) {
    return undefined;
  }

  return issues.join('; ');
};

const isErrorLike = (value: unknown): value is ErrorLike => typeof value === 'object' && value !== null;
