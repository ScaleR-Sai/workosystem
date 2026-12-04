import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, BackendNotice, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/automations")({
  head: () => pageHead("Automations", "Workflow catalogue, runs, failures, approvals and AI-assisted creation."),
  loader: ({ context }) => ensure(context.queryClient, "workflows", "workflowRuns"),
  component: Automations,
});

function Automations() {
  const wf = useList("workflows"), runs = useList("workflowRuns");
  return (
    <div>
      <PageHeader title="Automations" description="One central engine for every module. Each run carries an idempotency key so duplicates are skipped, not repeated." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create workflow")}>New workflow</Button>} />
      <div className="mb-4"><BackendNotice>The automation engine is not connected. Workflows and runs below are design examples; nothing executes.</BackendNotice></div>
      <Panel title="Workflow catalogue" className="mb-5"><DataTable rows={wf} columns={[
        { key: "n", header: "Workflow", cell: (w) => <div><div className="font-medium">{w.name}</div><div className="text-xs text-muted-foreground">When: {w.trigger} · v{w.version}</div></div> },
        { key: "m", header: "Module", cell: (w) => <Pill>{w.module}</Pill> },
        { key: "ap", header: "Approval", cell: (w) => w.requiresApproval ? <Pill tone="warning">Human approval</Pill> : <span className="text-xs text-muted-foreground">Automatic</span> },
        { key: "r", header: "7 days", cell: (w) => <span className="tabular text-xs">{w.runs7d} runs{w.failures7d > 0 && <span className="text-destructive"> · {w.failures7d} failed</span>}</span> },
        { key: "o", header: "Owner", cell: (w) => <Avatar id={w.ownerId} /> },
        { key: "e", header: "Enabled", cell: (w) => <Switch checked={w.enabled} aria-label={`Enable ${w.name}`} onCheckedChange={() => backendAction("Toggle workflow")} /> },
      ]} /></Panel>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Execution history"><DataTable rows={runs} columns={[
          { key: "w", header: "Run", cell: (r) => <div><div className="text-sm">{wf.find((w) => w.id === r.workflowId)?.name}</div><div className="text-xs text-muted-foreground">{r.detail}</div><div className="tabular text-[10px] text-muted-foreground">key: {r.idempotencyKey}</div></div> },
          { key: "s", header: "Result", cell: (r) => <Pill tone={r.status === "succeeded" ? "success" : r.status === "failed" ? "danger" : r.status === "awaiting_approval" ? "warning" : "neutral"}>{r.status.replace(/_/g, " ")}</Pill> },
          { key: "t", header: "When", cell: (r) => <span className="text-xs">{relativeTime(r.at, NOW)}</span> },
          { key: "a", header: "", cell: (r) => r.status === "failed" ? <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Request retry")}>Retry</Button> : r.status === "awaiting_approval" ? <Button size="sm" className="h-7" onClick={() => backendAction("Approve run")}>Approve</Button> : null },
        ]} /></Panel>
        <Panel title={<span className="flex items-center gap-2"><Sparkles className="size-4 text-brand" />Describe a workflow</span>}>
          <div className="grid gap-3 p-4"><Textarea rows={4} placeholder="e.g. When an invoice is 7 days overdue, draft a reminder for finance to approve, then notify the client owner." />
            <p className="text-xs text-muted-foreground">AI drafts are suggestions only. Every AI agent gets explicit permissions, limited tools and human approval before acting.</p>
            <Button size="sm" onClick={() => backendAction("Generate workflow draft")}>Draft workflow</Button></div>
        </Panel>
      </div>
      <div className="mt-6"><ControlCentreNote items={["Execution monitoring & alerts", "Retry & dead-letter queue", "Workflow versions & rollback", "AI agent permissions & tool limits"]} /></div>
    </div>
  );
}
