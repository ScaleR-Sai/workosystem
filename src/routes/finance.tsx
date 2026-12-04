import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactElement } from "react";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Loader2, MoreHorizontal, Plus, Trash2 } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BackendNotice,
  ControlCentreNote,
  EmptyState,
  Metric,
  PageHeader,
  Panel,
  Pill,
  usePersonName,
  type Tone,
} from "@/components/workos/primitives";
import { ActionDialog, downloadCsv } from "@/components/workos/action-dialog";
import { ApprovalDialog } from "@/components/workos/approval-dialog";
import { NewInvoiceDialog } from "@/components/workos/forms";
import { DataTable } from "@/components/workos/data-table";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { invalidate, mutate, toServiceError, today } from "@/lib/services/api";
import {
  CURRENCIES,
  formatDate,
  formatMoney,
  invoiceOutstanding,
  isBalanced,
  parseAmountToMinor,
  type Currency,
  type Invoice,
  type JournalLine,
  type LedgerAccount,
  type TxnStatus,
} from "@/contracts";

const TABS = [
  "invoices",
  "expenses",
  "ledger",
  "journal",
  "statements",
  "cash",
  "periods",
] as const;
export const Route = createFileRoute("/finance")({
  validateSearch: z.object({ tab: z.enum(TABS).optional(), focus: z.string().uuid().optional() }),
  head: () =>
    pageHead("Finance", "Invoices, expenses, double-entry ledger, statements and cash position."),
  loader: ({ context }) =>
    ensure(
      context.queryClient,
      "invoices",
      "expenses",
      "ledgerAccounts",
      "journal",
      "cashFlow",
      "clients",
      "receivables",
      "periods",
      "approvals",
      "config",
    ),
  component: Finance,
});
const tone: Record<TxnStatus, Tone> = {
  draft: "neutral",
  pending: "info",
  partially_paid: "warning",
  paid: "success",
  overdue: "danger",
  void: "neutral",
  refunded: "neutral",
};
const REFRESH = [
  "invoices",
  "receivables",
  "journal",
  "ledgerAccounts",
  "cashFlow",
  "clients",
  "payments",
] as const;

function Finance() {
  const { tab = "invoices", focus } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { can, userId } = useMe();
  const personName = usePersonName();
  const inv = useList("invoices"),
    exp = useList("expenses"),
    acc = useList("ledgerAccounts"),
    jr = useList("journal"),
    cash = useList("cashFlow"),
    clients = useList("clients"),
    recvRows = useList("receivables"),
    periods = useList("periods"),
    approvals = useList("approvals"),
    config = useList("config");
  const accounts = (config.find((c) => c.key === "finance.accounts")?.value ?? {}) as Record<
    string,
    string
  >;
  const currency = ((config.find((c) => c.key === "company.default_currency")?.value as
    string | undefined) ?? "ZAR") as Currency;
  const z = (n: number) => formatMoney({ amountMinor: n, currency }, { cents: true });
  const r = recvRows.find((x) => x.currency === currency) ?? {
    paidMinor: 0,
    outstandingMinor: 0,
    overdueMinor: 0,
    currency,
  };
  const bank = acc.find((a) => a.code === (accounts["bank"] ?? "1000"));
  // Average monthly outflow over the last three complete months (the current month is partial).
  const complete = cash.slice(-4, -1);
  const burn = complete.length
    ? Math.round(complete.reduce((a, c) => a + c.outflowMinor, 0) / complete.length)
    : 0;
  const runway = bank?.balance && burn > 0 ? bank.balance.amountMinor / burn : null;
  const bal = (a: LedgerAccount) => a.balance?.amountMinor ?? 0;
  const income = acc.filter((a) => a.type === "income").reduce((s, a) => s + bal(a), 0);
  const expense = acc.filter((a) => a.type === "expense").reduce((s, a) => s + bal(a), 0);
  const debitNormal = (t: string) => t === "asset" || t === "expense";
  const pendingExpenseApprovals = approvals.filter(
    (a) => a.kind === "expense" && a.status === "pending",
  );
  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown client";

  return (
    <div>
      <PageHeader
        title="Finance"
        description="Paid and pending amounts are always shown separately. Every posting is double-entry and balanced by the database."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "invoices.csv",
                  inv.map((i) => ({
                    number: i.number,
                    client: clientName(i.clientId),
                    status: i.status,
                    issued: i.issued,
                    due: i.due,
                    currency: i.total.currency,
                    total: i.total.amountMinor / 100,
                    paid: i.paid.amountMinor / 100,
                    outstanding: invoiceOutstanding(i).amountMinor / 100,
                  })),
                )
              }
            >
              Export CSV
            </Button>
            <NewInvoiceDialog trigger={<Button size="sm">New invoice</Button>} />
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Cash position"
          value={bank?.balance ? formatMoney(bank.balance, { compact: true }) : "—"}
          hint={bank ? `${bank.code} · ${bank.name}` : "Bank account not configured"}
        />
        <Metric
          label="Monthly burn (avg, 3 months)"
          value={burn ? z(burn) : "—"}
          hint={
            runway !== null
              ? `Runway ≈ ${runway.toFixed(1)} months at this rate`
              : "Not enough history"
          }
        />
        <Metric
          label="Outstanding receivables"
          value={formatMoney({ amountMinor: r.outstandingMinor, currency }, { compact: true })}
          tone={r.outstandingMinor ? "warning" : undefined}
        />
        <Metric
          label="Overdue"
          value={formatMoney({ amountMinor: r.overdueMinor, currency }, { compact: true })}
          tone={r.overdueMinor ? "danger" : undefined}
        />
      </div>
      <Tabs
        value={tab}
        onValueChange={(t) => void navigate({ search: { tab: t as (typeof TABS)[number] } })}
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="expenses">
            Expenses & approvals
            {pendingExpenseApprovals.length ? ` (${pendingExpenseApprovals.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
          <TabsTrigger value="journal">Journal</TabsTrigger>
          <TabsTrigger value="statements">Statements</TabsTrigger>
          <TabsTrigger value="cash">Cash flow</TabsTrigger>
          <TabsTrigger value="periods">Periods</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices">
          <Panel>
            <DataTable
              rows={inv}
              empty={
                <EmptyState
                  title="No invoices yet"
                  body="Create a draft invoice; issuing it posts it to the ledger."
                />
              }
              columns={[
                {
                  key: "n",
                  header: "Invoice",
                  cell: (i) => (
                    <div className={focus === i.id ? "text-brand" : ""}>
                      <div className="font-medium tabular">{i.number}</div>
                      <div className="text-xs text-muted-foreground">{clientName(i.clientId)}</div>
                    </div>
                  ),
                },
                {
                  key: "s",
                  header: "Status",
                  cell: (i) => (
                    <Pill tone={tone[i.status]} dot>
                      {i.status.replace("_", " ")}
                    </Pill>
                  ),
                },
                { key: "d", header: "Due", cell: (i) => formatDate(i.due) },
                {
                  key: "t",
                  header: "Total",
                  align: "right",
                  cell: (i) => formatMoney(i.total, { cents: true }),
                },
                {
                  key: "p",
                  header: "Paid",
                  align: "right",
                  cell: (i) => formatMoney(i.paid, { cents: true }),
                },
                {
                  key: "o",
                  header: "Outstanding",
                  align: "right",
                  cell: (i) => formatMoney(invoiceOutstanding(i), { cents: true }),
                },
                {
                  key: "a",
                  header: "",
                  cell: (i) => can("finance.manage") && <InvoiceActions invoice={i} />,
                },
              ]}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="expenses">
          <Panel
            title="Expenses"
            action={
              <ActionDialog
                fn="submit_expense"
                title="Submit expense"
                invalidates={["expenses", "approvals"]}
                success="Expense submitted for approval"
                description="Approval posts it to the ledger (Dr expense, Cr payables). Someone other than you must approve it."
                initial={{ date: today(), category: "Other", account: accounts["default_expense"] }}
                fields={[
                  { name: "description", label: "Description", type: "text", required: true },
                  { name: "amount", label: "Amount", type: "money", required: true },
                  { name: "date", label: "Date spent", type: "date", required: true },
                  { name: "category", label: "Category", type: "text" },
                  {
                    name: "account",
                    label: "Expense account",
                    type: "ref",
                    resource: "ledgerAccounts",
                    filter: (a) => a["type"] === "expense",
                  },
                  {
                    name: "projectId",
                    label: "Project (counts towards its budget)",
                    type: "ref",
                    resource: "projects",
                  },
                ]}
                trigger={
                  <Button size="sm" variant="ghost" className="h-7">
                    <Plus className="size-3.5" />
                    Submit expense
                  </Button>
                }
              />
            }
          >
            <DataTable
              rows={exp}
              empty={
                <EmptyState
                  title="No expenses"
                  body="Submitted expenses and their approval status appear here."
                />
              }
              columns={[
                {
                  key: "d",
                  header: "Expense",
                  cell: (e) => (
                    <div className={focus === e.id ? "text-brand" : ""}>
                      <div className="font-medium">{e.description}</div>
                      <div className="text-xs text-muted-foreground">
                        {e.category} · {personName(e.submittedBy)} · {formatDate(e.date)}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "s",
                  header: "Status",
                  cell: (e) => (
                    <Pill
                      tone={
                        e.status === "pending_approval"
                          ? "warning"
                          : e.status === "rejected"
                            ? "danger"
                            : "success"
                      }
                    >
                      {e.status.replace("_", " ")}
                    </Pill>
                  ),
                },
                {
                  key: "a",
                  header: "Amount",
                  align: "right",
                  cell: (e) => formatMoney(e.amount, { cents: true }),
                },
                {
                  key: "x",
                  header: "",
                  cell: (e) => {
                    const ap = pendingExpenseApprovals.find((a) => a.targetId === e.id);
                    if (
                      e.status === "pending_approval" &&
                      ap &&
                      can("finance.approve") &&
                      e.submittedBy !== userId
                    )
                      return (
                        <ApprovalDialog
                          approval={ap}
                          trigger={
                            <Button size="sm" variant="outline" className="h-7">
                              Review
                            </Button>
                          }
                        />
                      );
                    if (e.status === "approved" && can("finance.manage"))
                      return (
                        <ActionDialog
                          fn="pay_expense"
                          title="Record expense payment"
                          description="Posts Dr payables, Cr bank."
                          fixed={{ id: e.id }}
                          initial={{ paidOn: today() }}
                          invalidates={["expenses", ...REFRESH]}
                          success="Payment recorded"
                          fields={[
                            { name: "paidOn", label: "Paid on", type: "date", required: true },
                          ]}
                          trigger={
                            <Button size="sm" variant="ghost" className="h-7">
                              Mark paid
                            </Button>
                          }
                        />
                      );
                    return null;
                  },
                },
              ]}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="ledger">
          <Panel
            title="Chart of accounts & trial balance"
            description={`Balances in ${currency}; maintained in the Control Centre`}
          >
            <DataTable
              rows={acc.map((a) => ({ ...a, id: a.code }))}
              empty={
                <EmptyState
                  title="No accounts"
                  body="The chart of accounts is configured in the Control Centre."
                />
              }
              columns={[
                {
                  key: "c",
                  header: "Code",
                  cell: (a) => <span className="tabular">{a.code}</span>,
                },
                { key: "n", header: "Account", cell: (a) => a.name },
                { key: "t", header: "Type", cell: (a) => <Pill>{a.type}</Pill> },
                {
                  key: "d",
                  header: "Debit",
                  align: "right",
                  cell: (a) =>
                    a.balance && debitNormal(a.type) ? formatMoney(a.balance, { cents: true }) : "",
                },
                {
                  key: "k",
                  header: "Credit",
                  align: "right",
                  cell: (a) =>
                    a.balance && !debitNormal(a.type)
                      ? formatMoney(a.balance, { cents: true })
                      : "",
                },
              ]}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="journal">
          <Panel
            title="Journal"
            description="Entries are immutable; corrections are made by reversal"
            action={
              can("finance.manage") && (
                <ManualJournalDialog
                  accounts={acc}
                  currency={currency}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      <Plus className="size-3.5" />
                      Manual entry
                    </Button>
                  }
                />
              )
            }
          >
            <DataTable
              rows={jr}
              empty={
                <EmptyState
                  title="No journal entries"
                  body="Issuing invoices, recording payments and approving expenses post entries here."
                />
              }
              columns={[
                { key: "d", header: "Date", cell: (j) => formatDate(j.date) },
                {
                  key: "m",
                  header: "Memo",
                  cell: (j) => (
                    <div>
                      {j.memo}
                      <div className="text-xs text-muted-foreground">
                        {j.lines
                          .map(
                            (l) =>
                              `${l.account} ${l.debitMinor ? "Dr " + formatMoney({ amountMinor: l.debitMinor, currency: j.currency }, { cents: true }) : "Cr " + formatMoney({ amountMinor: l.creditMinor, currency: j.currency }, { cents: true })}`,
                          )
                          .join(" · ")}
                      </div>
                    </div>
                  ),
                },
                { key: "s", header: "Source", cell: (j) => <Pill>{j.source}</Pill> },
                {
                  key: "b",
                  header: "Balanced",
                  cell: (j) =>
                    isBalanced(j) ? (
                      <Pill tone="success">Balanced</Pill>
                    ) : (
                      <Pill tone="danger">Unbalanced</Pill>
                    ),
                },
                {
                  key: "r",
                  header: "",
                  cell: (j) =>
                    j.source === "manual" &&
                    !jr.some((x) => x.reversesId === j.id) &&
                    can("finance.manage") && (
                      <ActionDialog
                        fn="reverse_journal"
                        title="Reverse entry"
                        description="Posts an equal and opposite entry. The original stays in the journal."
                        fixed={{ id: j.id }}
                        initial={{ date: today() }}
                        invalidates={REFRESH}
                        destructive
                        success="Entry reversed"
                        fields={[
                          { name: "date", label: "Reversal date", type: "date", required: true },
                          { name: "reason", label: "Reason", type: "text", required: true },
                        ]}
                        trigger={
                          <Button size="sm" variant="ghost" className="h-7">
                            Reverse
                          </Button>
                        }
                      />
                    ),
                },
              ]}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="statements">
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Income statement (all posted periods)">
              <dl className="grid gap-2 p-4 text-sm">
                <div className="flex justify-between">
                  <dt>Revenue</dt>
                  <dd className="tabular">{z(income)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Expenses</dt>
                  <dd className="tabular">({z(expense)})</dd>
                </div>
                <div className="flex justify-between border-t pt-2 font-semibold">
                  <dt>Net</dt>
                  <dd
                    className={`tabular ${income - expense < 0 ? "text-destructive" : "text-success"}`}
                  >
                    {z(income - expense)}
                  </dd>
                </div>
              </dl>
            </Panel>
            <Panel title="Balance sheet">
              <dl className="grid gap-2 p-4 text-sm">
                {(["asset", "liability", "equity"] as const).map((t) => (
                  <div key={t} className="flex justify-between capitalize">
                    <dt>{t === "liability" ? "Liabilities" : `${t}s`}</dt>
                    <dd className="tabular">
                      {z(acc.filter((a) => a.type === t).reduce((s, a) => s + bal(a), 0))}
                    </dd>
                  </div>
                ))}
                <div className="flex justify-between capitalize">
                  <dt>Current earnings</dt>
                  <dd className="tabular">{z(income - expense)}</dd>
                </div>
              </dl>
              <div className="px-4 pb-4">
                <BackendNotice>
                  Statements cover all posted entries in {currency}. Period-filtered statements, tax
                  and retained-earnings roll-forward are not built yet.
                </BackendNotice>
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="cash">
          <Panel
            title={`Bank in vs out (${currency})`}
            description="Movements on the bank account, last six months"
          >
            <div className="h-64 p-4">
              <ResponsiveContainer>
                <AreaChart
                  data={cash.map((c) => ({
                    month: c.month,
                    inflow: c.inflowMinor / 100,
                    outflow: c.outflowMinor / 100,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} />
                  <RTooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      fontSize: 12,
                    }}
                  />
                  <Area
                    dataKey="inflow"
                    name="In"
                    stroke="var(--chart-1)"
                    fill="var(--chart-1)"
                    fillOpacity={0.2}
                  />
                  <Area
                    dataKey="outflow"
                    name="Out"
                    stroke="var(--chart-5)"
                    fill="var(--chart-5)"
                    fillOpacity={0.15}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="periods">
          <Panel
            title="Financial periods"
            description="Closed periods reject new postings. Closing needs a second person's approval."
            action={
              can("finance.manage") && (
                <ActionDialog
                  fn="create_period"
                  title="New period"
                  invalidates={["periods"]}
                  success="Period created"
                  fields={[
                    {
                      name: "label",
                      label: "Label",
                      type: "text",
                      required: true,
                      placeholder: "e.g. FY2027 Q1",
                    },
                    { name: "startsOn", label: "Starts", type: "date", required: true },
                    { name: "endsOn", label: "Ends", type: "date", required: true },
                  ]}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7">
                      <Plus className="size-3.5" />
                      New period
                    </Button>
                  }
                />
              )
            }
          >
            <DataTable
              rows={periods}
              empty={
                <EmptyState
                  title="No periods"
                  body="Create accounting periods to control when postings are allowed."
                />
              }
              columns={[
                { key: "l", header: "Period", cell: (p) => p.label },
                {
                  key: "r",
                  header: "Dates",
                  cell: (p) =>
                    `${formatDate(p.startsOn, { withYear: true })} – ${formatDate(p.endsOn, { withYear: true })}`,
                },
                {
                  key: "s",
                  header: "Status",
                  cell: (p) => (
                    <Pill tone={p.status === "closed" ? "neutral" : "success"}>{p.status}</Pill>
                  ),
                },
                {
                  key: "c",
                  header: "",
                  cell: (p) =>
                    p.status === "open" &&
                    can("finance.period.close") && (
                      <ActionDialog
                        fn="request_admin_action"
                        title={`Request close of ${p.label}`}
                        description="A second authorised person must approve this in the Control Centre before the period closes."
                        fixed={{ action: "close_period", payload: { periodId: p.id } }}
                        invalidates={["periods"]}
                        success="Close requested — awaiting a second approver"
                        fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
                        trigger={
                          <Button size="sm" variant="ghost" className="h-7">
                            Request close
                          </Button>
                        }
                      />
                    ),
                },
              ]}
            />
          </Panel>
        </TabsContent>
      </Tabs>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Financial permissions",
            "Chart of accounts & posting accounts",
            "Sensitive-operation audit trail",
            "Approving period closes",
          ]}
        />
      </div>
    </div>
  );
}

type Kind = "issue" | "pay" | "void" | "refund";
function InvoiceActions({ invoice: i }: { invoice: Invoice }) {
  const [open, setOpen] = useState<Kind | null>(null);
  const { can } = useMe();
  const ctl = (k: Kind) => ({
    open: open === k,
    onOpenChange: (o: boolean) => setOpen(o ? k : null),
  });
  const outstanding = invoiceOutstanding(i);
  const items: { k: Kind; label: string }[] = [];
  if (i.status === "draft")
    items.push({ k: "issue", label: "Issue invoice" }, { k: "void", label: "Void draft" });
  if (["pending", "partially_paid", "overdue"].includes(i.status))
    items.push({ k: "pay", label: "Record payment" });
  if (["pending", "overdue"].includes(i.status) && i.paid.amountMinor === 0)
    items.push({ k: "void", label: "Void invoice" });
  if (i.paid.amountMinor > 0 && i.status !== "refunded" && can("finance.approve"))
    items.push({ k: "refund", label: "Refund" });
  if (!items.length) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`Actions for ${i.number}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {items.map((x) => (
            <DropdownMenuItem key={x.k} onSelect={() => setOpen(x.k)}>
              {x.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <ActionDialog
        {...ctl("issue")}
        fn="issue_invoice"
        title={`Issue ${i.number}`}
        description="Posts Dr receivables, Cr revenue. Issued invoices can't be edited — only voided or refunded."
        fixed={{ id: i.id }}
        initial={{ issuedOn: today() }}
        invalidates={REFRESH}
        success="Invoice issued"
        submitLabel="Issue"
        fields={[{ name: "issuedOn", label: "Issue date", type: "date", required: true }]}
      />
      <ActionDialog
        {...ctl("pay")}
        fn="record_payment"
        title={`Record payment on ${i.number}`}
        description={`Outstanding: ${formatMoney(outstanding, { cents: true })}. Posts Dr bank, Cr receivables. Overpayments are refused.`}
        initial={{ amount: outstanding, receivedOn: today() }}
        invalidates={REFRESH}
        success="Payment recorded"
        fields={[
          { name: "amount", label: "Amount received", type: "money", required: true },
          { name: "receivedOn", label: "Received on", type: "date", required: true },
          { name: "reference", label: "Bank reference", type: "text", required: true },
        ]}
        transform={({ amount, ...p }) => ({
          ...p,
          invoiceId: i.id,
          amountMinor: (amount as { amountMinor: number }).amountMinor,
          currency: (amount as { currency: string }).currency,
        })}
      />
      <ActionDialog
        {...ctl("void")}
        fn="void_invoice"
        title={`Void ${i.number}`}
        description={
          i.status === "draft"
            ? "The draft is cancelled. Nothing was posted."
            : "Posts a reversal of the original entry. The number stays in sequence, marked void."
        }
        destructive
        fixed={{ id: i.id }}
        invalidates={REFRESH}
        success="Invoice voided"
        submitLabel="Void"
        fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
      />
      <ActionDialog
        {...ctl("refund")}
        fn="refund_invoice"
        title={`Refund ${i.number}`}
        description={`Refunds the ${formatMoney(i.paid, { cents: true })} received (Dr revenue, Cr bank) and writes off any remaining balance.`}
        destructive
        fixed={{ id: i.id }}
        invalidates={REFRESH}
        success="Refund recorded"
        submitLabel="Refund"
        fields={[{ name: "reason", label: "Reason", type: "text", required: true }]}
      />
    </>
  );
}

type DraftLine = { account: string; debit: string; credit: string };
/** Manual journal entry. The balance check here is for feedback; the database rejects unbalanced entries regardless. */
function ManualJournalDialog({
  accounts,
  currency,
  trigger,
}: {
  accounts: LedgerAccount[];
  currency: Currency;
  trigger: ReactElement<{ onClick?: () => void }>;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [cur, setCur] = useState<Currency>(currency);
  const [lines, setLines] = useState<DraftLine[]>([
    { account: "", debit: "", credit: "" },
    { account: "", debit: "", credit: "" },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const qc = useQueryClient();
  const parsed: JournalLine[] = lines.map((l) => ({
    account: l.account,
    debitMinor: l.debit.trim() ? (parseAmountToMinor(l.debit) ?? NaN) : 0,
    creditMinor: l.credit.trim() ? (parseAmountToMinor(l.credit) ?? NaN) : 0,
  }));
  const dr = parsed.reduce((a, l) => a + (Number.isFinite(l.debitMinor) ? l.debitMinor : 0), 0);
  const cr = parsed.reduce((a, l) => a + (Number.isFinite(l.creditMinor) ? l.creditMinor : 0), 0);
  const ok =
    isBalanced({ lines: parsed }) && parsed.every((l) => l.account) && memo.trim().length > 0;
  const set = (i: number, patch: Partial<DraftLine>) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await mutate(
        "post_manual_journal",
        { date, memo: memo.trim(), currency: cur, lines: parsed },
        key,
      );
      invalidate(qc, REFRESH);
      toast.success("Journal entry posted");
      setOpen(false);
      setMemo("");
      setLines([
        { account: "", debit: "", credit: "" },
        { account: "", debit: "", credit: "" },
      ]);
      setKey(crypto.randomUUID());
    } catch (e) {
      const se = toServiceError(e);
      if (se.code === "validation" || se.code === "conflict") setKey(crypto.randomUUID());
      setError(se.message);
    } finally {
      setBusy(false);
    }
  }
  const sel = "h-8 w-full rounded-md border border-input bg-transparent px-2 text-sm";
  return (
    <>
      <span onClickCapture={() => setOpen(true)}>{trigger}</span>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manual journal entry</DialogTitle>
            <DialogDescription>
              Each line is either a debit or a credit. Debits must equal credits. Posting into a
              closed period is refused.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
            <div className="grid gap-1.5">
              <Label htmlFor="mj-date">Date</Label>
              <Input
                id="mj-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="mj-memo">Memo</Label>
              <Input id="mj-memo" value={memo} onChange={(e) => setMemo(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="mj-cur">Currency</Label>
              <select
                id="mj-cur"
                className={sel}
                value={cur}
                onChange={(e) => setCur(e.target.value as Currency)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase text-muted-foreground">
                <th className="py-1">Account</th>
                <th className="w-32 py-1">Debit</th>
                <th className="w-32 py-1">Credit</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td className="py-1 pr-2">
                    <select
                      aria-label={`Line ${i + 1} account`}
                      className={sel}
                      value={l.account}
                      onChange={(e) => set(i, { account: e.target.value })}
                    >
                      <option value="">Select…</option>
                      {accounts.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.code} · {a.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1 pr-2">
                    <Input
                      aria-label={`Line ${i + 1} debit`}
                      className="h-8"
                      inputMode="decimal"
                      value={l.debit}
                      onChange={(e) =>
                        set(i, { debit: e.target.value, credit: e.target.value ? "" : l.credit })
                      }
                    />
                  </td>
                  <td className="py-1 pr-2">
                    <Input
                      aria-label={`Line ${i + 1} credit`}
                      className="h-8"
                      inputMode="decimal"
                      value={l.credit}
                      onChange={(e) =>
                        set(i, { credit: e.target.value, debit: e.target.value ? "" : l.debit })
                      }
                    />
                  </td>
                  <td>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={`Remove line ${i + 1}`}
                      disabled={lines.length <= 2}
                      onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="text-xs">
                <td className="pt-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7"
                    onClick={() =>
                      setLines((ls) => [...ls, { account: "", debit: "", credit: "" }])
                    }
                  >
                    <Plus className="size-3.5" />
                    Add line
                  </Button>
                </td>
                <td className="tabular pt-2">
                  {formatMoney({ amountMinor: dr, currency: cur }, { cents: true })}
                </td>
                <td className="tabular pt-2">
                  {formatMoney({ amountMinor: cr, currency: cur }, { cents: true })}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
          {dr !== cr && (
            <p className="text-xs text-warning">
              Out of balance by{" "}
              {formatMoney({ amountMinor: Math.abs(dr - cr), currency: cur }, { cents: true })}.
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} disabled={!ok || busy}>
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Post entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
