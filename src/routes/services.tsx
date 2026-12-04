import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  BackendNotice,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog, type FieldSpec } from "@/components/workos/action-dialog";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, formatMoney } from "@/contracts";

export const Route = createFileRoute("/services")({
  head: () =>
    pageHead(
      "Services & plans",
      "Scale-R services, packages, subscriptions, entitlements and renewals.",
    ),
  loader: ({ context }) => ensure(context.queryClient, "packages", "subscriptions", "clients"),
  component: Services,
});
const pkgFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true },
  {
    name: "kind",
    label: "Kind",
    type: "select",
    required: true,
    options: [
      { value: "service", label: "Service" },
      { value: "package", label: "Package" },
      { value: "subscription", label: "Subscription" },
    ],
  },
  {
    name: "price",
    label: "Price",
    type: "money",
    hint: "Leave empty until the price is confirmed.",
  },
  {
    name: "interval",
    label: "Billing interval",
    type: "select",
    options: [
      { value: "once", label: "Once" },
      { value: "month", label: "Monthly" },
      { value: "year", label: "Yearly" },
    ],
  },
  { name: "entitlements", label: "Entitlements", type: "tags" },
  { name: "pricingVerified", label: "Price confirmed by Scale-R", type: "checkbox" },
];
const subFields: FieldSpec[] = [
  { name: "packageId", label: "Plan", type: "ref", resource: "packages", required: true },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: ["active", "trial", "past_due", "cancelling", "cancelled"].map((v) => ({
      value: v,
      label: v.replace("_", " "),
    })),
  },
  { name: "renews", label: "Renews", type: "date" },
  { name: "mrr", label: "Monthly recurring revenue", type: "money" },
];

function Services() {
  const pk = useList("packages"),
    subs = useList("subscriptions"),
    clients = useList("clients");
  return (
    <div>
      <PageHeader
        title="Services & plans"
        description="What Scale-R sells and who is subscribed."
        actions={
          <ActionDialog
            fn="upsert_package"
            title="New offering"
            permission="commercial.manage"
            invalidates={["packages"]}
            success="Offering created"
            initial={{ kind: "service" }}
            fields={pkgFields}
            trigger={<Button size="sm">New offering</Button>}
          />
        }
      />
      {pk.some((p) => !p.pricingVerified) && (
        <div className="mb-4">
          <BackendNotice>
            Some prices aren't confirmed yet. No billing provider is connected, so subscription
            status is entered manually.
          </BackendNotice>
        </div>
      )}
      {pk.length === 0 && (
        <Panel className="mb-6">
          <EmptyState title="No offerings" body="Add the services and packages Scale-R sells." />
        </Panel>
      )}
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {pk.map((p) => (
          <Panel
            key={p.id}
            title={p.name}
            action={
              <div className="flex items-center gap-1">
                <Pill tone="brand">{p.kind}</Pill>
                <ActionDialog
                  fn="upsert_package"
                  title={`Edit ${p.name}`}
                  permission="commercial.manage"
                  fixed={{ id: p.id, version: p.version }}
                  initial={{ ...p }}
                  invalidates={["packages"]}
                  success="Offering updated"
                  fields={[
                    ...pkgFields,
                    { name: "reason", label: "Reason for change", type: "text" },
                  ]}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      Edit
                    </Button>
                  }
                />
              </div>
            }
          >
            <div className="p-4">
              <div className="tabular text-lg font-semibold">
                {p.price ? formatMoney(p.price) : "Price not set"}
                <span className="text-xs font-normal text-muted-foreground">
                  {p.interval && p.interval !== "once" ? ` / ${p.interval}` : ""}
                </span>
                {p.price && !p.pricingVerified && (
                  <Pill tone="warning" className="ml-2">
                    unconfirmed
                  </Pill>
                )}
              </div>
              <ul className="mt-3 grid gap-1 text-xs text-muted-foreground">
                {p.entitlements.map((e) => (
                  <li key={e}>✓ {e}</li>
                ))}
              </ul>
              <div className="mt-3 text-xs">{p.activeClients} active clients</div>
            </div>
          </Panel>
        ))}
      </div>
      <Panel
        title="Client subscriptions"
        action={
          <ActionDialog
            fn="upsert_subscription"
            title="Add subscription"
            permission="commercial.manage"
            invalidates={["subscriptions", "packages"]}
            success="Subscription added"
            initial={{ status: "active" }}
            fields={[
              {
                name: "clientId",
                label: "Client",
                type: "ref",
                resource: "clients",
                required: true,
              },
              ...subFields,
            ]}
            trigger={
              <Button size="sm" variant="ghost" className="h-7" disabled={!pk.length}>
                Add
              </Button>
            }
          />
        }
      >
        <DataTable
          rows={subs}
          empty={
            <EmptyState title="No subscriptions" body="Record which clients are on which plan." />
          }
          columns={[
            {
              key: "c",
              header: "Client",
              cell: (s) => clients.find((c) => c.id === s.clientId)?.name,
            },
            {
              key: "p",
              header: "Plan",
              cell: (s) => pk.find((p) => p.id === s.packageId)?.name ?? "Retired plan",
            },
            {
              key: "s",
              header: "Status",
              cell: (s) => (
                <Pill
                  tone={
                    s.status === "past_due"
                      ? "danger"
                      : s.status === "active"
                        ? "success"
                        : "warning"
                  }
                >
                  {s.status.replace("_", " ")}
                </Pill>
              ),
            },
            { key: "r", header: "Renews", cell: (s) => (s.renews ? formatDate(s.renews) : "—") },
            { key: "m", header: "MRR", align: "right", cell: (s) => formatMoney(s.mrr) },
            {
              key: "a",
              header: "",
              cell: (s) => (
                <ActionDialog
                  fn="upsert_subscription"
                  title="Change subscription"
                  permission="commercial.manage"
                  fixed={{ id: s.id, clientId: s.clientId }}
                  initial={{ ...s }}
                  invalidates={["subscriptions", "packages"]}
                  success="Subscription updated"
                  fields={subFields}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      Change
                    </Button>
                  }
                />
              ),
            },
          ]}
        />
      </Panel>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Price book management",
            "Entitlement definitions",
            "Billing provider configuration",
          ]}
        />
      </div>
    </div>
  );
}
