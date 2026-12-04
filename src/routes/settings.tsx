import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { BackendNotice, DevDataBadge, PageHeader, Panel, Pill, backendAction } from "@/components/workos/primitives";
import { ensure, pageHead, useList } from "@/lib/page";
import { useSession } from "@/components/shell/session";
import type { Identity } from "@/lib/domain/types";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings & identities", "Connected email identities, notifications, preferences and security."),
  loader: ({ context }) => ensure(context.queryClient, "identities"),
  component: Settings,
});
const kind: Record<Identity["kind"], string> = { personal: "Personal", scale_r: "Scale-R", legacy_scale_r: "Legacy Scale-R", domain: "Website domain", recovery: "Recovery" };
const emailSchema = z.string().trim().email("Enter a valid email address").max(254);

function Settings() {
  const ids = useList("identities");
  const { theme, setTheme } = useSession();
  const [email, setEmail] = useState(""); const [err, setErr] = useState<string | null>(null);
  const add = (e: React.FormEvent) => { e.preventDefault(); const r = emailSchema.safeParse(email); if (!r.success) { setErr(r.error.issues[0]?.message ?? "Invalid"); return; } if (ids.some((i) => i.address === r.data.toLowerCase())) { setErr("That address is already on your account."); return; } setErr(null); backendAction("Add identity and send verification"); };
  return (
    <div>
      <PageHeader title="Settings & identities" description="Your account, the email addresses you use, and how you want to be reached." eyebrow={<DevDataBadge />} />
      <Tabs defaultValue="identities">
        <TabsList className="flex-wrap"><TabsTrigger value="identities">Connected identities</TabsTrigger><TabsTrigger value="notifications">Notifications</TabsTrigger><TabsTrigger value="prefs">Preferences</TabsTrigger><TabsTrigger value="security">Security</TabsTrigger></TabsList>
        <TabsContent value="identities" className="grid gap-4">
          <BackendNotice>Adding an address does not make it a sign-in method, and does not grant access to its mailbox. Mailbox access is a separate, explicit, revocable permission.</BackendNotice>
          <Panel title="Email addresses">
            <ul className="divide-y">{ids.map((i) => (
              <li key={i.id} className="grid gap-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Mail className="size-3.5 text-muted-foreground" /><span className="truncate text-sm font-medium">{i.address}</span><Pill>{kind[i.kind]}</Pill>{i.primary && <Pill tone="brand">Primary</Pill>}{!i.verified && <Pill tone="warning">Unverified</Pill>}</div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground"><span>{i.canSignIn ? "✓ Can sign in" : "Cannot sign in"}</span><span>{i.sendAs ? "✓ Send as" : "No send-as"}</span><span>Mailbox: {i.mailbox === "none" ? "no access" : "not connected"}</span></div></div>
                <div className="flex gap-1.5">{!i.verified && <Button size="sm" variant="outline" className="h-7" onClick={() => backendAction("Resend verification")}>Verify</Button>}
                  {!i.primary && <AlertDialog><AlertDialogTrigger asChild><Button size="sm" variant="ghost" className="h-7 text-destructive">Remove</Button></AlertDialogTrigger>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remove {i.address}?</AlertDialogTitle><AlertDialogDescription>Notifications routed to it will fall back to your primary address. Any mailbox or calendar access granted through it will be revoked.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction onClick={() => backendAction("Remove identity")}>Remove</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}</div>
              </li>))}</ul>
            <form onSubmit={add} className="grid gap-1.5 border-t p-4" noValidate>
              <Label htmlFor="new-id">Add an email address</Label>
              <div className="flex gap-2"><Input id="new-id" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-invalid={!!err} /><Button type="submit">Add</Button></div>
              {err && <p className="text-xs text-destructive" role="alert">{err}</p>}
            </form>
          </Panel>
        </TabsContent>
        <TabsContent value="notifications"><Panel title="Delivery">
          <div className="divide-y">{["Approvals", "Finance", "Projects", "Operations incidents", "Mentions & messages", "Automation results"].map((m) => (
            <div key={m} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-6 px-4 py-3 text-sm"><span>{m}</span><label className="flex items-center gap-2 text-xs">In-app <Switch defaultChecked onCheckedChange={() => backendAction("Update preference")} /></label><label className="flex items-center gap-2 text-xs">Email <Switch defaultChecked={m !== "Automation results"} onCheckedChange={() => backendAction("Update preference")} /></label></div>))}
            <div className="grid gap-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1fr)_auto]"><div><div>Quiet hours</div><div className="text-xs text-muted-foreground">Critical incidents still come through.</div></div><div className="flex items-center gap-2"><Input type="time" defaultValue="19:00" className="h-8 w-28" /> – <Input type="time" defaultValue="07:00" className="h-8 w-28" /></div></div>
          </div></Panel></TabsContent>
        <TabsContent value="prefs"><Panel title="Preferences"><div className="grid gap-4 p-4 text-sm md:grid-cols-2">
          <label className="flex items-center justify-between rounded-lg border px-3 py-2">Dark theme <Switch checked={theme === "dark"} onCheckedChange={(v) => setTheme(v ? "dark" : "light")} /></label>
          <div className="grid gap-1"><Label>Time zone</Label><Input defaultValue="Africa/Johannesburg" /></div>
          <div className="grid gap-1"><Label>Locale & date format</Label><Input defaultValue="en-ZA · 4 Dec 2026" /></div>
          <div className="grid gap-1"><Label>Default currency</Label><Input defaultValue="ZAR (R)" /></div>
        </div></Panel></TabsContent>
        <TabsContent value="security"><div className="grid gap-4 md:grid-cols-2">
          <Panel title={<span className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand" />Two-step verification</span>}><div className="p-4 text-sm text-muted-foreground">Managed by the authentication backend once connected.<Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => backendAction("Set up 2FA")}>Set up</Button></div></Panel>
          <Panel title={<span className="flex items-center gap-2"><KeyRound className="size-4 text-brand" />Sessions & devices</span>}><div className="p-4 text-sm text-muted-foreground">No session data — authentication isn't connected yet.<Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => backendAction("Sign out other sessions")}>Sign out other sessions</Button></div></Panel>
        </div></TabsContent>
      </Tabs>
    </div>
  );
}
