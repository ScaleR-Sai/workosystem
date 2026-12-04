import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Avatar,
  Bar,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog, downloadCsv } from "@/components/workos/action-dialog";
import { NewClientDialog } from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { formatMoney, relativeTime, type Client } from "@/contracts";

export const Route = createFileRoute("/clients")({
  head: () => pageHead("Clients", "Client relationships, contacts, projects, finance and history."),
  loader: ({ context }) => ensure(context.queryClient, "clients", "people"),
  component: ClientsLayout,
});

export const clientTone: Record<Client["status"], Tone> = {
  active: "success",
  onboarding: "info",
  at_risk: "danger",
  paused: "warning",
  archived: "neutral",
};
export const healthTone = (h: number) => (h < 55 ? "danger" : h < 75 ? "warning" : "success");

function ClientsLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path !== "/clients") return <Outlet />;
  return <ClientList />;
}

function ClientList() {
  const clients = useList("clients");
  const { can } = useMe();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("current");
  const rows = clients.filter(
    (c) =>
      (tab === "archived" ? c.status === "archived" : c.status !== "archived") &&
      c.name.toLowerCase().includes(q.toLowerCase()),
  );
  const dupes = clients.filter(
    (c) => c.possibleDuplicateOf && clients.some((x) => x.id === c.possibleDuplicateOf),
  );
  const first = dupes[0];
  const original = first ? clients.find((x) => x.id === first.possibleDuplicateOf) : undefined;
  return (
    <div>
      <PageHeader
        title="Clients"
        description="Every relationship, with ownership and history preserved."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "clients.csv",
                  rows.map((c) => ({
                    name: c.name,
                    industry: c.industry,
                    status: c.status,
                    health: c.health,
                    tags: c.tags.join("; "),
                    lastActivity: c.lastActivity,
                  })),
                )
              }
            >
              Export CSV
            </Button>
            <NewClientDialog trigger={<Button size="sm">New client</Button>} />
          </>
        }
      />
      {first && original && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning/8 px-4 py-2.5 text-sm">
          <Pill tone="warning">
            {dupes.length} possible duplicate{dupes.length === 1 ? "" : "s"}
          </Pill>
          <span className="text-muted-foreground">
            “{first.name}” looks like “{original.name}”. Merging keeps both histories.
          </span>
          <ActionDialog
            fn="merge_clients"
            title={`Merge “${first.name}” into “${original.name}”`}
            permission="clients.archive"
            destructive
            submitLabel="Merge"
            description="Contacts, deals, projects, invoices and history move to the kept client. The merged record stays recoverable in the Control Centre."
            fixed={{ keepId: original.id, mergeId: first.id }}
            invalidates={["clients", "deals", "projects", "invoices"]}
            success="Clients merged"
            fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
            trigger={
              <Button size="sm" variant="outline" className="ml-auto h-7">
                Review
              </Button>
            }
          />
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search clients…"
          aria-label="Search clients"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-8 w-64"
        />
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="current">Current</TabsTrigger>
            <TabsTrigger value="archived">Archived</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <Panel>
        <DataTable
          rows={rows}
          onRowClick={(c) =>
            void navigate({ to: "/clients/$clientId", params: { clientId: c.id } })
          }
          empty={
            <EmptyState
              title={clients.length ? "No clients match" : "No clients yet"}
              body={
                clients.length
                  ? "Try a different search, or check the archived tab."
                  : "Create the first client, or convert a lead from the pipeline."
              }
            />
          }
          columns={[
            {
              key: "n",
              header: "Client",
              cell: (c) => (
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {c.industry || "—"} · {c.contacts.length} contacts
                  </div>
                </div>
              ),
            },
            {
              key: "s",
              header: "Status",
              cell: (c) => (
                <Pill tone={clientTone[c.status]} dot>
                  {c.status.replace("_", " ")}
                </Pill>
              ),
            },
            {
              key: "h",
              header: "Health",
              cell: (c) =>
                c.status === "archived" || c.health == null ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <div className="w-24">
                    <Bar value={c.health} tone={healthTone(c.health)} />
                  </div>
                ),
            },
            ...(can("finance.read")
              ? [
                  {
                    key: "v",
                    header: "Lifetime value",
                    align: "right" as const,
                    cell: (c: Client) => (c.lifetimeValue ? formatMoney(c.lifetimeValue) : "—"),
                  },
                  {
                    key: "o",
                    header: "Outstanding",
                    align: "right" as const,
                    cell: (c: Client) =>
                      c.outstanding ? (
                        <span
                          className={
                            c.outstanding.amountMinor > 0 ? "text-warning" : "text-muted-foreground"
                          }
                        >
                          {formatMoney(c.outstanding)}
                        </span>
                      ) : (
                        "—"
                      ),
                  },
                ]
              : []),
            {
              key: "a",
              header: "Last activity",
              cell: (c) => (
                <span className="text-xs text-muted-foreground">
                  {c.lastActivity ? relativeTime(c.lastActivity, now()) : "None"}
                </span>
              ),
            },
            { key: "w", header: "Owner", cell: (c) => <Avatar id={c.ownerId} /> },
          ]}
        />
      </Panel>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Administrator access to all client records",
            "Full audit history & data exports",
            "Recover deleted or merged records",
            "Bulk ownership transfer on staff departure",
          ]}
        />
      </div>
    </div>
  );
}
