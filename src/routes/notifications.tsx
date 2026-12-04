import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ControlCentreNote, DevDataBadge, EmptyState, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { NOW } from "@/lib/services/api";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/notifications")({
  head: () => pageHead("Notifications", "One notification centre for every module, with priorities and deep links."),
  loader: ({ context }) => ensure(context.queryClient, "notifications"),
  component: Notifications,
});

function Notifications() {
  const all = useList("notifications").filter((n) => !n.resolved);
  const [tab, setTab] = useState("unread");
  const rows = all.filter((n) => tab === "all" || (tab === "unread" ? !n.read : n.priority === "critical" || n.priority === "high"));
  return (
    <div>
      <PageHeader title="Notifications" description="Grouped by event so duplicates collapse. Items disappear once the thing they point to is resolved." eyebrow={<DevDataBadge />}
        actions={<><Button variant="outline" size="sm" asChild><Link to="/settings">Preferences</Link></Button><Button size="sm" variant="outline" onClick={() => backendAction("Mark all read")}>Mark all read</Button></>} />
      <Tabs value={tab} onValueChange={setTab} className="mb-3"><TabsList><TabsTrigger value="unread">Unread</TabsTrigger><TabsTrigger value="important">Important</TabsTrigger><TabsTrigger value="all">All</TabsTrigger></TabsList></Tabs>
      <Panel>
        {rows.length === 0 ? <EmptyState title="You're all caught up" body="New notifications will appear here." /> :
        <ul className="divide-y">{rows.map((n) => (
          <li key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <Link to={n.href} className="min-w-0">
              <div className="flex items-center gap-2"><span className="truncate text-sm font-medium">{n.title}</span><Pill tone={n.priority === "critical" ? "danger" : n.priority === "high" ? "warning" : "neutral"}>{n.priority}</Pill></div>
              <div className="truncate text-xs text-muted-foreground">{n.body} · {n.module} · {relativeTime(n.at, NOW)}</div>
            </Link>
            <div className="flex gap-1"><Button variant="ghost" size="sm" className="h-7" onClick={() => backendAction("Snooze")}>Snooze</Button><Button variant="ghost" size="sm" className="h-7" onClick={() => backendAction("Archive")}>Archive</Button></div>
          </li>))}</ul>}
      </Panel>
      <div className="mt-6"><ControlCentreNote items={["Delivery monitoring (email, chat)", "Failed delivery retries", "Escalation rules", "Global notification templates"]} /></div>
    </div>
  );
}
