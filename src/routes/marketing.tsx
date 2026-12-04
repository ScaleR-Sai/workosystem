import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  BackendNotice,
  Bar,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog, type FieldSpec } from "@/components/workos/action-dialog";
import { ensure, pageHead, useList } from "@/lib/page";
import {
  formatDate,
  formatMoney,
  budgetUsedPct,
  type Campaign,
  type ContentItem,
} from "@/contracts";

export const Route = createFileRoute("/marketing")({
  head: () =>
    pageHead("Marketing", "Campaigns, content planning, approvals and publishing schedule."),
  loader: ({ context }) => ensure(context.queryClient, "campaigns", "content", "people"),
  component: Marketing,
});
const cols: ContentItem["status"][] = [
  "idea",
  "drafting",
  "in_review",
  "approved",
  "scheduled",
  "published",
];
const campaignFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "channel", label: "Channel", type: "text" },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: ["planning", "in_approval", "scheduled", "live", "completed"].map((v) => ({
      value: v,
      label: v.replace("_", " "),
    })),
  },
  { name: "start", label: "Start", type: "date", required: true },
  { name: "end", label: "End", type: "date", required: true },
  { name: "budget", label: "Budget", type: "money" },
];
const contentFields: FieldSpec[] = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "type", label: "Type", type: "text", placeholder: "Post, article, video…" },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: cols.map((v) => ({ value: v, label: v.replace("_", " ") })),
  },
  { name: "publishOn", label: "Publish on", type: "date" },
  { name: "campaignId", label: "Campaign", type: "ref", resource: "campaigns" },
];

function CampaignCard({ c }: { c: Campaign }) {
  const used = c.spent.currency === c.budget.currency ? budgetUsedPct(c.spent, c.budget) : 0;
  return (
    <Panel
      title={c.name}
      description={`${c.channel || "No channel"} · ${formatDate(c.start)} – ${formatDate(c.end)}`}
      action={
        <Pill
          tone={c.status === "live" ? "success" : c.status === "completed" ? "neutral" : "warning"}
        >
          {c.status.replace("_", " ")}
        </Pill>
      }
    >
      <div className="grid gap-2 p-4 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Budget used</span>
          <span className="tabular">
            {formatMoney(c.spent)} / {formatMoney(c.budget)}
          </span>
        </div>
        <Bar value={used} tone={used >= 100 ? "danger" : "brand"} />
        <div className="flex items-center justify-between text-muted-foreground">
          <span>
            Performance:{" "}
            {c.performanceSource === "manual" ? "manually entered" : "no data source connected"}
          </span>
          <ActionDialog
            fn="upsert_campaign"
            title={`Edit ${c.name}`}
            permission="marketing.manage"
            fixed={{ id: c.id }}
            initial={{ ...c }}
            invalidates={["campaigns"]}
            success="Campaign updated"
            fields={[
              ...campaignFields,
              { name: "spent", label: "Spent to date (manual)", type: "money" },
            ]}
            trigger={
              <Button size="sm" variant="ghost" className="h-7">
                Edit
              </Button>
            }
          />
        </div>
      </div>
    </Panel>
  );
}

function Marketing() {
  const camps = useList("campaigns"),
    content = useList("content");
  return (
    <div>
      <PageHeader
        title="Marketing & content"
        description="Plan, approve and schedule. Performance numbers are manual until channels are connected."
        actions={
          <>
            <ActionDialog
              fn="upsert_content"
              title="New content item"
              permission="marketing.manage"
              invalidates={["content"]}
              success="Content added"
              initial={{ status: "idea" }}
              fields={contentFields}
              trigger={
                <Button size="sm" variant="outline">
                  <Plus className="size-4" />
                  Content
                </Button>
              }
            />
            <ActionDialog
              fn="upsert_campaign"
              title="New campaign"
              permission="marketing.manage"
              invalidates={["campaigns"]}
              success="Campaign created"
              initial={{ status: "planning" }}
              fields={campaignFields}
              trigger={<Button size="sm">New campaign</Button>}
            />
          </>
        }
      />
      <div className="mb-4">
        <BackendNotice>
          No social or ad platforms are connected. Nothing here publishes automatically.
        </BackendNotice>
      </div>
      {camps.length === 0 && (
        <Panel className="mb-6">
          <EmptyState
            title="No campaigns"
            body="Create a campaign to plan budget, dates and content."
          />
        </Panel>
      )}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        {camps.map((c) => (
          <CampaignCard key={c.id} c={c} />
        ))}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 md:-mx-8 md:px-8">
        <div className="flex gap-3">
          {cols.map((s) => (
            <div key={s} className="w-56 shrink-0 rounded-xl border bg-surface-2/50">
              <div className="border-b px-3 py-2 text-xs font-semibold capitalize">
                {s.replace("_", " ")}
              </div>
              <div className="grid min-h-20 gap-2 p-2">
                {content
                  .filter((c) => c.status === s)
                  .map((c) => (
                    <ActionDialog
                      key={c.id}
                      fn="upsert_content"
                      title={`Edit ${c.title}`}
                      permission="marketing.manage"
                      fixed={{ id: c.id }}
                      initial={{ ...c }}
                      invalidates={["content"]}
                      success="Content updated"
                      fields={contentFields}
                      trigger={
                        <button className="rounded-lg border bg-card p-2.5 text-left hover:border-brand/40">
                          <div className="text-[13px] font-medium">{c.title}</div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>
                              {c.type}
                              {c.publishOn && ` · ${formatDate(c.publishOn)}`}
                            </span>
                            <Avatar id={c.ownerId} />
                          </div>
                        </button>
                      }
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
