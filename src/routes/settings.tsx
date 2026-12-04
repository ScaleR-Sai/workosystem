import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BackendNotice, EmptyState, PageHeader, Panel, Pill } from "@/components/workos/primitives";
import { ActionDialog, Unavailable, useRun } from "@/components/workos/action-dialog";
import { ensure, pageHead, useList } from "@/lib/page";
import { invalidate, mutate, toServiceError } from "@/lib/services/api";
import { supabase } from "@/lib/supabase";
import { useMe, useSession, roleLabel } from "@/components/shell/session";
import type { EmailIdentity } from "@/contracts";

const TABS = ["identities", "notifications", "prefs", "security"] as const;
export const Route = createFileRoute("/settings")({
  validateSearch: z.object({ tab: z.enum(TABS).optional() }),
  head: () =>
    pageHead(
      "Settings & identities",
      "Connected email identities, notifications, preferences and security.",
    ),
  loader: ({ context }) =>
    ensure(context.queryClient, "identities", "notificationPreferences", "integrations"),
  component: Settings,
});
const kind: Record<EmailIdentity["kind"], string> = {
  personal: "Personal",
  scale_r: "Scale-R",
  legacy_scale_r: "Legacy Scale-R",
  domain: "Website domain",
  recovery: "Recovery",
};
const emailSchema = z.string().trim().email("Enter a valid email address").max(254);
const MODULES = [
  "Tasks",
  "Projects",
  "Finance",
  "Pipeline",
  "Clients",
  "Meetings",
  "Messages",
  "Support",
  "Operations",
  "Automations",
  "Documents",
  "Integrations",
  "Access",
];

function Identities() {
  const { me } = useMe();
  const ids = useList("identities").filter((i) => i.personId === me.profile.id);
  const emailConnected = useList("integrations").some(
    (i) => i.id === "email_delivery" && i.status === "connected",
  );
  const { run, pending } = useRun();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function add(e: FormEvent) {
    e.preventDefault();
    const r = emailSchema.safeParse(email);
    if (!r.success) {
      setErr(r.error.issues[0]?.message ?? "Invalid");
      return;
    }
    if (ids.some((i) => i.address === r.data.toLowerCase())) {
      setErr("That address is already on your account.");
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      await mutate("add_identity", { address: r.data });
      setEmail("");
      invalidate(qc, ["identities"]);
      toast.success("Address added — unverified");
    } catch (x) {
      setErr(toServiceError(x).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-4">
      <BackendNotice>
        Adding an address does not make it a sign-in method, and does not grant access to its
        mailbox. Mailbox access is a separate, explicit, revocable permission.
      </BackendNotice>
      <Panel title="Email addresses">
        {ids.length === 0 && (
          <EmptyState
            title="No addresses"
            body="Your sign-in address is managed by your administrator."
          />
        )}
        <ul className="divide-y">
          {ids.map((i) => (
            <li
              key={i.id}
              className="grid gap-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Mail className="size-3.5 text-muted-foreground" />
                  <span className="truncate text-sm font-medium">{i.address}</span>
                  <Pill>{kind[i.kind]}</Pill>
                  {i.primary && <Pill tone="brand">Primary</Pill>}
                  {!i.verified && <Pill tone="warning">Unverified</Pill>}
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>{i.canSignIn ? "✓ Can sign in" : "Cannot sign in"}</span>
                  <span>{i.sendAs ? "✓ Send as" : "No send-as"}</span>
                  <span>
                    Mailbox:{" "}
                    {i.mailbox === "connected"
                      ? "connected"
                      : i.mailbox === "none"
                        ? "no access"
                        : i.mailbox.replace("_", " ")}
                  </span>
                </div>
              </div>
              <div className="flex gap-1.5">
                {!i.verified && (
                  <Unavailable
                    reason={
                      emailConnected
                        ? "Verification emails are sent when the address is added; check that inbox."
                        : "Verification emails need the transactional email provider, which is not connected yet."
                    }
                  >
                    <Button size="sm" variant="outline" className="h-7">
                      Verify
                    </Button>
                  </Unavailable>
                )}
                {!i.primary && i.verified && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7"
                    disabled={pending === i.id}
                    onClick={() =>
                      void run("set_primary_identity", { id: i.id }, ["identities"], {
                        success: "Primary address changed",
                        tag: i.id,
                      })
                    }
                  >
                    Make primary
                  </Button>
                )}
                {!i.primary && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" className="h-7 text-destructive">
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {i.address}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Notifications routed to it will fall back to your primary address. Any
                          mailbox or calendar access granted through it will be revoked.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            void run("remove_identity", { id: i.id }, ["identities"], {
                              success: "Address removed",
                            })
                          }
                        >
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </li>
          ))}
        </ul>
        <form onSubmit={add} className="grid gap-1.5 border-t p-4" noValidate>
          <Label htmlFor="new-id">Add an email address</Label>
          <div className="flex gap-2">
            <Input
              id="new-id"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              aria-invalid={!!err}
            />
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Add
            </Button>
          </div>
          {err && (
            <p className="text-xs text-destructive" role="alert">
              {err}
            </p>
          )}
        </form>
      </Panel>
    </div>
  );
}

function NotificationPrefs() {
  const prefs = useList("notificationPreferences");
  const emailConnected = useList("integrations").some(
    (i) => i.id === "email_delivery" && i.status === "connected",
  );
  const { run, pending } = useRun();
  const on = (module: string, channel: string) =>
    prefs.find((p) => p.module === module && p.channel === channel)?.enabled ??
    channel === "in_app";
  const toggle = (module: string, channel: string, enabled: boolean) =>
    void run(
      "set_notification_preference",
      { module, channel, enabled },
      ["notificationPreferences"],
      { tag: `${module}:${channel}` },
    );
  return (
    <Panel
      title="Delivery"
      description={
        emailConnected
          ? undefined
          : "Email delivery is not connected yet; email preferences are saved and apply once it is."
      }
    >
      <div className="divide-y">
        {MODULES.map((m) => (
          <div
            key={m}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-6 px-4 py-3 text-sm"
          >
            <span>{m}</span>
            <label className="flex items-center gap-2 text-xs">
              In-app{" "}
              <Switch
                checked={on(m, "in_app")}
                disabled={pending === `${m}:in_app`}
                onCheckedChange={(v) => toggle(m, "in_app", v)}
              />
            </label>
            <label className="flex items-center gap-2 text-xs">
              Email{" "}
              <Switch
                checked={on(m, "email")}
                disabled={pending === `${m}:email`}
                onCheckedChange={(v) => toggle(m, "email", v)}
              />
            </label>
          </div>
        ))}
      </div>
      <div className="px-4 pb-4 text-xs text-muted-foreground">
        Critical incidents and security alerts are always delivered in-app.
      </div>
    </Panel>
  );
}

function Preferences() {
  const { me, role } = useMe();
  const { theme, setTheme } = useSession();
  const { run } = useRun();
  const zones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [me.profile.timezone];
  const p = me.profile;
  return (
    <Panel
      title="Profile & preferences"
      action={
        <ActionDialog
          fn="update_my_profile"
          title="Edit profile"
          invalidates={["people"]}
          success="Profile updated"
          initial={{
            name: p.name,
            title: p.title,
            timezone: p.timezone,
            locale: p.locale ?? "en-ZA",
            availability: p.availability,
          }}
          transform={(x) => x}
          onDone={() => void 0}
          fields={[
            { name: "name", label: "Name", type: "text", required: true },
            { name: "title", label: "Job title", type: "text" },
            {
              name: "availability",
              label: "Availability",
              type: "select",
              required: true,
              options: [
                { value: "available", label: "Available" },
                { value: "away", label: "Away" },
              ],
            },
            {
              name: "timezone",
              label: "Time zone",
              type: "select",
              required: true,
              options: zones.map((z) => ({ value: z, label: z })),
            },
            {
              name: "locale",
              label: "Locale",
              type: "select",
              required: true,
              options: [
                { value: "en-ZA", label: "English (South Africa)" },
                { value: "en-GB", label: "English (UK)" },
                { value: "en-US", label: "English (US)" },
              ],
            },
          ]}
          trigger={
            <Button size="sm" variant="ghost" className="h-7">
              Edit
            </Button>
          }
        />
      }
    >
      <div className="grid gap-4 p-4 text-sm md:grid-cols-2">
        <div>
          <div className="text-xs text-muted-foreground">Name</div>
          {p.name}
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Role</div>
          {roleLabel(role)}{" "}
          <span className="text-xs text-muted-foreground">(changed by an administrator)</span>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Time zone</div>
          {p.timezone}
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Locale</div>
          {p.locale ?? "en-ZA"}
        </div>
        <label className="flex items-center justify-between rounded-lg border px-3 py-2">
          Dark theme{" "}
          <Switch
            checked={theme === "dark"}
            onCheckedChange={(v) => {
              setTheme(v ? "dark" : "light");
              void run("update_my_profile", { theme: v ? "dark" : "light" }, []);
            }}
          />
        </label>
      </div>
    </Panel>
  );
}

function TwoStep() {
  const qc = useQueryClient();
  const factors = useQuery({
    queryKey: ["auth", "factors"],
    queryFn: async () => {
      const r = await supabase()!.auth.mfa.listFactors();
      if (r.error) throw r.error;
      return r.data;
    },
  });
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const verified = factors.data?.totp.filter((f) => f.status === "verified") ?? [];

  async function start() {
    setBusy(true);
    setError(null);
    const c = supabase()!;
    // Remove abandoned, unverified enrolments first (Supabase allows only a few pending factors).
    for (const f of factors.data?.all.filter((x) => x.status === "unverified") ?? [])
      await c.auth.mfa.unenroll({ factorId: f.id });
    const r = await c.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}`,
    });
    setBusy(false);
    if (r.error) {
      setError(r.error.message);
      return;
    }
    setEnroll({ id: r.data.id, qr: r.data.totp.qr_code, secret: r.data.totp.secret });
  }
  async function confirm(e: FormEvent) {
    e.preventDefault();
    if (!enroll) return;
    setBusy(true);
    setError(null);
    const r = await supabase()!.auth.mfa.challengeAndVerify({
      factorId: enroll.id,
      code: code.trim(),
    });
    setBusy(false);
    if (r.error) {
      setError("That code isn't right. Codes change every 30 seconds.");
      return;
    }
    setEnroll(null);
    setCode("");
    void qc.invalidateQueries({ queryKey: ["auth"] });
    toast.success("Two-step verification is on");
  }
  async function remove(id: string) {
    const r = await supabase()!.auth.mfa.unenroll({ factorId: id });
    if (r.error)
      toast.error("Couldn't turn it off", {
        description: r.error.message.includes("aal2")
          ? "Sign out and back in with your code first."
          : r.error.message,
      });
    else {
      void qc.invalidateQueries({ queryKey: ["auth"] });
      toast.success("Authenticator removed");
    }
  }

  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-brand" />
          Two-step verification
        </span>
      }
    >
      <div className="grid gap-3 p-4 text-sm">
        {factors.isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {factors.isError && (
          <p className="text-xs text-destructive">{(factors.error as Error).message}</p>
        )}
        {verified.length > 0 ? (
          <>
            <p className="text-muted-foreground">
              On. You'll be asked for a code from your authenticator app when you sign in.
            </p>
            {verified.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
              >
                <span>{f.friendly_name ?? "Authenticator app"}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-destructive"
                  onClick={() => void remove(f.id)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </>
        ) : enroll ? (
          <form className="grid gap-3" onSubmit={confirm}>
            <p className="text-muted-foreground">
              Scan this with an authenticator app (e.g. 1Password, Google Authenticator), then enter
              the 6-digit code.
            </p>
            <img
              src={enroll.qr}
              alt="QR code for your authenticator app"
              className="size-40 rounded bg-white p-2"
            />
            <p className="break-all font-mono text-[11px] text-muted-foreground">
              Or enter this key: {enroll.secret}
            </p>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              aria-label="Verification code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={busy || code.trim().length !== 6}>
                Turn on
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEnroll(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-muted-foreground">
              Off. Add an authenticator app so a stolen password alone can't open your account.
            </p>
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              disabled={busy || factors.isPending}
              onClick={() => void start()}
            >
              {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Set up
            </Button>
          </>
        )}
      </div>
    </Panel>
  );
}

function PasswordAndSessions() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function change(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await supabase()!.auth.updateUser({ password: pw });
    setBusy(false);
    if (r.error) setError(r.error.message);
    else {
      setPw("");
      setPw2("");
      toast.success("Password changed");
    }
  }
  async function signOutOthers() {
    const r = await supabase()!.auth.signOut({ scope: "others" });
    if (r.error) toast.error("Couldn't sign out other sessions", { description: r.error.message });
    else toast.success("Other sessions signed out");
  }
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <KeyRound className="size-4 text-brand" />
          Password & sessions
        </span>
      }
    >
      <form className="grid gap-2 p-4 text-sm" onSubmit={change}>
        <Label htmlFor="pw-new">New password (at least 12 characters)</Label>
        <Input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
        />
        <Label htmlFor="pw-new2">Repeat</Label>
        <Input
          id="pw-new2"
          type="password"
          autoComplete="new-password"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
        />
        {pw2 && pw !== pw2 && (
          <p className="text-xs text-destructive">The passwords don't match.</p>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="sm" disabled={busy || pw.length < 12 || pw !== pw2}>
          Change password
        </Button>
      </form>
      <div className="border-t p-4 text-sm text-muted-foreground">
        Signed in somewhere you don't recognise? Sign out everywhere except this browser.
        <Button
          size="sm"
          variant="outline"
          className="mt-3 w-full"
          onClick={() => void signOutOthers()}
        >
          Sign out other sessions
        </Button>
      </div>
    </Panel>
  );
}

function Settings() {
  const { tab = "identities" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div>
      <PageHeader
        title="Settings & identities"
        description="Your account, the email addresses you use, and how you want to be reached."
      />
      <Tabs
        value={tab}
        onValueChange={(t) => void navigate({ search: { tab: t as (typeof TABS)[number] } })}
      >
        <TabsList className="flex-wrap">
          <TabsTrigger value="identities">Connected identities</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="prefs">Preferences</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        <TabsContent value="identities">
          <Identities />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationPrefs />
        </TabsContent>
        <TabsContent value="prefs">
          <Preferences />
        </TabsContent>
        <TabsContent value="security">
          <div className="grid gap-4 md:grid-cols-2">
            <TwoStep />
            <PasswordAndSessions />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
