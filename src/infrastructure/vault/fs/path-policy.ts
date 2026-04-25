import {
  BROWNFIELD_CONTEXT_METADATA_FILENAME,
  FEATURE_METADATA_FILENAME,
  INTERROGATION_METADATA_FILENAME,
  PROJECT_METADATA_FILENAME,
  RESEARCH_ANALYST_METADATA_FILENAME,
  RISK_CHALLENGE_METADATA_FILENAME,
  STRUCTURED_PRD_METADATA_FILENAME,
  VALIDATION_REPORT_METADATA_FILENAME,
  WORKFLOW_METADATA_FILENAME,
  normalizeSlug,
} from '../../../core/domain/metadata.js';

export interface FsPathPolicy {
  readonly root: string;
  readonly projectsRoot: string;
  projectDir(projectSlug: string): string;
  projectMetaPath(projectSlug: string): string;
  projectFeaturesDir(projectSlug: string): string;
  featureDir(projectSlug: string, featureSlug: string): string;
  featureMetaPath(projectSlug: string, featureSlug: string): string;
  workflowMetaPath(projectSlug: string, featureSlug: string): string;
  interrogationMetaPath(projectSlug: string, featureSlug: string): string;
  structuredPrdMetaPath(projectSlug: string, featureSlug: string): string;
  validationReportMetaPath(projectSlug: string, featureSlug: string): string;
  riskChallengeMetaPath(projectSlug: string, featureSlug: string): string;
  researchAnalystMetaPath(projectSlug: string, featureSlug: string): string;
  brownfieldContextMetaPath(projectSlug: string, featureSlug: string): string;
}

export const createFsPathPolicy = (vaultRoot: string): FsPathPolicy => {
  const root = vaultRoot;
  const projectsRoot = `${root}/projects`;

  const projectDir = (projectSlug: string): string => `${projectsRoot}/${normalizeSlug(projectSlug)}`;

  const projectFeaturesDir = (projectSlug: string): string => `${projectDir(projectSlug)}/features`;

  const featureDir = (projectSlug: string, featureSlug: string): string =>
    `${projectFeaturesDir(projectSlug)}/${normalizeSlug(featureSlug)}`;

  return {
    root,
    projectsRoot,
    projectDir,
    projectMetaPath: (projectSlug: string): string => `${projectDir(projectSlug)}/${PROJECT_METADATA_FILENAME}`,
    projectFeaturesDir,
    featureDir,
    featureMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${FEATURE_METADATA_FILENAME}`,
    workflowMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${WORKFLOW_METADATA_FILENAME}`,
    interrogationMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${INTERROGATION_METADATA_FILENAME}`,
    structuredPrdMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${STRUCTURED_PRD_METADATA_FILENAME}`,
    validationReportMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${VALIDATION_REPORT_METADATA_FILENAME}`,
    riskChallengeMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${RISK_CHALLENGE_METADATA_FILENAME}`,
    researchAnalystMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${RESEARCH_ANALYST_METADATA_FILENAME}`,
    brownfieldContextMetaPath: (projectSlug: string, featureSlug: string): string =>
      `${featureDir(projectSlug, featureSlug)}/${BROWNFIELD_CONTEXT_METADATA_FILENAME}`,
  };
};
