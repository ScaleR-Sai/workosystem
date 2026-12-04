import { describe, expect, it } from "vitest";
import { invoiceOutstanding, isBalanced, pipelineTotals, receivablesSummary, taskBucket } from "@/lib/rules";
import type { Invoice, Task } from "@/lib/domain/types";

const m = (n: number) => ({ amountMinor: n, currency: "ZAR" as const });
const inv = (status: Invoice["status"], total: number, paid: number): Invoice => ({ id: "x", number: "x", clientId: "c", issued: "2026-01-01", due: "2026-01-30", status, total: m(total), paid: m(paid) });
const task = (p: Partial<Task>): Task => ({ id: "t", title: "t", projectId: null, assigneeId: "u", state: "todo", priority: "low", due: null, estimateH: null, actualH: 0, subtasks: { done: 0, total: 0 }, ...p });
const NOW = "2026-12-04T09:00:00Z";

describe("finance rules", () => {
  it("partial payment leaves the remainder outstanding", () => expect(invoiceOutstanding(inv("partially_paid", 1000, 400)).amountMinor).toBe(600));
  it("refunded and draft invoices are not receivable", () => {
    expect(invoiceOutstanding(inv("refunded", 1000, 1000)).amountMinor).toBe(0);
    expect(invoiceOutstanding(inv("draft", 1000, 0)).amountMinor).toBe(0);
  });
  it("keeps paid and pending separate", () => {
    const s = receivablesSummary([inv("paid", 500, 500), inv("pending", 300, 0), inv("overdue", 200, 0)]);
    expect(s).toEqual({ paidMinor: 500, outstandingMinor: 500, overdueMinor: 200 });
  });
  it("journal entries must balance", () => {
    expect(isBalanced({ lines: [{ account: "a", debitMinor: 10, creditMinor: 0 }, { account: "b", debitMinor: 0, creditMinor: 10 }] })).toBe(true);
    expect(isBalanced({ lines: [{ account: "a", debitMinor: 10, creditMinor: 0 }, { account: "b", debitMinor: 0, creditMinor: 9 }] })).toBe(false);
  });
});

describe("pipeline", () => {
  it("excludes won and lost from open value and weights by probability", () => {
    const stages = [{ id: "a", order: 1, label: "a", probability: 50, verified: false }, { id: "w", order: 2, label: "w", probability: 100, isWon: true, verified: false }, { id: "l", order: 3, label: "l", probability: 0, isLost: true, verified: false }];
    const base = { title: "", clientId: null, leadId: null, ownerId: "u", nextFollowUp: null, updatedAt: NOW, source: "" };
    const t = pipelineTotals([{ ...base, id: "1", stageId: "a", value: m(1000), probability: null }, { ...base, id: "2", stageId: "a", value: m(1000), probability: 10 }, { ...base, id: "3", stageId: "w", value: m(700), probability: 100 }, { ...base, id: "4", stageId: "l", value: m(900), probability: 0 }], stages);
    expect(t).toEqual({ openMinor: 2000, weightedMinor: 600, wonMinor: 700 });
  });
});

describe("task buckets", () => {
  it("separates overdue, blocked and awaiting external", () => {
    expect(taskBucket(task({ due: "2026-12-01" }), NOW)).toBe("overdue");
    expect(taskBucket(task({ due: "2026-12-01", state: "blocked" }), NOW)).toBe("blocked");
    expect(taskBucket(task({ due: "2026-12-01", state: "awaiting_external" }), NOW)).toBe("awaiting_external");
    expect(taskBucket(task({ due: "2026-12-01", state: "done" }), NOW)).toBe("done");
    expect(taskBucket(task({ due: "2026-12-04" }), NOW)).toBe("due_today");
  });
});
