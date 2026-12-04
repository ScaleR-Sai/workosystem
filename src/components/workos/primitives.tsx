import type { ReactNode } from "react";
import { FlaskConical, ServerOff, ShieldCheck, Inbox } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { people } from "@/lib/services/fixtures";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";
const toneCls: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-brand-soft text-brand",
  success: "bg-success/12 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-destructive/12 text-destructive",
  info: "bg-info/12 text-info",
};
export function Pill({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function DevDataBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-warning/50 px-2 py-0.5 text-[11px] font-medium text-warning">
          <FlaskConical className="size-3" /> Development data
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">Fictional sample records for building the interface. Nothing here is live business data, and changes are not saved.</TooltipContent>
    </Tooltip>
  );
}

export function BackendNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-dashed bg-surface-2/60 px-3 py-2.5 text-xs text-muted-foreground">
      <ServerOff className="mt-0.5 size-3.5 shrink-0 text-warning" />
      <div>{children}</div>
    </div>
  );
}

export function ControlCentreNote({ items }: { items: string[] }) {
  return (
    <div className="rounded-lg border bg-surface px-4 py-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><ShieldCheck className="size-3.5 text-brand" /> Administered in Control Centre</div>
      <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
        {items.map((i) => <li key={i} className="flex gap-2"><span className="text-brand">›</span>{i}</li>)}
      </ul>
    </div>
  );
}

export function Panel({ title, action, children, className, description }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; description?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{title}</h2>
            {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Metric({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone | undefined }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("tabular mt-1 text-xl font-semibold", tone === "danger" && "text-destructive", tone === "warning" && "text-warning", tone === "success" && "text-success")}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 grid size-10 place-items-center rounded-full bg-muted"><Inbox className="size-5 text-muted-foreground" /></div>
      <div className="text-sm font-medium">{title}</div>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Avatar({ id, size = "sm" }: { id: string | null | "automation"; size?: "sm" | "md" }) {
  const p = id ? people.find((x) => x.id === id) : undefined;
  const label = id === "automation" ? "⚙" : p?.initials ?? "—";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("inline-grid shrink-0 place-items-center rounded-full bg-accent font-medium text-accent-foreground ring-2 ring-background", size === "sm" ? "size-6 text-[10px]" : "size-8 text-xs")}>{label}</span>
      </TooltipTrigger>
      <TooltipContent>{id === "automation" ? "Automation" : p ? `${p.name} · ${p.title}` : "Unassigned"}</TooltipContent>
    </Tooltip>
  );
}
export const personName = (id: string | null) => (id ? people.find((p) => p.id === id)?.name ?? "Unknown person" : "Unassigned");

/** Every write goes through here until the backend exists, so users get honest feedback. */
export function backendAction(operation: string) {
  toast.info(`${operation} — not saved`, { description: "This action needs the WorkOSystem backend, which is not connected yet. Nothing was changed." });
}

export function Bar({ value, tone = "brand" }: { value: number; tone?: Tone }) {
  const c = tone === "danger" ? "bg-destructive" : tone === "warning" ? "bg-warning" : tone === "success" ? "bg-success" : "bg-brand";
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", c)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}
