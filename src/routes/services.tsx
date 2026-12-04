import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BackendNotice, ControlCentreNote, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/services")({
  head: () => pageHead("Services & plans", "Scale-R services, packages, subscriptions, entitlements and renewals."),
  loader: ({ context }) => ensure(context.queryClient, "packages", "subscriptions", "clients"),
  component: Services,
});

function Services() {
  const pk = useList("packages"), subs = useList("subscriptions"), clients = useList("clients");
  return (
    <div>
      <PageHeader title="Services & plans" description="What Scale-R sells and who is subscribed." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Create package")}>New offering</Button>} />
      <div className="mb-4"><BackendNotice>Prices are intentionally blank until Scale-R confirms them. No billing provider is connected, so billing status is entered manually.</BackendNotice></div>
      <div className="mb-6 grid gap-4 md:grid-cols-3">{pk.map((p) => (
        <Panel key={p.id} title={p.name} action={<Pill tone="brand">{p.kind}</Pill>}>
          <div className="p-4"><div className="tabular text-lg font-semibold">{p.price ? formatMoney(p.price) : "Price not set"}<span className="text-xs font-normal text-muted-foreground">{p.interval && p.interval !== "once" ? ` / ${p.interval}` : ""}</span></div>
            <ul className="mt-3 grid gap-1 text-xs text-muted-foreground">{p.entitlements.map((e) => <li key={e}>✓ {e}</li>)}</ul>
            <div className="mt-3 text-xs">{p.activeClients} active clients</div></div>
        </Panel>))}</div>
      <Panel title="Client subscriptions">
        <DataTable rows={subs} columns={[
          { key: "c", header: "Client", cell: (s) => clients.find((c) => c.id === s.clientId)?.name },
          { key: "p", header: "Plan", cell: (s) => pk.find((p) => p.id === s.packageId)?.name },
          { key: "s", header: "Status", cell: (s) => <Pill tone={s.status === "past_due" ? "danger" : s.status === "active" ? "success" : "warning"}>{s.status.replace("_", " ")}</Pill> },
          { key: "r", header: "Renews", cell: (s) => formatDate(s.renews) },
          { key: "m", header: "MRR", align: "right", cell: (s) => formatMoney(s.mrr) },
          { key: "a", header: "", cell: () => <Button size="sm" variant="ghost" className="h-7" onClick={() => backendAction("Change plan")}>Change</Button> },
        ]} />
      </Panel>
      <div className="mt-6"><ControlCentreNote items={["Price book management", "Entitlement definitions", "Billing provider configuration"]} /></div>
    </div>
  );
}
