import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar, Bar, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/planning")({
  head: () => pageHead("Planning", "Strategic objectives, department plans, initiatives and review cycles."),
  loader: ({ context }) => ensure(context.queryClient, "objectives"),
  component: Planning,
});

function Planning() {
  const obj = useList("objectives");
  return (
    <div>
      <PageHeader title="Business planning" description="Company objectives cascade into department plans and initiatives." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create objective")}>New objective</Button>} />
      <div className="grid gap-4">{obj.map((o) => (
        <Panel key={o.id} className={o.level === "department" ? "ml-0 md:ml-8" : o.level === "initiative" ? "ml-0 md:ml-16" : ""} title={o.title} description={`${o.period} · next review ${formatDate(o.nextReview)}`} action={<div className="flex items-center gap-2"><Pill tone="brand">{o.level}</Pill><Avatar id={o.ownerId} /></div>}>
          <div className="grid gap-3 p-4 md:grid-cols-[200px_minmax(0,1fr)]">
            <div><div className="tabular text-2xl font-semibold">{o.progress}%</div><Bar value={o.progress} /></div>
            <ul className="grid gap-2 text-sm">{o.measures.map((m) => <li key={m.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>{m.label}</span><span className="tabular">{m.current}{m.unit} / {m.target}{m.unit}</span><div className="col-span-2"><Bar value={(m.current / m.target) * 100} tone="success" /></div></li>)}</ul>
          </div>
        </Panel>))}</div>
    </div>
  );
}
