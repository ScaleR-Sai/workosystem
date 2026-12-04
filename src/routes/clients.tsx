import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, Bar, ControlCentreNote, DevDataBadge, EmptyState, PageHeader, Panel, Pill, backendAction, type Tone } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { formatMoney, relativeTime } from "@/lib/format";
import type { Client } from "@/lib/domain/types";

export const Route = createFileRoute("/clients")({
  head: () => pageHead("Clients", "Client relationships, contacts, projects, finance and history."),
  loader: ({ context }) => ensure(context.queryClient, "clients"),
  component: ClientsLayout,
});

export const clientTone: Record<Client["status"], Tone> = { active: "success", onboarding: "info", at_risk: "danger", paused: "warning", archived: "neutral" };

function ClientsLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path !== "/clients") return <Outlet />;
  return <ClientList />;
}

function ClientList() {
  const clients = useList("clients");
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("current");
  const rows = clients.filter((c) => (tab === "archived" ? c.status === "archived" : c.status !== "archived") && c.name.toLowerCase().includes(q.toLowerCase()));
  const dupes = clients.filter((c) => c.possibleDuplicateOf);
  return (
    <div>
      <PageHeader title="Clients" description="Every relationship, with ownership and history preserved." eyebrow={<DevDataBadge />}
        actions={<><Button variant="outline" size="sm" onClick={() => backendAction("Export clients")}>Export CSV</Button><Button size="sm" onClick={() => backendAction("Create client")}>New client</Button></>} />
      {dupes.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning/8 px-4 py-2.5 text-sm">
          <Pill tone="warning">{dupes.length} possible duplicate</Pill>
          <span className="text-muted-foreground">“{dupes[0]!.name}” looks like an existing client. Merging keeps both histories.</span>
          <Button size="sm" variant="outline" className="ml-auto h-7" onClick={() => backendAction("Merge clients")}>Review</Button>
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input placeholder="Search clients…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-64" />
        <Tabs value={tab} onValueChange={setTab}><TabsList><TabsTrigger value="current">Current</TabsTrigger><TabsTrigger value="archived">Archived</TabsTrigger></TabsList></Tabs>
      </div>
      <Panel>
        <DataTable rows={rows} onRowClick={(c) => void navigate({ to: "/clients/$clientId", params: { clientId: c.id } })}
          empty={<EmptyState title="No clients match" body="Try a different search, or check the archived tab." />}
          columns={[
            { key: "n", header: "Client", cell: (c) => <div><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.industry} · {c.contacts.length} contacts</div></div> },
            { key: "s", header: "Status", cell: (c) => <Pill tone={clientTone[c.status]} dot>{c.status.replace("_", " ")}</Pill> },
            { key: "h", header: "Health", cell: (c) => c.status === "archived" ? "—" : <div className="w-24"><Bar value={c.health} tone={c.health < 55 ? "danger" : c.health < 75 ? "warning" : "success"} /></div> },
            { key: "v", header: "Lifetime value", align: "right", cell: (c) => formatMoney(c.lifetimeValue) },
            { key: "o", header: "Outstanding", align: "right", cell: (c) => <span className={c.outstanding.amountMinor > 0 ? "text-warning" : "text-muted-foreground"}>{formatMoney(c.outstanding)}</span> },
            { key: "a", header: "Last activity", cell: (c) => <span className="text-xs text-muted-foreground">{relativeTime(c.lastActivity, NOW)}</span> },
            { key: "w", header: "Owner", cell: (c) => <Avatar id={c.ownerId} /> },
          ]} />
      </Panel>
      <div className="mt-6"><ControlCentreNote items={["Administrator access to all client records", "Full audit history & data exports", "Recover deleted or merged records", "Bulk ownership transfer on staff departure"]} /></div>
    </div>
  );
}
