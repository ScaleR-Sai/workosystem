import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Mail, Phone, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Avatar,
  BackendNotice,
  Bar,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Pill,
  usePersonName,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import {
  NewInvoiceDialog,
  ScheduleMeetingDialog,
  UploadDocumentDialog,
  openDocument,
} from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { formatMoney, formatDate, relativeTime, invoiceOutstanding } from "@/contracts";
import { clientTone, healthTone } from "../clients";

export const Route = createFileRoute("/clients/$clientId")({
  loader: ({ context }) =>
    ensure(
      context.queryClient,
      "clients",
      "projects",
      "invoices",
      "tickets",
      "documents",
      "proposals",
      "activity",
      "feedback",
      "clientNotes",
      "people",
    ),
  head: () =>
    pageHead("Client", "Client profile: contacts, projects, invoices, support and history."),
  component: ClientDetail,
});

function ClientDetail() {
  const { clientId } = Route.useParams();
  const { can } = useMe();
  const personName = usePersonName();
  const c = useList("clients").find((x) => x.id === clientId);
  const projects = useList("projects").filter((p) => p.clientId === clientId);
  const invoices = useList("invoices").filter((i) => i.clientId === clientId);
  const tickets = useList("tickets").filter((t) => t.clientId === clientId);
  const proposals = useList("proposals").filter((p) => p.clientId === clientId);
  const docs = useList("documents").filter((d) => d.clientId === clientId);
  const fb = useList("feedback").filter((f) => f.clientId === clientId);
  const notes = useList("clientNotes").filter((n) => n.clientId === clientId);
  const act = useList("activity").filter(
    (a) => a.targetType === "client" && a.targetId === clientId,
  );

  if (!c)
    return (
      <EmptyState
        title="Client not found"
        body="It may have been merged or you may not have access to it. Check the client list."
        action={
          <Link to="/clients" className="text-sm text-brand">
            Back to clients
          </Link>
        }
      />
    );
  const archived = c.status === "archived";

  return (
    <div>
      <Link
        to="/clients"
        className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3" />
        Clients
      </Link>
      <PageHeader
        title={c.name}
        description={`${c.industry || "No industry set"} · Owned by ${personName(c.ownerId)}`}
        eyebrow={
          <>
            <Pill tone={clientTone[c.status]} dot>
              {c.status.replace("_", " ")}
            </Pill>
            {c.tags.map((t) => (
              <Pill key={t}>{t}</Pill>
            ))}
          </>
        }
        actions={
          <>
            <ActionDialog
              fn="update_client"
              title="Edit client"
              permission="clients.manage"
              invalidates={["clients"]}
              success="Client updated"
              fixed={{ id: c.id, version: c.version }}
              initial={{
                name: c.name,
                industry: c.industry,
                status: c.status,
                health: c.health,
                nextFollowUp: c.nextFollowUp,
                tags: c.tags,
              }}
              fields={[
                { name: "name", label: "Name", type: "text", required: true },
                { name: "industry", label: "Industry", type: "text" },
                {
                  name: "status",
                  label: "Status",
                  type: "select",
                  required: true,
                  options: ["onboarding", "active", "at_risk", "paused"].map((v) => ({
                    value: v,
                    label: v.replace("_", " "),
                  })),
                },
                {
                  name: "health",
                  label: "Health score (0–100)",
                  type: "number",
                  min: 0,
                  max: 100,
                  step: 1,
                },
                { name: "nextFollowUp", label: "Next follow-up", type: "datetime" },
                { name: "tags", label: "Tags", type: "tags" },
              ]}
              trigger={
                <Button variant="outline" size="sm" disabled={archived}>
                  Edit
                </Button>
              }
            />
            <ActionDialog
              fn="transfer_client_owner"
              title="Transfer ownership"
              permission="clients.manage"
              invalidates={["clients"]}
              success="Owner changed"
              fixed={{ id: c.id }}
              fields={[
                {
                  name: "ownerId",
                  label: "New owner",
                  type: "ref",
                  resource: "people",
                  required: true,
                },
                { name: "reason", label: "Reason", type: "text", required: true },
              ]}
              trigger={
                <Button variant="outline" size="sm" disabled={archived}>
                  Transfer owner
                </Button>
              }
            />
            <ActionDialog
              fn="archive_client"
              title={archived ? "Restore client" : "Archive client"}
              permission="clients.archive"
              invalidates={["clients"]}
              destructive={!archived}
              description={
                archived
                  ? "The client returns to the current list."
                  : "The client leaves the current list. History, invoices and documents are kept and it can be restored."
              }
              fixed={{ id: c.id, ...(archived ? { restore: true } : {}) }}
              fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
              submitLabel={archived ? "Restore" : "Archive"}
              success={archived ? "Client restored" : "Client archived"}
              trigger={
                <Button variant="outline" size="sm">
                  {archived ? "Restore" : "Archive"}
                </Button>
              }
            />
            <ScheduleMeetingDialog
              clientId={c.id}
              trigger={<Button size="sm">Schedule meeting</Button>}
            />
          </>
        }
      />
      {c.possibleDuplicateOf && (
        <div className="mb-4">
          <BackendNotice>
            This record may duplicate another client. Review it from the client list; merging keeps
            both histories.
          </BackendNotice>
        </div>
      )}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Lifetime value"
          value={c.lifetimeValue ? formatMoney(c.lifetimeValue, { compact: true }) : "—"}
          hint={c.lifetimeValue ? "Payments received" : "Needs finance access"}
        />
        <Metric
          label="Outstanding"
          value={c.outstanding ? formatMoney(c.outstanding, { compact: true }) : "—"}
          tone={c.outstanding?.amountMinor ? "warning" : undefined}
        />
        <Metric
          label="Health"
          value={c.health == null ? "Not scored" : `${c.health}`}
          hint={c.health == null ? undefined : <Bar value={c.health} tone={healthTone(c.health)} />}
        />
        <Metric
          label="Next follow-up"
          value={c.nextFollowUp ? formatDate(c.nextFollowUp) : "None set"}
          tone={c.nextFollowUp && c.nextFollowUp < now() ? "danger" : undefined}
        />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs defaultValue="projects">
          <TabsList className="flex-wrap">
            <TabsTrigger value="projects">Projects ({projects.length})</TabsTrigger>
            <TabsTrigger value="finance">Invoices ({invoices.length})</TabsTrigger>
            <TabsTrigger value="proposals">Proposals ({proposals.length})</TabsTrigger>
            <TabsTrigger value="support">Support ({tickets.length})</TabsTrigger>
            <TabsTrigger value="docs">Documents ({docs.length})</TabsTrigger>
            <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="projects">
            <Panel>
              <DataTable
                rows={projects}
                empty={
                  <EmptyState
                    title="No projects yet"
                    body="Projects appear here when a proposal converts or a project is created for this client."
                  />
                }
                columns={[
                  {
                    key: "n",
                    header: "Project",
                    cell: (p) => (
                      <Link to="/projects" search={{ focus: p.id }} className="hover:underline">
                        {p.name}
                      </Link>
                    ),
                  },
                  {
                    key: "s",
                    header: "Status",
                    cell: (p) => <Pill>{p.status.replace("_", " ")}</Pill>,
                  },
                  {
                    key: "pr",
                    header: "Progress",
                    cell: (p) => (
                      <div className="w-28">
                        <Bar value={p.progress} />
                      </div>
                    ),
                  },
                  { key: "d", header: "Due", cell: (p) => formatDate(p.due) },
                ]}
              />
            </Panel>
          </TabsContent>
          <TabsContent value="finance">
            <Panel
              action={
                can("finance.manage") && !archived ? (
                  <NewInvoiceDialog
                    clientId={c.id}
                    trigger={
                      <Button size="sm" variant="ghost" className="h-7">
                        New invoice
                      </Button>
                    }
                  />
                ) : undefined
              }
              title="Invoices"
            >
              <DataTable
                rows={invoices}
                empty={
                  <EmptyState
                    title="No invoices"
                    body={
                      can("finance.read")
                        ? "No invoices have been issued to this client."
                        : "Invoices are visible to finance roles."
                    }
                  />
                }
                columns={[
                  { key: "n", header: "Invoice", cell: (i) => i.number },
                  {
                    key: "s",
                    header: "Status",
                    cell: (i) => (
                      <Pill
                        tone={
                          i.status === "overdue"
                            ? "danger"
                            : i.status === "paid"
                              ? "success"
                              : "neutral"
                        }
                      >
                        {i.status.replace("_", " ")}
                      </Pill>
                    ),
                  },
                  { key: "t", header: "Total", align: "right", cell: (i) => formatMoney(i.total) },
                  {
                    key: "o",
                    header: "Outstanding",
                    align: "right",
                    cell: (i) => formatMoney(invoiceOutstanding(i)),
                  },
                ]}
              />
            </Panel>
          </TabsContent>
          <TabsContent value="proposals">
            <Panel>
              <DataTable
                rows={proposals}
                empty={
                  <EmptyState
                    title="No proposals"
                    body="Create one from the Proposals workspace."
                  />
                }
                columns={[
                  { key: "n", header: "Proposal", cell: (p) => `${p.title} · v${p.version}` },
                  {
                    key: "s",
                    header: "Status",
                    cell: (p) => <Pill>{p.status.replace("_", " ")}</Pill>,
                  },
                  { key: "v", header: "Value", align: "right", cell: (p) => formatMoney(p.value) },
                ]}
              />
            </Panel>
          </TabsContent>
          <TabsContent value="support">
            <Panel>
              <DataTable
                rows={tickets}
                empty={
                  <EmptyState title="No tickets" body="No support requests from this client." />
                }
                columns={[
                  { key: "n", header: "Ticket", cell: (t) => t.subject },
                  {
                    key: "s",
                    header: "Status",
                    cell: (t) => <Pill>{t.status.replace("_", " ")}</Pill>,
                  },
                  { key: "a", header: "Assignee", cell: (t) => <Avatar id={t.assigneeId} /> },
                ]}
              />
            </Panel>
          </TabsContent>
          <TabsContent value="docs">
            <Panel
              title="Documents"
              action={
                <UploadDocumentDialog
                  clientId={c.id}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      Upload
                    </Button>
                  }
                />
              }
            >
              <DataTable
                rows={docs}
                empty={
                  <EmptyState
                    title="No linked documents"
                    body="Upload contracts and agreements to keep them with the client."
                  />
                }
                columns={[
                  {
                    key: "n",
                    header: "Document",
                    cell: (d) =>
                      d.storagePath ? (
                        <button
                          className="text-left hover:underline"
                          onClick={() => void openDocument(d.storagePath!)}
                        >
                          {d.title}
                        </button>
                      ) : (
                        d.title
                      ),
                  },
                  {
                    key: "s",
                    header: "Status",
                    cell: (d) => (
                      <Pill tone={d.status === "expired" ? "danger" : "neutral"}>{d.status}</Pill>
                    ),
                  },
                  {
                    key: "a",
                    header: "Access",
                    cell: (d) => (
                      <Pill tone={d.access === "client_shared" ? "info" : "neutral"}>
                        {d.access.replace("_", " ")}
                      </Pill>
                    ),
                  },
                  {
                    key: "e",
                    header: "Expires",
                    cell: (d) => (d.expires ? formatDate(d.expires) : "—"),
                  },
                ]}
              />
            </Panel>
          </TabsContent>
          <TabsContent value="notes">
            <Panel
              title="Internal notes"
              description="Not visible to the client"
              action={
                <ActionDialog
                  fn="add_client_note"
                  title="Add note"
                  permission="clients.manage"
                  invalidates={["clientNotes", "clients", "activity"]}
                  fixed={{ clientId: c.id }}
                  success="Note saved"
                  fields={[{ name: "body", label: "Note", type: "textarea", required: true }]}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      Add note
                    </Button>
                  }
                />
              }
            >
              {notes.length === 0 ? (
                <EmptyState
                  title="No notes yet"
                  body="Record calls, decisions and context for the team."
                />
              ) : (
                <ul className="divide-y">
                  {notes.map((n) => (
                    <li key={n.id} className="px-4 py-3 text-sm">
                      <p className="whitespace-pre-wrap">{n.body}</p>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {personName(n.authorId)} · {relativeTime(n.at, now())}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>
        </Tabs>
        <div className="grid content-start gap-5">
          <Panel
            title="Contacts"
            action={
              <ActionDialog
                fn="add_contact"
                title="Add contact"
                permission="clients.manage"
                invalidates={["clients"]}
                fixed={{ clientId: c.id }}
                success="Contact added"
                fields={[
                  { name: "name", label: "Name", type: "text", required: true },
                  { name: "role", label: "Role", type: "text" },
                  {
                    name: "emails",
                    label: "Email addresses",
                    type: "tags",
                    placeholder: "name@company.com, …",
                  },
                  { name: "phone", label: "Phone", type: "text" },
                  { name: "primary", label: "Primary contact", type: "checkbox" },
                ]}
                trigger={
                  <Button variant="ghost" size="sm" className="h-7" disabled={archived}>
                    Add
                  </Button>
                }
              />
            }
          >
            {c.contacts.length === 0 && (
              <EmptyState title="No contacts" body="Add the people you work with at this client." />
            )}
            <ul className="divide-y">
              {c.contacts.map((k) => (
                <li key={k.id} className="px-4 py-3 text-sm">
                  <div className="flex items-center gap-1.5 font-medium">
                    {k.name}
                    {k.primary && (
                      <Star className="size-3 fill-brand text-brand" aria-label="Primary contact" />
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">{k.role}</div>
                  {k.emails.map((e) => (
                    <a
                      key={e}
                      href={`mailto:${e}`}
                      className="mt-1 flex items-center gap-1.5 text-xs hover:underline"
                    >
                      <Mail className="size-3 text-muted-foreground" />
                      {e}
                    </a>
                  ))}
                  {k.phone && (
                    <a
                      href={`tel:${k.phone}`}
                      className="mt-1 flex items-center gap-1.5 text-xs hover:underline"
                    >
                      <Phone className="size-3 text-muted-foreground" />
                      {k.phone}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Timeline">
            <ul className="divide-y text-xs">
              {act.length ? (
                act.map((a) => (
                  <li key={a.id} className="px-4 py-2.5">
                    <span className="font-medium">
                      {a.actorKind === "person" ? personName(a.actorId) : "Automation"}
                    </span>{" "}
                    {a.verb} {a.target}
                    <div className="text-muted-foreground">{relativeTime(a.at, now())}</div>
                  </li>
                ))
              ) : (
                <li className="px-4 py-3 text-muted-foreground">No recent activity recorded.</li>
              )}
            </ul>
          </Panel>
          {fb.length > 0 && (
            <Panel title="Feedback">
              {fb.map((f) => (
                <div key={f.id} className="px-4 py-3 text-xs">
                  <Pill tone={f.score >= 8 ? "success" : f.score >= 6 ? "warning" : "danger"}>
                    {f.score}/10
                  </Pill>
                  <p className="mt-1.5 text-muted-foreground">“{f.comment}”</p>
                </div>
              ))}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
