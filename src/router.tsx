import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { ServiceError } from "@/contracts";
import { routeTree } from "./routeTree.gen";
import { PageError, PagePending } from "./components/shell/page-states";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Permission and validation failures won't fix themselves; only retry transient errors.
        retry: (n, e) =>
          n < 2 &&
          !(
            e instanceof ServiceError &&
            ["forbidden", "unauthenticated", "not_found", "validation"].includes(e.code)
          ),
      },
    },
  });
  return createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: PagePending,
    defaultErrorComponent: PageError,
  });
};
