import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, BackendNotice, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/operations")({
  head: () => pageHead("Systems & QA", "System inventory, incidents, deployments and QA sessions."),
  loader: ({ context }) => ensure(context.queryClient, "systems", "incidents", "deployments", "qaSessions", "projects"),
  component: Ops,
});

function Ops() {
  const sys = useList("systems"), inc = useList("incidents"), dep = useList("deployments"), qa = useList("qaSessions"), projects = useList("projects");
  const sn = (id: string) => sys.find((s) => s.id === id)?.name;
  return (
    <div>
      <PageHeader title="Systems, incidents & QA" description="Every status shows where it came from: typed in by a person, or reported by monitoring." eyebrow={<DevDataBadge />} actions={<Button size="sm" variant="destructive" onClick={() => backendAction("Declare incident")}>Declare incident</Button>} />
      <div className="mb-4"><BackendNotice>No monitoring is connected, so every status below is manually entered.</BackendNotice></div>
      <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{sys.map((s) => (
        <div key={s.id} className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium">{s.name}</span><Pill tone={s.status === "operational" ? "success" : s.status === "degraded" ? "warning" : s.status === "down" ? "danger" : "neutral"} dot>{s.status}</Pill></div>
          <div className="mt-2 text-xs text-muted-foreground">{s.environment} · {s.statusSource === "manual" ? "Manual" : "Monitoring"} · {s.lastChecked ? `checked ${relativeTime(s.lastChecked, NOW)}` : "never checked"}</div></div>))}</div>
      <Tabs defaultValue="incidents"><TabsList><TabsTrigger value="incidents">Incidents</TabsTrigger><TabsTrigger value="deployments">Deployments</TabsTrigger><TabsTrigger value="qa">QA sessions</TabsTrigger></TabsList>
        <TabsContent value="incidents"><Panel><DataTable rows={inc} columns={[{ key: "t", header: "Incident", cell: (i) => <div><div className="font-medium">{i.title}</div><div className="text-xs text-muted-foreground">{sn(i.systemId)}</div></div> }, { key: "s", header: "Severity", cell: (i) => <Pill tone={i.severity === "sev1" || i.severity === "sev2" ? "danger" : "warning"}>{i.severity.toUpperCase()}</Pill> }, { key: "st", header: "Status", cell: (i) => <Pill tone={i.status === "resolved" ? "success" : "warning"}>{i.status}</Pill> }, { key: "o", header: "Opened", cell: (i) => relativeTime(i.openedAt, NOW) }, { key: "a", header: "Lead", cell: (i) => <Avatar id={i.assigneeId} /> }]} /></Panel></TabsContent>
        <TabsContent value="deployments"><Panel><DataTable rows={dep} columns={[{ key: "s", header: "System", cell: (d) => sn(d.systemId) }, { key: "v", header: "Version", cell: (d) => <span className="tabular">{d.version}</span> }, { key: "r", header: "Result", cell: (d) => <Pill tone={d.result === "succeeded" ? "success" : "danger"}>{d.result.replace("_", " ")}</Pill> }, { key: "n", header: "Notes", cell: (d) => d.notes }, { key: "a", header: "When", cell: (d) => relativeTime(d.at, NOW) }]} /></Panel></TabsContent>
        <TabsContent value="qa"><Panel><DataTable rows={qa} columns={[{ key: "t", header: "Session", cell: (q) => <div><div className="font-medium">{q.title}</div><div className="text-xs text-muted-foreground">{projects.find((p) => p.id === q.projectId)?.name}</div></div> }, { key: "p", header: "Passed", align: "right", cell: (q) => <span className="text-success">{q.passed}</span> }, { key: "f", header: "Failed", align: "right", cell: (q) => <span className="text-destructive">{q.failed}</span> }, { key: "b", header: "Blocked", align: "right", cell: (q) => q.blocked }]} /></Panel></TabsContent>
      </Tabs>
      <div className="mt-6"><ControlCentreNote items={["Monitoring provider configuration", "On-call & escalation", "Deployment permissions"]} /></div>
    </div>
  );
}
