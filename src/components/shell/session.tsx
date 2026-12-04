import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/lib/domain/types";
import { people, CURRENT_USER_ID } from "@/lib/services/fixtures";

/**
 * Frontend session interface. In development it uses a fictional user and lets you preview
 * other roles. Real authentication and permission enforcement belong to the backend;
 * hiding UI here is convenience only, never security.
 */
interface Session { userId: string; role: Role; setPreviewRole: (r: Role) => void; theme: "dark" | "light"; setTheme: (t: "dark" | "light") => void; online: boolean }
const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const me = people.find((p) => p.id === CURRENT_USER_ID)!;
  const [role, setRole] = useState<Role>(me.role);
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("workos-theme");
    if (saved === "light" || saved === "dark") setThemeState(saved);
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); }, [theme]);

  const setTheme = (t: "dark" | "light") => { setThemeState(t); localStorage.setItem("workos-theme", t); };
  return <Ctx.Provider value={{ userId: me.id, role, setPreviewRole: setRole, theme, setTheme, online }}>{children}</Ctx.Provider>;
}
export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession must be used inside SessionProvider");
  return s;
}
export const roleLabel: Record<Role, string> = { admin: "Admin", c_suite: "C-suite", finance_ops_director: "Finance & Ops Director", technical_lead: "Technical Lead", employee: "Employee", intern: "Intern", client: "Client" };
