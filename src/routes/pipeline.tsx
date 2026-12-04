import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { LayoutGrid, List, UserPlus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, BackendNotice, ControlCentreNote, DevDataBadge, Metric, PageHeader, Panel, Pill, backendAction, personName } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { formatMoney, formatDate, relativeTime } from "@/lib/format";
import { pipelineTotals } from "@/lib/rules";
import type { Deal } from "@/lib/domain/types";

export const Route = createFileRoute("/pipeline")({
  head: () => pageHead("Pipeline", "13-stage business pipeline with leads, deals, follow-ups and conversion."),
  loader: ({ context }) => ensure(context.queryClient, "deals", "pipelineStages", "leads", "clients"),
  component: Pipeline,
});

function Pipeline() {
  const deals = useList("deals"), stages = useList("pipelineStages"), leads = useList("leads"), clients = useList("clients");
  const [view, setView] = useState<"board" | "list">("board");
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState<string>("all");
  const filtered = useMemo(() => deals.filter((d) => d.title.toLowerCase().includes(q.toLowerCase()) && (owner === "all" || d.ownerId === owner)), [deals, q, owner]);
  const totals = pipelineTotals(filtered, stages);
  const z = (n: number) => formatMoney({ amountMinor: n, currency: "ZAR" }, { compact: true });
  const overdue = filtered.filter((d) => d.nextFollowUp && d.nextFollowUp < NOW);
  const owners = [...new Set(deals.map((d) => d.ownerId))];
  const stageOf = (d: Deal) => stages.find((s) => s.id === d.stageId);
  const clientName = (d: Deal) => d.clientId ? clients.find((c) => c.id === d.clientId)?.name : leads.find((l) => l.id === d.leadId)?.company;

  return (
    <div>
      <PageHeader title="Pipeline" description="Leads, opportunities and outcomes across all 13 stages." eyebrow={<DevDataBadge />}
        actions={<><Button variant="outline" size="sm" onClick={() => backendAction("Import leads")}>Import</Button><Button size="sm" onClick={() => backendAction("Create lead")}><UserPlus className="size-4" />New lead</Button></>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Open pipeline" value={z(totals.openMinor)} hint={`${filtered.filter((d) => !stageOf(d)?.isWon && !stageOf(d)?.isLost).length} open deals`} />
        <Metric label="Expected (weighted)" value={z(totals.weightedMinor)} hint="Deal probability, else stage default" />
        <Metric label="Won" value={z(totals.wonMinor)} tone="success" />
        <Metric label="Overdue follow-ups" value={overdue.length} tone={overdue.length ? "danger" : undefined} hint="Past their follow-up date" />
      </div>
      <div className="mb-4"><BackendNotice>Stage names are placeholders. The verified 13 stage names from the previous system still need to be supplied; stages are configuration, so they can be changed without code edits.</BackendNotice></div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input placeholder="Filter deals…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-56" />
        <select aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="h-8 rounded-md border bg-surface px-2 text-sm">
          <option value="all">All owners</option>{owners.map((o) => <option key={o} value={o}>{personName(o)}</option>)}
        </select>
        <Button variant="ghost" size="sm" onClick={() => backendAction("Save view")}>Save view</Button>
        <Tabs value={view} onValueChange={(v) => setView(v as "board" | "list")} className="ml-auto">
          <TabsList><TabsTrigger value="board"><LayoutGrid className="size-3.5" />Board</TabsTrigger><TabsTrigger value="list"><List className="size-3.5" />List</TabsTrigger></TabsList>
        </Tabs>
      </div>

      {view === "board" ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-3 md:-mx-8 md:px-8">
          <div className="flex gap-3">
            {stages.map((s) => {
              const col = filtered.filter((d) => d.stageId === s.id);
              const sum = col.reduce((a, d) => a + d.value.amountMinor, 0);
              return (
                <div key={s.id} className="w-64 shrink-0 rounded-xl border bg-surface-2/50">
                  <div className="flex items-center justify-between border-b px-3 py-2">
                    <div className="min-w-0"><div className="truncate text-xs font-semibold">{s.label}{s.isWon && " · Won"}{s.isLost && " · Lost"}</div><div className="tabular text-[11px] text-muted-foreground">{col.length} · {z(sum)}{s.probability !== null && !s.isWon && !s.isLost && ` · ${s.probability}%`}</div></div>
                  </div>
                  <div className="grid min-h-24 gap-2 p-2">
                    {col.map((d) => (
                      <button key={d.id} onClick={() => backendAction("Open deal detail")} className="rounded-lg border bg-card p-2.5 text-left transition hover:border-brand/40">
                        <div className="text-[13px] font-medium leading-snug">{d.title}</div>
                        <div className="mt-1 text-[11px] text-muted-foreground">{clientName(d)}{!d.clientId && " · Lead"}</div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="tabular text-xs">{formatMoney(d.value, { compact: true })}</span>
                          <div className="flex items-center gap-1.5">
                            {d.nextFollowUp && d.nextFollowUp < NOW && <AlertCircle className="size-3.5 text-destructive" aria-label="Follow-up overdue" />}
                            <Avatar id={d.ownerId} />
                          </div>
                        </div>
                      </button>
                    ))}
                    {col.length === 0 && <div className="py-6 text-center text-[11px] text-muted-foreground">No deals</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <Panel>
          <DataTable rows={filtered} columns={[
            { key: "t", header: "Deal", cell: (d) => <div><div className="font-medium">{d.title}</div><div className="text-xs text-muted-foreground">{clientName(d)}</div></div> },
            { key: "s", header: "Stage", cell: (d) => <Pill tone={stageOf(d)?.isWon ? "success" : stageOf(d)?.isLost ? "danger" : "neutral"}>{stageOf(d)?.label}</Pill> },
            { key: "v", header: "Value", align: "right", cell: (d) => formatMoney(d.value) },
            { key: "p", header: "Prob.", align: "right", cell: (d) => `${d.probability ?? stageOf(d)?.probability ?? "—"}%` },
            { key: "f", header: "Follow-up", cell: (d) => d.nextFollowUp ? <span className={d.nextFollowUp < NOW ? "text-destructive" : ""}>{formatDate(d.nextFollowUp)}</span> : "—" },
            { key: "o", header: "Owner", cell: (d) => <Avatar id={d.ownerId} /> },
            { key: "u", header: "Updated", cell: (d) => <span className="text-xs text-muted-foreground">{relativeTime(d.updatedAt, NOW)}</span> },
          ]} />
        </Panel>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Panel title="Lead inbox" description="Leads convert into clients — one record, no disconnected copies">
          <ul className="divide-y">
            {leads.map((l) => (
              <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{l.name} · {l.company}</div>
                  <div className="text-xs text-muted-foreground">{l.source} · {relativeTime(l.createdAt, NOW)}</div>
                  {l.possibleDuplicateOf && <Pill tone="warning" className="mt-1">Possible duplicate of existing client</Pill>}
                </div>
                <div className="flex gap-1.5">
                  {l.possibleDuplicateOf ? <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Merge lead into client")}>Review merge</Button>
                    : <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Convert lead to client")}>Convert</Button>}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <ControlCentreNote items={["Pipeline stage configuration & probabilities", "Lead source catalogue", "Pipeline ownership reassignment", "Audit of stage transitions", "Bulk import / export with validation", "Record merge & recovery"]} />
      </div>
    </div>
  );
}
