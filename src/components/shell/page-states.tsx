import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { AlertTriangle, Loader2 } from "lucide-react";
import { ERROR_TITLES, ServiceError } from "@/contracts";
import { Button } from "@/components/ui/button";

/** Page-level error: explains the failure (permission, offline, backend) and offers a retry. */
export function PageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const se = error instanceof ServiceError ? error : null;
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4" role="alert">
      <div className="max-w-md text-center">
        <AlertTriangle className="mx-auto size-6 text-warning" />
        <h1 className="mt-3 text-lg font-semibold">
          {se ? ERROR_TITLES[se.code] : "This page didn't load"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {se?.message ?? "Something went wrong while loading this page."}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button
            onClick={() => {
              void qc.resetQueries({ type: "active" });
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Go home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PagePending() {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground"
      role="status"
    >
      <Loader2 className="mr-2 size-4 animate-spin" /> Loading…
    </div>
  );
}
