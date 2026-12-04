import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, BackendNotice, Bar, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, formatMoney } from "@/lib/format";
import type { ContentItem } from "@/lib/domain/types";

export const Route = createFileRoute("/marketing")({
  head: () => pageHead("Marketing", "Campaigns, content planning, approvals and publishing schedule."),
  loader: ({ context }) => ensure(context.queryClient, "campaigns", "content"),
  component: Marketing,
});
const cols: ContentItem["status"][] = ["idea", "drafting", "in_review", "approved", "scheduled", "published"];

function Marketing() {
  const camps = useList("campaigns"), content = useList("content");
  return (
    <div>
      <PageHeader title="Marketing & content" description="Plan, approve and schedule. Performance numbers are manual until channels are connected." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create campaign")}>New campaign</Button>} />
      <div className="mb-4"><BackendNotice>No social or ad platforms are connected. Nothing here publishes automatically.</BackendNotice></div>
      <div className="mb-6 grid gap-4 md:grid-cols-2">{camps.map((c) => (
        <Panel key={c.id} title={c.name} description={`${c.channel} · ${formatDate(c.start)} – ${formatDate(c.end)}`} action={<Pill tone={c.status === "live" ? "success" : "warning"}>{c.status.replace("_", " ")}</Pill>}>
          <div className="grid gap-2 p-4 text-xs"><div className="flex justify-between"><span className="text-muted-foreground">Budget used</span><span className="tabular">{formatMoney(c.spent)} / {formatMoney(c.budget)}</span></div><Bar value={(c.spent.amountMinor / c.budget.amountMinor) * 100} />
            <div className="text-muted-foreground">Performance: {c.performanceSource === "manual" ? "manually entered" : "no data source"}</div></div>
        </Panel>))}</div>
      <div className="-mx-4 overflow-x-auto px-4 md:-mx-8 md:px-8"><div className="flex gap-3">{cols.map((s) => (
        <div key={s} className="w-56 shrink-0 rounded-xl border bg-surface-2/50">
          <div className="border-b px-3 py-2 text-xs font-semibold capitalize">{s.replace("_", " ")}</div>
          <div className="grid min-h-20 gap-2 p-2">{content.filter((c) => c.status === s).map((c) => (
            <div key={c.id} className="rounded-lg border bg-card p-2.5"><div className="text-[13px] font-medium">{c.title}</div><div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground"><span>{c.type}{c.publishOn && ` · ${formatDate(c.publishOn)}`}</span><Avatar id={c.ownerId} /></div></div>))}</div>
        </div>))}</div></div>
    </div>
  );
}
