import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BackendNotice, Bar, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { BrandMark } from "@/components/shell/brand";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/portal")({
  head: () => pageHead("Client portal preview", "Preview of what a client sees: their projects, approved documents and support."),
  loader: ({ context }) => ensure(context.queryClient, "clients", "projects", "documents", "tickets"),
  component: Portal,
});

function Portal() {
  const client = useList("clients").find((c) => c.id === "c1")!;
  const projects = useList("projects").filter((p) => p.clientId === client.id);
  const docs = useList("documents").filter((d) => d.access === "client_shared" && d.relatedTo && projects.some((p) => p.name === d.relatedTo));
  const tickets = useList("tickets").filter((t) => t.clientId === client.id);
  return (
    <div>
      <PageHeader title="Client portal preview" description={`Showing exactly what ${client.name} would see. Internal notes, budgets and other clients are never included.`} />
      <div className="mb-5"><BackendNotice>Client access must be enforced by the backend per record. This preview filters on the frontend for demonstration only.</BackendNotice></div>
      <div className="rounded-2xl border bg-surface p-5">
        <div className="mb-5 flex items-center gap-3 border-b pb-4"><BrandMark className="size-8" /><div><div className="font-display font-semibold">Scale-R client portal</div><div className="text-xs text-muted-foreground">{client.name}</div></div></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Your projects">{projects.map((p) => <div key={p.id} className="grid gap-2 border-b px-4 py-3 last:border-0"><div className="flex justify-between text-sm"><span className="font-medium">{p.name}</span><span className="text-xs text-muted-foreground">Due {formatDate(p.due)}</span></div><Bar value={p.progress} /><div className="text-xs text-muted-foreground">Next: {p.milestones.find((m) => !m.done)?.title}</div></div>)}</Panel>
          <Panel title="Shared documents">{docs.length ? docs.map((d) => <div key={d.id} className="flex justify-between px-4 py-3 text-sm"><span>{d.title}</span><Pill>{d.version}</Pill></div>) : <div className="px-4 py-3 text-xs text-muted-foreground">Nothing shared yet.</div>}</Panel>
          <Panel title="Support requests">{tickets.map((t) => <div key={t.id} className="flex justify-between px-4 py-3 text-sm"><span>{t.subject}</span><Pill>{t.status === "waiting_client" ? "Waiting on you" : t.status.replace("_", " ")}</Pill></div>)}</Panel>
          <Panel title="Share feedback"><div className="grid gap-2 p-4"><Textarea placeholder="How are we doing?" /><Button size="sm" className="justify-self-end" onClick={() => backendAction("Send feedback")}>Send</Button></div></Panel>
        </div>
      </div>
    </div>
  );
}
