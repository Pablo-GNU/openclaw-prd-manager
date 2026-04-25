export type Result<T, E> = Success<T> | Failure<E>;

export interface Success<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Failure<E> {
  readonly ok: false;
  readonly error: E;
}

export const ok = <T>(value: T): Success<T> => ({ ok: true, value });

export const err = <E>(error: E): Failure<E> => ({ ok: false, error });

export interface ConfigValidationError {
  readonly kind: 'config_validation_error';
  readonly issues: readonly string[];
}

export interface ConfigSourceError {
  readonly kind: 'config_source_error';
  readonly message: string;
}

export interface MetadataParseError {
  readonly kind: 'metadata_parse_error';
  readonly message: string;
}

export interface MetadataSerializeError {
  readonly kind: 'metadata_serialize_error';
  readonly message: string;
}

export interface VaultIoError {
  readonly kind: 'vault_io_error';
  readonly message: string;
  readonly path?: string;
}

export interface VaultNotFoundError {
  readonly kind: 'vault_not_found';
  readonly entity:
    | 'project'
    | 'feature'
    | 'workflow'
    | 'interrogation'
    | 'structured_prd'
    | 'prd_validation'
    | 'risk_challenge'
    | 'research_analyst'
    | 'brownfield_context';
  readonly identifier: string;
}

export interface RepoBindingValidationError {
  readonly kind: 'repo_binding_validation_error';
  readonly issue: string;
}

export interface BrownfieldOutOfScopeError {
  readonly kind: 'brownfield_out_of_scope';
  readonly reason: string;
}

export interface InterrogationValidationError {
  readonly kind: 'interrogation_validation_error';
  readonly issues: readonly string[];
}

export interface StructuredPrdValidationError {
  readonly kind: 'structured_prd_validation_error';
  readonly issues: readonly string[];
}

export interface PrdValidationError {
  readonly kind: 'prd_validation_error';
  readonly issues: readonly string[];
}

export interface DependencyError {
  readonly kind: 'dependency_error';
  readonly dependency: string;
  readonly message: string;
}

export interface WorkflowDecisionError {
  readonly kind: 'workflow_decision_error';
  readonly reason: string;
}

export interface RiskChallengeValidationError {
  readonly kind: 'risk_challenge_validation_error';
  readonly issues: readonly string[];
}

export interface ResearchAnalystValidationError {
  readonly kind: 'research_analyst_validation_error';
  readonly issues: readonly string[];
}

export interface ResearchProviderError {
  readonly kind: 'research_provider_error';
  readonly message: string;
}

export interface MetadataVersionMismatchError {
  readonly kind: 'metadata_version_mismatch';
  readonly artifact:
    | 'interrogation'
    | 'structured_prd'
    | 'prd_validation'
    | 'risk_challenge'
    | 'research_analyst'
    | 'brownfield_context';
  readonly field: 'schemaVersion' | 'rulesVersion' | 'scoringVersion';
  readonly expected: number;
  readonly received: number;
}
