import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  BackendNotice,
  Bar,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { NewTicketDialog, openDocument } from "@/components/workos/forms";
import { BrandMark } from "@/components/shell/brand";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate } from "@/contracts";

export const Route = createFileRoute("/portal")({
  head: () => pageHead("Client portal", "Your projects, shared documents and support requests."),
  loader: ({ context }) =>
    ensure(context.queryClient, "clients", "projects", "documents", "tickets"),
  component: Portal,
});

/**
 * Client accounts see only their own organisation: the database scopes every row (portal_scope),
 * so this page never filters for security. Internal staff can preview what a given client sees;
 * the preview applies the same visibility rules (client-shared documents only).
 */
function Portal() {
  const { me, isClient } = useMe();
  const clients = useList("clients").filter((c) => c.status !== "archived");
  const [picked, setPicked] = useState<string>("");
  const clientId = isClient ? me.profile.clientId : picked || clients[0]?.id;
  const client = clients.find((c) => c.id === clientId);
  const projects = useList("projects").filter((p) => p.clientId === clientId);
  const docs = useList("documents").filter(
    (d) => d.access === "client_shared" && d.clientId === clientId && d.status !== "archived",
  );
  const tickets = useList("tickets").filter((t) => t.clientId === clientId);

  return (
    <div>
      <PageHeader
        title={isClient ? "Your Scale-R workspace" : "Client portal preview"}
        description={
          isClient
            ? "Projects, shared documents and support in one place."
            : "What a client sees. Internal notes, budgets and other clients are never included."
        }
      />
      {!isClient && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <BackendNotice>
            Preview only. Client accounts are restricted by the database to their own records.
          </BackendNotice>
          <select
            aria-label="Preview as client"
            value={clientId ?? ""}
            onChange={(e) => setPicked(e.target.value)}
            className="h-8 rounded-md border bg-surface px-2 text-sm"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {!client ? (
        <Panel>
          <EmptyState
            title={isClient ? "Your account isn't linked to a client yet" : "No clients to preview"}
            body={isClient ? "Contact your Scale-R account manager." : "Create a client first."}
          />
        </Panel>
      ) : (
        <div className="rounded-2xl border bg-surface p-5">
          <div className="mb-5 flex items-center gap-3 border-b pb-4">
            <BrandMark className="size-8" />
            <div>
              <div className="font-display font-semibold">Scale-R client portal</div>
              <div className="text-xs text-muted-foreground">{client.name}</div>
            </div>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Your projects">
              {projects.length ? (
                projects.map((p) => (
                  <div key={p.id} className="grid gap-2 border-b px-4 py-3 last:border-0">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-xs text-muted-foreground">Due {formatDate(p.due)}</span>
                    </div>
                    <Bar value={p.progress} />
                    <div className="text-xs text-muted-foreground">
                      Next: {p.milestones.find((m) => !m.done)?.title ?? "All milestones complete"}
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-xs text-muted-foreground">No active projects.</div>
              )}
            </Panel>
            <Panel title="Shared documents">
              {docs.length ? (
                docs.map((d) => (
                  <div key={d.id} className="flex justify-between px-4 py-3 text-sm">
                    {d.storagePath ? (
                      <button
                        className="text-left hover:underline"
                        onClick={() => void openDocument(d.storagePath!)}
                      >
                        {d.title}
                      </button>
                    ) : (
                      <span>{d.title}</span>
                    )}
                    <Pill>{d.version}</Pill>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-xs text-muted-foreground">Nothing shared yet.</div>
              )}
            </Panel>
            <Panel
              title="Support requests"
              action={
                isClient && (
                  <NewTicketDialog
                    trigger={
                      <Button size="sm" variant="ghost" className="h-7">
                        New request
                      </Button>
                    }
                  />
                )
              }
            >
              {tickets.length ? (
                tickets.map((t) => (
                  <div key={t.id} className="flex justify-between px-4 py-3 text-sm">
                    <span>{t.subject}</span>
                    <Pill>
                      {t.status === "waiting_client"
                        ? "Waiting on you"
                        : t.status.replace("_", " ")}
                    </Pill>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-xs text-muted-foreground">No requests.</div>
              )}
            </Panel>
            <Panel title="Share feedback">
              <div className="grid gap-2 p-4 text-sm text-muted-foreground">
                Tell us how we're doing — it goes straight to your account team.
                {isClient ? (
                  <ActionDialog
                    fn="submit_feedback"
                    title="Share feedback"
                    fixed={{ clientId: client.id }}
                    invalidates={["feedback"]}
                    success="Thanks for your feedback"
                    fields={[
                      {
                        name: "score",
                        label: "How likely are you to recommend us? (0–10)",
                        type: "number",
                        min: 0,
                        max: 10,
                        step: 1,
                        required: true,
                      },
                      { name: "comment", label: "Comment", type: "textarea" },
                    ]}
                    trigger={
                      <Button size="sm" className="justify-self-end">
                        Give feedback
                      </Button>
                    }
                  />
                ) : (
                  <Button size="sm" className="justify-self-end" disabled>
                    Give feedback (client only)
                  </Button>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
