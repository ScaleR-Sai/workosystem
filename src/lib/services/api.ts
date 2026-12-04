/**
 * Service boundary. UI code reads through `listQuery(resource)` (public API views, row-level
 * security applies) and writes through `mutate(fn, payload)` (checked, audited, idempotent RPCs).
 * Nothing here decides permissions — the database does. Contracts: src/contracts (vendored).
 */
import { useEffect } from "react";
import { queryOptions, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  DEFAULT_TIME_ZONE,
  ERROR_TITLES,
  REALTIME_TABLES,
  ServiceError,
  codeFromPgError,
  localDate,
  type ActivityEvent,
  type AppNotification,
  type Approval,
  type Campaign,
  type CashFlowMonth,
  type Client,
  type ClientNote,
  type ContentItem,
  type Deal,
  type DealTransition,
  type DocumentRecord,
  type EmailIdentity,
  type Expense,
  type Feedback,
  type FinancialPeriod,
  type Incident,
  type Integration,
  type Invoice,
  type JournalEntry,
  type Lead,
  type LedgerAccount,
  type Meeting,
  type Message,
  type MessageThread,
  type Objective,
  type Payment,
  type Person,
  type PipelineStage,
  type PipelineTotals,
  type Project,
  type Proposal,
  type QASession,
  type ReceivablesSummary,
  type ServicePackage,
  type Subscription,
  type SystemRecord,
  type Task,
  type ConfigEntry,
  type Team,
  type Ticket,
  type Workflow,
  type WorkflowRun,
  type Deployment,
} from "@/contracts";
import { supabase } from "@/lib/supabase";

export { ServiceError };

/** Resource key → the API view it reads, its row type, and default ordering. */
interface Resources {
  people: Person;
  teams: Team;
  identities: EmailIdentity;
  pipelineStages: PipelineStage;
  leadSources: { name: string };
  leads: Lead;
  deals: Deal;
  dealTransitions: DealTransition;
  pipelineTotals: PipelineTotals;
  clients: Client;
  clientNotes: ClientNote;
  projects: Project;
  tasks: Task;
  invoices: Invoice;
  payments: Payment;
  expenses: Expense;
  ledgerAccounts: LedgerAccount;
  journal: JournalEntry;
  periods: FinancialPeriod;
  cashFlow: CashFlowMonth;
  receivables: ReceivablesSummary;
  objectives: Objective;
  packages: ServicePackage;
  subscriptions: Subscription;
  proposals: Proposal;
  campaigns: Campaign;
  content: ContentItem;
  meetings: Meeting;
  threads: MessageThread;
  messages: Message;
  documents: DocumentRecord;
  systems: SystemRecord;
  incidents: Incident;
  deployments: Deployment;
  qaSessions: QASession;
  tickets: Ticket;
  feedback: Feedback;
  workflows: Workflow;
  workflowRuns: WorkflowRun;
  integrations: Integration;
  notifications: AppNotification;
  notificationPreferences: { module: string; channel: string; enabled: boolean };
  approvals: Approval;
  activity: ActivityEvent;
  config: ConfigEntry;
}
export type ResourceKey = keyof Resources;
export type Row<K extends ResourceKey> = Resources[K];

const VIEWS: Record<ResourceKey, { view: string; order?: [string, boolean]; limit?: number }> = {
  people: { view: "people", order: ["name", true] },
  teams: { view: "teams", order: ["name", true] },
  identities: { view: "identities", order: ["address", true] },
  pipelineStages: { view: "pipeline_stages", order: ["order", true] },
  leadSources: { view: "lead_sources", order: ["name", true] },
  leads: { view: "leads", order: ["createdAt", false] },
  deals: { view: "deals", order: ["updatedAt", false] },
  dealTransitions: { view: "deal_transitions", order: ["at", false], limit: 200 },
  pipelineTotals: { view: "pipeline_totals" },
  clients: { view: "clients", order: ["name", true] },
  clientNotes: { view: "client_notes", order: ["at", false], limit: 200 },
  projects: { view: "projects", order: ["due", true] },
  tasks: { view: "tasks", order: ["due", true] },
  invoices: { view: "invoices", order: ["due", false] },
  payments: { view: "payments", order: ["receivedOn", false] },
  expenses: { view: "expenses", order: ["date", false] },
  ledgerAccounts: { view: "ledger_accounts", order: ["code", true] },
  journal: { view: "journal", order: ["date", false], limit: 200 },
  periods: { view: "periods", order: ["startsOn", false] },
  cashFlow: { view: "cash_flow", order: ["monthStart", true] },
  receivables: { view: "receivables_summary" },
  objectives: { view: "objectives", order: ["title", true] },
  packages: { view: "packages", order: ["name", true] },
  subscriptions: { view: "subscriptions", order: ["renews", true] },
  proposals: { view: "proposals", order: ["updatedAt", false] },
  campaigns: { view: "campaigns", order: ["start", false] },
  content: { view: "content", order: ["publishOn", true] },
  meetings: { view: "meetings", order: ["start", true] },
  threads: { view: "threads", order: ["lastAt", false] },
  messages: { view: "messages", order: ["at", true] },
  documents: { view: "documents", order: ["updatedAt", false] },
  systems: { view: "systems", order: ["name", true] },
  incidents: { view: "incidents", order: ["openedAt", false] },
  deployments: { view: "deployments", order: ["at", false], limit: 100 },
  qaSessions: { view: "qa_sessions", order: ["at", false], limit: 100 },
  tickets: { view: "tickets", order: ["respondBy", true] },
  feedback: { view: "feedback", order: ["at", false], limit: 200 },
  workflows: { view: "workflows", order: ["name", true] },
  workflowRuns: { view: "workflow_runs", order: ["at", false], limit: 200 },
  integrations: { view: "integrations", order: ["name", true] },
  notifications: { view: "notifications", order: ["at", false], limit: 200 },
  notificationPreferences: { view: "notification_preferences" },
  approvals: { view: "approvals", order: ["at", false] },
  activity: { view: "activity", order: ["at", false], limit: 50 },
  config: { view: "app_config", order: ["key", true] },
};

export function toServiceError(e: unknown): ServiceError {
  if (e instanceof ServiceError) return e;
  if (typeof navigator !== "undefined" && !navigator.onLine)
    return new ServiceError("offline", ERROR_TITLES.offline);
  const err = (e ?? {}) as { code?: string; message?: string; details?: unknown };
  return new ServiceError(codeFromPgError(err), err.message || ERROR_TITLES.unknown, {
    details: err.details,
  });
}

function client() {
  const c = supabase();
  if (!c)
    throw new ServiceError(
      "unconnected",
      "The WorkOSystem backend is not configured for this deployment.",
    );
  return c;
}

export async function list<K extends ResourceKey>(
  resource: K,
  filter: Record<string, string> = {},
): Promise<Row<K>[]> {
  const v = VIEWS[resource];
  let req = client().from(v.view).select("*");
  for (const [k, val] of Object.entries(filter)) req = req.eq(k, val);
  if (v.order) req = req.order(v.order[0], { ascending: v.order[1], nullsFirst: false });
  const { data, error } = await req.limit(v.limit ?? 1000);
  if (error) throw toServiceError(error);
  return (data ?? []) as Row<K>[];
}

export const listQuery = <K extends ResourceKey>(resource: K, filter?: Record<string, string>) =>
  queryOptions({
    queryKey: ["view", resource, filter ?? null] as const,
    queryFn: () => list(resource, filter),
    staleTime: 30_000,
  });

export async function callFn<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw toServiceError(error);
  return data as T;
}

/** Write through a checked RPC. Pass the same idempotency key when retrying the same submission. */
export function mutate<T = Record<string, unknown>>(
  fn: string,
  p: Record<string, unknown>,
  idempotencyKey: string = crypto.randomUUID(),
): Promise<T> {
  return callFn<T>(fn, { p, idempotency_key: idempotencyKey });
}

export function invalidate(qc: QueryClient, resources: readonly string[]) {
  for (const r of resources) void qc.invalidateQueries({ queryKey: ["view", r] });
  void qc.invalidateQueries({ queryKey: ["fn"] });
}

/** A mutation that refreshes the listed resources afterwards (realtime also refreshes other tabs/apps). */
export function useAction<R = Record<string, unknown>>(
  fn: string,
  invalidates: readonly ResourceKey[],
) {
  const qc = useQueryClient();
  return useMutation<R, ServiceError, { p: Record<string, unknown>; key?: string }>({
    mutationFn: ({ p, key }) => mutate<R>(fn, p, key),
    onSettled: () => invalidate(qc, invalidates),
  });
}

/** Subscribe to backend row changes (Supabase Realtime); events are only refetch signals. */
export function useRealtimeInvalidation(enabled: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    const c = supabase();
    if (!enabled || !c) return;
    const channel = c.channel("workos-changes");
    for (const table of Object.keys(REALTIME_TABLES)) {
      channel.on("postgres_changes", { event: "*", schema: "app", table }, () =>
        invalidate(qc, [...(REALTIME_TABLES[table] ?? [])]),
      );
    }
    channel.subscribe();
    return () => {
      void c.removeChannel(channel);
    };
  }, [enabled, qc]);
}

/** Current instant; "today" is the company calendar date (Africa/Johannesburg by default). */
export const now = () => new Date().toISOString();
export const today = (tz: string = DEFAULT_TIME_ZONE) => localDate(now(), tz);
