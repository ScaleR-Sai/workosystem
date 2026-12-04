import { useState, type ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ERROR_TITLES, formatMoney, relativeTime, type Approval } from "@/contracts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { invalidate, mutate, now, toServiceError } from "@/lib/services/api";
import { usePersonName } from "./primitives";

/**
 * Approve or reject a pending approval. The backend routes it (expense → ledger posting,
 * gated automation → run or cancel), refuses self-approval and records who decided and why.
 */
export function ApprovalDialog({
  approval,
  trigger,
}: {
  approval: Approval;
  trigger: ReactElement<{ onClick?: () => void }>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key] = useState(() => crypto.randomUUID());
  const qc = useQueryClient();
  const personName = usePersonName();

  async function decide(approve: boolean) {
    if (!approve && !note.trim()) {
      setError("Add a note explaining the rejection.");
      return;
    }
    setBusy(approve ? "approve" : "reject");
    setError(null);
    try {
      await mutate(
        "decide_approval",
        { id: approval.id, approve, note: note.trim() || undefined },
        `${key}:${approve ? "a" : "r"}`,
      );
      invalidate(qc, [
        "approvals",
        "expenses",
        "workflowRuns",
        "workflows",
        "journal",
        "ledgerAccounts",
        "notifications",
        "tasks",
      ]);
      toast.success(approve ? "Approved" : "Rejected");
      setOpen(false);
    } catch (e) {
      const se = toServiceError(e);
      setError(se.message || ERROR_TITLES[se.code]);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <span onClickCapture={() => setOpen(true)}>{trigger}</span>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{approval.title}</DialogTitle>
            <DialogDescription>
              {approval.module} · requested by {personName(approval.requestedBy)}{" "}
              {relativeTime(approval.at, now())}
              {approval.amount && (
                <>
                  {" "}
                  ·{" "}
                  <span className="font-medium text-foreground">
                    {formatMoney(approval.amount, { cents: true })}
                  </span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {approval.href && approval.href !== "/" && (
            <Link
              to={approval.href}
              className="text-xs text-brand hover:underline"
              onClick={() => setOpen(false)}
            >
              Open the related record
            </Link>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor={`note-${approval.id}`}>Note (required to reject)</Label>
            <Textarea
              id={`note-${approval.id}`}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => void decide(false)} disabled={!!busy}>
              {busy === "reject" && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Reject
            </Button>
            <Button onClick={() => void decide(true)} disabled={!!busy}>
              {busy === "approve" && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
