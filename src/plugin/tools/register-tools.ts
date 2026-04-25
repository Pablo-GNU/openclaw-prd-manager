import type { OpenClawPluginApi } from '../openclaw.js';
import type { RuntimeServices } from '../runtime.js';
import { createBootstrapFeatureTool } from './bootstrap-feature.tool.js';
import { createBootstrapProjectTool } from './bootstrap-project.tool.js';
import { createDecideWorkflowTransitionTool } from './decide-workflow-transition.tool.js';
import { createInterrogateFeatureTool } from './interrogate-feature.tool.js';
import { createRefreshPrdArtifactsTool } from './refresh-prd-artifacts.tool.js';
import { createResolveTargetTool } from './resolve-target.tool.js';

export interface RegisterToolsOptions {
  readonly defaultProject?: string;
}

export const registerPrdManagerTools = (
  api: OpenClawPluginApi,
  services: RuntimeServices,
  options: RegisterToolsOptions = {},
): void => {
  api.registerTool('prd_manager.bootstrap_project', createBootstrapProjectTool(services));
  api.registerTool('prd_manager.bootstrap_feature', createBootstrapFeatureTool(services));
  api.registerTool(
    'prd_manager.resolve_target',
    createResolveTargetTool(services, {
      ...(options.defaultProject ? { defaultProject: options.defaultProject } : {}),
    }),
  );
  api.registerTool('prd_manager.interrogate_feature', createInterrogateFeatureTool(services));
  api.registerTool('prd_manager.refresh_prd_artifacts', createRefreshPrdArtifactsTool(services));
  api.registerTool('prd_manager.decide_workflow_transition', createDecideWorkflowTransitionTool(services));
};
