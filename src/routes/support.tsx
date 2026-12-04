import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, DevDataBadge, Metric, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/support")({
  head: () => pageHead("Support", "Client tickets, response deadlines, escalation and feedback."),
  loader: ({ context }) => ensure(context.queryClient, "tickets", "clients", "feedback"),
  component: Support,
});

function Support() {
  const t = useList("tickets"), clients = useList("clients"), fb = useList("feedback");
  const open = t.filter((x) => x.status !== "resolved");
  const breached = open.filter((x) => x.respondBy < NOW && x.status !== "waiting_client");
  return (
    <div>
      <PageHeader title="Support & feedback" description="Response clocks pause while waiting on the client." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create ticket")}>New ticket</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Open" value={open.length} /><Metric label="Response overdue" value={breached.length} tone="danger" />
        <Metric label="Unassigned" value={open.filter((x) => !x.assigneeId).length} tone="warning" /><Metric label="Avg feedback" value={(fb.reduce((a, f) => a + f.score, 0) / fb.length).toFixed(1)} hint="out of 10" />
      </div>
      <Panel><DataTable rows={t} columns={[
        { key: "s", header: "Ticket", cell: (x) => <div><div className="font-medium">{x.subject}</div><div className="text-xs text-muted-foreground">{clients.find((c) => c.id === x.clientId)?.name}</div></div> },
        { key: "p", header: "Priority", cell: (x) => <Pill tone={x.priority === "urgent" || x.priority === "high" ? "warning" : "neutral"}>{x.priority}</Pill> },
        { key: "st", header: "Status", cell: (x) => <Pill tone={x.status === "escalated" ? "danger" : x.status === "resolved" ? "success" : "neutral"}>{x.status.replace("_", " ")}</Pill> },
        { key: "r", header: "Respond by", cell: (x) => x.status === "waiting_client" ? <span className="text-xs text-muted-foreground">Paused</span> : <span className={x.respondBy < NOW ? "text-destructive" : ""}>{relativeTime(x.respondBy, NOW)}</span> },
        { key: "a", header: "Assignee", cell: (x) => x.assigneeId ? <Avatar id={x.assigneeId} /> : <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Assign ticket")}>Assign</Button> },
      ]} /></Panel>
    </div>
  );
}
