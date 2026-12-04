/**
 * Public (browser-safe) configuration. Only VITE_* values reach the browser. The Supabase anon key
 * is designed to be public: every read and write is checked by row-level security and the
 * database functions. WorkOSystem has no server-side secrets at all.
 */
export const env = {
  supabaseUrl: (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "",
  supabaseAnonKey: (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined) ?? "",
  controlCentreUrl: (import.meta.env["VITE_CONTROL_CENTRE_URL"] as string | undefined) ?? "",
  appVersion: (import.meta.env["VITE_APP_VERSION"] as string | undefined) ?? "dev",
};

export const isBackendConfigured = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);

export function missingEnv(): string[] {
  const out: string[] = [];
  if (!env.supabaseUrl) out.push("VITE_SUPABASE_URL");
  if (!env.supabaseAnonKey) out.push("VITE_SUPABASE_ANON_KEY");
  return out;
}
