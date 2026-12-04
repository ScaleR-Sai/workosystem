import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ControlCentreNote,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
} from "@/components/workos/primitives";
import { useRun } from "@/components/workos/action-dialog";
import { ensure, pageHead, useList } from "@/lib/page";
import { now } from "@/lib/services/api";
import { relativeTime } from "@/contracts";

export const Route = createFileRoute("/notifications")({
  head: () =>
    pageHead(
      "Notifications",
      "One notification centre for every module, with priorities and deep links.",
    ),
  loader: ({ context }) => ensure(context.queryClient, "notifications"),
  component: Notifications,
});

const tomorrowMorning = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  return d.toISOString();
};

function Notifications() {
  const NOW = now();
  const all = useList("notifications").filter(
    (n) => !n.resolved && (!n.snoozedUntil || n.snoozedUntil < NOW),
  );
  const { run, pending } = useRun();
  const [tab, setTab] = useState("unread");
  const rows = all.filter(
    (n) =>
      tab === "all" ||
      (tab === "unread" ? !n.read : n.priority === "critical" || n.priority === "high"),
  );
  const unread = all.filter((n) => !n.read).length;
  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Grouped by event so duplicates collapse. Items disappear once the thing they point to is resolved."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/settings" search={{ tab: "notifications" }}>
                Preferences
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!unread || pending === "all"}
              onClick={() =>
                void run("notification_action", { action: "read_all" }, ["notifications"], {
                  success: "All marked read",
                  tag: "all",
                })
              }
            >
              Mark all read
            </Button>
          </>
        }
      />
      <Tabs value={tab} onValueChange={setTab} className="mb-3">
        <TabsList>
          <TabsTrigger value="unread">Unread ({unread})</TabsTrigger>
          <TabsTrigger value="important">Important</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="You're all caught up" body="New notifications will appear here." />
        ) : (
          <ul className="divide-y">
            {rows.map((n) => (
              <li
                key={n.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
              >
                <Link
                  to={n.href || "/notifications"}
                  className="min-w-0"
                  onClick={() =>
                    !n.read &&
                    void run("notification_action", { action: "read", id: n.id }, ["notifications"])
                  }
                >
                  <div className="flex items-center gap-2">
                    {!n.read && (
                      <span className="size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />
                    )}
                    <span className="truncate text-sm font-medium">{n.title}</span>
                    <Pill
                      tone={
                        n.priority === "critical"
                          ? "danger"
                          : n.priority === "high"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {n.priority}
                    </Pill>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {n.body} · {n.module} · {relativeTime(n.at, NOW)}
                  </div>
                </Link>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7"
                    disabled={pending === n.id}
                    onClick={() =>
                      void run(
                        "notification_action",
                        { action: n.read ? "unread" : "read", id: n.id },
                        ["notifications"],
                        { tag: n.id },
                      )
                    }
                  >
                    {n.read ? "Mark unread" : "Mark read"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7"
                    disabled={pending === n.id}
                    onClick={() =>
                      void run(
                        "notification_action",
                        { action: "snooze", id: n.id, until: tomorrowMorning() },
                        ["notifications"],
                        { success: "Snoozed until tomorrow 08:00", tag: n.id },
                      )
                    }
                  >
                    Snooze
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7"
                    disabled={pending === n.id}
                    onClick={() =>
                      void run(
                        "notification_action",
                        { action: "archive", id: n.id },
                        ["notifications"],
                        { success: "Archived", tag: n.id },
                      )
                    }
                  >
                    Archive
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <div className="mt-6">
        <ControlCentreNote
          items={[
            "Delivery monitoring (email, chat)",
            "Failed delivery retries",
            "Escalation rules",
            "Global notification templates",
          ]}
        />
      </div>
    </div>
  );
}
