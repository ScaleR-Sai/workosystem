# Scale-R WorkOSystem

The internal operating system for Scale-R: pipeline, clients, projects, tasks, finance,
meetings, documents, support, automations and the client portal.

It is a **separate application** from the Control Centre (the admin app). The two share only:

- the backend: one Supabase project built from `workos-platform/supabase/migrations`, and
- the platform contracts, vendored into `src/contracts/` (do not edit them here).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it is built and
`../READINESS_REPORT.md` for what is verified, incomplete or blocked.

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
