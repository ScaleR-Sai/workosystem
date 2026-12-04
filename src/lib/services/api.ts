/**
 * Service boundary. UI code reads data only through `queries.*` (TanStack Query options),
 * which call the active adapter. The dev adapter returns fixtures; a backend adapter
 * (Supabase or Scale-R API) implements the same `WorkOSAdapter` interface later.
 * Contracts: docs/API_CONTRACTS.md
 */
import { queryOptions } from "@tanstack/react-query";
import * as fx from "./fixtures";

type Fixtures = typeof fx;
export type ResourceKey = Exclude<keyof Fixtures, "DEV_NOW" | "CURRENT_USER_ID">;

export interface WorkOSAdapter {
  readonly mode: "development" | "backend";
  list<K extends ResourceKey>(resource: K): Promise<Fixtures[K]>;
}

/** Errors every adapter must map provider failures into, so the UI handles them consistently. */
export class ServiceError extends Error {
  constructor(public code: "unauthenticated" | "forbidden" | "not_found" | "conflict" | "offline" | "backend_unavailable" | "validation", message: string) {
    super(message);
  }
}

export const devAdapter: WorkOSAdapter = {
  mode: "development",
  async list(resource) {
    return fx[resource];
  },
};

let active: WorkOSAdapter = devAdapter;
export const setAdapter = (a: WorkOSAdapter) => { active = a; };
export const dataMode = () => active.mode;

export const listQuery = <K extends ResourceKey>(resource: K) =>
  queryOptions({ queryKey: ["workos", resource], queryFn: () => active.list(resource), staleTime: 30_000 });

/** Mutations are not implemented on the frontend; they require the backend. */
export class BackendRequiredError extends ServiceError {
  constructor(operation: string) { super("backend_unavailable", `${operation} needs the WorkOSystem backend, which is not connected yet.`); }
}

export const NOW = fx.DEV_NOW;
export const CURRENT_USER_ID = fx.CURRENT_USER_ID;
