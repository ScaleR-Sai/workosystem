import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackendNotice, ControlCentreNote, DevDataBadge, Metric, PageHeader, Panel, Pill, backendAction, personName, type Tone } from "@/components/workos/primitives";
import { DataTable } from "@/components/workos/data-table";
import { ensure, pageHead, useList } from "@/lib/page";
import { formatDate, formatMoney } from "@/lib/format";
import { invoiceOutstanding, isBalanced, receivablesSummary } from "@/lib/rules";
import type { TxnStatus } from "@/lib/domain/types";

export const Route = createFileRoute("/finance")({
  head: () => pageHead("Finance", "Invoices, expenses, double-entry ledger, statements and cash position."),
  loader: ({ context }) => ensure(context.queryClient, "invoices", "expenses", "ledgerAccounts", "journal", "cashSeries", "clients"),
  component: Finance,
});
const tone: Record<TxnStatus, Tone> = { draft: "neutral", pending: "info", partially_paid: "warning", paid: "success", overdue: "danger", void: "neutral", refunded: "neutral" };
const z = (n: number) => formatMoney({ amountMinor: n, currency: "ZAR" });

function Finance() {
  const inv = useList("invoices"), exp = useList("expenses"), acc = useList("ledgerAccounts"), jr = useList("journal"), cash = useList("cashSeries"), clients = useList("clients");
  const r = receivablesSummary(inv);
  const bank = acc.find((a) => a.code === "1000")!;
  const burn = Math.round(cash.slice(-3, -1).reduce((a, c) => a + c.outflow, 0) / 2);
  const income = acc.filter((a) => a.type === "income").reduce((a, b) => a + b.balance.amountMinor, 0);
  const expense = acc.filter((a) => a.type === "expense").reduce((a, b) => a + b.balance.amountMinor, 0);
  const debitNormal = (t: string) => t === "asset" || t === "expense";
  return (
    <div>
      <PageHeader title="Finance" description="Paid and pending amounts are always shown separately." eyebrow={<DevDataBadge />}
        actions={<><Button variant="outline" size="sm" onClick={() => backendAction("Export CSV")}>Export CSV</Button><Button size="sm" onClick={() => backendAction("Create invoice")}>New invoice</Button></>} />
      <div className="mb-4"><BackendNotice>All postings, balances and statements will be calculated and enforced by the backend (atomic, idempotent). Figures here are display-only and not authoritative.</BackendNotice></div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Cash position" value={formatMoney(bank.balance, { compact: true })} hint={`Operating account`} />
        <Metric label="Monthly burn (avg)" value={`R ${burn}k`} hint={`Runway ≈ ${Math.round(bank.balance.amountMinor / 100 / (burn * 1000))} months`} />
        <Metric label="Outstanding receivables" value={formatMoney({ amountMinor: r.outstandingMinor, currency: "ZAR" }, { compact: true })} tone="warning" />
        <Metric label="Overdue" value={formatMoney({ amountMinor: r.overdueMinor, currency: "ZAR" }, { compact: true })} tone="danger" />
      </div>
      <Tabs defaultValue="invoices">
        <TabsList className="flex-wrap"><TabsTrigger value="invoices">Invoices</TabsTrigger><TabsTrigger value="expenses">Expenses & approvals</TabsTrigger><TabsTrigger value="ledger">Ledger</TabsTrigger><TabsTrigger value="journal">Journal</TabsTrigger><TabsTrigger value="statements">Statements</TabsTrigger><TabsTrigger value="cash">Cash flow</TabsTrigger></TabsList>
        <TabsContent value="invoices"><Panel><DataTable rows={inv} columns={[
          { key: "n", header: "Invoice", cell: (i) => <div><div className="font-medium tabular">{i.number}</div><div className="text-xs text-muted-foreground">{clients.find((c) => c.id === i.clientId)?.name}</div></div> },
          { key: "s", header: "Status", cell: (i) => <Pill tone={tone[i.status]} dot>{i.status.replace("_", " ")}</Pill> },
          { key: "d", header: "Due", cell: (i) => formatDate(i.due) },
          { key: "t", header: "Total", align: "right", cell: (i) => formatMoney(i.total) },
          { key: "p", header: "Paid", align: "right", cell: (i) => formatMoney(i.paid) },
          { key: "o", header: "Outstanding", align: "right", cell: (i) => formatMoney(invoiceOutstanding(i)) },
          { key: "a", header: "", cell: (i) => i.status !== "paid" && i.status !== "refunded" && <Button size="sm" variant="ghost" className="h-7" onClick={() => backendAction("Record payment")}>Record payment</Button> },
        ]} /></Panel></TabsContent>
        <TabsContent value="expenses"><Panel><DataTable rows={exp} columns={[
          { key: "d", header: "Expense", cell: (e) => <div><div className="font-medium">{e.description}</div><div className="text-xs text-muted-foreground">{e.category} · {personName(e.submittedBy)}</div></div> },
          { key: "s", header: "Status", cell: (e) => <Pill tone={e.status === "pending_approval" ? "warning" : e.status === "rejected" ? "danger" : "success"}>{e.status.replace("_", " ")}</Pill> },
          { key: "a", header: "Amount", align: "right", cell: (e) => formatMoney(e.amount) },
          { key: "x", header: "", cell: (e) => e.status === "pending_approval" && <div className="flex gap-1"><Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Approve expense")}>Approve</Button><Button size="sm" variant="ghost" className="h-7" onClick={() => backendAction("Reject expense")}>Reject</Button></div> },
        ]} /></Panel></TabsContent>
        <TabsContent value="ledger"><Panel title="Chart of accounts & trial balance"><DataTable rows={acc.map((a) => ({ ...a, id: a.code }))} columns={[
          { key: "c", header: "Code", cell: (a) => <span className="tabular">{a.code}</span> }, { key: "n", header: "Account", cell: (a) => a.name }, { key: "t", header: "Type", cell: (a) => <Pill>{a.type}</Pill> },
          { key: "d", header: "Debit", align: "right", cell: (a) => debitNormal(a.type) ? formatMoney(a.balance) : "" }, { key: "k", header: "Credit", align: "right", cell: (a) => !debitNormal(a.type) ? formatMoney(a.balance) : "" },
        ]} /></Panel></TabsContent>
        <TabsContent value="journal"><Panel><DataTable rows={jr} columns={[
          { key: "d", header: "Date", cell: (j) => formatDate(j.date) }, { key: "m", header: "Memo", cell: (j) => <div>{j.memo}<div className="text-xs text-muted-foreground">{j.lines.map((l) => `${l.account} ${l.debitMinor ? "Dr " + z(l.debitMinor) : "Cr " + z(l.creditMinor)}`).join(" · ")}</div></div> },
          { key: "s", header: "Source", cell: (j) => <Pill>{j.source}</Pill> }, { key: "b", header: "Balanced", cell: (j) => isBalanced(j) ? <Pill tone="success">Balanced</Pill> : <Pill tone="danger">Unbalanced</Pill> },
        ]} /></Panel></TabsContent>
        <TabsContent value="statements"><div className="grid gap-4 md:grid-cols-2">
          <Panel title="Income statement (YTD)"><dl className="grid gap-2 p-4 text-sm"><div className="flex justify-between"><dt>Revenue</dt><dd className="tabular">{z(income)}</dd></div><div className="flex justify-between"><dt>Expenses</dt><dd className="tabular">({z(expense)})</dd></div><div className="flex justify-between border-t pt-2 font-semibold"><dt>Net</dt><dd className={`tabular ${income - expense < 0 ? "text-destructive" : "text-success"}`}>{z(income - expense)}</dd></div></dl></Panel>
          <Panel title="Balance sheet"><dl className="grid gap-2 p-4 text-sm">{(["asset", "liability", "equity"] as const).map((t) => <div key={t} className="flex justify-between capitalize"><dt>{t}s</dt><dd className="tabular">{z(acc.filter((a) => a.type === t).reduce((s, a) => s + a.balance.amountMinor, 0))}</dd></div>)}</dl><div className="px-4 pb-4"><BackendNotice>Retained earnings and period close will be produced by the backend.</BackendNotice></div></Panel>
        </div></TabsContent>
        <TabsContent value="cash"><Panel title="Cash in vs out (R thousand)"><div className="h-64 p-4"><ResponsiveContainer><AreaChart data={cash}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={11} /><YAxis stroke="var(--muted-foreground)" fontSize={11} /><RTooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", fontSize: 12 }} /><Area dataKey="inflow" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.2} /><Area dataKey="outflow" stroke="var(--chart-5)" fill="var(--chart-5)" fillOpacity={0.15} /></AreaChart></ResponsiveContainer></div></Panel></TabsContent>
      </Tabs>
      <div className="mt-6"><ControlCentreNote items={["Financial permissions", "Reconciliation monitoring", "Sensitive-operation audit trail", "Period close & locks"]} /></div>
    </div>
  );
}
