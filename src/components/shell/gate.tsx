import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Lock, PlugZap, RefreshCw, ShieldCheck } from "lucide-react";
import { CONTRACT_VERSION, safeReturnPath } from "@/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isBackendConfigured, missingEnv } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { useRealtimeInvalidation } from "@/lib/services/api";
import { BrandLockup } from "./brand";
import { useSession } from "./session";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <div className="mb-5">
          <BrandLockup />
        </div>
        {children}
      </div>
    </main>
  );
}

function Checking({ label = "Checking your session…" }: { label?: string }) {
  return (
    <Screen>
      <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" /> {label}
      </div>
    </Screen>
  );
}

/**
 * Decides what the visitor sees: setup notice, sign-in, password setup (invite/recovery),
 * second factor, update-required, inactive account, or the workspace. The database enforces
 * access independently; this only avoids showing screens that would fail.
 */
export function Gate({ children, signInPage }: { children: ReactNode; signInPage: ReactNode }) {
  const { state, signOut, needsPassword } = useSession();
  const path = useRouterState({ select: (s) => s.location.href });
  const onSignIn = path.startsWith("/sign-in");
  const navigate = useNavigate();
  useRealtimeInvalidation(state.status === "ready" && !!state.me?.active);

  const aal = useQuery({
    queryKey: ["auth", "aal", state.status === "ready" ? state.auth.user.id : null],
    queryFn: async () => (await supabase()!.auth.mfa.getAuthenticatorAssuranceLevel()).data,
    enabled: state.status === "ready",
    staleTime: 60_000,
  });

  useEffect(() => {
    if (state.status === "signed_out" && !onSignIn) {
      void navigate({
        to: "/sign-in",
        search: { returnTo: path === "/" ? undefined : path },
        replace: true,
      });
    }
    if (state.status === "ready" && onSignIn && !needsPassword) {
      const rt = new URLSearchParams(path.split("?")[1] ?? "").get("returnTo");
      void navigate({ to: safeReturnPath(rt), replace: true });
    }
  }, [state.status, onSignIn, path, navigate, needsPassword]);

  if (!isBackendConfigured()) {
    return (
      <Screen>
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <PlugZap className="size-4" /> Backend not configured
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This deployment has no WorkOSystem backend configured, so nothing can be shown. Set these
          environment variables and rebuild:
        </p>
        <ul className="mt-3 space-y-1 font-mono text-xs">
          {missingEnv().map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </Screen>
    );
  }
  if (state.status === "loading") return <Checking />;
  if (state.status === "signed_out")
    return onSignIn ? <>{signInPage}</> : <Checking label="Redirecting to sign-in…" />;
  if (needsPassword) return <SetPassword mode={needsPassword} />;
  if (aal.isPending) return <Checking />;
  if (aal.data && aal.data.nextLevel === "aal2" && aal.data.currentLevel !== "aal2")
    return <MfaChallenge onDone={() => void aal.refetch()} />;
  if (!state.compatible) {
    return (
      <Screen>
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <RefreshCw className="size-4" /> Update required
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This version of WorkOSystem (contract {CONTRACT_VERSION}) is not compatible with the
          backend (contract {state.meta?.contractVersion}, minimum {state.meta?.minClientVersion}).
          Reload to get the latest version; if it persists, the deployment needs updating.
        </p>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </Screen>
    );
  }
  if (state.meError) {
    return (
      <Screen>
        <h1 className="text-lg font-semibold">Couldn't load your account</h1>
        <p className="mt-2 text-sm text-muted-foreground">{(state.meError as Error).message}</p>
        <div className="mt-4 flex gap-2">
          <Button onClick={state.retry}>Try again</Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </Screen>
    );
  }
  if (!state.me || !state.me.active) {
    return (
      <Screen>
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <Lock className="size-4" /> Account not active
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {state.me
            ? `Your account is ${state.me.profile.accountStatus}.`
            : "Your sign-in worked, but no WorkOSystem profile is linked to it yet."}{" "}
          An administrator can activate it in the Control Centre.
        </p>
        <Button variant="secondary" className="mt-4" onClick={() => void signOut()}>
          Sign out
        </Button>
      </Screen>
    );
  }
  if (onSignIn) return <Checking label="Opening your workspace…" />;
  return <>{children}</>;
}

export function SignInForm({ returnTo }: { returnTo?: string | undefined }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase()!.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error)
      setError(
        error.message === "Invalid login credentials"
          ? "That email and password don't match an account."
          : error.message,
      );
  }
  async function reset() {
    if (!email.trim()) {
      setError("Enter your email first.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase()!.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/sign-in`,
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <Screen>
      <h1 className="text-lg font-semibold">Sign in to WorkOSystem</h1>
      <p className="mt-1 text-xs text-muted-foreground">
        Access is by invitation. {returnTo ? "You'll return to the page you opened." : ""}
      </p>
      <form className="mt-4 space-y-3" onSubmit={submit}>
        <div className="space-y-1.5">
          <Label htmlFor="si-email">Email</Label>
          <Input
            id="si-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="si-pw">Password</Label>
          <Input
            id="si-pw"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {sent && (
          <p role="status" className="text-xs text-success">
            If that address has an account, a reset link is on its way.
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Sign in
        </Button>
        <button
          type="button"
          className="text-xs text-muted-foreground underline-offset-2 hover:underline"
          onClick={() => void reset()}
        >
          Forgot password?
        </button>
      </form>
    </Screen>
  );
}

/** After an invitation or password-reset link, Supabase signs the user in; they must choose a password. */
function SetPassword({ mode }: { mode: "invite" | "recovery" }) {
  const { endPasswordSetup } = useSession();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = pw.length >= 12 && pw === pw2;
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase()!.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setError(error.message);
    else endPasswordSetup();
  }
  return (
    <Screen>
      <h1 className="text-lg font-semibold">
        {mode === "invite" ? "Welcome — set your password" : "Choose a new password"}
      </h1>
      <form className="mt-4 space-y-3" onSubmit={submit}>
        <div className="space-y-1.5">
          <Label htmlFor="np-1">New password (at least 12 characters)</Label>
          <Input
            id="np-1"
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="np-2">Repeat password</Label>
          <Input
            id="np-2"
            type="password"
            autoComplete="new-password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
          />
        </div>
        {pw2 && pw !== pw2 && (
          <p className="text-xs text-destructive">The passwords don't match.</p>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!valid || busy}>
          Save password
        </Button>
      </form>
    </Screen>
  );
}

/** Second factor for accounts with an enrolled authenticator app (TOTP). */
function MfaChallenge({ onDone }: { onDone: () => void }) {
  const { signOut } = useSession();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const c = supabase()!;
    const factors = await c.auth.mfa.listFactors();
    const totp = factors.data?.totp.find((f) => f.status === "verified");
    if (!totp) {
      setBusy(false);
      setError("No verified authenticator found on this account.");
      return;
    }
    const { error } = await c.auth.mfa.challengeAndVerify({ factorId: totp.id, code: code.trim() });
    setBusy(false);
    if (error)
      setError(
        error.message === "Invalid TOTP code entered"
          ? "That code isn't right. Codes change every 30 seconds."
          : error.message,
      );
    else onDone();
  }
  return (
    <Screen>
      <h1 className="flex items-center gap-2 text-lg font-semibold">
        <ShieldCheck className="size-4 text-brand" /> Two-step verification
      </h1>
      <p className="mt-1 text-xs text-muted-foreground">
        Enter the 6-digit code from your authenticator app.
      </p>
      <form className="mt-4 space-y-3" onSubmit={submit}>
        <Input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-label="Verification code"
          required
        />
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy || code.trim().length !== 6}>
          {busy && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}Verify
        </Button>
        <button
          type="button"
          className="text-xs text-muted-foreground hover:underline"
          onClick={() => void signOut()}
        >
          Sign out
        </button>
      </form>
    </Screen>
  );
}
