import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, Bar, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { roleLabel } from "@/components/shell/session";

export const Route = createFileRoute("/team")({
  head: () => pageHead("Team", "Directory, roles, workload, availability, onboarding and handover."),
  loader: ({ context }) => ensure(context.queryClient, "people", "tasks"),
  component: Team,
});

function Team() {
  const people = useList("people"), tasks = useList("tasks");
  return (
    <div>
      <PageHeader title="Team" description="Workload is allocated hours against capacity. Roles shown are provisional until the permission model is approved." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Invite person")}>Invite</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{people.map((p) => {
        const load = (p.allocatedHours / p.capacityHours) * 100;
        const open = tasks.filter((t) => t.assigneeId === p.id && t.state !== "done").length;
        return (
          <Panel key={p.id}>
            <div className="grid gap-3 p-4">
              <div className="flex items-center gap-3"><Avatar id={p.id} size="md" /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{p.name}</div><div className="truncate text-xs text-muted-foreground">{p.title} · {roleLabel[p.role]}</div></div>
                <Pill tone={p.status === "active" ? "success" : p.status === "offboarding" ? "danger" : "warning"} dot>{p.status}</Pill></div>
              <div className="text-xs"><div className="mb-1 flex justify-between"><span className="text-muted-foreground">Workload</span><span className={`tabular ${load > 100 ? "text-destructive" : ""}`}>{p.allocatedHours}/{p.capacityHours}h</span></div><Bar value={load} tone={load > 100 ? "danger" : load > 85 ? "warning" : "brand"} /></div>
              <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{open} open tasks · {p.timezone.split("/")[1]?.replace("_", " ")}</span>
                {p.status === "offboarding" && <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Start handover")}>Plan handover</Button>}</div>
            </div>
          </Panel>);
      })}</div>
      <div className="mt-6"><ControlCentreNote items={["Account status & role assignment", "Access revocation on departure", "Security events per user", "Onboarding checklists"]} /></div>
    </div>
  );
}
