import type { ProjectRouterPort, RouteQuery, RouteResolution } from '../ports/router-port.js';

export class ResolveTargetUseCase {
  private readonly router: ProjectRouterPort;

  public constructor(router: ProjectRouterPort) {
    this.router = router;
  }

  public execute(query: RouteQuery): Promise<RouteResolution> {
    return this.router.resolve(query);
  }
}
