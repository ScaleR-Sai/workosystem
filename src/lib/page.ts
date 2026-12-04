import type { QueryClient } from "@tanstack/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { listQuery, type ResourceKey, type Row } from "./services/api";

export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Scale-R WorkOSystem` },
    { name: "description", content: description },
  ],
});

/** Prefetch a page's data in the browser. Never throws: the page shows loading/error states itself. */
export const ensure = (qc: QueryClient, ...keys: ResourceKey[]) => {
  if (typeof window === "undefined") return;
  for (const k of keys) void qc.prefetchQuery(listQuery(k));
};

/** Rows of a resource the current user may read (RLS applies). Suspends while loading. */
export function useList<K extends ResourceKey>(k: K): Row<K>[] {
  return useSuspenseQuery(listQuery(k)).data;
}
