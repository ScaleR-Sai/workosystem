# WorkOSystem frontend architecture

- **Stack:** TanStack Start (React 19, file routes), Tailwind v4 tokens in `src/styles.css`, shadcn/Radix primitives.
- **Shell:** `src/components/shell/` — sidebar, top bar, global search (Ctrl/⌘K), notification popover, theme, role preview, offline banner.
- **Domain models:** `src/lib/domain/types.ts` (shared contract with the Control Centre). Money is integer minor units.
- **Service boundary:** `src/lib/services/api.ts`. UI reads only via `listQuery(resource)` (TanStack Query). `devAdapter` serves `fixtures.ts` (DEVELOPMENT DATA). Swap with `setAdapter(backendAdapter)`.
- **Writes:** every write calls `backendAction()` which tells the user nothing was saved. Replace with real mutations + `invalidateQueries`.
- **Rules:** `src/lib/rules.ts` mirrors backend calculation contracts (tested in `src/test/rules.test.ts`).
- **Session/permissions:** `session.tsx` is a UI convenience; the backend must enforce every permission.
- **Dev clock:** fixtures use `DEV_NOW` so SSR and browser agree; real adapter uses server time.
