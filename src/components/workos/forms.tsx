import { useState, type FormEvent, type ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ERROR_TITLES } from "@/contracts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/components/shell/session";
import { invalidate, mutate, toServiceError } from "@/lib/services/api";
import { supabase } from "@/lib/supabase";
import { ActionDialog, type FieldSpec } from "./action-dialog";

/** Preset forms shared by several screens (the global "New" menu, page headers, record pages). */

type Trig = {
  trigger?: ReactElement<{ onClick?: () => void; disabled?: boolean }>;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
};
const ctl = (t: Trig) => ({
  ...(t.trigger ? { trigger: t.trigger } : {}),
  ...(t.open !== undefined ? { open: t.open } : {}),
  ...(t.onOpenChange ? { onOpenChange: t.onOpenChange } : {}),
});

export const PRIORITY_OPTIONS = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export function NewTaskDialog(t: Trig & { projectId?: string }) {
  const fields: FieldSpec[] = [
    { name: "title", label: "Title", type: "text", required: true },
    { name: "projectId", label: "Project", type: "ref", resource: "projects" },
    {
      name: "assigneeId",
      label: "Assignee",
      type: "ref",
      resource: "people",
      hint: "Leave empty to assign it to yourself.",
    },
    {
      name: "priority",
      label: "Priority",
      type: "select",
      required: true,
      options: PRIORITY_OPTIONS,
    },
    { name: "due", label: "Due date", type: "date" },
    { name: "estimateH", label: "Estimate (hours)", type: "number", min: 0, max: 1000 },
    { name: "recurring", label: "Repeats", type: "text", placeholder: "e.g. Weekly on Monday" },
    {
      name: "subtasksTotal",
      label: "Number of subtasks",
      type: "number",
      min: 0,
      max: 200,
      step: 1,
    },
    { name: "requiresApproval", label: "Requires approval when completed", type: "checkbox" },
  ];
  return (
    <ActionDialog
      {...ctl(t)}
      fn="create_task"
      title="New task"
      fields={fields}
      initial={{ priority: "medium", projectId: t.projectId }}
      invalidates={["tasks", "projects"]}
      submitLabel="Create task"
      success="Task created"
      permission="tasks.manage"
    />
  );
}

export function NewLeadDialog(t: Trig) {
  return (
    <ActionDialog
      {...ctl(t)}
      fn="create_lead"
      title="New lead"
      permission="pipeline.manage"
      invalidates={["leads"]}
      submitLabel="Create lead"
      success={(r: { possibleDuplicateOf?: string | null }) =>
        r.possibleDuplicateOf ? "Lead created — flagged as a possible duplicate" : "Lead created"
      }
      fields={[
        { name: "name", label: "Contact name", type: "text", required: true },
        { name: "company", label: "Company", type: "text" },
        { name: "email", label: "Email", type: "email" },
        {
          name: "source",
          label: "Source",
          type: "text",
          hint: "Lead sources are configured in the Control Centre.",
        },
        {
          name: "ownerId",
          label: "Owner",
          type: "ref",
          resource: "people",
          hint: "Defaults to you.",
        },
      ]}
    />
  );
}

export function NewClientDialog(t: Trig) {
  return (
    <ActionDialog
      {...ctl(t)}
      fn="create_client"
      title="New client"
      permission="clients.manage"
      invalidates={["clients"]}
      submitLabel="Create client"
      success={(r: { possibleDuplicateOf?: string | null }) =>
        r.possibleDuplicateOf
          ? "Client created — flagged as a possible duplicate"
          : "Client created"
      }
      initial={{ status: "onboarding" }}
      fields={[
        { name: "name", label: "Client name", type: "text", required: true },
        { name: "industry", label: "Industry", type: "text" },
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          options: [
            { value: "onboarding", label: "Onboarding" },
            { value: "active", label: "Active" },
          ],
        },
        {
          name: "ownerId",
          label: "Owner",
          type: "ref",
          resource: "people",
          hint: "Defaults to you.",
        },
        { name: "nextFollowUp", label: "Next follow-up", type: "datetime" },
        { name: "tags", label: "Tags", type: "tags" },
        { name: "contactName", label: "Primary contact name", type: "text" },
        { name: "contactRole", label: "Primary contact role", type: "text" },
        { name: "contactEmail", label: "Primary contact email", type: "email" },
        { name: "contactPhone", label: "Primary contact phone", type: "text" },
      ]}
      transform={({ contactName, contactRole, contactEmail, contactPhone, ...p }) =>
        contactName
          ? {
              ...p,
              contact: {
                name: contactName,
                role: contactRole ?? "",
                email: contactEmail ?? null,
                phone: contactPhone ?? null,
              },
            }
          : p
      }
    />
  );
}

export function ScheduleMeetingDialog(t: Trig & { clientId?: string; projectId?: string }) {
  return (
    <ActionDialog
      {...ctl(t)}
      fn="schedule_meeting"
      title="Schedule meeting"
      permission="meetings.use"
      invalidates={["meetings"]}
      submitLabel="Schedule"
      success="Meeting scheduled"
      description="Invitations are recorded in WorkOSystem. Calendar delivery needs the calendar integration, which is not connected yet."
      initial={{ clientId: t.clientId, projectId: t.projectId }}
      fields={[
        { name: "title", label: "Title", type: "text", required: true },
        { name: "start", label: "Starts", type: "datetime", required: true },
        { name: "end", label: "Ends", type: "datetime", required: true },
        { name: "participantIds", label: "Team participants", type: "refs", resource: "people" },
        {
          name: "externalParticipants",
          label: "External participants",
          type: "tags",
          placeholder: "Names or emails, comma separated",
        },
        { name: "location", label: "Location or link", type: "text" },
        { name: "clientId", label: "Client", type: "ref", resource: "clients" },
        { name: "projectId", label: "Project", type: "ref", resource: "projects" },
        { name: "agenda", label: "Agenda", type: "textarea" },
      ]}
    />
  );
}

export function NewInvoiceDialog(t: Trig & { clientId?: string }) {
  return (
    <ActionDialog
      {...ctl(t)}
      fn="create_invoice"
      title="New invoice (draft)"
      permission="finance.manage"
      invalidates={["invoices", "receivables"]}
      submitLabel="Create draft"
      description="Drafts are not posted to the ledger. Issuing the invoice posts it (Dr receivables, Cr revenue) and gives it its final number."
      success={(r: { number?: string }) => `Draft ${r.number ?? "invoice"} created`}
      initial={{ clientId: t.clientId }}
      fields={[
        { name: "clientId", label: "Client", type: "ref", resource: "clients", required: true },
        { name: "description", label: "Description", type: "textarea", required: true },
        {
          name: "total",
          label: "Total (incl. any tax)",
          type: "money",
          required: true,
          hint: "Tax rules are not configured yet; enter the full amount payable.",
        },
        { name: "due", label: "Due date", type: "date", required: true },
      ]}
    />
  );
}

export function NewTicketDialog(t: Trig & { clientId?: string }) {
  const { state } = useSession();
  const internal = state.status === "ready" && !!state.me?.internal;
  const fields: FieldSpec[] = [
    ...(internal
      ? [
          {
            name: "clientId",
            label: "Client",
            type: "ref",
            resource: "clients",
            required: true,
          } as FieldSpec,
        ]
      : []),
    { name: "subject", label: "Subject", type: "text", required: true },
    {
      name: "priority",
      label: "Priority",
      type: "select",
      required: true,
      options: [
        { value: "urgent", label: "Urgent (2h response)" },
        { value: "high", label: "High (8h)" },
        { value: "normal", label: "Normal (24h)" },
        { value: "low", label: "Low (72h)" },
      ],
    },
    ...(internal
      ? [{ name: "assigneeId", label: "Assignee", type: "ref", resource: "people" } as FieldSpec]
      : []),
  ];
  return (
    <ActionDialog
      {...ctl(t)}
      fn="create_ticket"
      title="New support ticket"
      fields={fields}
      initial={{ priority: "normal", clientId: t.clientId }}
      invalidates={["tickets"]}
      submitLabel="Open ticket"
      success="Ticket opened"
    />
  );
}

/**
 * Upload a file to the private `documents` bucket (path "<your user id>/<file>"), then register it.
 * If registration fails the uploaded object is removed so no orphan remains.
 */
export function UploadDocumentDialog(t: Trig & { clientId?: string; projectId?: string }) {
  const { state } = useSession();
  const qc = useQueryClient();
  const [inner, setInner] = useState(false);
  const open = t.open ?? inner;
  const setOpen = t.onOpenChange ?? setInner;
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Knowledge");
  const [access, setAccess] = useState<"company" | "restricted" | "client_shared">("company");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = state.status === "ready" && state.can("documents.read") && !!state.me?.internal;
  const canShare = state.status === "ready" && state.can("documents.share_client");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose a file.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("Files can be at most 50 MB.");
      return;
    }
    if (state.status !== "ready") return;
    setBusy(true);
    setError(null);
    const c = supabase()!;
    const safe = file.name.replace(/[^\w.\- ]+/g, "_").slice(-120);
    const path = `${state.auth.user.id}/${Date.now()}-${safe}`;
    const up = await c.storage
      .from("documents")
      .upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
    if (up.error) {
      setBusy(false);
      setError(`Upload failed: ${up.error.message}`);
      return;
    }
    try {
      await mutate("upsert_document", {
        title: title.trim() || file.name,
        category,
        access,
        storagePath: path,
        ...(t.clientId ? { clientId: t.clientId } : {}),
        ...(t.projectId ? { projectId: t.projectId } : {}),
      });
      invalidate(qc, ["documents"]);
      toast.success("Document uploaded");
      setOpen(false);
      setFile(null);
      setTitle("");
    } catch (err) {
      await c.storage.from("documents").remove([path]);
      const se = toServiceError(err);
      setError(se.message || ERROR_TITLES[se.code]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {t.trigger && <span onClickCapture={() => allowed && setOpen(true)}>{t.trigger}</span>}
      <Dialog open={open && allowed} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload document</DialogTitle>
            <DialogDescription>
              Files are stored privately. Only people allowed to see the document record can
              download it.
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-3" onSubmit={submit}>
            <div className="grid gap-1.5">
              <Label htmlFor="up-file">File (max 50 MB)</Label>
              <Input
                id="up-file"
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="up-title">Title</Label>
              <Input
                id="up-title"
                value={title}
                placeholder={file?.name ?? ""}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="up-cat">Category</Label>
              <Input id="up-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="up-access">Access</Label>
              <select
                id="up-access"
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                value={access}
                onChange={(e) => setAccess(e.target.value as typeof access)}
              >
                <option value="company">Company</option>
                <option value="restricted">Restricted (owner and admins)</option>
                {canShare && t.clientId && (
                  <option value="client_shared">Shared with the client</option>
                )}
              </select>
            </div>
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !file}>
                {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Upload
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Signed, short-lived download link for a stored document. */
export async function openDocument(storagePath: string) {
  const c = supabase();
  if (!c) return;
  const { data, error } = await c.storage.from("documents").createSignedUrl(storagePath, 60);
  if (error || !data) {
    toast.error("Couldn't open the file", { description: error?.message ?? "Try again." });
    return;
  }
  window.open(data.signedUrl, "_blank", "noopener,noreferrer");
}
