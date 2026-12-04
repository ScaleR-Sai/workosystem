import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { NewTicketDialog } from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { relativeTime, type Ticket } from "@/contracts";

export const Route = createFileRoute("/support")({
  head: () => pageHead("Support", "Client tickets, response deadlines, escalation and feedback."),
  loader: ({ context }) => ensure(context.queryClient, "tickets", "clients", "feedback", "people"),
  component: Support,
});

function TicketDialog({ t, label }: { t: Ticket; label: string }) {
  return (
    <ActionDialog
      fn="update_ticket"
      title={t.subject}
      permission="support.manage"
      fixed={{ id: t.id }}
      initial={{ ...t }}
      invalidates={["tickets"]}
      success="Ticket updated"
      description="While waiting on the client, the response clock is paused."
      fields={[
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          options: ["new", "open", "waiting_client", "escalated", "resolved"].map((v) => ({
            value: v,
            label: v.replace("_", " "),
          })),
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          required: true,
          options: ["urgent", "high", "normal", "low"].map((v) => ({ value: v, label: v })),
        },
        { name: "assigneeId", label: "Assignee", type: "ref", resource: "people" },
      ]}
      trigger={
        <Button size="sm" variant="outline" className="h-7">
          {label}
        </Button>
      }
    />
  );
}

function Support() {
  const t = useList("tickets"),
    clients = useList("clients"),
    fb = useList("feedback");
  const { can } = useMe();
  const NOW = now();
  const open = t.filter((x) => x.status !== "resolved");
  const breached = open.filter((x) => x.respondBy < NOW && x.status !== "waiting_client");
  return (
    <div>
      <PageHeader
        title="Support & feedback"
        description="Response clocks pause while waiting on the client."
        actions={<NewTicketDialog trigger={<Button size="sm">New ticket</Button>} />}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Open" value={open.length} />
        <Metric
          label="Response overdue"
          value={breached.length}
          tone={breached.length ? "danger" : undefined}
        />
        <Metric
          label="Unassigned"
          value={open.filter((x) => !x.assigneeId).length}
          tone={open.some((x) => !x.assigneeId) ? "warning" : undefined}
        />
        <Metric
          label="Avg feedback"
          value={fb.length ? (fb.reduce((a, f) => a + f.score, 0) / fb.length).toFixed(1) : "—"}
          hint={fb.length ? `out of 10 · ${fb.length} responses` : "No feedback yet"}
        />
      </div>
      <Panel>
        <DataTable
          rows={t}
          empty={
            <EmptyState
              title="No tickets"
              body="Client requests appear here with their response deadlines."
            />
          }
          columns={[
            {
              key: "s",
              header: "Ticket",
              cell: (x) => (
                <div>
                  <div className="font-medium">{x.subject}</div>
                  <div className="text-xs text-muted-foreground">
                    {clients.find((c) => c.id === x.clientId)?.name}
                  </div>
                </div>
              ),
            },
            {
              key: "p",
              header: "Priority",
              cell: (x) => (
                <Pill
                  tone={x.priority === "urgent" || x.priority === "high" ? "warning" : "neutral"}
                >
                  {x.priority}
                </Pill>
              ),
            },
            {
              key: "st",
              header: "Status",
              cell: (x) => (
                <Pill
                  tone={
                    x.status === "escalated"
                      ? "danger"
                      : x.status === "resolved"
                        ? "success"
                        : "neutral"
                  }
                >
                  {x.status.replace("_", " ")}
                </Pill>
              ),
            },
            {
              key: "r",
              header: "Respond by",
              cell: (x) =>
                x.status === "resolved" ? (
                  "—"
                ) : x.status === "waiting_client" ? (
                  <span className="text-xs text-muted-foreground">Paused</span>
                ) : (
                  <span className={x.respondBy < NOW ? "text-destructive" : ""}>
                    {relativeTime(x.respondBy, NOW)}
                  </span>
                ),
            },
            {
              key: "a",
              header: "Assignee",
              cell: (x) =>
                x.assigneeId ? (
                  <Avatar id={x.assigneeId} />
                ) : (
                  <span className="text-xs text-muted-foreground">Unassigned</span>
                ),
            },
            {
              key: "x",
              header: "",
              cell: (x) =>
                can("support.manage") &&
                x.status !== "resolved" && (
                  <TicketDialog t={x} label={x.assigneeId ? "Update" : "Assign"} />
                ),
            },
          ]}
        />
      </Panel>
    </div>
  );
}
