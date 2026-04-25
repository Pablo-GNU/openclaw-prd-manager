import { BootstrapFeatureUseCase } from '../core/application/bootstrap-feature.use-case.js';
import { BootstrapProjectUseCase } from '../core/application/bootstrap-project.use-case.js';
import { DecideWorkflowTransitionUseCase } from '../core/application/decide-workflow-transition.use-case.js';
import { ContextualizeBrownfieldUseCase } from '../core/application/contextualize-brownfield.use-case.js';
import { GenerateResearchAnalystReportUseCase } from '../core/application/generate-research-analyst-report.use-case.js';
import { GeneratePrdValidationReportUseCase } from '../core/application/generate-prd-validation-report.use-case.js';
import { GenerateRiskChallengeReportUseCase } from '../core/application/generate-risk-challenge-report.use-case.js';
import { GenerateInterrogationReportUseCase } from '../core/application/generate-interrogation-report.use-case.js';
import { DeterministicProjectRouter } from '../core/application/project-router.service.js';
import { RefreshPrdArtifactsUseCase } from '../core/application/refresh-prd-artifacts.use-case.js';
import { ResolveTargetUseCase } from '../core/application/resolve-target.use-case.js';
import { UpsertStructuredPrdUseCase } from '../core/application/upsert-structured-prd.use-case.js';
import type { RuntimeConfig } from '../core/domain/config.js';
import { GuardedWorkflowEngine } from '../core/application/workflow-engine.service.js';
import { err, ok, type DependencyError, type Result } from '../core/domain/result.js';
import type { ResearchPort } from '../core/ports/research-port.js';
import { EnvConfigAdapter, type EnvConfigAdapterOptions } from '../infrastructure/config/env-config.adapter.js';
import { FsRepositoryInspectorAdapter } from '../infrastructure/brownfield/fs-repository-inspector.adapter.js';
import { createFsVaultAdapter } from '../infrastructure/vault/fs/fs-vault.adapter.js';
import { createJsonMetadataCodec } from '../infrastructure/vault/fs/metadata-codec.js';

export interface RuntimeServices {
  readonly bootstrapProject: BootstrapProjectUseCase;
  readonly bootstrapFeature: BootstrapFeatureUseCase;
  readonly resolveTarget: ResolveTargetUseCase;
  readonly decideWorkflowTransition: DecideWorkflowTransitionUseCase;
  readonly interrogateFeature: GenerateInterrogationReportUseCase;
  readonly upsertStructuredPrd: UpsertStructuredPrdUseCase;
  readonly generatePrdValidationReport: GeneratePrdValidationReportUseCase;
  readonly generateRiskChallengeReport: GenerateRiskChallengeReportUseCase;
  readonly generateResearchAnalystReport: GenerateResearchAnalystReportUseCase;
  readonly refreshPrdArtifacts: RefreshPrdArtifactsUseCase;
  readonly contextualizeBrownfield: ContextualizeBrownfieldUseCase;
}

export interface RuntimeComposition {
  readonly services: RuntimeServices;
}

export interface RuntimeFactoryOptions {
  readonly config?: EnvConfigAdapterOptions;
  readonly resolvedConfig?: RuntimeConfig;
  readonly researchPort?: ResearchPort;
}

export const createRuntime = (
  options: RuntimeFactoryOptions = {},
): Result<RuntimeComposition, DependencyError> => {
  const loadedConfig = options.resolvedConfig
    ? ok(options.resolvedConfig)
    : new EnvConfigAdapter(options.config).load();

  if (!loadedConfig.ok) {
    return err({
      kind: 'dependency_error',
      dependency: 'config',
      message: loadedConfig.error.kind,
    });
  }

  const codec = createJsonMetadataCodec();
  const vault = createFsVaultAdapter(loadedConfig.value.vaultRoot, codec);
  const workflowEngine = new GuardedWorkflowEngine();
  const router = new DeterministicProjectRouter(vault);
  const inspector = new FsRepositoryInspectorAdapter();

  const services: RuntimeServices = {
    bootstrapProject: new BootstrapProjectUseCase(vault),
    bootstrapFeature: new BootstrapFeatureUseCase(vault),
    resolveTarget: new ResolveTargetUseCase(router),
    decideWorkflowTransition: new DecideWorkflowTransitionUseCase(vault, workflowEngine),
    interrogateFeature: new GenerateInterrogationReportUseCase(vault),
    upsertStructuredPrd: new UpsertStructuredPrdUseCase(vault),
    generatePrdValidationReport: new GeneratePrdValidationReportUseCase(vault),
    generateRiskChallengeReport: new GenerateRiskChallengeReportUseCase(vault),
    generateResearchAnalystReport: new GenerateResearchAnalystReportUseCase(
      vault,
      options.researchPort ?? createUnavailableResearchPort(),
    ),
    refreshPrdArtifacts: new RefreshPrdArtifactsUseCase(
      new UpsertStructuredPrdUseCase(vault),
      new GeneratePrdValidationReportUseCase(vault),
    ),
    contextualizeBrownfield: new ContextualizeBrownfieldUseCase(vault, inspector, loadedConfig.value.workspaceRoot),
  };

  return ok({ services });
};

const createUnavailableResearchPort = (): ResearchPort => ({
  lookup: async () =>
    err({
      kind: 'research_provider_error',
      message: 'External research provider is unavailable in bounded runtime mode.',
    }),
});
