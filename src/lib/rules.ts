/**
 * Display-side calculations. These mirror backend contracts (docs/API_CONTRACTS.md §Calculations)
 * and never act as the source of financial truth.
 */
import type { Deal, Invoice, JournalEntry, Money, PipelineStage, Task } from "./domain/types";
import { daysBetween } from "./format";

/** Outstanding = total − paid, never negative. Void/refunded/draft invoices are not receivable. */
export function invoiceOutstanding(inv: Invoice): Money {
  if (inv.status === "void" || inv.status === "refunded" || inv.status === "draft") return { ...inv.total, amountMinor: 0 };
  return { ...inv.total, amountMinor: Math.max(0, inv.total.amountMinor - inv.paid.amountMinor) };
}

/** Paid and pending amounts are reported separately, never mixed. */
export function receivablesSummary(invoices: Invoice[]) {
  let paid = 0, outstanding = 0, overdue = 0;
  for (const i of invoices) {
    if (i.status === "refunded" || i.status === "void") continue;
    paid += i.paid.amountMinor;
    const o = invoiceOutstanding(i).amountMinor;
    outstanding += o;
    if (i.status === "overdue") overdue += o;
  }
  return { paidMinor: paid, outstandingMinor: outstanding, overdueMinor: overdue };
}

/** Weighted value uses the deal's own probability, falling back to the stage's. Won/lost stages excluded from open pipeline. */
export function pipelineTotals(deals: Deal[], stages: PipelineStage[]) {
  const byId = new Map(stages.map((s) => [s.id, s]));
  let open = 0, weighted = 0, won = 0;
  for (const d of deals) {
    const s = byId.get(d.stageId);
    if (!s) continue;
    if (s.isWon) { won += d.value.amountMinor; continue; }
    if (s.isLost) continue;
    open += d.value.amountMinor;
    const p = d.probability ?? s.probability ?? 0;
    weighted += Math.round((d.value.amountMinor * p) / 100);
  }
  return { openMinor: open, weightedMinor: weighted, wonMinor: won };
}

/** A journal entry is postable only when debits equal credits and both are positive. */
export function isBalanced(entry: Pick<JournalEntry, "lines">) {
  const d = entry.lines.reduce((a, l) => a + l.debitMinor, 0);
  const c = entry.lines.reduce((a, l) => a + l.creditMinor, 0);
  return d > 0 && d === c;
}

/** Overdue ≠ blocked ≠ awaiting external: each is its own bucket. Done tasks are never overdue. */
export function taskBucket(t: Task, now: string): "done" | "blocked" | "awaiting_external" | "overdue" | "due_today" | "upcoming" | "no_date" {
  if (t.state === "done") return "done";
  if (t.state === "blocked") return "blocked";
  if (t.state === "awaiting_external") return "awaiting_external";
  if (!t.due) return "no_date";
  const d = daysBetween(now, t.due);
  if (d < 0) return "overdue";
  if (t.due.slice(0, 10) === now.slice(0, 10)) return "due_today";
  return "upcoming";
}
