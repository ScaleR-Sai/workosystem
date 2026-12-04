import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  Bar,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { useMe, roleLabel } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { controlCentre } from "@/lib/navigation";
import type { AccountStatus } from "@/contracts";

export const Route = createFileRoute("/team")({
  head: () =>
    pageHead("Team", "Directory, roles, workload, availability, onboarding and handover."),
  loader: ({ context }) => ensure(context.queryClient, "people", "tasks"),
  component: Team,
});
const statusTone: Record<AccountStatus, Tone> = {
  active: "success",
  invited: "info",
  offboarding: "danger",
  suspended: "warning",
  deactivated: "neutral",
};

function Team() {
  const people = useList("people").filter(
    (p) => p.accountStatus !== "deactivated" && p.primaryRole !== "client",
  );
  const tasks = useList("tasks");
  const { can } = useMe();
  return (
    <div>
      <PageHeader
        title="Team"
        description="Workload is the remaining estimated hours on open tasks against weekly capacity. Roles shown are provisional until the permission model is approved."
        actions={
          can("users.invite") &&
          controlCentre && (
            <Button size="sm" asChild>
              <a href={controlCentre.section("users")} target="_blank" rel="noreferrer">
                Invite <ExternalLink className="size-3.5" />
              </a>
            </Button>
          )
        }
      />
      {people.length === 0 && (
        <Panel>
          <EmptyState
            title="No team members visible"
            body="Team members appear here once they're invited from the Control Centre."
          />
        </Panel>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {people.map((p) => {
          const load = p.capacityHours > 0 ? (p.allocatedHours / p.capacityHours) * 100 : 0;
          const openTasks = tasks.filter((t) => t.assigneeId === p.id && t.state !== "done");
          return (
            <Panel key={p.id}>
              <div className="grid gap-3 p-4">
                <div className="flex items-center gap-3">
                  <Avatar id={p.id} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {p.title || "No title"} · {roleLabel(p.primaryRole)}
                    </div>
                  </div>
                  <Pill
                    tone={
                      p.accountStatus === "active" && p.availability === "away"
                        ? "warning"
                        : statusTone[p.accountStatus]
                    }
                    dot
                  >
                    {p.accountStatus === "active" ? p.availability : p.accountStatus}
                  </Pill>
                </div>
                <div className="text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="text-muted-foreground">Workload</span>
                    <span className={`tabular ${load > 100 ? "text-destructive" : ""}`}>
                      {Math.round(p.allocatedHours)}/{p.capacityHours}h
                    </span>
                  </div>
                  <Bar
                    value={load}
                    tone={load > 100 ? "danger" : load > 85 ? "warning" : "brand"}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {openTasks.length} open tasks ·{" "}
                    {p.timezone.split("/")[1]?.replace("_", " ") ?? p.timezone}
                  </span>
                  {p.accountStatus === "offboarding" && openTasks.length > 0 && (
                    <ActionDialog
                      fn="reassign_tasks"
                      title={`Hand over ${p.name}'s work`}
                      description={`Moves all ${openTasks.length} open tasks to another person.`}
                      permission="tasks.manage"
                      fixed={{ taskIds: openTasks.map((t) => t.id) }}
                      invalidates={["tasks", "people"]}
                      success="Work handed over"
                      fields={[
                        {
                          name: "assigneeId",
                          label: "Hand over to",
                          type: "ref",
                          resource: "people",
                          required: true,
                          filter: (r) => r["accountStatus"] === "active" && r["id"] !== p.id,
                        },
                      ]}
                      trigger={
                        <Button size="sm" variant="outline" className="h-7">
                          Plan handover
                        </Button>
                      }
                    />
                  )}
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Account status & role assignment",
            "Access revocation on departure",
            "Security events per user",
            "Onboarding checklists",
          ]}
        />
      </div>
    </div>
  );
}
