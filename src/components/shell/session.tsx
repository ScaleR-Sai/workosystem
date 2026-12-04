import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import {
  CONTRACT_VERSION,
  ROLE_LABELS,
  isCompatible,
  type Permission,
  type PlatformMeta,
  type RoleKey,
} from "@/contracts";
import { supabase } from "@/lib/supabase";
import { callFn } from "@/lib/services/api";

/**
 * Session state from the backend. Permissions come from `my_session()` (the live role→permission
 * map), so a change made in the Control Centre applies here on the next refresh or realtime event.
 * Hiding UI with `can()` is convenience only; the database enforces every read and write.
 */
export type MySession = {
  profile: {
    id: string;
    name: string;
    initials: string;
    title: string;
    email: string;
    accountStatus: string;
    availability: "available" | "away";
    timezone: string;
    locale: string | null;
    theme: string | null;
    clientId: string | null;
    primaryRole: RoleKey | null;
  };
  active: boolean;
  internal: boolean;
  permissions: Permission[];
  grants: { role: RoleKey; scope: string | null; expiresAt: string | null }[];
  aal: "aal1" | "aal2";
};

type Ready = {
  status: "ready";
  auth: Session;
  me: MySession | null;
  meError: unknown;
  retry: () => void;
  meta: PlatformMeta | null;
  compatible: boolean;
  can: (p: Permission) => boolean;
};
type State = { status: "loading" } | { status: "signed_out" } | Ready;

/** Read once at load, before the Supabase client consumes the URL: invite and recovery links need a password. */
const initialLinkType =
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.hash.slice(1)).get("type");

interface Ctx {
  state: State;
  signOut: () => Promise<void>;
  needsPassword: "invite" | "recovery" | null;
  endPasswordSetup: () => void;
  theme: "dark" | "light";
  setTheme: (t: "dark" | "light") => void;
  online: boolean;
}
const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Session | null | undefined>(undefined);
  const [needsPassword, setNeedsPassword] = useState<"invite" | "recovery" | null>(
    initialLinkType === "invite" || initialLinkType === "recovery" ? initialLinkType : null,
  );
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [online, setOnline] = useState(true);
  const qc = useQueryClient();

  useEffect(() => {
    const c = supabase();
    if (!c) return;
    void c.auth.getSession().then(({ data }) => setAuth(data.session));
    const { data } = c.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setNeedsPassword("recovery");
      setAuth(s);
      if (event === "SIGNED_OUT") qc.clear();
      else if (event !== "TOKEN_REFRESHED") void qc.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  useEffect(() => {
    const saved = localStorage.getItem("workos-theme");
    if (saved === "light" || saved === "dark") setThemeState(saved);
    setOnline(navigator.onLine);
    const on = () => setOnline(true),
      off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const me = useQuery({
    queryKey: ["fn", "session", "my_session"],
    queryFn: () => callFn<MySession | null>("my_session"),
    enabled: !!auth,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const meta = useQuery({
    queryKey: ["fn", "platformMeta", "platform_meta"],
    queryFn: () => callFn<PlatformMeta>("platform_meta"),
    enabled: auth !== undefined,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });

  // Presence ("last active") at most every 5 minutes; the backend also rate-limits it.
  useEffect(() => {
    if (!auth || !me.data?.active) return;
    const tick = () => void callFn("touch_presence").catch(() => undefined);
    tick();
    const id = window.setInterval(tick, 5 * 60_000);
    return () => window.clearInterval(id);
  }, [auth, me.data?.active]);

  const state: State = useMemo(() => {
    if (auth === undefined || (auth && me.isPending)) return { status: "loading" };
    if (!auth) return { status: "signed_out" };
    const perms = new Set(me.data?.active ? me.data.permissions : []);
    return {
      status: "ready",
      auth,
      me: me.data ?? null,
      meError: me.error,
      retry: () => void me.refetch(),
      meta: meta.data ?? null,
      compatible: meta.data ? isCompatible(CONTRACT_VERSION, meta.data) : true,
      can: (p: Permission) => perms.has(p),
    };
  }, [auth, me.isPending, me.data, me.error, me.refetch, meta.data]);

  const value: Ctx = {
    state,
    signOut: async () => {
      await supabase()?.auth.signOut();
      qc.clear();
    },
    needsPassword,
    endPasswordSetup: () => {
      setNeedsPassword(null);
      if (window.location.hash)
        history.replaceState(null, "", window.location.pathname + window.location.search);
    },
    theme,
    setTheme: (t) => {
      setThemeState(t);
      localStorage.setItem("workos-theme", t);
    },
    online,
  };
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const s = useContext(SessionCtx);
  if (!s) throw new Error("useSession must be used inside SessionProvider");
  return s;
}

/** For components inside the signed-in shell: the active profile and permission checks. */
export function useMe() {
  const { state } = useSession();
  if (state.status !== "ready" || !state.me)
    throw new Error("useMe outside an authenticated session");
  const me = state.me;
  return {
    ...state,
    me,
    userId: me.profile.id,
    role: me.profile.primaryRole,
    isClient: !me.internal,
    timeZone: me.profile.timezone || "Africa/Johannesburg",
  };
}

export const roleLabel = (r: RoleKey | null) => (r ? ROLE_LABELS[r] : "No role");
