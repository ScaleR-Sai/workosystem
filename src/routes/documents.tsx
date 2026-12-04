import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Users, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, ControlCentreNote, DevDataBadge, EmptyState, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/documents")({
  head: () => pageHead("Documents & knowledge", "One library for documents and company knowledge, with versions, access and expiry."),
  loader: ({ context }) => ensure(context.queryClient, "documents"),
  component: Docs,
});

function Docs() {
  const docs = useList("documents");
  const [q, setQ] = useState(""); const [cat, setCat] = useState("All");
  const cats = ["All", ...new Set(docs.map((d) => d.category))];
  const rows = docs.filter((d) => (cat === "All" || d.category === cat) && (d.title + d.tags.join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Documents & knowledge" description="One library — documents and documentation are no longer separate places." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Upload document")}>Upload</Button>} />
      <div className="mb-3 flex flex-wrap gap-2"><Input placeholder="Search titles and tags…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 w-64" />
        {cats.map((c) => <Button key={c} size="sm" variant={c === cat ? "secondary" : "ghost"} className="h-8" onClick={() => setCat(c)}>{c}</Button>)}</div>
      <Panel><DataTable rows={rows} empty={<EmptyState title="No documents found" body="Try a different search or category." />} columns={[
        { key: "t", header: "Document", cell: (d) => <div><div className="font-medium">{d.title}</div><div className="text-xs text-muted-foreground">{d.category}{d.relatedTo && ` · ${d.relatedTo}`} · {d.tags.join(", ")}</div></div> },
        { key: "v", header: "Version", cell: (d) => <span className="tabular text-xs">{d.version}</span> },
        { key: "s", header: "Status", cell: (d) => <Pill tone={d.status === "expired" ? "danger" : d.status === "in_approval" ? "warning" : d.status === "approved" ? "success" : "neutral"}>{d.status.replace("_", " ")}</Pill> },
        { key: "a", header: "Access", cell: (d) => <span className="inline-flex items-center gap-1 text-xs">{d.access === "restricted" ? <Lock className="size-3" /> : d.access === "client_shared" ? <Share2 className="size-3" /> : <Users className="size-3" />}{d.access.replace("_", " ")}</span> },
        { key: "e", header: "Expires", cell: (d) => d.expires ? formatDate(d.expires) : "—" },
        { key: "o", header: "Owner", cell: (d) => <Avatar id={d.ownerId} /> },
      ]} /></Panel>
      <div className="mt-6"><ControlCentreNote items={["Access administration", "Sharing history", "Retention & legal hold", "Restore archived documents"]} /></div>
    </div>
  );
}
