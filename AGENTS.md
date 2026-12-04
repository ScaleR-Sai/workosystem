<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## WorkOSystem rules
- This app is separate from the Control Centre: never import its files. Shared code arrives only through `src/contracts/` (vendored from `workos-platform`, do not edit). Why: each app must be extractable into its own repository.
- Reads go through `listQuery()` / `useList()` (`src/lib/services/api.ts`, `src/lib/page.ts`) → Supabase public views. Writes go through `mutate()` / `ActionDialog` → checked database functions with an idempotency key. Why: the database authorises, validates and audits every change.
- WorkOSystem holds no secrets. Only `VITE_*` public values; never the service-role key. Why: everything in this app reaches the browser.
- Hiding a control is never authorization; the backend enforces every permission. Show a disabled control with the reason instead of a dead button.
- No fabricated data, no fake success. Empty, unconnected, forbidden and unavailable states say what they are (`EmptyState`, `Unavailable`, `PageError`).
- Calculations come from `src/contracts` rules or server views, never local re-implementations. Why: reports in both apps must agree.
- Never show an integration as connected unless the backend says it is.
- Portable build (vite.config.ts, NITRO_PRESET). No Lovable/Base44 runtime dependency.
- Status docs: `docs/ARCHITECTURE.md`, the readiness report in workos-platform (`docs/READINESS_REPORT.md`).
