import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Ban, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, ControlCentreNote, DevDataBadge, EmptyState, Metric, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW, CURRENT_USER_ID } from "@/lib/services/api";
import { formatDate } from "@/lib/format";
import { taskBucket } from "@/lib/rules";

export const Route = createFileRoute("/tasks")({
  head: () => pageHead("Tasks", "Personal, assigned and shared tasks with blockers, approvals and time."),
  loader: ({ context }) => ensure(context.queryClient, "tasks", "projects"),
  component: Tasks,
});

function Tasks() {
  const tasks = useList("tasks"), projects = useList("projects");
  const [tab, setTab] = useState("all");
  const [sel, setSel] = useState<string[]>([]);
  const b = (t: (typeof tasks)[number]) => taskBucket(t, NOW);
  const rows = tasks.filter((t) => tab === "all" ? t.state !== "done" : tab === "mine" ? t.assigneeId === CURRENT_USER_ID && t.state !== "done" : tab === "done" ? t.state === "done" : b(t) === tab);
  const count = (k: string) => tasks.filter((t) => b(t) === k).length;
  return (
    <div>
      <PageHeader title="Tasks" description="Overdue, blocked and waiting-on-others are tracked separately so nothing hides." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create task")}>New task</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Overdue" value={count("overdue")} tone="danger" />
        <Metric label="Blocked" value={count("blocked")} tone="warning" hint="Internal dependency" />
        <Metric label="Awaiting external" value={count("awaiting_external")} hint="Client or supplier" />
        <Metric label="Due today" value={count("due_today")} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs value={tab} onValueChange={setTab}><TabsList className="flex-wrap">
          {[["all", "Open"], ["mine", "Mine"], ["overdue", "Overdue"], ["blocked", "Blocked"], ["awaiting_external", "Awaiting"], ["done", "Done"]].map(([v, l]) => <TabsTrigger key={v} value={v!}>{l}</TabsTrigger>)}
        </TabsList></Tabs>
        {sel.length > 0 && <div className="ml-auto flex items-center gap-2 text-xs"><span>{sel.length} selected</span><Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Reassign tasks")}>Reassign</Button><Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Change due date")}>Due date</Button></div>}
      </div>
      <Panel>
        <DataTable rows={rows} empty={<EmptyState title="Nothing here" body="No tasks in this view. Enjoy it." />} columns={[
          { key: "c", header: "", cell: (t) => <Checkbox aria-label="Select" checked={sel.includes(t.id)} onCheckedChange={(v) => setSel((s) => v ? [...s, t.id] : s.filter((x) => x !== t.id))} /> },
          { key: "t", header: "Task", cell: (t) => <div><div className="font-medium">{t.title}</div><div className="text-xs text-muted-foreground">{projects.find((p) => p.id === t.projectId)?.name ?? "No project"}{t.recurring && ` · ↻ ${t.recurring}`}{t.requiresApproval && " · needs approval"}</div>
            {t.blockedReason && <div className="mt-0.5 flex items-center gap-1 text-xs text-destructive"><Ban className="size-3" />{t.blockedReason}</div>}
            {t.awaitingFrom && <div className="mt-0.5 flex items-center gap-1 text-xs text-warning"><Hourglass className="size-3" />Waiting on {t.awaitingFrom}</div>}</div> },
          { key: "p", header: "Priority", cell: (t) => <Pill tone={t.priority === "urgent" ? "danger" : t.priority === "high" ? "warning" : "neutral"}>{t.priority}</Pill> },
          { key: "d", header: "Due", cell: (t) => t.due ? <span className={b(t) === "overdue" ? "text-destructive" : ""}>{formatDate(t.due)}</span> : "—" },
          { key: "s", header: "Subtasks", cell: (t) => t.subtasks.total ? `${t.subtasks.done}/${t.subtasks.total}` : "—" },
          { key: "h", header: "Time", align: "right", cell: (t) => <span className={t.estimateH && t.actualH > t.estimateH ? "text-warning" : ""}>{t.actualH}h / {t.estimateH ?? "?"}h</span> },
          { key: "a", header: "Owner", cell: (t) => <Avatar id={t.assigneeId} /> },
        ]} />
      </Panel>
      <div className="mt-6"><ControlCentreNote items={["Global task oversight", "Reassign work from departing staff", "Workflow & SLA monitoring", "Task audit history"]} /></div>
    </div>
  );
}
