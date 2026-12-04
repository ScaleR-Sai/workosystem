import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Avatar,
  BackendNotice,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog, type FieldSpec } from "@/components/workos/action-dialog";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { relativeTime, type SystemRecord } from "@/contracts";

export const Route = createFileRoute("/operations")({
  head: () => pageHead("Systems & QA", "System inventory, incidents, deployments and QA sessions."),
  loader: ({ context }) =>
    ensure(
      context.queryClient,
      "systems",
      "incidents",
      "deployments",
      "qaSessions",
      "projects",
      "people",
    ),
  component: Ops,
});

const SYS_STATUS = ["operational", "degraded", "outage", "unknown"].map((v) => ({
  value: v,
  label: v,
}));
const sysFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true },
  {
    name: "environment",
    label: "Environment",
    type: "select",
    required: true,
    options: ["production", "staging", "internal"].map((v) => ({ value: v, label: v })),
  },
  {
    name: "scope",
    label: "Scope",
    type: "select",
    required: true,
    options: [
      { value: "client", label: "Client system" },
      { value: "platform", label: "Scale-R platform" },
    ],
  },
  { name: "clientId", label: "Client", type: "ref", resource: "clients" },
  { name: "status", label: "Status", type: "select", required: true, options: SYS_STATUS },
];
const statusTone = (s: SystemRecord["status"]) =>
  s === "operational"
    ? "success"
    : s === "degraded"
      ? "warning"
      : s === "outage"
        ? "danger"
        : "neutral";

function Ops() {
  const sys = useList("systems"),
    inc = useList("incidents"),
    dep = useList("deployments"),
    qa = useList("qaSessions"),
    projects = useList("projects");
  const { can } = useMe();
  const NOW = now();
  const sn = (id: string) => sys.find((s) => s.id === id)?.name ?? "Unknown system";
  const manage = can("operations.manage");
  return (
    <div>
      <PageHeader
        title="Systems, incidents & QA"
        description="Every status shows where it came from: typed in by a person, or reported by monitoring."
        actions={
          <>
            <ActionDialog
              fn="upsert_system"
              title="Register system"
              permission="operations.manage"
              invalidates={["systems"]}
              success="System registered"
              initial={{ environment: "production", scope: "client", status: "unknown" }}
              fields={sysFields}
              trigger={
                <Button size="sm" variant="outline">
                  <Plus className="size-4" />
                  System
                </Button>
              }
            />
            <ActionDialog
              fn="declare_incident"
              title="Declare incident"
              permission="operations.manage"
              invalidates={["incidents", "systems"]}
              success="Incident declared"
              initial={{ severity: "sev3" }}
              fields={[
                { name: "title", label: "What's happening", type: "text", required: true },
                {
                  name: "systemId",
                  label: "System",
                  type: "ref",
                  resource: "systems",
                  required: true,
                },
                {
                  name: "severity",
                  label: "Severity",
                  type: "select",
                  required: true,
                  options: [
                    { value: "sev1", label: "SEV1 — outage" },
                    { value: "sev2", label: "SEV2 — major" },
                    { value: "sev3", label: "SEV3 — minor" },
                    { value: "sev4", label: "SEV4 — low" },
                  ],
                },
                { name: "assigneeId", label: "Incident lead", type: "ref", resource: "people" },
              ]}
              trigger={
                <Button size="sm" variant="destructive" disabled={!sys.length}>
                  Declare incident
                </Button>
              }
            />
          </>
        }
      />
      {!sys.some((s) => s.statusSource === "monitoring") && (
        <div className="mb-4">
          <BackendNotice>
            No monitoring provider is connected, so every status below is entered by hand.
            Last-checked shows when someone confirmed it.
          </BackendNotice>
        </div>
      )}
      {sys.length === 0 && (
        <Panel className="mb-5">
          <EmptyState
            title="No systems registered"
            body="Register the client and platform systems you look after to track incidents and deployments."
          />
        </Panel>
      )}
      <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {sys.map((s) => (
          <div key={s.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium">{s.name}</span>
              <Pill tone={statusTone(s.status)} dot>
                {s.status}
              </Pill>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {s.environment} · {s.statusSource === "manual" ? "Manual" : "Monitoring"} ·{" "}
              {s.lastChecked ? `checked ${relativeTime(s.lastChecked, NOW)}` : "never checked"}
            </div>
            {manage && s.statusSource === "manual" && (
              <ActionDialog
                fn="upsert_system"
                title={`Update ${s.name}`}
                invalidates={["systems"]}
                success="Status recorded"
                fixed={{ id: s.id }}
                initial={{ status: s.status }}
                fields={[
                  {
                    name: "status",
                    label: "Status",
                    type: "select",
                    required: true,
                    options: SYS_STATUS,
                  },
                ]}
                trigger={
                  <button className="mt-2 text-[11px] text-brand hover:underline">
                    Confirm status
                  </button>
                }
              />
            )}
          </div>
        ))}
      </div>
      <Tabs defaultValue="incidents">
        <TabsList>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
          <TabsTrigger value="deployments">Deployments</TabsTrigger>
          <TabsTrigger value="qa">QA sessions</TabsTrigger>
        </TabsList>
        <TabsContent value="incidents">
          <Panel>
            <DataTable
              rows={inc}
              empty={
                <EmptyState
                  title="No incidents"
                  body="Declared incidents and their resolution appear here."
                />
              }
              columns={[
                {
                  key: "t",
                  header: "Incident",
                  cell: (i) => (
                    <div>
                      <div className="font-medium">{i.title}</div>
                      <div className="text-xs text-muted-foreground">{sn(i.systemId)}</div>
                    </div>
                  ),
                },
                {
                  key: "s",
                  header: "Severity",
                  cell: (i) => (
                    <Pill
                      tone={i.severity === "sev1" || i.severity === "sev2" ? "danger" : "warning"}
                    >
                      {i.severity.toUpperCase()}
                    </Pill>
                  ),
                },
                {
                  key: "st",
                  header: "Status",
                  cell: (i) => (
                    <Pill tone={i.status === "resolved" ? "success" : "warning"}>{i.status}</Pill>
                  ),
                },
                { key: "o", header: "Opened", cell: (i) => relativeTime(i.openedAt, NOW) },
                { key: "a", header: "Lead", cell: (i) => <Avatar id={i.assigneeId} /> },
                {
                  key: "x",
                  header: "",
                  cell: (i) =>
                    manage &&
                    i.status !== "resolved" && (
                      <ActionDialog
                        fn="update_incident"
                        title={`Update: ${i.title}`}
                        fixed={{ id: i.id }}
                        initial={{ status: i.status, assigneeId: i.assigneeId }}
                        invalidates={["incidents", "systems"]}
                        success="Incident updated"
                        fields={[
                          {
                            name: "status",
                            label: "Status",
                            type: "select",
                            required: true,
                            options: ["open", "investigating", "mitigated", "resolved"].map(
                              (v) => ({ value: v, label: v }),
                            ),
                          },
                          { name: "assigneeId", label: "Lead", type: "ref", resource: "people" },
                        ]}
                        trigger={
                          <Button size="sm" variant="ghost" className="h-7">
                            Update
                          </Button>
                        }
                      />
                    ),
                },
              ]}
            />
          </Panel>
        </TabsContent>
        <TabsContent value="deployments">
          <Panel
            action={
              manage && (
                <ActionDialog
                  fn="record_deployment"
                  title="Record deployment"
                  invalidates={["deployments"]}
                  success="Deployment recorded"
                  initial={{ result: "succeeded" }}
                  fields={[
                    {
                      name: "systemId",
                      label: "System",
                      type: "ref",
                      resource: "systems",
                      required: true,
                    },
                    { name: "version", label: "Version", type: "text", required: true },
                    {
                      name: "result",
                      label: "Result",
                      type: "select",
                      required: true,
                      options: [
                        { value: "succeeded", label: "Succeeded" },
                        { value: "failed", label: "Failed" },
                        { value: "rolled_back", label: "Rolled back" },
                      ],
                    },
                    { name: "notes", label: "Notes", type: "textarea" },
                  ]}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      <Plus className="size-3.5" />
                      Record
                    </Button>
                  }
                />
              )
            }
            title="Deployments"
          >
            <DataTable
              rows={dep}
              empty={
                <EmptyState
                  title="No deployments recorded"
                  body="Record releases to keep a deployment history per system."
                />
              }
              columns={[
                { key: "s", header: "System", cell: (d) => sn(d.systemId) },
                {
                  key: "v",
                  header: "Version",
                  cell: (d) => <span className="tabular">{d.version}</span>,
                },
                {
                  key: "r",
                  header: "Result",
                  cell: (d) => (
                    <Pill tone={d.result === "succeeded" ? "success" : "danger"}>
                      {d.result.replace("_", " ")}
                    </Pill>
                  ),
                },
                { key: "n", header: "Notes", cell: (d) => d.notes },
                { key: "b", header: "By", cell: (d) => <Avatar id={d.by} /> },
                { key: "a", header: "When", cell: (d) => relativeTime(d.at, NOW) },
              ]}
            />
          </Panel>
        </TabsContent>
        <TabsContent value="qa">
          <Panel
            title="QA sessions"
            action={
              manage && (
                <ActionDialog
                  fn="record_qa_session"
                  title="Record QA session"
                  invalidates={["qaSessions"]}
                  success="QA session recorded"
                  fields={[
                    { name: "title", label: "Session", type: "text", required: true },
                    {
                      name: "projectId",
                      label: "Project",
                      type: "ref",
                      resource: "projects",
                      required: true,
                    },
                    {
                      name: "passed",
                      label: "Passed",
                      type: "number",
                      min: 0,
                      step: 1,
                      required: true,
                    },
                    {
                      name: "failed",
                      label: "Failed",
                      type: "number",
                      min: 0,
                      step: 1,
                      required: true,
                    },
                    {
                      name: "blocked",
                      label: "Blocked",
                      type: "number",
                      min: 0,
                      step: 1,
                      required: true,
                    },
                  ]}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      <Plus className="size-3.5" />
                      Record
                    </Button>
                  }
                />
              )
            }
          >
            <DataTable
              rows={qa}
              empty={
                <EmptyState
                  title="No QA sessions"
                  body="Record test sessions to track quality per project."
                />
              }
              columns={[
                {
                  key: "t",
                  header: "Session",
                  cell: (q) => (
                    <div>
                      <div className="font-medium">{q.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {projects.find((p) => p.id === q.projectId)?.name}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "p",
                  header: "Passed",
                  align: "right",
                  cell: (q) => <span className="text-success">{q.passed}</span>,
                },
                {
                  key: "f",
                  header: "Failed",
                  align: "right",
                  cell: (q) => <span className="text-destructive">{q.failed}</span>,
                },
                { key: "b", header: "Blocked", align: "right", cell: (q) => q.blocked },
                { key: "w", header: "When", cell: (q) => relativeTime(q.at, NOW) },
              ]}
            />
          </Panel>
        </TabsContent>
      </Tabs>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Monitoring provider configuration",
            "On-call & escalation",
            "Deployment permissions",
          ]}
        />
      </div>
    </div>
  );
}
