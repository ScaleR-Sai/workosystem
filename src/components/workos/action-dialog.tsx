import {
  cloneElement,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CURRENCIES, ERROR_TITLES, parseAmountToMinor, type Permission } from "@/contracts";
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
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/components/shell/session";
import {
  invalidate,
  listQuery,
  mutate,
  toServiceError,
  type ResourceKey,
} from "@/lib/services/api";
import { cn } from "@/lib/utils";

/**
 * One form component for every write in WorkOSystem. Each submission calls a checked backend RPC
 * with an idempotency key (a retry of the same submission reuses it, so a double click or a flaky
 * network never creates duplicates). The backend validates, authorises and audits; the form only
 * does the client-side checks needed to give quick feedback.
 */

type RefResource =
  | "people"
  | "clients"
  | "projects"
  | "pipelineStages"
  | "packages"
  | "systems"
  | "campaigns"
  | "ledgerAccounts"
  | "invoices";
export type FieldSpec = {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
} & (
  | { type: "text" | "textarea" | "email" | "date" | "datetime" }
  | { type: "number"; min?: number; max?: number; step?: number }
  | { type: "money" }
  | { type: "checkbox" }
  | { type: "tags" }
  | { type: "select"; options: { value: string; label: string }[] }
  | { type: "ref"; resource: RefResource; filter?: (row: Record<string, unknown>) => boolean }
  | { type: "refs"; resource: "people" }
);

type Values = Record<string, string | boolean | string[] | { amount: string; currency: string }>;

const refLabel = (resource: RefResource, r: Record<string, unknown>): string => {
  switch (resource) {
    case "ledgerAccounts":
      return `${String(r["code"])} · ${String(r["name"])}`;
    case "pipelineStages":
      return String(r["label"]);
    case "invoices":
      return String(r["number"]);
    default:
      return String(r["name"] ?? r["title"] ?? r["id"]);
  }
};
const refValue = (resource: RefResource, r: Record<string, unknown>) =>
  String(resource === "ledgerAccounts" ? r["code"] : r["id"]);

export function toInitial(fields: FieldSpec[], initial: Record<string, unknown> = {}): Values {
  const v: Values = {};
  for (const f of fields) {
    const x = initial[f.name];
    if (f.type === "checkbox") v[f.name] = Boolean(x);
    else if (f.type === "tags")
      v[f.name] = Array.isArray(x) ? (x as string[]).join(", ") : String(x ?? "");
    else if (f.type === "refs") v[f.name] = Array.isArray(x) ? (x as string[]) : [];
    else if (f.type === "money") {
      const m = x as { amountMinor?: number; currency?: string } | undefined;
      v[f.name] = {
        amount: m?.amountMinor != null ? (m.amountMinor / 100).toFixed(2) : "",
        currency: m?.currency ?? "ZAR",
      };
    } else if (f.type === "datetime" && typeof x === "string") {
      const d = new Date(x);
      v[f.name] = new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    } else v[f.name] = x == null ? "" : String(x);
  }
  return v;
}

/** Converts form values to the RPC payload; returns field errors instead when invalid. */
export function toPayload(
  fields: FieldSpec[],
  values: Values,
): { payload: Record<string, unknown> } | { errors: Record<string, string> } {
  const out: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.name];
    const empty = v === "" || v === undefined || (Array.isArray(v) && v.length === 0);
    if (f.type === "checkbox") {
      out[f.name] = Boolean(v);
      continue;
    }
    if (f.type === "money") {
      const m = v as { amount: string; currency: string };
      if (!m.amount.trim()) {
        if (f.required) errors[f.name] = "Enter an amount.";
        continue;
      }
      const minor = parseAmountToMinor(m.amount);
      if (minor === null || minor < 0) {
        errors[f.name] = "Enter a valid amount, e.g. 1250.00";
        continue;
      }
      out[f.name] = { amountMinor: minor, currency: m.currency };
      continue;
    }
    if (empty) {
      if (f.required) errors[f.name] = "Required.";
      continue;
    }
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n)) errors[f.name] = "Enter a number.";
      else if (f.min !== undefined && n < f.min) errors[f.name] = `Must be at least ${f.min}.`;
      else if (f.max !== undefined && n > f.max) errors[f.name] = `Must be at most ${f.max}.`;
      else out[f.name] = n;
    } else if (f.type === "tags")
      out[f.name] = String(v)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    else if (f.type === "datetime") {
      const d = new Date(String(v));
      if (Number.isNaN(d.getTime())) errors[f.name] = "Enter a valid date and time.";
      else out[f.name] = d.toISOString();
    } else if (f.type === "email") {
      const s = String(v).trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)) errors[f.name] = "Enter a valid email address.";
      else out[f.name] = s;
    } else out[f.name] = typeof v === "string" ? v.trim() : v;
  }
  return Object.keys(errors).length ? { errors } : { payload: out };
}

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

function RefSelect({
  id,
  field,
  value,
  onChange,
}: {
  id: string;
  field: Extract<FieldSpec, { type: "ref" }>;
  value: string;
  onChange: (v: string) => void;
}) {
  const q = useQuery(listQuery(field.resource));
  const rows = ((q.data ?? []) as unknown as Record<string, unknown>[]).filter((r) =>
    field.filter
      ? field.filter(r)
      : field.resource === "people"
        ? r["accountStatus"] === "active"
        : field.resource === "clients"
          ? r["status"] !== "archived"
          : true,
  );
  return (
    <select
      id={id}
      className={selectCls}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={undefined}
      disabled={q.isPending}
    >
      <option value="">
        {q.isPending
          ? "Loading…"
          : q.isError
            ? "Couldn't load options"
            : field.required
              ? "Select…"
              : "None"}
      </option>
      {rows.map((r) => (
        <option key={refValue(field.resource, r)} value={refValue(field.resource, r)}>
          {refLabel(field.resource, r)}
        </option>
      ))}
    </select>
  );
}

function PeoplePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const q = useQuery(listQuery("people"));
  const rows = (q.data ?? []).filter((p) => p.accountStatus === "active");
  return (
    <div className="max-h-40 overflow-y-auto rounded-md border p-2">
      {q.isPending && <div className="text-xs text-muted-foreground">Loading…</div>}
      {rows.map((p) => (
        <label key={p.id} className="flex items-center gap-2 py-0.5 text-sm">
          <input
            type="checkbox"
            checked={value.includes(p.id)}
            onChange={(e) =>
              onChange(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))
            }
          />
          {p.name}
        </label>
      ))}
    </div>
  );
}

export interface ActionDialogProps<R> {
  fn: string;
  title: string;
  description?: ReactNode;
  fields: FieldSpec[];
  initial?: Record<string, unknown>;
  /** Merged into the payload (ids, fixed values). */
  fixed?: Record<string, unknown>;
  /** Final adjustment of the payload before sending. */
  transform?: (p: Record<string, unknown>) => Record<string, unknown>;
  invalidates: readonly ResourceKey[];
  submitLabel?: string;
  destructive?: boolean;
  success?: string | ((r: R) => string);
  onDone?: (r: R) => void;
  trigger?: ReactElement<{ onClick?: () => void; disabled?: boolean }>;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  /** Hide behind a permission: shows the trigger disabled with an explanation when missing. */
  permission?: Permission;
}

export function ActionDialog<R = Record<string, unknown>>(props: ActionDialogProps<R>) {
  const {
    fn,
    title,
    description,
    fields,
    initial,
    fixed,
    transform,
    invalidates,
    submitLabel = "Save",
    destructive,
    success,
    onDone,
    trigger,
    permission,
  } = props;
  const [innerOpen, setInnerOpen] = useState(false);
  const open = props.open ?? innerOpen;
  const setOpen = props.onOpenChange ?? setInnerOpen;
  const [values, setValues] = useState<Values>(() => toInitial(fields, initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const qc = useQueryClient();
  const base = useId();
  const { state } = useSession();
  const allowed = !permission || (state.status === "ready" && state.can(permission));

  useEffect(() => {
    if (open) {
      setValues(toInitial(fields, initial));
      setErrors({});
      setFormError(null);
      setKey(crypto.randomUUID());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = toPayload(fields, values);
    if ("errors" in r) {
      setErrors(r.errors);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      const payload = { ...r.payload, ...fixed };
      const res = await mutate<R>(fn, transform ? transform(payload) : payload, key);
      invalidate(qc, invalidates);
      setOpen(false);
      toast.success(typeof success === "function" ? success(res) : (success ?? `${title} — saved`));
      onDone?.(res);
    } catch (err) {
      const se = toServiceError(err);
      // A validation or conflict error means the request was refused; a new attempt gets a new key.
      if (se.code === "validation" || se.code === "conflict" || se.code === "forbidden")
        setKey(crypto.randomUUID());
      setFormError(
        se.code === "conflict"
          ? `${se.message} Someone may have changed this record — close and reopen to see the latest.`
          : se.message || ERROR_TITLES[se.code],
      );
    } finally {
      setBusy(false);
    }
  }

  const set = (name: string, v: Values[string]) => setValues((x) => ({ ...x, [name]: v }));

  const triggerEl = trigger ? (
    allowed ? (
      cloneElement(trigger, { onClick: () => setOpen(true) })
    ) : (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0}>{cloneElement(trigger, { disabled: true })}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          Your role doesn't allow this ({permission}). Ask an administrator if you need it.
        </TooltipContent>
      </Tooltip>
    )
  ) : null;

  return (
    <>
      {triggerEl}
      <Dialog open={open && allowed} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <form onSubmit={submit} className="grid gap-3" noValidate>
            {fields.map((f) => {
              const id = `${base}-${f.name}`;
              const err = errors[f.name];
              const v = values[f.name];
              return (
                <div
                  key={f.name}
                  className={cn("grid gap-1.5", f.type === "checkbox" && "flex items-center gap-2")}
                >
                  {f.type !== "checkbox" && (
                    <Label htmlFor={id}>
                      {f.label}
                      {f.required && <span className="text-destructive"> *</span>}
                    </Label>
                  )}
                  {f.type === "textarea" ? (
                    <Textarea
                      id={id}
                      value={v as string}
                      placeholder={f.placeholder}
                      onChange={(e) => set(f.name, e.target.value)}
                      aria-invalid={!!err}
                      rows={4}
                    />
                  ) : f.type === "select" ? (
                    <select
                      id={id}
                      className={selectCls}
                      value={v as string}
                      onChange={(e) => set(f.name, e.target.value)}
                    >
                      {!f.required && <option value="">—</option>}
                      {f.required && !v && <option value="">Select…</option>}
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === "ref" ? (
                    <RefSelect
                      id={id}
                      field={f}
                      value={v as string}
                      onChange={(x) => set(f.name, x)}
                    />
                  ) : f.type === "refs" ? (
                    <PeoplePicker value={v as string[]} onChange={(x) => set(f.name, x)} />
                  ) : f.type === "checkbox" ? (
                    <>
                      <input
                        id={id}
                        type="checkbox"
                        checked={v as boolean}
                        onChange={(e) => set(f.name, e.target.checked)}
                      />
                      <Label htmlFor={id}>{f.label}</Label>
                    </>
                  ) : f.type === "money" ? (
                    <div className="flex gap-2">
                      <Input
                        id={id}
                        inputMode="decimal"
                        placeholder="0.00"
                        value={(v as { amount: string }).amount}
                        aria-invalid={!!err}
                        onChange={(e) =>
                          set(f.name, {
                            ...(v as { amount: string; currency: string }),
                            amount: e.target.value,
                          })
                        }
                      />
                      <select
                        aria-label={`${f.label} currency`}
                        className={cn(selectCls, "w-24")}
                        value={(v as { currency: string }).currency}
                        onChange={(e) =>
                          set(f.name, {
                            ...(v as { amount: string; currency: string }),
                            currency: e.target.value,
                          })
                        }
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <Input
                      id={id}
                      value={v as string}
                      placeholder={f.type === "tags" ? "comma, separated" : f.placeholder}
                      aria-invalid={!!err}
                      type={
                        f.type === "date"
                          ? "date"
                          : f.type === "datetime"
                            ? "datetime-local"
                            : f.type === "number"
                              ? "number"
                              : f.type === "email"
                                ? "email"
                                : "text"
                      }
                      {...(f.type === "number"
                        ? { min: f.min, max: f.max, step: f.step ?? "any" }
                        : {})}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}
                  {f.hint && !err && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
                  {err && (
                    <p className="text-[11px] text-destructive" role="alert">
                      {err}
                    </p>
                  )}
                </div>
              );
            })}
            {formError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={destructive ? "destructive" : "default"}
                disabled={busy}
              >
                {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** One-click write (complete a task, mark read…) with error feedback. */
export function useRun() {
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  async function run<R = Record<string, unknown>>(
    fn: string,
    p: Record<string, unknown>,
    invalidates: readonly ResourceKey[],
    opts: { success?: string; tag?: string } = {},
  ): Promise<R | null> {
    setPending(opts.tag ?? fn);
    try {
      const r = await mutate<R>(fn, p);
      invalidate(qc, invalidates);
      if (opts.success) toast.success(opts.success);
      return r;
    } catch (e) {
      const se = toServiceError(e);
      toast.error(ERROR_TITLES[se.code], { description: se.message });
      return null;
    } finally {
      setPending(null);
    }
  }
  return { run, pending };
}

/** A control that needs a provider or decision that isn't available yet: visible, disabled, explained. */
export function Unavailable({
  children,
  reason,
}: {
  children: ReactElement<{ disabled?: boolean }>;
  reason: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0}>{cloneElement(children, { disabled: true })}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

/** Download already-loaded rows as CSV (client-side; respects what the user can already see). */
/** CSV text for rows; cells that a spreadsheet would run as formulas are neutralised. */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  const cell = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}

/** Download already-loaded rows as CSV (client-side; contains only what the user can already see). */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) {
    toast.info("Nothing to export");
    return;
  }
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}
