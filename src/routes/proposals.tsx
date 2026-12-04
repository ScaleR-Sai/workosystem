import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now, today } from "@/lib/services/api";
import { formatDate, formatMoney, relativeTime, type Proposal } from "@/contracts";

export const Route = createFileRoute("/proposals")({
  head: () => pageHead("Proposals", "Proposals, versions, approvals and conversion into projects."),
  loader: ({ context }) => ensure(context.queryClient, "proposals", "clients", "people"),
  component: Proposals,
});
const tone: Record<Proposal["status"], Tone> = {
  draft: "neutral",
  internal_review: "warning",
  sent: "info",
  approved: "success",
  declined: "danger",
  converted: "brand",
};
const STATUS = ["draft", "internal_review", "sent", "approved", "declined"].map((v) => ({
  value: v,
  label: v.replace("_", " "),
}));

function Proposals() {
  const rows = useList("proposals"),
    clients = useList("clients");
  const { timeZone } = useMe();
  const NOW = now(),
    TODAY = today(timeZone);
  const stagesFlow: Proposal["status"][] = [
    "draft",
    "internal_review",
    "sent",
    "approved",
    "converted",
  ];
  return (
    <div>
      <PageHeader
        title="Proposals & solution design"
        description="Every version is kept. Approved proposals convert into projects without retyping scope."
        actions={
          <ActionDialog
            fn="create_proposal"
            title="New proposal"
            permission="proposals.manage"
            invalidates={["proposals"]}
            success="Proposal created"
            fields={[
              { name: "title", label: "Title", type: "text", required: true },
              {
                name: "clientId",
                label: "Client",
                type: "ref",
                resource: "clients",
                required: true,
              },
              { name: "value", label: "Value", type: "money" },
              { name: "expires", label: "Valid until", type: "date" },
            ]}
            trigger={<Button size="sm">New proposal</Button>}
          />
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stagesFlow.map((s) => (
          <div key={s} className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[11px] capitalize text-muted-foreground">
              {s.replace("_", " ")}
            </div>
            <div className="tabular text-lg font-semibold">
              {rows.filter((r) => r.status === s).length}
            </div>
          </div>
        ))}
      </div>
      <Panel>
        <DataTable
          rows={rows}
          empty={
            <EmptyState
              title="No proposals"
              body="Create one for a client; approved proposals convert into projects."
            />
          }
          columns={[
            {
              key: "t",
              header: "Proposal",
              cell: (p) => (
                <div>
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {clients.find((c) => c.id === p.clientId)?.name} · v{p.version}
                  </div>
                </div>
              ),
            },
            {
              key: "s",
              header: "Status",
              cell: (p) => <Pill tone={tone[p.status]}>{p.status.replace("_", " ")}</Pill>,
            },
            { key: "v", header: "Value", align: "right", cell: (p) => formatMoney(p.value) },
            {
              key: "e",
              header: "Expires",
              cell: (p) =>
                p.expires ? (
                  <span
                    className={
                      p.expires < TODAY && p.status !== "converted" ? "text-destructive" : ""
                    }
                  >
                    {formatDate(p.expires)}
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              key: "u",
              header: "Updated",
              cell: (p) => (
                <span className="text-xs text-muted-foreground">
                  {relativeTime(p.updatedAt, NOW)}
                </span>
              ),
            },
            { key: "o", header: "Owner", cell: (p) => <Avatar id={p.ownerId} /> },
            {
              key: "a",
              header: "",
              cell: (p) =>
                p.status === "converted" ? null : p.status === "approved" ? (
                  <ActionDialog
                    fn="convert_proposal_to_project"
                    title={`Convert “${p.title}” to a project`}
                    permission="projects.manage"
                    fixed={{ id: p.id }}
                    invalidates={["proposals", "projects"]}
                    success="Project created from proposal"
                    initial={{ start: TODAY }}
                    fields={[
                      { name: "start", label: "Start", type: "date", required: true },
                      { name: "due", label: "Due", type: "date", required: true },
                      { name: "ownerId", label: "Project owner", type: "ref", resource: "people" },
                    ]}
                    trigger={
                      <Button size="sm" className="h-7">
                        Convert
                      </Button>
                    }
                  />
                ) : (
                  <ActionDialog
                    fn="update_proposal"
                    title={p.title}
                    description="Changing the title or value creates a new version; earlier versions are kept."
                    permission="proposals.manage"
                    fixed={{ id: p.id }}
                    initial={{ ...p }}
                    invalidates={["proposals"]}
                    success="Proposal updated"
                    fields={[
                      { name: "title", label: "Title", type: "text", required: true },
                      {
                        name: "status",
                        label: "Status",
                        type: "select",
                        required: true,
                        options: STATUS,
                      },
                      { name: "value", label: "Value", type: "money" },
                      { name: "expires", label: "Valid until", type: "date" },
                    ]}
                    trigger={
                      <Button size="sm" variant="ghost" className="h-7">
                        Open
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
          items={["Proposal templates & clauses", "Approval rules by value", "Version audit"]}
        />
      </div>
    </div>
  );
}
