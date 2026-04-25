import type { FeatureMeta, ProjectMeta } from '../domain/metadata.js';
import type { ProjectRouterPort, RouteQuery, RouteResolution, RouteTarget } from '../ports/router-port.js';
import type { VaultPort } from '../ports/vault-port.js';

export class DeterministicProjectRouter implements ProjectRouterPort {
  private readonly vault: VaultPort;

  public constructor(vault: VaultPort) {
    this.vault = vault;
  }

  public async resolve(query: RouteQuery): Promise<RouteResolution> {
    const projectsResult = await this.vault.listProjects();
    if (!projectsResult.ok) {
      return { kind: 'not_found' };
    }

    const projects = matchProjects(projectsResult.value, query.projectQuery);
    if (projects.length === 0) {
      return { kind: 'not_found' };
    }

    if (!query.featureQuery) {
      if (projects.length === 1) {
        const onlyProject = projects[0];
        if (!onlyProject) {
          return { kind: 'not_found' };
        }

        return {
          kind: 'resolved',
          target: { projectSlug: onlyProject.slug },
        };
      }

      return {
        kind: 'ambiguous',
        candidates: projects.map((project) => ({ projectSlug: project.slug })),
      };
    }

    const candidateTargets: RouteTarget[] = [];
    for (const project of projects) {
      const featureResult = await this.vault.listFeatures(project.slug);
      if (!featureResult.ok) {
        continue;
      }

      const features = matchFeatures(featureResult.value, query.featureQuery);
      for (const feature of features) {
        candidateTargets.push({
          projectSlug: project.slug,
          featureSlug: feature.slug,
        });
      }
    }

    if (candidateTargets.length === 0) {
      return { kind: 'not_found' };
    }

    if (candidateTargets.length === 1) {
      const onlyCandidate = candidateTargets[0];
      if (!onlyCandidate) {
        return { kind: 'not_found' };
      }

      return {
        kind: 'resolved',
        target: onlyCandidate,
      };
    }

    const sorted = candidateTargets
      .slice()
      .sort((left, right) => `${left.projectSlug}/${left.featureSlug ?? ''}`.localeCompare(`${right.projectSlug}/${right.featureSlug ?? ''}`));

    return {
      kind: 'ambiguous',
      candidates: sorted,
    };
  }
}

const normalizeQuery = (value: string | undefined): string | undefined => {
  if (!value) {
    return undefined;
  }

  return value.trim().toLowerCase();
};

const matchProjects = (projects: readonly ProjectMeta[], query: string | undefined): readonly ProjectMeta[] => {
  const normalizedQuery = normalizeQuery(query);
  if (!normalizedQuery) {
    return projects;
  }

  return projects.filter((project) => project.slug.toLowerCase().includes(normalizedQuery));
};

const matchFeatures = (features: readonly FeatureMeta[], query: string): readonly FeatureMeta[] => {
  const normalizedQuery = normalizeQuery(query);
  if (!normalizedQuery) {
    return features;
  }

  return features.filter((feature) => feature.slug.toLowerCase().includes(normalizedQuery));
};
