import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Bar, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction, personName, type Tone } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, formatMoney } from "@/lib/format";
import type { Health } from "@/lib/domain/types";

export const Route = createFileRoute("/projects")({
  head: () => pageHead("Projects", "Project health, milestones, budgets, risks and handover."),
  loader: ({ context }) => ensure(context.queryClient, "projects", "clients", "tasks"),
  component: Projects,
});
const ht: Record<Health, [Tone, string]> = { on_track: ["success", "On track"], at_risk: ["warning", "At risk"], off_track: ["danger", "Off track"], done: ["info", "Wrapping up"] };

function Projects() {
  const projects = useList("projects"), clients = useList("clients"), tasks = useList("tasks");
  return (
    <div>
      <PageHeader title="Projects" description="Health is set by the owner; budget burn and blockers are shown beside it so both views stay honest." eyebrow={<DevDataBadge />}
        actions={<><Button variant="outline" size="sm" onClick={() => backendAction("Create from template")}>From template</Button><Button size="sm" onClick={() => backendAction("Create project")}>New project</Button></>} />
      <div className="grid gap-4 lg:grid-cols-2">
        {projects.map((p) => {
          const burn = (p.spent.amountMinor / p.budget.amountMinor) * 100;
          const blocked = tasks.filter((t) => t.projectId === p.id && (t.state === "blocked" || t.state === "awaiting_external")).length;
          const [tone, label] = ht[p.health];
          return (
            <Panel key={p.id} title={p.name} description={`${clients.find((c) => c.id === p.clientId)?.name} · ${personName(p.ownerId)}`} action={<Pill tone={tone} dot>{label}</Pill>}>
              <div className="grid gap-4 p-4">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div><div className="text-muted-foreground">Progress</div><div className="tabular mb-1 text-sm font-semibold">{p.progress}%</div><Bar value={p.progress} /></div>
                  <div><div className="text-muted-foreground">Budget used</div><div className="tabular mb-1 text-sm font-semibold">{Math.round(burn)}%</div><Bar value={burn} tone={burn > 90 ? "danger" : burn > 75 ? "warning" : "success"} /></div>
                  <div><div className="text-muted-foreground">Due</div><div className="tabular text-sm font-semibold">{formatDate(p.due)}</div><div className="text-muted-foreground">{formatMoney(p.spent, { compact: true })} / {formatMoney(p.budget, { compact: true })}</div></div>
                </div>
                <ul className="grid gap-1.5 text-sm">{p.milestones.map((m) => <li key={m.id} className="flex items-center gap-2">{m.done ? <CheckCircle2 className="size-4 text-success" /> : <Circle className="size-4 text-muted-foreground" />}<span className={m.done ? "text-muted-foreground line-through" : ""}>{m.title}</span><span className="ml-auto text-xs text-muted-foreground">{formatDate(m.due)}</span></li>)}</ul>
                {(p.risks.length > 0 || blocked > 0) && <div className="flex flex-wrap gap-1.5">{p.risks.map((r) => <Pill key={r} tone="warning">{r}</Pill>)}{blocked > 0 && <Pill tone="danger">{blocked} blocked tasks</Pill>}</div>}
                <div className="flex items-center justify-between"><div className="flex -space-x-1.5">{p.teamIds.map((t) => <Avatar key={t} id={t} />)}</div>
                  {p.status === "handover" ? <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Start handover checklist")}>Handover checklist</Button> : <Button size="sm" variant="ghost" className="h-7" onClick={() => backendAction("Post status update")}>Post update</Button>}</div>
              </div>
            </Panel>
          );
        })}
      </div>
      <div className="mt-6"><ControlCentreNote items={["Project templates", "Budget permissions", "Portfolio-wide oversight", "Change history & audit"]} /></div>
    </div>
  );
}
