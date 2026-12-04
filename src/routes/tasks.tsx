import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactElement } from "react";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Ban, Hourglass, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Avatar,
  ControlCentreNote,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { NewTaskDialog, PRIORITY_OPTIONS } from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { invalidate, mutate, now, toServiceError } from "@/lib/services/api";
import { formatDate, taskBucket, type Task } from "@/contracts";

export const Route = createFileRoute("/tasks")({
  validateSearch: z.object({ focus: z.string().uuid().optional() }),
  head: () =>
    pageHead("Tasks", "Personal, assigned and shared tasks with blockers, approvals and time."),
  loader: ({ context }) => ensure(context.queryClient, "tasks", "projects", "people"),
  component: Tasks,
});

const STATES = ["todo", "in_progress", "blocked", "awaiting_external", "in_review", "done"].map(
  (v) => ({ value: v, label: v.replace("_", " ") }),
);

export function EditTaskDialog({
  task,
  trigger,
}: {
  task: Task;
  trigger: ReactElement<{ onClick?: () => void }>;
}) {
  return (
    <ActionDialog
      fn="update_task"
      title="Edit task"
      permission="tasks.manage"
      invalidates={["tasks", "projects", "people"]}
      success="Task updated"
      description={
        task.requiresApproval
          ? "This task needs approval when completed: marking it done sends it for approval."
          : undefined
      }
      fixed={{ id: task.id, version: task.version }}
      initial={{ ...task, subtasksDone: task.subtasks.done }}
      fields={[
        { name: "title", label: "Title", type: "text", required: true },
        { name: "state", label: "State", type: "select", required: true, options: STATES },
        {
          name: "blockedReason",
          label: "Blocked because",
          type: "text",
          hint: "Required when the state is blocked.",
        },
        {
          name: "awaitingFrom",
          label: "Waiting on",
          type: "text",
          hint: "Required when awaiting external.",
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          required: true,
          options: PRIORITY_OPTIONS,
        },
        { name: "assigneeId", label: "Assignee", type: "ref", resource: "people", required: true },
        { name: "due", label: "Due", type: "date" },
        { name: "estimateH", label: "Estimate (hours)", type: "number", min: 0, max: 1000 },
        { name: "actualH", label: "Time spent (hours)", type: "number", min: 0, max: 10000 },
        {
          name: "subtasksDone",
          label: `Subtasks done (of ${task.subtasks.total})`,
          type: "number",
          min: 0,
          max: task.subtasks.total,
          step: 1,
        },
      ]}
      trigger={trigger}
    />
  );
}

/** Set one due date on many tasks; each update is its own checked write, so partial failures are reported. */
function BulkDueDialog({
  tasks,
  onDone,
  trigger,
}: {
  tasks: Task[];
  onDone: () => void;
  trigger: ReactElement<{ onClick?: () => void }>;
}) {
  const [open, setOpen] = useState(false);
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  async function submit() {
    setBusy(true);
    const failed: string[] = [];
    for (const t of tasks) {
      try {
        await mutate("update_task", { id: t.id, version: t.version, due });
      } catch (e) {
        failed.push(`${t.title}: ${toServiceError(e).message}`);
      }
    }
    invalidate(qc, ["tasks"]);
    setBusy(false);
    setOpen(false);
    onDone();
    if (failed.length)
      toast.error(`${failed.length} task${failed.length === 1 ? "" : "s"} not updated`, {
        description: failed.slice(0, 3).join("\n"),
      });
    else toast.success("Due dates updated");
  }
  return (
    <>
      <span onClickCapture={() => setOpen(true)}>{trigger}</span>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Change due date</DialogTitle>
            <DialogDescription>
              Applies to {tasks.length} selected task{tasks.length === 1 ? "" : "s"}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="bulk-due">New due date</Label>
            <Input id="bulk-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button disabled={!due || busy} onClick={() => void submit()}>
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Tasks() {
  const tasks = useList("tasks"),
    projects = useList("projects");
  const { userId, timeZone, can } = useMe();
  const { focus } = Route.useSearch();
  const [tab, setTab] = useState("all");
  const [sel, setSel] = useState<string[]>([]);
  const NOW = now();
  const b = (t: Task) => taskBucket(t, NOW, timeZone);
  const rows = tasks.filter((t) =>
    tab === "all"
      ? t.state !== "done"
      : tab === "mine"
        ? t.assigneeId === userId && t.state !== "done"
        : tab === "done"
          ? t.state === "done"
          : b(t) === tab,
  );
  const count = (k: string) => tasks.filter((t) => b(t) === k).length;
  const selected = tasks.filter((t) => sel.includes(t.id));
  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Overdue, blocked and waiting-on-others are tracked separately so nothing hides."
        actions={<NewTaskDialog trigger={<Button size="sm">New task</Button>} />}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Overdue"
          value={count("overdue")}
          tone={count("overdue") ? "danger" : undefined}
        />
        <Metric
          label="Blocked"
          value={count("blocked")}
          tone={count("blocked") ? "warning" : undefined}
          hint="Internal dependency"
        />
        <Metric
          label="Awaiting external"
          value={count("awaiting_external")}
          hint="Client or supplier"
        />
        <Metric label="Due today" value={count("due_today")} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setSel([]);
          }}
        >
          <TabsList className="flex-wrap">
            {[
              ["all", "Open"],
              ["mine", "Mine"],
              ["overdue", "Overdue"],
              ["blocked", "Blocked"],
              ["awaiting_external", "Awaiting"],
              ["done", "Done"],
            ].map(([v, l]) => (
              <TabsTrigger key={v} value={v!}>
                {l}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {sel.length > 0 && can("tasks.manage") && (
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span>{sel.length} selected</span>
            <ActionDialog
              fn="reassign_tasks"
              title="Reassign tasks"
              description={`Moves ${sel.length} task${sel.length === 1 ? "" : "s"} to another person.`}
              fixed={{ taskIds: sel }}
              invalidates={["tasks", "people"]}
              success="Tasks reassigned"
              onDone={() => setSel([])}
              fields={[
                {
                  name: "assigneeId",
                  label: "Assign to",
                  type: "ref",
                  resource: "people",
                  required: true,
                },
              ]}
              trigger={
                <Button size="sm" variant="outline" className="h-7">
                  Reassign
                </Button>
              }
            />
            <BulkDueDialog
              tasks={selected}
              onDone={() => setSel([])}
              trigger={
                <Button size="sm" variant="outline" className="h-7">
                  Due date
                </Button>
              }
            />
          </div>
        )}
      </div>
      <Panel>
        <DataTable
          rows={rows}
          empty={
            <EmptyState
              title="Nothing here"
              body={
                tasks.length ? "No tasks in this view." : "No tasks yet. Create one to get started."
              }
            />
          }
          columns={[
            {
              key: "c",
              header: "",
              cell: (t) => (
                <Checkbox
                  aria-label={`Select ${t.title}`}
                  checked={sel.includes(t.id)}
                  onCheckedChange={(v) =>
                    setSel((s) => (v ? [...s, t.id] : s.filter((x) => x !== t.id)))
                  }
                />
              ),
            },
            {
              key: "t",
              header: "Task",
              cell: (t) => (
                <div className={focus === t.id ? "rounded ring-1 ring-brand" : ""}>
                  <EditTaskDialog
                    task={t}
                    trigger={
                      <button className="text-left font-medium hover:underline">{t.title}</button>
                    }
                  />
                  <div className="text-xs text-muted-foreground">
                    {projects.find((p) => p.id === t.projectId)?.name ?? "No project"}
                    {t.recurring && ` · ↻ ${t.recurring}`}
                    {t.requiresApproval && " · needs approval"}
                  </div>
                  {t.state === "blocked" && t.blockedReason && (
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-destructive">
                      <Ban className="size-3" />
                      {t.blockedReason}
                    </div>
                  )}
                  {t.state === "awaiting_external" && t.awaitingFrom && (
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                      <Hourglass className="size-3" />
                      Waiting on {t.awaitingFrom}
                    </div>
                  )}
                </div>
              ),
            },
            { key: "st", header: "State", cell: (t) => <Pill>{t.state.replace("_", " ")}</Pill> },
            {
              key: "p",
              header: "Priority",
              cell: (t) => (
                <Pill
                  tone={
                    t.priority === "urgent"
                      ? "danger"
                      : t.priority === "high"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {t.priority}
                </Pill>
              ),
            },
            {
              key: "d",
              header: "Due",
              cell: (t) =>
                t.due ? (
                  <span className={b(t) === "overdue" ? "text-destructive" : ""}>
                    {formatDate(t.due)}
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              key: "s",
              header: "Subtasks",
              cell: (t) => (t.subtasks.total ? `${t.subtasks.done}/${t.subtasks.total}` : "—"),
            },
            {
              key: "h",
              header: "Time",
              align: "right",
              cell: (t) => (
                <span className={t.estimateH && t.actualH > t.estimateH ? "text-warning" : ""}>
                  {t.actualH}h / {t.estimateH ?? "?"}h
                </span>
              ),
            },
            { key: "a", header: "Owner", cell: (t) => <Avatar id={t.assigneeId} /> },
          ]}
        />
      </Panel>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Global task oversight",
            "Reassign work from departing staff",
            "Workflow & SLA monitoring",
            "Task audit history",
          ]}
        />
      </div>
    </div>
  );
}
