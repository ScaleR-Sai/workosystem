import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

/** Rendered by the root Gate (signed-out visitors); this route only declares the URL and its params. */
export const Route = createFileRoute("/sign-in")({
  validateSearch: z.object({ returnTo: z.string().max(2000).optional() }),
  head: () => ({
    meta: [{ title: "Sign in · Scale-R WorkOSystem" }, { name: "robots", content: "noindex" }],
  }),
  component: () => null,
});
