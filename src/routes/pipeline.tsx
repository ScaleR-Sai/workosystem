import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { LayoutGrid, List, UserPlus, AlertCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Avatar,
  BackendNotice,
  ControlCentreNote,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Pill,
  usePersonName,
} from "@/components/workos/primitives";
import { ActionDialog, useRun, type FieldSpec } from "@/components/workos/action-dialog";
import { NewLeadDialog } from "@/components/workos/forms";
import { ImportLeadsDialog } from "@/components/workos/import-leads";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import {
  formatMoney,
  formatDate,
  relativeTime,
  pipelineTotals,
  type Deal,
  type Lead,
  type PipelineStage,
} from "@/contracts";

export const Route = createFileRoute("/pipeline")({
  validateSearch: z.object({ focus: z.string().uuid().optional() }),
  head: () =>
    pageHead("Pipeline", "Business pipeline with leads, deals, follow-ups and conversion."),
  loader: ({ context }) =>
    ensure(context.queryClient, "deals", "pipelineStages", "leads", "clients", "people"),
  component: Pipeline,
});

const CURRENCY = "ZAR";

function dealFields(stages: PipelineStage[]): FieldSpec[] {
  return [
    { name: "title", label: "Title", type: "text", required: true },
    {
      name: "stageId",
      label: "Stage",
      type: "select",
      required: true,
      options: stages.map((s) => ({ value: s.id, label: s.label })),
    },
    { name: "value", label: "Value", type: "money" },
    {
      name: "probability",
      label: "Probability override (%)",
      type: "number",
      min: 0,
      max: 100,
      step: 1,
      hint: "Leave empty to use the stage default.",
    },
    { name: "nextFollowUp", label: "Next follow-up", type: "datetime" },
    { name: "ownerId", label: "Owner", type: "ref", resource: "people" },
  ];
}

function DealDialog({
  deal,
  stages,
  trigger,
}: {
  deal: Deal;
  stages: PipelineStage[];
  trigger: React.ReactElement<{ onClick?: () => void }>;
}) {
  return (
    <ActionDialog
      fn="update_deal"
      title={deal.title}
      description="Moving a deal to another stage is recorded in its stage history."
      permission="pipeline.manage"
      invalidates={["deals", "pipelineTotals", "dealTransitions"]}
      success="Deal updated"
      fixed={{ id: deal.id, version: deal.version }}
      initial={{
        title: deal.title,
        stageId: deal.stageId,
        value: deal.value,
        probability: deal.probability,
        nextFollowUp: deal.nextFollowUp,
        ownerId: deal.ownerId,
      }}
      fields={dealFields(stages)}
      trigger={trigger}
    />
  );
}

function Pipeline() {
  const deals = useList("deals"),
    stages = useList("pipelineStages"),
    leads = useList("leads"),
    clients = useList("clients");
  const { focus } = Route.useSearch();
  const { can } = useMe();
  const personName = usePersonName();
  const { run, pending } = useRun();
  const NOW = now();
  const [view, setView] = useState<"board" | "list">("board");
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState<string>("all");
  const filtered = useMemo(
    () =>
      deals.filter(
        (d) =>
          d.title.toLowerCase().includes(q.toLowerCase()) &&
          (owner === "all" || d.ownerId === owner),
      ),
    [deals, q, owner],
  );
  const totals = pipelineTotals(filtered, stages, CURRENCY);
  const otherCurrency = filtered.filter((d) => d.value.currency !== CURRENCY).length;
  const zar = (n: number) => formatMoney({ amountMinor: n, currency: CURRENCY }, { compact: true });
  const overdue = filtered.filter(
    (d) => d.nextFollowUp && d.nextFollowUp < NOW && !stageOf(d)?.isWon && !stageOf(d)?.isLost,
  );
  const owners = [...new Set(deals.map((d) => d.ownerId))];
  function stageOf(d: Deal) {
    return stages.find((s) => s.id === d.stageId);
  }
  const clientName = (d: Deal) =>
    d.clientId
      ? clients.find((c) => c.id === d.clientId)?.name
      : leads.find((l) => l.id === d.leadId)?.company;
  const openLeads = leads.filter((l) => l.status === "new" || l.status === "qualifying");
  const unverified = stages.some((s) => !s.verified);

  return (
    <div>
      <PageHeader
        title="Pipeline"
        description={`Leads, opportunities and outcomes across ${stages.length} stages.`}
        actions={
          <>
            <ImportLeadsDialog
              trigger={
                <Button variant="outline" size="sm" disabled={!can("pipeline.manage")}>
                  Import
                </Button>
              }
            />
            <ActionDialog
              fn="create_deal"
              title="New deal"
              permission="pipeline.manage"
              invalidates={["deals", "pipelineTotals"]}
              success="Deal created"
              initial={{ stageId: stages[0]?.id }}
              fields={[
                ...dealFields(stages),
                { name: "clientId", label: "Client", type: "ref", resource: "clients" },
                { name: "source", label: "Source", type: "text" },
              ]}
              trigger={
                <Button variant="outline" size="sm" disabled={!stages.length}>
                  <Plus className="size-4" />
                  New deal
                </Button>
              }
            />
            <NewLeadDialog
              trigger={
                <Button size="sm">
                  <UserPlus className="size-4" />
                  New lead
                </Button>
              }
            />
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Open pipeline"
          value={zar(totals.openMinor)}
          hint={`${filtered.filter((d) => !stageOf(d)?.isWon && !stageOf(d)?.isLost).length} open deals`}
        />
        <Metric
          label="Expected (weighted)"
          value={zar(totals.weightedMinor)}
          hint="Deal probability, else stage default"
        />
        <Metric label="Won" value={zar(totals.wonMinor)} tone="success" />
        <Metric
          label="Overdue follow-ups"
          value={overdue.length}
          tone={overdue.length ? "danger" : undefined}
          hint="Past their follow-up date"
        />
      </div>
      {otherCurrency > 0 && (
        <div className="mb-4">
          <BackendNotice>
            {otherCurrency} deal{otherCurrency === 1 ? " is" : "s are"} in another currency and{" "}
            {otherCurrency === 1 ? "is" : "are"} not included in the {CURRENCY} totals above (no
            exchange rates are configured).
          </BackendNotice>
        </div>
      )}
      {stages.length === 0 && (
        <div className="mb-4">
          <BackendNotice>
            No pipeline stages are configured yet. An administrator sets them up in the Control
            Centre (Pipeline).
          </BackendNotice>
        </div>
      )}
      {unverified && (
        <div className="mb-4">
          <BackendNotice>
            Some stage names are still provisional. The verified stage names from the previous
            system need to be confirmed; stages are configuration, so they change without code
            edits.
          </BackendNotice>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          placeholder="Filter deals…"
          aria-label="Filter deals"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-8 w-56"
        />
        <select
          aria-label="Owner"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
          className="h-8 rounded-md border bg-surface px-2 text-sm"
        >
          <option value="all">All owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {personName(o)}
            </option>
          ))}
        </select>
        <Tabs
          value={view}
          onValueChange={(v) => setView(v as "board" | "list")}
          className="ml-auto"
        >
          <TabsList>
            <TabsTrigger value="board">
              <LayoutGrid className="size-3.5" />
              Board
            </TabsTrigger>
            <TabsTrigger value="list">
              <List className="size-3.5" />
              List
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === "board" ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-3 md:-mx-8 md:px-8">
          <div className="flex gap-3">
            {stages.map((s) => {
              const col = filtered.filter((d) => d.stageId === s.id);
              const sum = col
                .filter((d) => d.value.currency === CURRENCY)
                .reduce((a, d) => a + d.value.amountMinor, 0);
              return (
                <div key={s.id} className="w-64 shrink-0 rounded-xl border bg-surface-2/50">
                  <div className="flex items-center justify-between border-b px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">
                        {s.label}
                        {s.isWon && " · Won"}
                        {s.isLost && " · Lost"}
                      </div>
                      <div className="tabular text-[11px] text-muted-foreground">
                        {col.length} · {zar(sum)}
                        {s.probability !== null && !s.isWon && !s.isLost && ` · ${s.probability}%`}
                      </div>
                    </div>
                  </div>
                  <div className="grid min-h-24 gap-2 p-2">
                    {col.map((d) => (
                      <DealDialog
                        key={d.id}
                        deal={d}
                        stages={stages}
                        trigger={
                          <button
                            className={`rounded-lg border bg-card p-2.5 text-left transition hover:border-brand/40 ${focus === d.id ? "border-brand ring-1 ring-brand" : ""}`}
                          >
                            <div className="text-[13px] font-medium leading-snug">{d.title}</div>
                            <div className="mt-1 text-[11px] text-muted-foreground">
                              {clientName(d) ?? "No client"}
                              {!d.clientId && " · Lead"}
                            </div>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="tabular text-xs">
                                {formatMoney(d.value, { compact: true })}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {d.nextFollowUp && d.nextFollowUp < NOW && (
                                  <AlertCircle
                                    className="size-3.5 text-destructive"
                                    aria-label="Follow-up overdue"
                                  />
                                )}
                                <Avatar id={d.ownerId} />
                              </div>
                            </div>
                          </button>
                        }
                      />
                    ))}
                    {col.length === 0 && (
                      <div className="py-6 text-center text-[11px] text-muted-foreground">
                        No deals
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <Panel>
          <DataTable
            rows={filtered}
            empty={
              <EmptyState
                title="No deals"
                body="Create a deal or convert a lead to start the pipeline."
              />
            }
            columns={[
              {
                key: "t",
                header: "Deal",
                cell: (d) => (
                  <DealDialog
                    deal={d}
                    stages={stages}
                    trigger={
                      <button className="text-left">
                        <div className="font-medium hover:underline">{d.title}</div>
                        <div className="text-xs text-muted-foreground">{clientName(d)}</div>
                      </button>
                    }
                  />
                ),
              },
              {
                key: "s",
                header: "Stage",
                cell: (d) => (
                  <Pill
                    tone={stageOf(d)?.isWon ? "success" : stageOf(d)?.isLost ? "danger" : "neutral"}
                  >
                    {stageOf(d)?.label ?? "Unknown stage"}
                  </Pill>
                ),
              },
              { key: "v", header: "Value", align: "right", cell: (d) => formatMoney(d.value) },
              {
                key: "p",
                header: "Prob.",
                align: "right",
                cell: (d) => {
                  const p = d.probability ?? stageOf(d)?.probability;
                  return p == null ? "—" : `${p}%`;
                },
              },
              {
                key: "f",
                header: "Follow-up",
                cell: (d) =>
                  d.nextFollowUp ? (
                    <span className={d.nextFollowUp < NOW ? "text-destructive" : ""}>
                      {formatDate(d.nextFollowUp)}
                    </span>
                  ) : (
                    "—"
                  ),
              },
              { key: "o", header: "Owner", cell: (d) => <Avatar id={d.ownerId} /> },
              {
                key: "u",
                header: "Updated",
                cell: (d) => (
                  <span className="text-xs text-muted-foreground">
                    {relativeTime(d.updatedAt, NOW)}
                  </span>
                ),
              },
            ]}
          />
        </Panel>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Panel
          title="Lead inbox"
          description="Leads convert into clients — one record, no disconnected copies"
        >
          {openLeads.length === 0 && (
            <EmptyState
              title="No open leads"
              body="New leads from forms, imports or the team appear here."
            />
          )}
          <ul className="divide-y">
            {openLeads.map((l) => (
              <li
                key={l.id}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 ${focus === l.id ? "bg-brand-soft" : ""}`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {l.name}
                    {l.company && ` · ${l.company}`}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {l.source || "No source"} · {relativeTime(l.createdAt, NOW)} ·{" "}
                    {personName(l.ownerId)}
                  </div>
                  {l.possibleDuplicateOf && (
                    <Pill tone="warning" className="mt-1">
                      Possible duplicate of{" "}
                      {clients.find((c) => c.id === l.possibleDuplicateOf)?.name ??
                        "an existing client"}
                    </Pill>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7"
                    disabled={!can("pipeline.manage") || pending === l.id}
                    onClick={() =>
                      void run("update_lead", { id: l.id, status: "disqualified" }, ["leads"], {
                        success: "Lead disqualified",
                        tag: l.id,
                      })
                    }
                  >
                    Disqualify
                  </Button>
                  <ConvertLead lead={l} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <ControlCentreNote
          items={[
            "Pipeline stage configuration & probabilities",
            "Lead source catalogue",
            "Pipeline ownership reassignment",
            "Audit of stage transitions",
            "Record merge & recovery",
          ]}
        />
      </div>
    </div>
  );
}

function ConvertLead({ lead }: { lead: Lead }) {
  if (lead.possibleDuplicateOf) {
    return (
      <ActionDialog
        fn="convert_lead"
        title="Merge lead into existing client"
        permission="clients.manage"
        invalidates={["leads", "clients", "deals"]}
        success="Lead linked to the existing client"
        description="The lead is attached to the existing client instead of creating a duplicate. Its deals move with it."
        fixed={{ leadId: lead.id, existingClientId: lead.possibleDuplicateOf }}
        fields={[]}
        submitLabel="Merge"
        trigger={
          <Button size="sm" variant="outline" className="h-7">
            Review merge
          </Button>
        }
      />
    );
  }
  return (
    <ActionDialog
      fn="convert_lead"
      title="Convert lead to client"
      permission="clients.manage"
      invalidates={["leads", "clients", "deals"]}
      success="Lead converted"
      fixed={{ leadId: lead.id }}
      initial={{ clientName: lead.company || lead.name }}
      fields={[
        { name: "clientName", label: "Client name", type: "text", required: true },
        { name: "industry", label: "Industry", type: "text" },
        {
          name: "existingClientId",
          label: "…or attach to an existing client",
          type: "ref",
          resource: "clients",
        },
      ]}
      transform={(p) =>
        p["existingClientId"] ? { leadId: p["leadId"], existingClientId: p["existingClientId"] } : p
      }
      submitLabel="Convert"
      trigger={
        <Button size="sm" variant="outline" className="h-7">
          Convert
        </Button>
      }
    />
  );
}
