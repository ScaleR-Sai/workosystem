import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Mail, Phone, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, BackendNotice, Bar, DevDataBadge, EmptyState, Metric, PageHeader, Panel, Pill, backendAction, personName } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { pageHead } from "@/lib/page";
import { listQuery, NOW } from "@/lib/services/api";
import { formatMoney, formatDate, relativeTime } from "@/lib/format";
import { invoiceOutstanding } from "@/lib/rules";
import { useSuspenseQuery } from "@tanstack/react-query";
import { clientTone } from "../clients";

export const Route = createFileRoute("/clients/$clientId")({
  loader: async ({ context, params }) => {
    const clients = await context.queryClient.ensureQueryData(listQuery("clients"));
    const c = clients.find((x) => x.id === params.clientId);
    if (!c) throw notFound();
    await Promise.all((["projects", "invoices", "tickets", "documents", "proposals", "activity", "feedback"] as const).map((k) => context.queryClient.ensureQueryData(listQuery(k))));
    return { name: c.name };
  },
  head: ({ loaderData }) => loaderData ? pageHead(loaderData.name, `Client profile for ${loaderData.name}.`) : { meta: [{ title: "Client not found" }, { name: "robots", content: "noindex" }] },
  notFoundComponent: () => <EmptyState title="Client not found" body="It may have been merged, archived or removed. Check the client list." action={<Link to="/clients" className="text-sm text-brand">Back to clients</Link>} />,
  errorComponent: () => <EmptyState title="This client didn't load" body="Try again in a moment." />,
  component: ClientDetail,
});

function ClientDetail() {
  const { clientId } = Route.useParams();
  const c = useSuspenseQuery(listQuery("clients")).data.find((x) => x.id === clientId)!;
  const projects = useSuspenseQuery(listQuery("projects")).data.filter((p) => p.clientId === c.id);
  const invoices = useSuspenseQuery(listQuery("invoices")).data.filter((i) => i.clientId === c.id);
  const tickets = useSuspenseQuery(listQuery("tickets")).data.filter((t) => t.clientId === c.id);
  const proposals = useSuspenseQuery(listQuery("proposals")).data.filter((p) => p.clientId === c.id);
  const docs = useSuspenseQuery(listQuery("documents")).data.filter((d) => d.relatedTo === c.name);
  const fb = useSuspenseQuery(listQuery("feedback")).data.filter((f) => f.clientId === c.id);
  const act = useSuspenseQuery(listQuery("activity")).data.filter((a) => a.target.includes(c.name.split(" ")[0]!));

  return (
    <div>
      <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3" />Clients</Link>
      <PageHeader title={c.name} description={`${c.industry} · Owned by ${personName(c.ownerId)}`} eyebrow={<><Pill tone={clientTone[c.status]} dot>{c.status.replace("_", " ")}</Pill>{c.tags.map((t) => <Pill key={t}>{t}</Pill>)}<DevDataBadge /></>}
        actions={<><Button variant="outline" size="sm" onClick={() => backendAction("Transfer ownership")}>Transfer owner</Button><Button variant="outline" size="sm" onClick={() => backendAction("Archive client")}>Archive</Button><Button size="sm" onClick={() => backendAction("Log activity")}>Log activity</Button></>} />
      {c.possibleDuplicateOf && <div className="mb-4"><BackendNotice>This record may duplicate another client. Merging is handled by the backend so neither history is lost.</BackendNotice></div>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Lifetime value" value={formatMoney(c.lifetimeValue, { compact: true })} />
        <Metric label="Outstanding" value={formatMoney(c.outstanding, { compact: true })} tone={c.outstanding.amountMinor ? "warning" : undefined} />
        <Metric label="Health" value={`${c.health}`} hint={<Bar value={c.health} tone={c.health < 55 ? "danger" : "success"} />} />
        <Metric label="Next follow-up" value={c.nextFollowUp ? formatDate(c.nextFollowUp) : "None set"} tone={c.nextFollowUp && c.nextFollowUp < NOW ? "danger" : undefined} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs defaultValue="projects">
          <TabsList className="flex-wrap"><TabsTrigger value="projects">Projects ({projects.length})</TabsTrigger><TabsTrigger value="finance">Invoices ({invoices.length})</TabsTrigger><TabsTrigger value="proposals">Proposals ({proposals.length})</TabsTrigger><TabsTrigger value="support">Support ({tickets.length})</TabsTrigger><TabsTrigger value="docs">Documents ({docs.length})</TabsTrigger><TabsTrigger value="notes">Notes</TabsTrigger></TabsList>
          <TabsContent value="projects"><Panel><DataTable rows={projects} empty={<EmptyState title="No projects yet" body="Projects appear here when a proposal converts or a project is created for this client." />} columns={[{ key: "n", header: "Project", cell: (p) => p.name }, { key: "s", header: "Status", cell: (p) => <Pill>{p.status}</Pill> }, { key: "pr", header: "Progress", cell: (p) => <div className="w-28"><Bar value={p.progress} /></div> }, { key: "d", header: "Due", cell: (p) => formatDate(p.due) }]} /></Panel></TabsContent>
          <TabsContent value="finance"><Panel><DataTable rows={invoices} empty={<EmptyState title="No invoices" body="No invoices have been issued to this client." />} columns={[{ key: "n", header: "Invoice", cell: (i) => i.number }, { key: "s", header: "Status", cell: (i) => <Pill tone={i.status === "overdue" ? "danger" : i.status === "paid" ? "success" : "neutral"}>{i.status.replace("_", " ")}</Pill> }, { key: "t", header: "Total", align: "right", cell: (i) => formatMoney(i.total) }, { key: "o", header: "Outstanding", align: "right", cell: (i) => formatMoney(invoiceOutstanding(i)) }]} /></Panel></TabsContent>
          <TabsContent value="proposals"><Panel><DataTable rows={proposals} empty={<EmptyState title="No proposals" body="Create one from the Proposals workspace." />} columns={[{ key: "n", header: "Proposal", cell: (p) => `${p.title} · v${p.version}` }, { key: "s", header: "Status", cell: (p) => <Pill>{p.status.replace("_", " ")}</Pill> }, { key: "v", header: "Value", align: "right", cell: (p) => formatMoney(p.value) }]} /></Panel></TabsContent>
          <TabsContent value="support"><Panel><DataTable rows={tickets} empty={<EmptyState title="No tickets" body="No support requests from this client." />} columns={[{ key: "n", header: "Ticket", cell: (t) => t.subject }, { key: "s", header: "Status", cell: (t) => <Pill>{t.status.replace("_", " ")}</Pill> }, { key: "a", header: "Assignee", cell: (t) => <Avatar id={t.assigneeId} /> }]} /></Panel></TabsContent>
          <TabsContent value="docs"><Panel><DataTable rows={docs} empty={<EmptyState title="No linked documents" body="Link contracts and agreements to keep them with the client." />} columns={[{ key: "n", header: "Document", cell: (d) => d.title }, { key: "s", header: "Status", cell: (d) => <Pill tone={d.status === "expired" ? "danger" : "neutral"}>{d.status}</Pill> }, { key: "e", header: "Expires", cell: (d) => d.expires ? formatDate(d.expires) : "—" }]} /></Panel></TabsContent>
          <TabsContent value="notes"><Panel><div className="grid gap-2 p-4"><Textarea placeholder="Add an internal note (not visible to the client)…" /><Button size="sm" className="justify-self-end" onClick={() => backendAction("Save note")}>Save note</Button></div></Panel></TabsContent>
        </Tabs>
        <div className="grid content-start gap-5">
          <Panel title="Contacts" action={<Button variant="ghost" size="sm" className="h-7" onClick={() => backendAction("Add contact")}>Add</Button>}>
            <ul className="divide-y">{c.contacts.map((k) => (
              <li key={k.id} className="px-4 py-3 text-sm">
                <div className="flex items-center gap-1.5 font-medium">{k.name}{k.primary && <Star className="size-3 fill-brand text-brand" aria-label="Primary contact" />}</div>
                <div className="text-xs text-muted-foreground">{k.role}</div>
                {k.emails.map((e) => <div key={e} className="mt-1 flex items-center gap-1.5 text-xs"><Mail className="size-3 text-muted-foreground" />{e}</div>)}
                {k.phone && <div className="mt-1 flex items-center gap-1.5 text-xs"><Phone className="size-3 text-muted-foreground" />{k.phone}</div>}
              </li>))}
            </ul>
          </Panel>
          <Panel title="Timeline">
            <ul className="divide-y text-xs">{act.length ? act.map((a) => <li key={a.id} className="px-4 py-2.5"><span className="font-medium">{a.actorId === "automation" ? "Automation" : personName(a.actorId)}</span> {a.verb} {a.target}<div className="text-muted-foreground">{relativeTime(a.at, NOW)}</div></li>) : <li className="px-4 py-3 text-muted-foreground">No recent activity recorded.</li>}</ul>
          </Panel>
          {fb.length > 0 && <Panel title="Feedback">{fb.map((f) => <div key={f.id} className="px-4 py-3 text-xs"><Pill tone={f.score >= 8 ? "success" : f.score >= 6 ? "warning" : "danger"}>{f.score}/10</Pill><p className="mt-1.5 text-muted-foreground">“{f.comment}”</p></div>)}</Panel>}
        </div>
      </div>
    </div>
  );
}
