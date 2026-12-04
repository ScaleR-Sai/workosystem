import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  BackendNotice,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  usePersonName,
} from "@/components/workos/primitives";
import { ActionDialog, useRun } from "@/components/workos/action-dialog";
import { ScheduleMeetingDialog } from "@/components/workos/forms";
import { useMe } from "@/components/shell/session";
import { ensure, pageHead, useList } from "@/lib/page";
import { invalidate, listQuery, mutate, now, toServiceError } from "@/lib/services/api";
import { formatDate, formatTime, relativeTime } from "@/contracts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/meetings")({
  head: () =>
    pageHead("Meetings & messages", "Schedules, agendas, action items and internal conversations."),
  loader: ({ context }) => ensure(context.queryClient, "meetings", "threads", "people"),
  component: Meetings,
});

function Thread({ id }: { id: string }) {
  const t = useList("threads").find((x) => x.id === id);
  const msgs = useQuery(listQuery("messages", { threadId: id }));
  const { userId, timeZone } = useMe();
  const personName = usePersonName();
  const { run } = useRun();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (t?.unread) void run("mark_thread_read", { threadId: id }, ["threads"]);
  }, [id, t?.unread]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await mutate("send_message", { threadId: id, body: body.trim() });
      setBody("");
      invalidate(qc, ["threads", "messages"]);
    } catch (err) {
      setError(toServiceError(err).message);
    } finally {
      setBusy(false);
    }
  }
  if (!t) return null;
  return (
    <div className="flex min-h-64 flex-col p-4">
      <div className="text-sm font-semibold">{t.subject}</div>
      {t.relatedTo && <div className="text-xs text-muted-foreground">Related to {t.relatedTo}</div>}
      <div
        className="my-4 grid max-h-96 flex-1 content-start gap-2 overflow-y-auto"
        aria-live="polite"
      >
        {msgs.isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {msgs.isError && <p className="text-xs text-destructive">{msgs.error.message}</p>}
        {msgs.data?.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[85%] rounded-lg px-3 py-2 text-sm",
              m.authorId === userId ? "justify-self-end bg-brand-soft" : "bg-muted/50",
            )}
          >
            <div className="text-[11px] text-muted-foreground">
              {personName(m.authorId)} · {formatTime(m.at, { timeZone })}
            </div>
            <p className="whitespace-pre-wrap">{m.body}</p>
          </div>
        ))}
        {msgs.data?.length === 0 && (
          <p className="text-xs text-muted-foreground">No messages yet.</p>
        )}
      </div>
      <form className="flex gap-2" onSubmit={send}>
        <Input
          placeholder="Write a message…"
          aria-label="Message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={10000}
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={busy || !body.trim()}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Meetings() {
  const meetings = useList("meetings"),
    threads = useList("threads");
  const { timeZone } = useMe();
  const [open, setOpen] = useState(threads[0]?.id);
  const NOW = now();
  const upcoming = meetings.filter((m) => m.end >= NOW);
  const past = meetings
    .filter((m) => m.end < NOW)
    .slice(-5)
    .reverse();
  return (
    <div>
      <PageHeader
        title="Meetings & messages"
        description="Upcoming meetings and internal conversations, linked to the work they're about."
        actions={<ScheduleMeetingDialog trigger={<Button size="sm">Schedule</Button>} />}
      />
      <div className="mb-4">
        <BackendNotice>
          No calendar or mail provider is connected, so meetings are not sent to external calendars
          and messages stay inside WorkOSystem.
        </BackendNotice>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Meetings">
          {meetings.length === 0 && (
            <EmptyState
              title="No meetings"
              body="Schedule one to share an agenda and track action items."
            />
          )}
          <ul className="divide-y">
            {[...upcoming, ...past].map((m) => (
              <li
                key={m.id}
                className={cn(
                  "grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 px-4 py-3",
                  m.end < NOW && "opacity-60",
                )}
              >
                <div className="tabular text-xs">
                  <div>{formatDate(m.start, { timeZone })}</div>
                  <div className="text-muted-foreground">{formatTime(m.start, { timeZone })}</div>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{m.title}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {m.location || "No location"}
                    {m.externalParticipants.length > 0 && ` · ${m.externalParticipants.join(", ")}`}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {m.agendaReady ? (
                      <Pill tone="success">Agenda ready</Pill>
                    ) : (
                      <Pill tone="warning">No agenda</Pill>
                    )}
                    {m.actionItems > 0 && <Pill>{m.actionItems} action items</Pill>}
                    <ActionDialog
                      fn="update_meeting"
                      title={`Agenda & actions: ${m.title}`}
                      fixed={{ id: m.id }}
                      initial={{ actionItems: m.actionItems }}
                      invalidates={["meetings"]}
                      success="Meeting updated"
                      fields={[
                        {
                          name: "agenda",
                          label: "Agenda",
                          type: "textarea",
                          hint: "Replaces the current agenda.",
                        },
                        {
                          name: "actionItems",
                          label: "Open action items",
                          type: "number",
                          min: 0,
                          max: 500,
                          step: 1,
                        },
                      ]}
                      trigger={
                        <button className="text-[11px] text-brand hover:underline">Edit</button>
                      }
                    />
                  </div>
                </div>
                <div className="flex -space-x-1.5">
                  {m.participantIds.slice(0, 3).map((p) => (
                    <Avatar key={p} id={p} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel
          title="Conversations"
          action={
            <ActionDialog
              fn="create_thread"
              title="New conversation"
              permission="meetings.use"
              invalidates={["threads"]}
              success="Conversation started"
              onDone={(r: { id?: string }) => r.id && setOpen(r.id)}
              fields={[
                { name: "subject", label: "Subject", type: "text", required: true },
                { name: "participantIds", label: "Participants", type: "refs", resource: "people" },
                {
                  name: "relatedTo",
                  label: "Related to",
                  type: "text",
                  placeholder: "Client, project or topic",
                },
                { name: "body", label: "First message", type: "textarea", required: true },
              ]}
              trigger={
                <Button size="sm" variant="ghost" className="h-7">
                  <Plus className="size-3.5" />
                  New
                </Button>
              }
            />
          }
        >
          {threads.length === 0 ? (
            <EmptyState title="No conversations" body="Start one with a colleague or the team." />
          ) : (
            <div className="grid md:grid-cols-[220px_minmax(0,1fr)]">
              <ul className="border-b md:border-b-0 md:border-r">
                {threads.map((x) => (
                  <li key={x.id}>
                    <button
                      onClick={() => setOpen(x.id)}
                      className={cn(
                        "w-full px-3 py-2.5 text-left hover:bg-muted/40",
                        open === x.id && "bg-muted/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-sm", x.unread && "font-semibold")}>
                          {x.subject}
                        </span>
                        {x.unread > 0 && <Pill tone="brand">{x.unread}</Pill>}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {x.lastAt ? relativeTime(x.lastAt, NOW) : "No messages"}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              {open && <Thread id={open} />}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
