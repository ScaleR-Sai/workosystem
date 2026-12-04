import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Users, Share2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { ActionDialog } from "@/components/workos/action-dialog";
import { UploadDocumentDialog, openDocument } from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate } from "@/contracts";

export const Route = createFileRoute("/documents")({
  head: () =>
    pageHead(
      "Documents & knowledge",
      "One library for documents and company knowledge, with versions, access and expiry.",
    ),
  loader: ({ context }) => ensure(context.queryClient, "documents", "clients", "people"),
  component: Docs,
});

function Docs() {
  const docs = useList("documents"),
    clients = useList("clients");
  const { can, isClient } = useMe();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = ["All", ...new Set(docs.map((d) => d.category))];
  const rows = docs.filter(
    (d) =>
      (cat === "All" || d.category === cat) &&
      (d.title + " " + d.tags.join(" ")).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div>
      <PageHeader
        title="Documents & knowledge"
        description="One library — documents and documentation are no longer separate places."
        actions={!isClient && <UploadDocumentDialog trigger={<Button size="sm">Upload</Button>} />}
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <Input
          placeholder="Search titles and tags…"
          aria-label="Search documents"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-8 w-64"
        />
        {cats.map((c) => (
          <Button
            key={c}
            size="sm"
            variant={c === cat ? "secondary" : "ghost"}
            className="h-8"
            onClick={() => setCat(c)}
          >
            {c}
          </Button>
        ))}
      </div>
      <Panel>
        <DataTable
          rows={rows}
          empty={
            <EmptyState
              title={docs.length ? "No documents found" : "No documents yet"}
              body={
                docs.length
                  ? "Try a different search or category."
                  : "Upload the first document to start the library."
              }
            />
          }
          columns={[
            {
              key: "t",
              header: "Document",
              cell: (d) => (
                <div>
                  {d.storagePath ? (
                    <button
                      className="text-left font-medium hover:underline"
                      onClick={() => void openDocument(d.storagePath!)}
                    >
                      {d.title}
                    </button>
                  ) : (
                    <div className="font-medium">{d.title}</div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    {d.category}
                    {d.clientId &&
                      ` · ${clients.find((c) => c.id === d.clientId)?.name ?? "Client"}`}
                    {d.tags.length > 0 && ` · ${d.tags.join(", ")}`}
                    {!d.storagePath && " · no file attached"}
                  </div>
                </div>
              ),
            },
            {
              key: "v",
              header: "Version",
              cell: (d) => <span className="tabular text-xs">{d.version}</span>,
            },
            {
              key: "s",
              header: "Status",
              cell: (d) => (
                <span className="inline-flex items-center gap-1">
                  <Pill
                    tone={
                      d.status === "expired"
                        ? "danger"
                        : d.status === "in_approval"
                          ? "warning"
                          : d.status === "approved"
                            ? "success"
                            : "neutral"
                    }
                  >
                    {d.status.replace("_", " ")}
                  </Pill>
                  {d.legalHold && (
                    <ShieldAlert className="size-3.5 text-warning" aria-label="Legal hold" />
                  )}
                </span>
              ),
            },
            {
              key: "a",
              header: "Access",
              cell: (d) => (
                <span className="inline-flex items-center gap-1 text-xs">
                  {d.access === "restricted" ? (
                    <Lock className="size-3" />
                  ) : d.access === "client_shared" ? (
                    <Share2 className="size-3" />
                  ) : (
                    <Users className="size-3" />
                  )}
                  {d.access.replace("_", " ")}
                </span>
              ),
            },
            { key: "e", header: "Expires", cell: (d) => (d.expires ? formatDate(d.expires) : "—") },
            { key: "o", header: "Owner", cell: (d) => <Avatar id={d.ownerId} /> },
            {
              key: "x",
              header: "",
              cell: (d) =>
                !isClient && (
                  <ActionDialog
                    fn="upsert_document"
                    title={`Edit ${d.title}`}
                    invalidates={["documents"]}
                    success="Document updated"
                    fixed={{ id: d.id }}
                    initial={{
                      title: d.title,
                      category: d.category,
                      tags: d.tags,
                      version: d.version,
                      status: d.status,
                      access: d.access,
                      expires: d.expires,
                    }}
                    description={
                      d.legalHold
                        ? "This document is under legal hold: it cannot be archived."
                        : undefined
                    }
                    fields={[
                      { name: "title", label: "Title", type: "text", required: true },
                      { name: "category", label: "Category", type: "text" },
                      { name: "tags", label: "Tags", type: "tags" },
                      { name: "version", label: "Version label", type: "text" },
                      {
                        name: "status",
                        label: "Status",
                        type: "select",
                        required: true,
                        options: ["draft", "in_approval", "approved", "expired", "archived"].map(
                          (v) => ({ value: v, label: v.replace("_", " ") }),
                        ),
                      },
                      {
                        name: "access",
                        label: "Access",
                        type: "select",
                        required: true,
                        options: [
                          { value: "company", label: "Company" },
                          { value: "restricted", label: "Restricted" },
                          ...(can("documents.share_client") && d.clientId
                            ? [{ value: "client_shared", label: "Shared with the client" }]
                            : []),
                        ],
                      },
                      { name: "expires", label: "Expires", type: "date" },
                      { name: "reason", label: "Reason for change", type: "text" },
                    ]}
                    trigger={
                      <Button size="sm" variant="ghost" className="h-7">
                        Edit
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
            "Access administration",
            "Sharing history",
            "Retention & legal hold",
            "Restore archived documents",
          ]}
        />
      </div>
    </div>
  );
}
