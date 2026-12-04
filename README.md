# Scale-R WorkOSystem

The internal operating system for Scale-R: pipeline, clients, projects, tasks, finance,
meetings, documents, support, automations and the client portal.

It is a **separate application** from the Control Centre (the admin app). The two share only:

- the backend: one Supabase project built from `workos-platform/supabase/migrations`, and
- the platform contracts, vendored into `src/contracts/` (do not edit them here).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it is built and
the [readiness report](https://github.com/dirsai-org/workos-platform/blob/main/docs/READINESS_REPORT.md) in workos-platform for what is verified, incomplete or blocked.

## Running

```sh
cp .env.example .env        # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install                 # or: bun install
npm run dev                 # http://localhost:5173
npm test                    # unit tests
npm run build && node .output/server/index.mjs
```

Without the Supabase values the app shows a "Backend not configured" screen. It never shows
sample data.

Set `NITRO_PRESET` (e.g. `vercel`, `netlify`, `cloudflare-module`) to build for another host.

## Deploying to Vercel

Import this repository in Vercel. `vercel.json` sets the install and build commands; on Vercel
the build emits Vercel's output format automatically (`VERCEL=1` selects Nitro's `vercel` preset).
Leave the framework preset as "Other".

Environment variables (Production and Preview):

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable (anon) key |
| `VITE_CONTROL_CENTRE_URL` | The Control Centre's Vercel URL |

There are no secrets in this app. After the first deploy, add its URL to Supabase Auth
(Site URL, and `<url>/sign-in` as a redirect URL).
