import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { BackendNotice, Metric, PageHeader, Panel } from "@/components/workos/primitives";
import { downloadCsv } from "@/components/workos/action-dialog";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatMoney, successRate } from "@/contracts";

export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead("Reports", "Operational, financial, pipeline, workload and automation reporting."),
  loader: ({ context }) =>
    ensure(context.queryClient, "pipelineTotals", "receivables", "people", "workflows", "projects"),
  component: Reports,
});
const CURRENCY = "ZAR";

function Reports() {
  const totals = useList("pipelineTotals"),
    recv = useList("receivables"),
    people = useList("people"),
    wf = useList("workflows"),
    pr = useList("projects");
  const { can } = useMe();
  const p = totals.find((t) => t.currency === CURRENCY),
    r = recv.find((t) => t.currency === CURRENCY);
  const z = (n: number | undefined) =>
    n === undefined ? "—" : formatMoney({ amountMinor: n, currency: CURRENCY }, { compact: true });
  const load = people
    .filter((x) => x.accountStatus === "active" && x.capacityHours > 0)
    .map((x) => ({
      name: x.initials,
      allocated: Math.round(x.allocatedHours),
      capacity: x.capacityHours,
    }));
  const runs = wf.reduce((a, w) => a + w.runs7d, 0),
    fails = wf.reduce((a, w) => a + w.failures7d, 0);
  const sr = successRate(runs, fails);
  const offTrack = pr.filter((x) => x.health === "off_track").length;
  const exportRows = () =>
    downloadCsv("workos-report.csv", [
      { metric: "Open pipeline", currency: CURRENCY, value: p ? p.openMinor / 100 : "" },
      { metric: "Weighted pipeline", currency: CURRENCY, value: p ? p.weightedMinor / 100 : "" },
      { metric: "Won", currency: CURRENCY, value: p ? p.wonMinor / 100 : "" },
      { metric: "Received", currency: CURRENCY, value: r ? r.paidMinor / 100 : "" },
      {
        metric: "Outstanding receivables",
        currency: CURRENCY,
        value: r ? r.outstandingMinor / 100 : "",
      },
      { metric: "Overdue receivables", currency: CURRENCY, value: r ? r.overdueMinor / 100 : "" },
      { metric: "Projects off track", currency: "", value: offTrack },
      { metric: "Automation runs (7d)", currency: "", value: runs },
      { metric: "Automation failures (7d)", currency: "", value: fails },
    ]);
  return (
    <div>
      <PageHeader
        title="Reports"
        description="Figures come from backend views that use the same calculation rules as every other screen."
        actions={
          <Button size="sm" variant="outline" onClick={exportRows}>
            Export CSV
          </Button>
        }
      />
      {!can("finance.read") && (
        <div className="mb-4">
          <BackendNotice>Financial figures need finance access, so they show as “—”.</BackendNotice>
        </div>
      )}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Weighted pipeline"
          value={z(p?.weightedMinor)}
          hint={`Open ${z(p?.openMinor)}`}
        />
        <Metric label="Received" value={z(r?.paidMinor)} tone="success" />
        <Metric
          label="Projects off track"
          value={offTrack}
          tone={offTrack ? "danger" : undefined}
        />
        <Metric
          label="Automation success (7d)"
          value={sr === null ? "—" : `${sr}%`}
          hint={`${runs} runs`}
        />
      </div>
      <Panel title="Team workload (estimated open hours vs weekly capacity)">
        <div className="h-64 p-4">
          {load.length ? (
            <ResponsiveContainer>
              <BarChart data={load}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} />
                <RTooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="capacity" name="Capacity" fill="var(--muted)" radius={4} />
                <Bar dataKey="allocated" name="Allocated" fill="var(--chart-1)" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="grid h-full place-items-center text-xs text-muted-foreground">
              No capacity set for active team members.
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
