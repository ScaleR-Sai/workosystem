import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Hourglass,
  MessageSquare,
  Ban,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Avatar,
  EmptyState,
  Panel,
  Pill,
  usePersonName,
  Bar,
} from "@/components/workos/primitives";
import { useRun } from "@/components/workos/action-dialog";
import { NewTaskDialog } from "@/components/workos/forms";
import { ApprovalDialog } from "@/components/workos/approval-dialog";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import {
  formatMoney,
  formatTime,
  relativeTime,
  formatDate,
  localDate,
  taskBucket,
} from "@/contracts";
import { useMe } from "@/components/shell/session";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Today",
      "Your daily operating workspace: priorities, meetings, approvals and warnings.",
    ),
  loader: ({ context }) =>
    ensure(
      context.queryClient,
      "tasks",
      "meetings",
      "approvals",
      "projects",
      "receivables",
      "threads",
      "activity",
      "workflowRuns",
      "people",
      "deals",
    ),
  component: Today,
});

function Today() {
  const { me: session, userId, can, timeZone } = useMe();
  const personName = usePersonName();
  const { run, pending } = useRun();
  const NOW = now();
  const today = localDate(NOW, timeZone);
  const tasks = useList("tasks"),
    meetings = useList("meetings"),
    approvals = useList("approvals").filter(
      (a) => a.status === "pending" && a.requestedBy !== userId,
    ),
    projects = useList("projects"),
    receivables = useList("receivables"),
    threads = useList("threads"),
    activity = useList("activity"),
    runs = useList("workflowRuns"),
    people = useList("people"),
    deals = useList("deals");
  const me = people.find((p) => p.id === userId);
  const mine = tasks.filter((t) => t.assigneeId === userId && t.state !== "done");
  const overdue = tasks.filter((t) => taskBucket(t, NOW, timeZone) === "overdue");
  const blocked = tasks.filter((t) => t.state === "blocked" || t.state === "awaiting_external");
  const todays = meetings.filter((m) => localDate(m.start, timeZone) === today);
  const warnings = projects.filter((p) => p.health === "off_track" || p.health === "at_risk");
  const followUps = deals.filter(
    (d) => d.nextFollowUp && localDate(d.nextFollowUp, timeZone) <= today,
  );
  const finance = can("finance.read");
  const recv = receivables.find((r) => r.currency === "ZAR") ?? receivables[0];
  const money = (n: number) =>
    formatMoney({ amountMinor: n, currency: recv?.currency ?? "ZAR" }, { compact: true });
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(
      new Date(NOW),
    ),
  );
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <div className="mb-6 flex flex-col gap-1 border-b pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs text-muted-foreground">
            {new Intl.DateTimeFormat("en-ZA", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone,
            }).format(new Date(NOW))}
          </div>
          <h1 className="mt-1 text-2xl font-semibold">
            {greeting}, {session.profile.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mine.length} open tasks for you · {todays.length} meetings today · {approvals.length}{" "}
            approvals waiting · {overdue.length} overdue across the team
          </p>
        </div>
        <div className="mt-3 flex gap-2 md:mt-0">
          <NewTaskDialog trigger={<Button size="sm">Add task</Button>} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-5">
          <Panel
            title="Your priorities"
            description="Sorted by urgency, then due date"
            action={
              <Link to="/tasks" className="text-xs text-brand hover:underline">
                All tasks
              </Link>
            }
          >
            {mine.length === 0 && (
              <EmptyState title="No open tasks" body="Nothing is assigned to you right now." />
            )}
            <ul>
              {[...mine]
                .sort(
                  (a, b) =>
                    ["urgent", "high", "medium", "low"].indexOf(a.priority) -
                    ["urgent", "high", "medium", "low"].indexOf(b.priority),
                )
                .map((t) => {
                  const b = taskBucket(t, NOW, timeZone);
                  return (
                    <li
                      key={t.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 last:border-0"
                    >
                      <Checkbox
                        aria-label={`Complete ${t.title}`}
                        disabled={pending === t.id || !can("tasks.manage")}
                        onCheckedChange={() =>
                          void run(
                            "update_task",
                            { id: t.id, state: "done", version: t.version },
                            ["tasks", "projects"],
                            { success: "Task completed", tag: t.id },
                          )
                        }
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm">{t.title}</div>
                        <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                          {t.recurring && <span>↻ {t.recurring}</span>}
                          {t.requiresApproval && <span>Needs your approval</span>}
                          {t.subtasks.total > 0 && (
                            <span>
                              {t.subtasks.done}/{t.subtasks.total} subtasks
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {t.priority === "urgent" && <Pill tone="danger">Urgent</Pill>}
                        {b === "overdue" ? (
                          <Pill tone="danger" dot>
                            Overdue · {formatDate(t.due!)}
                          </Pill>
                        ) : b === "due_today" ? (
                          <Pill tone="warning" dot>
                            Today
                          </Pill>
                        ) : t.due ? (
                          <Pill>{formatDate(t.due)}</Pill>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
            </ul>
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel
              title={
                <span className="flex items-center gap-2">
                  <AlertTriangle className="size-4 text-warning" />
                  Needs attention
                </span>
              }
            >
              <ul className="divide-y text-sm">
                {warnings.map((p) => (
                  <li key={p.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link to="/projects" className="truncate font-medium hover:underline">
                        {p.name}
                      </Link>
                      <Pill tone={p.health === "off_track" ? "danger" : "warning"}>
                        {p.health === "off_track" ? "Off track" : "At risk"}
                      </Pill>
                    </div>
                    {p.risks.length > 0 && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {p.risks.join(" · ")}
                      </div>
                    )}
                  </li>
                ))}
                {blocked.map((t) => (
                  <li key={t.id} className="flex gap-2 px-4 py-2.5">
                    {t.state === "blocked" ? (
                      <Ban className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                    ) : (
                      <Hourglass className="mt-0.5 size-3.5 shrink-0 text-warning" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate">{t.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {t.state === "blocked"
                          ? `Blocked: ${t.blockedReason}`
                          : `Awaiting ${t.awaitingFrom}`}{" "}
                        · {personName(t.assigneeId)}
                      </div>
                    </div>
                  </li>
                ))}
                {followUps.map((d) => (
                  <li key={d.id} className="flex gap-2 px-4 py-2.5">
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-brand" />
                    <div className="min-w-0">
                      <div className="truncate">Follow up: {d.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {d.nextFollowUp! < NOW
                          ? `Missed ${relativeTime(d.nextFollowUp!, NOW)}`
                          : `Due ${formatTime(d.nextFollowUp!, { timeZone })}`}{" "}
                        · {personName(d.ownerId)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel
              title="Waiting on you"
              description="Approvals in your queue"
              action={<Pill tone="brand">{approvals.length}</Pill>}
            >
              {approvals.length === 0 && (
                <EmptyState title="Nothing waiting" body="Approvals routed to you appear here." />
              )}
              <ul className="divide-y">
                {approvals.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Avatar id={a.requestedBy} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{a.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.module} · {relativeTime(a.at, NOW)}
                        {a.amount && ` · ${formatMoney(a.amount)}`}
                      </div>
                    </div>
                    <ApprovalDialog
                      approval={a}
                      trigger={
                        <Button size="sm" variant="outline" className="h-7">
                          Review
                        </Button>
                      }
                    />
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          {finance && (
            <Panel
              title="Finance reminders"
              action={
                <Link to="/finance" className="text-xs text-brand hover:underline">
                  Open finance
                </Link>
              }
            >
              <div className="grid grid-cols-3 divide-x">
                <div className="px-4 py-3">
                  <div className="text-xs text-muted-foreground">Overdue receivables</div>
                  <div className="tabular text-lg font-semibold text-destructive">
                    {recv ? money(recv.overdueMinor) : "—"}
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-xs text-muted-foreground">
                    Outstanding (incl. not yet due)
                  </div>
                  <div className="tabular text-lg font-semibold">
                    {recv ? money(recv.outstandingMinor) : "—"}
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-xs text-muted-foreground">Received to date</div>
                  <div className="tabular text-lg font-semibold text-success">
                    {recv ? money(recv.paidMinor) : "—"}
                  </div>
                </div>
              </div>
            </Panel>
          )}

          <Panel title="Recent activity">
            {activity.length === 0 && (
              <EmptyState
                title="No activity yet"
                body="Changes across WorkOSystem appear here as they happen."
              />
            )}
            <ul className="divide-y">
              {activity.slice(0, 12).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <Avatar id={a.actorId} kind={a.actorKind} />
                  <div className="min-w-0 flex-1 truncate">
                    <span className="font-medium">
                      {a.actorKind === "person"
                        ? personName(a.actorId)
                        : a.actorKind === "automation"
                          ? "Automation"
                          : "System"}
                    </span>{" "}
                    <span className="text-muted-foreground">{a.verb}</span> {a.target}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relativeTime(a.at, NOW)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid content-start gap-5">
          <Panel
            title={
              <span className="flex items-center gap-2">
                <CalendarClock className="size-4 text-brand" />
                Today's schedule
              </span>
            }
          >
            {todays.length === 0 && (
              <EmptyState title="No meetings today" body="Your calendar is clear." />
            )}
            <ol className="relative px-4 py-3">
              {todays.map((m) => {
                const past = m.end < NOW;
                return (
                  <li
                    key={m.id}
                    className={`grid grid-cols-[52px_minmax(0,1fr)] gap-3 py-2 ${past ? "opacity-50" : ""}`}
                  >
                    <div className="tabular pt-0.5 text-xs text-muted-foreground">
                      {formatTime(m.start, { timeZone })}
                    </div>
                    <div className="min-w-0 border-l-2 border-brand/50 pl-3">
                      <div className="truncate text-sm font-medium">{m.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {m.location}
                        {m.externalParticipants.length > 0 &&
                          ` · with ${m.externalParticipants.join(", ")}`}
                      </div>
                      {!m.agendaReady && !past && (
                        <Pill tone="warning" className="mt-1">
                          No agenda yet
                        </Pill>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          <Panel
            title={
              <span className="flex items-center gap-2">
                <MessageSquare className="size-4 text-brand" />
                Unread
              </span>
            }
            action={
              <Link to="/meetings" className="text-xs text-brand hover:underline">
                Inbox
              </Link>
            }
          >
            {!threads.some((t) => t.unread > 0) && (
              <EmptyState title="No unread messages" body="You're up to date." />
            )}
            <ul className="divide-y">
              {threads
                .filter((t) => t.unread > 0)
                .map((t) => (
                  <li key={t.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-sm font-medium">{t.subject}</div>
                      <Pill tone="brand">{t.unread}</Pill>
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{t.lastMessage}</div>
                  </li>
                ))}
            </ul>
          </Panel>

          <Panel
            title={
              <span className="flex items-center gap-2">
                <Workflow className="size-4 text-brand" />
                Automation results
              </span>
            }
          >
            {runs.length === 0 && (
              <EmptyState title="No runs yet" body="Built-in automations record every run here." />
            )}
            <ul className="divide-y text-sm">
              {runs.slice(0, 3).map((r) => (
                <li key={r.id} className="flex gap-2 px-4 py-2.5">
                  {r.status === "succeeded" ? (
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                  ) : r.status === "failed" || r.status === "needs_human" ? (
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                  ) : (
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-warning" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs">{r.detail}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {relativeTime(r.at, NOW)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="This week">
            <div className="grid gap-2 px-4 py-3 text-xs">
              {me && me.capacityHours > 0 ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Remaining estimated hours on open tasks
                    </span>
                    <span className="tabular">
                      {Math.round(me.allocatedHours)} / {me.capacityHours}h
                    </span>
                  </div>
                  <Bar
                    value={(me.allocatedHours / me.capacityHours) * 100}
                    tone={me.allocatedHours > me.capacityHours ? "danger" : "brand"}
                  />
                </>
              ) : (
                <span className="text-muted-foreground">
                  No weekly capacity set on your profile.
                </span>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
