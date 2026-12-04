import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, BackendNotice, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { formatDate, formatTime, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/meetings")({
  head: () => pageHead("Meetings & messages", "Schedules, agendas, action items and internal conversations."),
  loader: ({ context }) => ensure(context.queryClient, "meetings", "threads"),
  component: Meetings,
});

function Meetings() {
  const meetings = useList("meetings"), threads = useList("threads");
  const [open, setOpen] = useState(threads[0]?.id);
  const t = threads.find((x) => x.id === open);
  return (
    <div>
      <PageHeader title="Meetings & messages" description="Upcoming meetings and internal conversations, linked to the work they're about." eyebrow={<DevDataBadge />} actions={<Button size="sm" onClick={() => backendAction("Schedule meeting")}>Schedule</Button>} />
      <div className="mb-4"><BackendNotice>No calendar or mail provider is connected. Connect one from Integrations once the backend supports it.</BackendNotice></div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Upcoming meetings">
          <ul className="divide-y">{meetings.map((m) => (
            <li key={m.id} className={cn("grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 px-4 py-3", m.end < NOW && "opacity-50")}>
              <div className="tabular text-xs"><div>{formatDate(m.start)}</div><div className="text-muted-foreground">{formatTime(m.start)}</div></div>
              <div className="min-w-0"><div className="truncate text-sm font-medium">{m.title}</div><div className="truncate text-xs text-muted-foreground">{m.location}{m.externalParticipants.length > 0 && ` · ${m.externalParticipants.join(", ")}`}</div>
                <div className="mt-1 flex gap-1.5">{m.agendaReady ? <Pill tone="success">Agenda ready</Pill> : <Pill tone="warning">No agenda</Pill>}{m.actionItems > 0 && <Pill>{m.actionItems} action items</Pill>}</div></div>
              <div className="flex -space-x-1.5">{m.participantIds.slice(0, 3).map((p) => <Avatar key={p} id={p} />)}</div>
            </li>))}
          </ul>
        </Panel>
        <Panel title="Conversations">
          <div className="grid md:grid-cols-[220px_minmax(0,1fr)]">
            <ul className="border-b md:border-b-0 md:border-r">{threads.map((x) => (
              <li key={x.id}><button onClick={() => setOpen(x.id)} className={cn("w-full px-3 py-2.5 text-left hover:bg-muted/40", open === x.id && "bg-muted/60")}>
                <div className="flex items-center justify-between gap-2"><span className={cn("truncate text-sm", x.unread && "font-semibold")}>{x.subject}</span>{x.unread > 0 && <Pill tone="brand">{x.unread}</Pill>}</div>
                <div className="text-[11px] text-muted-foreground">{relativeTime(x.lastAt, NOW)}</div></button></li>))}
            </ul>
            {t && <div className="flex min-h-64 flex-col p-4">
              <div className="text-sm font-semibold">{t.subject}</div>{t.relatedTo && <div className="text-xs text-muted-foreground">Related to {t.relatedTo}</div>}
              <div className="my-4 flex-1 rounded-lg bg-muted/40 p-3 text-sm">{t.lastMessage}</div>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); backendAction("Send message"); }}>
                <Button type="button" variant="ghost" size="icon" aria-label="Attach file" onClick={() => backendAction("Attach file")}><Paperclip className="size-4" /></Button>
                <Input placeholder="Write a message…" /><Button type="submit" size="icon" aria-label="Send"><Send className="size-4" /></Button>
              </form></div>}
          </div>
        </Panel>
      </div>
    </div>
  );
}
