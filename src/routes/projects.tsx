import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCircle2, Circle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  Bar,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  usePersonName,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog, useRun, type FieldSpec } from "@/components/workos/action-dialog";
import { NewTaskDialog } from "@/components/workos/forms";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import {
  BUDGET_ALERT_THRESHOLD_PCT,
  budgetUsedPct,
  formatDate,
  formatMoney,
  type Health,
  type Project,
} from "@/contracts";

export const Route = createFileRoute("/projects")({
  validateSearch: z.object({ focus: z.string().uuid().optional() }),
  head: () => pageHead("Projects", "Project health, milestones, budgets, risks and handover."),
  loader: ({ context }) => ensure(context.queryClient, "projects", "clients", "tasks", "people"),
  component: Projects,
});
const ht: Record<Health, [Tone, string]> = {
  on_track: ["success", "On track"],
  at_risk: ["warning", "At risk"],
  off_track: ["danger", "Off track"],
  done: ["info", "Wrapping up"],
};
const STATUS = ["planning", "active", "on_hold", "handover", "completed"].map((v) => ({
  value: v,
  label: v.replace("_", " "),
}));

const projectFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "status", label: "Status", type: "select", required: true, options: STATUS },
  { name: "start", label: "Start", type: "date", required: true },
  { name: "due", label: "Due", type: "date", required: true },
  { name: "budget", label: "Budget", type: "money" },
  { name: "risks", label: "Risks", type: "tags", placeholder: "Short phrases, comma separated" },
];

function ProjectCard({ p, focused }: { p: Project; focused: boolean }) {
  const clients = useList("clients"),
    tasks = useList("tasks");
  const personName = usePersonName();
  const { can } = useMe();
  const { run, pending } = useRun();
  // Budget and spend are null for accounts that may not see them (the database redacts them).
  const money = p.budget && p.spent ? { budget: p.budget, spent: p.spent } : null;
  const burn =
    money && money.spent.currency === money.budget.currency
      ? budgetUsedPct(money.spent, money.budget)
      : 0;
  const blocked = tasks.filter(
    (t) => t.projectId === p.id && (t.state === "blocked" || t.state === "awaiting_external"),
  ).length;
  const [tone, label] = ht[p.health];
  return (
    <Panel
      title={p.name}
      description={`${clients.find((c) => c.id === p.clientId)?.name ?? "Unknown client"} · ${personName(p.ownerId)}`}
      action={
        <Pill tone={tone} dot>
          {label}
        </Pill>
      }
      className={focused ? "ring-1 ring-brand" : undefined}
    >
      <div className="grid gap-4 p-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div>
            <div className="text-muted-foreground">Progress</div>
            <div className="tabular mb-1 text-sm font-semibold">{p.progress}%</div>
            <Bar value={p.progress} />
          </div>
          <div>
            <div className="text-muted-foreground">Budget used</div>
            <div className="tabular mb-1 text-sm font-semibold">
              {!money ? "—" : money.budget.amountMinor > 0 ? `${burn}%` : "No budget"}
            </div>
            <Bar
              value={burn}
              tone={
                burn >= 100 ? "danger" : burn >= BUDGET_ALERT_THRESHOLD_PCT ? "warning" : "success"
              }
            />
          </div>
          <div>
            <div className="text-muted-foreground">Due · {p.status.replace("_", " ")}</div>
            <div className="tabular text-sm font-semibold">{formatDate(p.due)}</div>
            <div className="text-muted-foreground">
              {money
                ? `${formatMoney(money.spent, { compact: true })} / ${formatMoney(money.budget, { compact: true })}`
                : "Budget not shown"}
            </div>
          </div>
        </div>
        <ul className="grid gap-1.5 text-sm">
          {p.milestones.map((m) => (
            <li key={m.id} className="flex items-center gap-2">
              <button
                aria-label={m.done ? `Mark ${m.title} not done` : `Mark ${m.title} done`}
                disabled={!can("projects.manage") || pending === m.id}
                onClick={() =>
                  void run(
                    "upsert_milestone",
                    { id: m.id, projectId: p.id, done: !m.done },
                    ["projects"],
                    { tag: m.id },
                  )
                }
              >
                {m.done ? (
                  <CheckCircle2 className="size-4 text-success" />
                ) : (
                  <Circle className="size-4 text-muted-foreground" />
                )}
              </button>
              <span className={m.done ? "text-muted-foreground line-through" : ""}>{m.title}</span>
              <span className="ml-auto text-xs text-muted-foreground">{formatDate(m.due)}</span>
            </li>
          ))}
          {p.milestones.length === 0 && (
            <li className="text-xs text-muted-foreground">No milestones yet.</li>
          )}
        </ul>
        {(p.risks.length > 0 || blocked > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {p.risks.map((r) => (
              <Pill key={r} tone="warning">
                {r}
              </Pill>
            ))}
            {blocked > 0 && <Pill tone="danger">{blocked} blocked tasks</Pill>}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex -space-x-1.5">
            {p.teamIds.map((t) => (
              <Avatar key={t} id={t} />
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <NewTaskDialog
              projectId={p.id}
              trigger={
                <Button size="sm" variant="ghost" className="h-7">
                  Add task
                </Button>
              }
            />
            <ActionDialog
              fn="upsert_milestone"
              title={`Add milestone to ${p.name}`}
              permission="projects.manage"
              fixed={{ projectId: p.id }}
              invalidates={["projects"]}
              success="Milestone added"
              fields={[
                { name: "title", label: "Title", type: "text", required: true },
                { name: "due", label: "Due", type: "date", required: true },
              ]}
              trigger={
                <Button size="sm" variant="ghost" className="h-7">
                  Milestone
                </Button>
              }
            />
            <ActionDialog
              fn="set_project_members"
              title="Project team"
              permission="projects.manage"
              fixed={{ projectId: p.id }}
              initial={{ memberIds: p.teamIds }}
              invalidates={["projects"]}
              success="Team updated"
              fields={[{ name: "memberIds", label: "Members", type: "refs", resource: "people" }]}
              trigger={
                <Button size="sm" variant="ghost" className="h-7">
                  Team
                </Button>
              }
            />
            <ActionDialog
              fn="upsert_project"
              title="Status update"
              permission="projects.manage"
              fixed={{ id: p.id, version: p.version }}
              invalidates={["projects"]}
              success="Project updated"
              initial={{ ...p }}
              fields={[
                ...projectFields,
                {
                  name: "health",
                  label: "Health",
                  type: "select",
                  required: true,
                  options: Object.entries(ht).map(([v, [, l]]) => ({ value: v, label: l })),
                },
                {
                  name: "progress",
                  label: "Progress (%)",
                  type: "number",
                  min: 0,
                  max: 100,
                  step: 1,
                },
              ]}
              trigger={
                <Button size="sm" variant="outline" className="h-7">
                  {p.status === "handover" ? "Handover" : "Update"}
                </Button>
              }
            />
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Projects() {
  const projects = useList("projects");
  const { focus } = Route.useSearch();
  return (
    <div>
      <PageHeader
        title="Projects"
        description="Health is set by the owner; budget burn and blockers are shown beside it so both views stay honest."
        actions={
          <ActionDialog
            fn="upsert_project"
            title="New project"
            permission="projects.manage"
            invalidates={["projects"]}
            success="Project created"
            initial={{ status: "planning" }}
            fields={[
              {
                name: "clientId",
                label: "Client",
                type: "ref",
                resource: "clients",
                required: true,
              },
              {
                name: "ownerId",
                label: "Owner",
                type: "ref",
                resource: "people",
                hint: "Defaults to you.",
              },
              ...projectFields,
            ]}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New project
              </Button>
            }
          />
        }
      />
      {projects.length === 0 && (
        <Panel>
          <EmptyState
            title="No projects yet"
            body="Create a project, or convert an approved proposal into one."
          />
        </Panel>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {projects.map((p) => (
          <ProjectCard key={p.id} p={p} focused={focus === p.id} />
        ))}
      </div>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Budget permissions",
            "Portfolio-wide oversight",
            "Change history & audit",
            "Archiving projects",
          ]}
        />
      </div>
    </div>
  );
}
