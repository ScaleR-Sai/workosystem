import { useState, type ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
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
import { invalidate, mutate, toServiceError } from "@/lib/services/api";

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export const LEAD_COLUMNS = ["name", "company", "email", "source"] as const;
export const MAX_IMPORT_ROWS = 500;

/** Maps CSV rows (with a header row) to lead payloads; reports rows that can't be imported. */
export function leadsFromCsv(text: string): {
  leads: Record<string, string>[];
  problems: string[];
} {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  const problems: string[] = [];
  if (!rows.length) return { leads: [], problems: ["The file is empty."] };
  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  if (!header.includes("name"))
    return {
      leads: [],
      problems: ['The first row must be a header with at least a "name" column.'],
    };
  const body = rows.slice(1);
  if (body.length > MAX_IMPORT_ROWS)
    problems.push(`Only the first ${MAX_IMPORT_ROWS} rows are imported at a time.`);
  const leads: Record<string, string>[] = [];
  body.slice(0, MAX_IMPORT_ROWS).forEach((r, i) => {
    const o: Record<string, string> = {};
    for (const c of LEAD_COLUMNS) {
      const idx = header.indexOf(c);
      if (idx >= 0 && r[idx]?.trim()) o[c] = r[idx]!.trim();
    }
    if (!o["name"]) problems.push(`Row ${i + 2}: missing name — skipped.`);
    else leads.push(o);
  });
  return { leads, problems };
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export function ImportLeadsDialog({
  trigger,
}: {
  trigger: ReactElement<{ onClick?: () => void }>;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; failed: string[] } | null>(null);
  const qc = useQueryClient();
  const parsed = text ? leadsFromCsv(text) : null;

  async function run() {
    if (!text || !parsed) return;
    setBusy(true);
    const hash = await sha256(text);
    const failed: string[] = [];
    let done = 0;
    for (const [i, lead] of parsed.leads.entries()) {
      try {
        // Same file + same row → same key, so re-running an import never duplicates leads.
        await mutate("create_lead", lead, `lead-import:${hash}:${i}`);
        done++;
      } catch (e) {
        failed.push(`${lead["name"]}: ${toServiceError(e).message}`);
      }
      setProgress({ done, failed: [...failed] });
    }
    invalidate(qc, ["leads"]);
    setBusy(false);
    toast[failed.length ? "warning" : "success"](
      `Imported ${done} lead${done === 1 ? "" : "s"}${failed.length ? `, ${failed.length} failed` : ""}`,
    );
  }

  return (
    <>
      <span
        onClickCapture={() => {
          setOpen(true);
          setText(null);
          setProgress(null);
        }}
      >
        {trigger}
      </span>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Import leads from CSV</DialogTitle>
            <DialogDescription>
              Columns: name (required), company, email, source. Each row is checked for duplicates;
              running the same file twice does not create duplicates.
            </DialogDescription>
          </DialogHeader>
          <Input
            type="file"
            accept=".csv,text/csv"
            aria-label="CSV file"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setProgress(null);
              setText(f ? await f.text() : null);
            }}
          />
          {parsed && (
            <div className="text-xs">
              <p>
                {parsed.leads.length} lead{parsed.leads.length === 1 ? "" : "s"} ready to import.
              </p>
              {parsed.problems.length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-warning">
                  {parsed.problems.slice(0, 8).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {progress && (
            <div className="text-xs" role="status">
              <p>
                {progress.done} imported
                {progress.failed.length ? `, ${progress.failed.length} failed` : ""}.
              </p>
              {progress.failed.length > 0 && (
                <ul className="mt-1 max-h-32 list-disc overflow-y-auto pl-4 text-destructive">
                  {progress.failed.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Close
            </Button>
            <Button onClick={() => void run()} disabled={busy || !parsed?.leads.length}>
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
