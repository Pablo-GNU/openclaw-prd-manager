export interface RouteTarget {
  readonly projectSlug: string;
  readonly featureSlug?: string;
}

export interface RouteQuery {
  readonly projectQuery?: string;
  readonly featureQuery?: string;
}

export type RouteResolution =
  | {
      readonly kind: 'resolved';
      readonly target: RouteTarget;
    }
  | {
      readonly kind: 'ambiguous';
      readonly candidates: readonly RouteTarget[];
    }
  | {
      readonly kind: 'not_found';
    };

export interface ProjectRouterPort {
  resolve(query: RouteQuery): Promise<RouteResolution>;
}
