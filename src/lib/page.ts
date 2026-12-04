import type { QueryClient } from "@tanstack/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { listQuery, type ResourceKey } from "./services/api";

export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Scale-R WorkOSystem` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Scale-R WorkOSystem` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
export const ensure = (qc: QueryClient, ...keys: ResourceKey[]) => Promise.all(keys.map((k) => qc.ensureQueryData(listQuery(k))));
export function useList<K extends ResourceKey>(k: K) { return useSuspenseQuery(listQuery(k)).data; }
