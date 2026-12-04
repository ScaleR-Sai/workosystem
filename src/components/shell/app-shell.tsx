import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Bell,
  Plus,
  Moon,
  SunMedium,
  HelpCircle,
  Menu,
  ShieldCheck,
  WifiOff,
  ExternalLink,
  ChevronsUpDown,
  Wrench,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { navGroups, canSee, controlCentre } from "@/lib/navigation";
import { listQuery, now } from "@/lib/services/api";
import { relativeTime } from "@/contracts";
import { cn } from "@/lib/utils";
import { BrandLockup } from "./brand";
import { CommandPalette } from "./command-palette";
import { useMe, useSession, roleLabel } from "./session";
import { Pill } from "@/components/workos/primitives";
import { useRun } from "@/components/workos/action-dialog";
import {
  NewClientDialog,
  NewInvoiceDialog,
  NewLeadDialog,
  NewTaskDialog,
  NewTicketDialog,
  ScheduleMeetingDialog,
  UploadDocumentDialog,
} from "@/components/workos/forms";

function useUnread() {
  const q = useQuery(listQuery("notifications"));
  const active = (q.data ?? []).filter(
    (n) => !n.resolved && (!n.snoozedUntil || n.snoozedUntil < now()),
  );
  return { active, unread: active.filter((n) => !n.read).length };
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useMe();
  const { unread } = useUnread();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="flex h-full flex-col" aria-label="Main">
      <div className="px-4 pb-3 pt-4">
        <Link to="/" onClick={onNavigate}>
          <BrandLockup />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {navGroups.map((g) => {
          const items = g.items.filter((i) => canSee(i, can));
          if (!items.length) return null;
          return (
            <div key={g.label} className="mt-3">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
                {g.label}
              </div>
              {items.map((i) => {
                const active = i.to === "/" ? path === "/" : path.startsWith(i.to);
                return (
                  <Link
                    key={i.to}
                    to={i.to}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                    )}
                  >
                    {active && (
                      <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-brand" />
                    )}
                    <i.icon
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground",
                        active && "text-brand",
                      )}
                    />
                    <span className="truncate">{i.label}</span>
                    {i.to === "/notifications" && (
                      <span className="tabular ml-auto text-[10px] text-muted-foreground">
                        {unread || ""}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
      {can("controlcentre.access") && (
        <div className="border-t p-2">
          {controlCentre ? (
            <a
              href={controlCentre.home()}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 rounded-md px-2 py-2 text-[13px] hover:bg-sidebar-accent"
            >
              <ShieldCheck className="size-4 text-brand" /> Control Centre{" "}
              <ExternalLink className="ml-auto size-3 text-muted-foreground" />
            </a>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2 py-2 text-[13px] text-muted-foreground">
                  <ShieldCheck className="size-4" /> Control Centre{" "}
                  <Pill className="ml-auto">Not linked</Pill>
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs">
                The Control Centre is a separate app. Set VITE_CONTROL_CENTRE_URL for this
                deployment and this link activates.
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
    </nav>
  );
}

function NotificationsPopover() {
  const { active, unread } = useUnread();
  const { run } = useRun();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications, ${unread} unread`}
        >
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="tabular absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-brand text-[9px] font-semibold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <div className="text-sm font-semibold">Notifications</div>
          <button
            className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
            disabled={!unread}
            onClick={() =>
              void run("notification_action", { action: "read_all" }, ["notifications"])
            }
          >
            Mark all read
          </button>
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {active.length === 0 && (
            <li className="px-4 py-6 text-center text-xs text-muted-foreground">
              You're all caught up.
            </li>
          )}
          {active.slice(0, 30).map((n) => (
            <li key={n.id}>
              <Link
                to={n.href || "/notifications"}
                onClick={() =>
                  !n.read &&
                  void run("notification_action", { action: "read", id: n.id }, ["notifications"])
                }
                className="flex gap-3 border-b px-4 py-3 last:border-0 hover:bg-muted/50"
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    n.read
                      ? "bg-transparent"
                      : n.priority === "critical"
                        ? "bg-destructive"
                        : "bg-brand",
                  )}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium">{n.title}</div>
                  <div className="truncate text-xs text-muted-foreground">{n.body}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {n.module} · {relativeTime(n.at, now())}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          to="/notifications"
          className="block border-t px-4 py-2 text-center text-xs text-brand hover:underline"
        >
          Open notification centre
        </Link>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const { me, role } = useMe();
  const { signOut } = useSession();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted"
          aria-label="Account menu"
        >
          <span className="grid size-7 place-items-center rounded-full bg-brand text-[11px] font-semibold text-primary-foreground">
            {me.profile.initials}
          </span>
          <span className="hidden text-left leading-tight lg:block">
            <span className="block text-xs font-medium">{me.profile.name}</span>
            <span className="block text-[10px] text-muted-foreground">{roleLabel(role)}</span>
          </span>
          <ChevronsUpDown className="hidden size-3 text-muted-foreground lg:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="text-sm font-medium">{me.profile.name}</div>
          <div className="text-xs text-muted-foreground">{me.profile.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings">Settings & identities</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type NewKind = "task" | "lead" | "client" | "meeting" | "invoice" | "ticket" | "document";
const NEW_ITEMS: {
  kind: NewKind;
  label: string;
  permission: Parameters<ReturnType<typeof useMe>["can"]>[0];
}[] = [
  { kind: "task", label: "Task", permission: "tasks.manage" },
  { kind: "lead", label: "Lead", permission: "pipeline.manage" },
  { kind: "client", label: "Client", permission: "clients.manage" },
  { kind: "meeting", label: "Meeting", permission: "meetings.use" },
  { kind: "invoice", label: "Invoice", permission: "finance.manage" },
  { kind: "ticket", label: "Support ticket", permission: "support.read" },
  { kind: "document", label: "Document", permission: "documents.read" },
];

function NewMenu() {
  const { can, isClient } = useMe();
  const [open, setOpen] = useState<NewKind | null>(null);
  const items = NEW_ITEMS.filter(
    (i) => (i.kind === "ticket" && isClient) || can(i.permission),
  ).filter((i) => !isClient || i.kind === "ticket");
  if (!items.length) return null;
  const ctl = (k: NewKind) => ({
    open: open === k,
    onOpenChange: (o: boolean) => setOpen(o ? k : null),
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="gap-1">
            <Plus className="size-4" />
            <span className="hidden sm:inline">New</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {items.map((x) => (
            <DropdownMenuItem key={x.kind} onSelect={() => setOpen(x.kind)}>
              {x.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <NewTaskDialog {...ctl("task")} />
      <NewLeadDialog {...ctl("lead")} />
      <NewClientDialog {...ctl("client")} />
      <ScheduleMeetingDialog {...ctl("meeting")} />
      <NewInvoiceDialog {...ctl("invoice")} />
      <NewTicketDialog {...ctl("ticket")} />
      <UploadDocumentDialog {...ctl("document")} />
    </>
  );
}

function Banners() {
  const { meta } = useMe();
  const { online } = useSession();
  return (
    <>
      {!online && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-5 py-2 text-xs text-warning"
        >
          <WifiOff className="size-3.5" /> You're offline. You can keep reading; anything you submit
          will need to be retried once you're back online.
        </div>
      )}
      {meta?.maintenance.active && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-5 py-2 text-xs text-warning"
        >
          <Wrench className="size-3.5" /> Maintenance in progress
          {meta.maintenance.message ? `: ${meta.maintenance.message}` : ""}. Changes are paused
          until it ends.
        </div>
      )}
      {!!meta?.activeIncidents && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/10 px-5 py-2 text-xs text-destructive"
        >
          <AlertTriangle className="size-3.5" /> {meta.activeIncidents} active incident
          {meta.activeIncidents === 1 ? "" : "s"}.{" "}
          <Link to="/operations" className="underline">
            See Systems & QA
          </Link>
        </div>
      )}
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [cmd, setCmd] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { theme, setTheme } = useSession();
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-sidebar lg:block">
        <SideNav />
      </aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-64 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SideNav onNavigate={() => setMobile(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur md:px-5">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu className="size-4" />
          </Button>
          <button
            onClick={() => setCmd(true)}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-surface px-3 text-sm text-muted-foreground hover:border-brand/40 md:max-w-md"
          >
            <Search className="size-4 shrink-0" />
            <span className="truncate">Search everything…</span>
            <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[10px] font-medium sm:inline">
              Ctrl K
            </kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <NewMenu />
            <NotificationsPopover />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <SunMedium className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Help and feedback">
                  <HelpCircle className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setCmd(true)}>
                  Keyboard: Ctrl/⌘ K to search
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/documents">Company knowledge</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <UserMenu />
          </div>
        </header>
        <Banners />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
      <CommandPalette open={cmd} setOpen={setCmd} />
    </div>
  );
}
