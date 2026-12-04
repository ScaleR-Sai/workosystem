import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { BackendNotice, DevDataBadge, Metric, PageHeader, Panel, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatMoney } from "@/lib/format";
import { pipelineTotals, receivablesSummary } from "@/lib/rules";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Reports", "Operational, financial, pipeline, workload and automation reporting."),
  loader: ({ context }) => ensure(context.queryClient, "deals", "pipelineStages", "invoices", "people", "workflows", "projects"),
  component: Reports,
});

function Reports() {
  const deals = useList("deals"), stages = useList("pipelineStages"), inv = useList("invoices"), people = useList("people"), wf = useList("workflows"), pr = useList("projects");
  const p = pipelineTotals(deals, stages), r = receivablesSummary(inv);
  const z = (n: number) => formatMoney({ amountMinor: n, currency: "ZAR" }, { compact: true });
  const load = people.map((x) => ({ name: x.initials, allocated: x.allocatedHours, capacity: x.capacityHours }));
  const runs = wf.reduce((a, w) => a + w.runs7d, 0), fails = wf.reduce((a, w) => a + w.failures7d, 0);
  return (
    <div>
      <PageHeader title="Reports" description="All figures come from shared calculation contracts so every screen agrees." eyebrow={<DevDataBadge />} actions={<Button size="sm" variant="outline" onClick={() => backendAction("Export report")}>Export</Button>} />
      <div className="mb-4"><BackendNotice>Report calculations will move behind backend reporting endpoints; this page uses the same rules for display.</BackendNotice></div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Weighted pipeline" value={z(p.weightedMinor)} /><Metric label="Received" value={z(r.paidMinor)} tone="success" />
        <Metric label="Projects off track" value={pr.filter((x) => x.health === "off_track").length} tone="danger" /><Metric label="Automation success (7d)" value={runs ? `${Math.round(((runs - fails) / runs) * 100)}%` : "—"} />
      </div>
      <Panel title="Team workload (hours this week)"><div className="h-64 p-4"><ResponsiveContainer><BarChart data={load}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} /><YAxis stroke="var(--muted-foreground)" fontSize={11} /><RTooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 }} /><Bar dataKey="capacity" fill="var(--muted)" radius={4} /><Bar dataKey="allocated" fill="var(--chart-1)" radius={4} /></BarChart></ResponsiveContainer></div></Panel>
    </div>
  );
}
