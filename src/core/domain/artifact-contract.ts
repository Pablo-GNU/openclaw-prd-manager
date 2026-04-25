import { err, ok, type MetadataParseError, type MetadataVersionMismatchError, type Result } from './result.js';

export type ArtifactId =
  | 'interrogation'
  | 'structured_prd'
  | 'prd_validation'
  | 'risk_challenge'
  | 'research_analyst'
  | 'brownfield_context';

export type ArtifactVersionField = 'schemaVersion' | 'rulesVersion' | 'scoringVersion';

export interface ArtifactVersionSpec {
  readonly artifact: ArtifactId;
  readonly field: ArtifactVersionField;
  readonly expected: number;
}

export const buildVersionMismatchError = (
  spec: ArtifactVersionSpec,
  received: number,
): MetadataVersionMismatchError => ({
  kind: 'metadata_version_mismatch',
  artifact: spec.artifact,
  field: spec.field,
  expected: spec.expected,
  received,
});

export const assertVersionSpec = (
  spec: ArtifactVersionSpec,
  received: unknown,
  invalidMessage: string,
): Result<number, MetadataParseError | MetadataVersionMismatchError> => {
  if (typeof received !== 'number') {
    return err({ kind: 'metadata_parse_error', message: invalidMessage });
  }

  if (received !== spec.expected) {
    return err(buildVersionMismatchError(spec, received));
  }

  return ok(received);
};

export const assertFeatureArtifactId = (
  featureId: unknown,
  invalidMessage: string,
): Result<string, MetadataParseError> => {
  if (typeof featureId !== 'string' || featureId.trim().length === 0) {
    return err({ kind: 'metadata_parse_error', message: invalidMessage });
  }

  return ok(featureId);
};
