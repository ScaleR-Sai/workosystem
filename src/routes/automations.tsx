import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Avatar,
  BackendNotice,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { Unavailable, useRun } from "@/components/workos/action-dialog";
import { ApprovalDialog } from "@/components/workos/approval-dialog";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { relativeTime, successRate } from "@/contracts";

export const Route = createFileRoute("/automations")({
  validateSearch: z.object({ focus: z.string().uuid().optional() }),
  head: () => pageHead("Automations", "Workflow catalogue, runs, failures and approvals."),
  loader: ({ context }) =>
    ensure(context.queryClient, "workflows", "workflowRuns", "approvals", "integrations", "people"),
  component: Automations,
});

function Automations() {
  const wf = useList("workflows"),
    runs = useList("workflowRuns"),
    approvals = useList("approvals"),
    integrations = useList("integrations");
  const { can, userId } = useMe();
  const { focus } = Route.useSearch();
  const { run, pending } = useRun();
  const NOW = now();
  const aiConnected = integrations.some((i) => i.id === "ai_provider" && i.status === "connected");
  return (
    <div>
      <PageHeader
        title="Automations"
        description="One central engine for every module. Each run carries an idempotency key so duplicates are skipped, not repeated."
        actions={
          <Unavailable reason="Workflows are built into the backend engine; a new workflow type needs a backend release. Existing workflows can be switched on and off here.">
            <Button size="sm">New workflow</Button>
          </Unavailable>
        }
      />
      {wf.some((w) => w.engine === "not_connected") && (
        <div className="mb-4">
          <BackendNotice>
            Workflows marked “needs provider” can't run until their provider (for example email
            delivery) is connected. Built-in workflows run in the database.
          </BackendNotice>
        </div>
      )}
      <Panel title="Workflow catalogue" className="mb-5">
        <DataTable
          rows={wf}
          empty={
            <EmptyState
              title="No workflows"
              body="The workflow catalogue is installed with the backend."
            />
          }
          columns={[
            {
              key: "n",
              header: "Workflow",
              cell: (w) => (
                <div>
                  <div className="font-medium">{w.name}</div>
                  <div className="text-xs text-muted-foreground">
                    When: {w.trigger} · v{w.version}
                  </div>
                </div>
              ),
            },
            {
              key: "m",
              header: "Module",
              cell: (w) => (
                <span className="flex gap-1">
                  <Pill>{w.module}</Pill>
                  {w.engine === "not_connected" && <Pill tone="warning">needs provider</Pill>}
                </span>
              ),
            },
            {
              key: "ap",
              header: "Approval",
              cell: (w) =>
                w.requiresApproval ? (
                  <Pill tone="warning">Human approval</Pill>
                ) : (
                  <span className="text-xs text-muted-foreground">Automatic</span>
                ),
            },
            {
              key: "r",
              header: "7 days",
              cell: (w) => {
                const sr = successRate(w.runs7d, w.failures7d);
                return (
                  <span className="tabular text-xs">
                    {w.runs7d} runs
                    {w.failures7d > 0 && (
                      <span className="text-destructive"> · {w.failures7d} failed</span>
                    )}
                    {sr !== null && ` · ${sr}% ok`}
                  </span>
                );
              },
            },
            { key: "o", header: "Owner", cell: (w) => <Avatar id={w.ownerId} /> },
            {
              key: "e",
              header: "Enabled",
              cell: (w) => (
                <Switch
                  checked={w.enabled}
                  aria-label={`Enable ${w.name}`}
                  disabled={!can("automations.manage") || pending === w.id}
                  onCheckedChange={(v) =>
                    void run(
                      "set_workflow_enabled",
                      { id: w.id, enabled: v, version: w.version },
                      ["workflows"],
                      { success: v ? "Workflow enabled" : "Workflow disabled", tag: w.id },
                    )
                  }
                />
              ),
            },
          ]}
        />
      </Panel>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Execution history">
          <DataTable
            rows={runs}
            empty={<EmptyState title="No runs yet" body="Runs appear here as workflows fire." />}
            columns={[
              {
                key: "w",
                header: "Run",
                cell: (r) => (
                  <div className={focus === r.id ? "rounded ring-1 ring-brand" : ""}>
                    <div className="text-sm">
                      {wf.find((w) => w.id === r.workflowId)?.name ?? "Workflow"}
                    </div>
                    <div className="text-xs text-muted-foreground">{r.detail}</div>
                    <div className="tabular text-[10px] text-muted-foreground">
                      key: {r.idempotencyKey}
                    </div>
                  </div>
                ),
              },
              {
                key: "s",
                header: "Result",
                cell: (r) => (
                  <Pill
                    tone={
                      r.status === "succeeded"
                        ? "success"
                        : r.status === "failed" || r.status === "needs_human"
                          ? "danger"
                          : r.status === "awaiting_approval" || r.status === "partial"
                            ? "warning"
                            : "neutral"
                    }
                  >
                    {r.status.replace(/_/g, " ")}
                  </Pill>
                ),
              },
              {
                key: "t",
                header: "When",
                cell: (r) => <span className="text-xs">{relativeTime(r.at, NOW)}</span>,
              },
              {
                key: "a",
                header: "",
                cell: (r) => {
                  if (
                    (r.status === "failed" || r.status === "needs_human") &&
                    r.retrySafe &&
                    can("automations.retry")
                  )
                    return (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7"
                        disabled={pending === r.id}
                        onClick={() =>
                          void run(
                            "retry_workflow_run",
                            { id: r.id },
                            ["workflowRuns", "workflows"],
                            { success: "Retry started", tag: r.id },
                          )
                        }
                      >
                        Retry
                      </Button>
                    );
                  if (r.status === "awaiting_approval") {
                    const ap = approvals.find((a) => a.targetId === r.id && a.status === "pending");
                    if (ap && ap.requestedBy !== userId && can("automations.approve"))
                      return (
                        <ApprovalDialog
                          approval={ap}
                          trigger={
                            <Button size="sm" className="h-7">
                              Review
                            </Button>
                          }
                        />
                      );
                  }
                  return null;
                },
              },
            ]}
          />
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Sparkles className="size-4 text-brand" />
              Describe a workflow
            </span>
          }
        >
          <div className="grid gap-3 p-4">
            <Textarea
              rows={4}
              disabled={!aiConnected}
              aria-label="Workflow description"
              placeholder="e.g. When an invoice is 7 days overdue, draft a reminder for finance to approve, then notify the client owner."
            />
            <p className="text-xs text-muted-foreground">
              AI drafts are suggestions only. Every AI agent gets explicit permissions, limited
              tools and human approval before acting.
            </p>
            <Unavailable
              reason={
                aiConnected
                  ? "AI-drafted workflows need a backend release that turns drafts into engine workflows."
                  : "No AI model provider is connected. An administrator connects one in the Control Centre once a provider is chosen."
              }
            >
              <Button size="sm">Draft workflow</Button>
            </Unavailable>
          </div>
        </Panel>
      </div>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Execution monitoring & alerts",
            "Scheduled checks",
            "Workflow ownership",
            "AI agent permissions & tool limits",
          ]}
        />
      </div>
    </div>
  );
}
