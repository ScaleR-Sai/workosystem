import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Clock, Hourglass, MessageSquare, Ban, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, BackendNotice, Panel, Pill, backendAction, personName, Bar } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW, CURRENT_USER_ID } from "@/lib/services/api";
import { formatMoney, formatTime, relativeTime, formatDate } from "@/lib/format";
import { taskBucket, receivablesSummary } from "@/lib/rules";
import { useSession } from "@/components/shell/session";

export const Route = createFileRoute("/")({
  head: () => pageHead("Today", "Your daily operating workspace: priorities, meetings, approvals and warnings."),
  loader: ({ context }) => ensure(context.queryClient, "tasks", "meetings", "approvals", "projects", "invoices", "threads", "activity", "workflowRuns", "people", "clients", "deals"),
  component: Today,
});

function Today() {
  const { role } = useSession();
  const tasks = useList("tasks"), meetings = useList("meetings"), approvals = useList("approvals"), projects = useList("projects"),
    invoices = useList("invoices"), threads = useList("threads"), activity = useList("activity"), runs = useList("workflowRuns"),
    people = useList("people"), clients = useList("clients"), deals = useList("deals");
  const me = people.find((p) => p.id === CURRENT_USER_ID)!;
  const mine = tasks.filter((t) => t.assigneeId === CURRENT_USER_ID && t.state !== "done");
  const overdue = tasks.filter((t) => taskBucket(t, NOW) === "overdue");
  const blocked = tasks.filter((t) => t.state === "blocked" || t.state === "awaiting_external");
  const todays = meetings.filter((m) => m.start.slice(0, 10) === NOW.slice(0, 10));
  const warnings = projects.filter((p) => p.health === "off_track" || p.health === "at_risk");
  const followUps = deals.filter((d) => d.nextFollowUp && d.nextFollowUp <= NOW.slice(0, 10) + "T23:59");
  const finance = role === "admin" || role === "c_suite" || role === "finance_ops_director";
  const recv = receivablesSummary(invoices);
  const zar = (n: number) => formatMoney({ amountMinor: n, currency: "ZAR" }, { compact: true });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-1 border-b pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-ZA", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Johannesburg" }).format(new Date(NOW))}</div>
          <h1 className="mt-1 text-2xl font-semibold">Good morning, {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mine.length} open tasks for you · {todays.length} meetings today · {approvals.length} approvals waiting · {overdue.length} overdue across the team
          </p>
        </div>
        <div className="mt-3 flex gap-2 md:mt-0">
          <Button variant="outline" size="sm" onClick={() => backendAction("Post daily check-in")}>Daily check-in</Button>
          <Button size="sm" onClick={() => backendAction("Create task")}>Add task</Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Your priorities" description="Sorted by urgency, then due date" action={<Link to="/tasks" className="text-xs text-brand hover:underline">All tasks</Link>}>
            <ul>
              {[...mine].sort((a, b) => ["urgent", "high", "medium", "low"].indexOf(a.priority) - ["urgent", "high", "medium", "low"].indexOf(b.priority)).map((t) => {
                const b = taskBucket(t, NOW);
                return (
                  <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 last:border-0">
                    <Checkbox aria-label={`Complete ${t.title}`} onCheckedChange={() => backendAction("Complete task")} />
                    <div className="min-w-0">
                      <div className="truncate text-sm">{t.title}</div>
                      <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                        {t.recurring && <span>↻ {t.recurring}</span>}
                        {t.requiresApproval && <span>Needs your approval</span>}
                        {t.subtasks.total > 0 && <span>{t.subtasks.done}/{t.subtasks.total} subtasks</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.priority === "urgent" && <Pill tone="danger">Urgent</Pill>}
                      {b === "overdue" ? <Pill tone="danger" dot>Overdue · {formatDate(t.due!)}</Pill> : b === "due_today" ? <Pill tone="warning" dot>Today</Pill> : t.due ? <Pill>{formatDate(t.due)}</Pill> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title={<span className="flex items-center gap-2"><AlertTriangle className="size-4 text-warning" />Needs attention</span>}>
              <ul className="divide-y text-sm">
                {warnings.map((p) => (
                  <li key={p.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2"><Link to="/projects" className="truncate font-medium hover:underline">{p.name}</Link><Pill tone={p.health === "off_track" ? "danger" : "warning"}>{p.health === "off_track" ? "Off track" : "At risk"}</Pill></div>
                    <div className="mt-1 text-xs text-muted-foreground">{p.risks.join(" · ")}</div>
                  </li>
                ))}
                {blocked.map((t) => (
                  <li key={t.id} className="flex gap-2 px-4 py-2.5">
                    {t.state === "blocked" ? <Ban className="mt-0.5 size-3.5 shrink-0 text-destructive" /> : <Hourglass className="mt-0.5 size-3.5 shrink-0 text-warning" />}
                    <div className="min-w-0"><div className="truncate">{t.title}</div><div className="text-xs text-muted-foreground">{t.state === "blocked" ? `Blocked: ${t.blockedReason}` : `Awaiting ${t.awaitingFrom}`} · {personName(t.assigneeId)}</div></div>
                  </li>
                ))}
                {followUps.map((d) => (
                  <li key={d.id} className="flex gap-2 px-4 py-2.5">
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-brand" />
                    <div className="min-w-0"><div className="truncate">Follow up: {d.title}</div><div className="text-xs text-muted-foreground">{d.nextFollowUp! < NOW ? `Missed ${relativeTime(d.nextFollowUp!, NOW)}` : `Due ${formatTime(d.nextFollowUp!)}`} · {personName(d.ownerId)}</div></div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Waiting on you" description="Approvals in your queue" action={<Pill tone="brand">{approvals.length}</Pill>}>
              <ul className="divide-y">
                {approvals.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Avatar id={a.requestedBy} />
                    <div className="min-w-0 flex-1"><div className="truncate text-sm">{a.title}</div><div className="text-xs text-muted-foreground">{a.module} · {relativeTime(a.at, NOW)}{a.amount && ` · ${formatMoney(a.amount)}`}</div></div>
                    <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Review approval")}>Review</Button>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          {finance && (
            <Panel title="Finance reminders" action={<Link to="/finance" className="text-xs text-brand hover:underline">Open finance</Link>}>
              <div className="grid grid-cols-3 divide-x">
                <div className="px-4 py-3"><div className="text-xs text-muted-foreground">Overdue receivables</div><div className="tabular text-lg font-semibold text-destructive">{zar(recv.overdueMinor)}</div></div>
                <div className="px-4 py-3"><div className="text-xs text-muted-foreground">Outstanding (incl. not yet due)</div><div className="tabular text-lg font-semibold">{zar(recv.outstandingMinor)}</div></div>
                <div className="px-4 py-3"><div className="text-xs text-muted-foreground">Received to date</div><div className="tabular text-lg font-semibold text-success">{zar(recv.paidMinor)}</div></div>
              </div>
            </Panel>
          )}

          <Panel title="Recent activity">
            <ul className="divide-y">
              {activity.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <Avatar id={a.actorId} />
                  <div className="min-w-0 flex-1 truncate"><span className="font-medium">{a.actorId === "automation" ? "Automation" : personName(a.actorId)}</span> <span className="text-muted-foreground">{a.verb}</span> {a.target}</div>
                  <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(a.at, NOW)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid content-start gap-5">
          <Panel title={<span className="flex items-center gap-2"><CalendarClock className="size-4 text-brand" />Today's schedule</span>}>
            <ol className="relative px-4 py-3">
              {todays.map((m) => {
                const past = m.end < NOW;
                return (
                  <li key={m.id} className={`grid grid-cols-[52px_minmax(0,1fr)] gap-3 py-2 ${past ? "opacity-50" : ""}`}>
                    <div className="tabular pt-0.5 text-xs text-muted-foreground">{formatTime(m.start)}</div>
                    <div className="min-w-0 border-l-2 border-brand/50 pl-3">
                      <div className="truncate text-sm font-medium">{m.title}</div>
                      <div className="truncate text-xs text-muted-foreground">{m.location}{m.externalParticipants.length > 0 && ` · with ${m.externalParticipants.join(", ")}`}</div>
                      {!m.agendaReady && !past && <Pill tone="warning" className="mt-1">No agenda yet</Pill>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel title={<span className="flex items-center gap-2"><MessageSquare className="size-4 text-brand" />Unread</span>} action={<Link to="/meetings" className="text-xs text-brand hover:underline">Inbox</Link>}>
            <ul className="divide-y">
              {threads.filter((t) => t.unread > 0).map((t) => (
                <li key={t.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2"><div className="truncate text-sm font-medium">{t.subject}</div><Pill tone="brand">{t.unread}</Pill></div>
                  <div className="truncate text-xs text-muted-foreground">{t.lastMessage}</div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title={<span className="flex items-center gap-2"><Workflow className="size-4 text-brand" />Automation results</span>}>
            <ul className="divide-y text-sm">
              {runs.slice(0, 3).map((r) => (
                <li key={r.id} className="flex gap-2 px-4 py-2.5">
                  {r.status === "succeeded" ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" /> : r.status === "failed" ? <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" /> : <Clock className="mt-0.5 size-3.5 shrink-0 text-warning" />}
                  <div className="min-w-0"><div className="text-xs">{r.detail}</div><div className="text-[11px] text-muted-foreground">{relativeTime(r.at, NOW)}</div></div>
                </li>
              ))}
            </ul>
            <div className="p-3"><BackendNotice>Automation runs shown here are examples. No automation engine is connected yet.</BackendNotice></div>
          </Panel>

          <Panel title="Recently viewed">
            <ul className="divide-y text-sm">
              {clients.slice(0, 3).map((c) => (
                <li key={c.id}><Link to="/clients/$clientId" params={{ clientId: c.id }} className="flex items-center justify-between px-4 py-2 hover:bg-muted/40"><span className="truncate">{c.name}</span><ArrowRight className="size-3.5 text-muted-foreground" /></Link></li>
              ))}
            </ul>
          </Panel>

          <Panel title="This week">
            <div className="grid gap-2 px-4 py-3 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Allocated hours</span><span className="tabular">{me.allocatedHours} / {me.capacityHours}h</span></div>
              <Bar value={(me.allocatedHours / me.capacityHours) * 100} tone={me.allocatedHours > me.capacityHours ? "danger" : "brand"} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
