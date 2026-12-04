import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction, type Tone } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { formatDate, formatMoney, relativeTime } from "@/lib/format";
import type { Proposal } from "@/lib/domain/types";

export const Route = createFileRoute("/proposals")({
  head: () => pageHead("Proposals", "Proposals, versions, solution design, approvals and conversion into projects."),
  loader: ({ context }) => ensure(context.queryClient, "proposals", "clients"),
  component: Proposals,
});
const tone: Record<Proposal["status"], Tone> = { draft: "neutral", internal_review: "warning", sent: "info", approved: "success", declined: "danger", converted: "brand" };

function Proposals() {
  const rows = useList("proposals"), clients = useList("clients");
  const stagesFlow: Proposal["status"][] = ["draft", "internal_review", "sent", "approved", "converted"];
  return (
    <div>
      <PageHeader title="Proposals & solution design" description="Every version is kept. Approved proposals convert into projects without retyping scope." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create proposal")}>New proposal</Button>} />
      <div className="mb-5 grid grid-cols-5 gap-2">{stagesFlow.map((s) => <div key={s} className="rounded-lg border bg-card px-3 py-2"><div className="text-[11px] capitalize text-muted-foreground">{s.replace("_", " ")}</div><div className="tabular text-lg font-semibold">{rows.filter((r) => r.status === s).length}</div></div>)}</div>
      <Panel>
        <DataTable rows={rows} columns={[
          { key: "t", header: "Proposal", cell: (p) => <div><div className="font-medium">{p.title}</div><div className="text-xs text-muted-foreground">{clients.find((c) => c.id === p.clientId)?.name} · v{p.version}</div></div> },
          { key: "s", header: "Status", cell: (p) => <Pill tone={tone[p.status]}>{p.status.replace("_", " ")}</Pill> },
          { key: "v", header: "Value", align: "right", cell: (p) => formatMoney(p.value) },
          { key: "e", header: "Expires", cell: (p) => <span className={p.expires <= NOW.slice(0, 10) && p.status !== "converted" ? "text-destructive" : ""}>{formatDate(p.expires)}</span> },
          { key: "u", header: "Updated", cell: (p) => <span className="text-xs text-muted-foreground">{relativeTime(p.updatedAt, NOW)}</span> },
          { key: "o", header: "Owner", cell: (p) => <Avatar id={p.ownerId} /> },
          { key: "a", header: "", cell: (p) => p.status === "approved" ? <Button size="sm" className="h-7" onClick={() => backendAction("Convert to project")}>Convert</Button> : <Button size="sm" variant="ghost" className="h-7" onClick={() => backendAction("Open proposal")}>Open</Button> },
        ]} />
      </Panel>
      <div className="mt-6"><ControlCentreNote items={["Proposal templates & clauses", "Approval rules by value", "Version audit"]} /></div>
    </div>
  );
}
