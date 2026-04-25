import { err, ok, type RepoBindingValidationError, type Result } from './result.js';
import type { WorkflowState } from './workflow.js';

export const PROJECT_METADATA_FILENAME = 'project.json';
export const FEATURE_METADATA_FILENAME = 'feature.json';
export const WORKFLOW_METADATA_FILENAME = 'workflow.json';
export const INTERROGATION_METADATA_FILENAME = 'interrogation.json';
export const STRUCTURED_PRD_METADATA_FILENAME = 'structured-prd.json';
export const VALIDATION_REPORT_METADATA_FILENAME = 'validation-report.json';
export const RISK_CHALLENGE_METADATA_FILENAME = 'risk-challenge.json';
export const RESEARCH_ANALYST_METADATA_FILENAME = 'research-analyst.json';
export const BROWNFIELD_CONTEXT_METADATA_FILENAME = 'brownfield-context.json';

export interface RepoBinding {
  readonly relativeRepoPath: string;
}

export interface ProjectMeta {
  readonly projectId: string;
  readonly slug: string;
  readonly name: string;
  readonly repoBinding?: RepoBinding;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface FeatureMeta {
  readonly featureId: string;
  readonly projectId: string;
  readonly slug: string;
  readonly title: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface WorkflowMeta {
  readonly featureId: string;
  readonly state: WorkflowState;
  readonly updatedAt: string;
}

export const normalizeSlug = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export const createProjectId = (slug: string): string => `project:${slug}`;

export const createFeatureId = (projectSlug: string, featureSlug: string): string =>
  `feature:${projectSlug}:${featureSlug}`;

export const normalizeRepoBindingPath = (rawPath: string): Result<RepoBinding, RepoBindingValidationError> => {
  const normalized = rawPath.trim().replace(/\\/g, '/').replace(/\/+/g, '/');
  if (normalized.length === 0) {
    return err({
      kind: 'repo_binding_validation_error',
      issue: 'Repo binding path is required.',
    });
  }

  if (normalized.startsWith('/') || normalized.startsWith('~')) {
    return err({
      kind: 'repo_binding_validation_error',
      issue: 'Repo binding path must be workspace-relative and non-absolute.',
    });
  }

  const segments = normalized.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    return err({
      kind: 'repo_binding_validation_error',
      issue: 'Repo binding path contains invalid or escaping segments.',
    });
  }

  return ok({
    relativeRepoPath: segments.join('/'),
  });
};
