# WorkOSystem architecture

TanStack Start (React 19, file routes, SSR through Nitro), TanStack Query, Tailwind v4,
shadcn/Radix components, Supabase (auth, Postgres, storage, realtime).

| Concern | Where |
| --- | --- |
| Configuration | `src/lib/env.ts`: public `VITE_*` values only. No server secrets exist in this app |
| Auth and session | `src/components/shell/session.tsx`: Supabase auth, `my_session()` (profile, roles, permissions), `platform_meta()`, presence |
| Gate | `src/components/shell/gate.tsx`, checked in order: backend configured → signed in → set password (invite/recovery) → two-step check (aal2) → contract compatible → account active |
| Reads | `list()` / `listQuery()` in `src/lib/services/api.ts` read Supabase **public views** (camelCase, row-level security applies). Pages use `useList()` from `src/lib/page.ts` |
| Writes | `mutate(fn, payload, idempotencyKey)` calls **database functions** that check permission, validate, write, audit and record the idempotency key. Optimistic concurrency via `version` (error `conflict`) |
| Forms | `ActionDialog` (`src/components/workos/action-dialog.tsx`) and presets in `forms.tsx`. One idempotency key per open dialog, so a retry never duplicates a record |
| Permissions | `useMe().can(permission)` hides or disables controls and explains why. The database refuses regardless |
| Realtime | `useRealtimeInvalidation`: changes made in either app refresh the matching screens |
| Files | Private `documents` storage bucket, path `<user id>/<file>`; opened through 60-second signed URLs |
| Search | `search_records` RPC, runs as the user so row-level security decides what can be found |
| Errors and loading | `PageError` / `PagePending` (`src/components/shell/page-states.tsx`) as router defaults; `toServiceError` maps database errors to the contract's error codes |
| Shared contracts | `src/contracts/`, vendored from `workos-platform/contracts` (types, rules, permissions, errors, events, links, version). `integrity.test.ts` fails if edited here |

## Separation from the Control Centre

The Control Centre is a separate app with its own build and deployment. WorkOSystem links to it
only through `VITE_CONTROL_CENTRE_URL` (deep links from `controlCentreLinks()` in the contracts).
Permission, role, feature-flag and configuration changes made there are stored in the shared
database and take effect here on the next session refresh or realtime event.

## Client portal

Client accounts (role `client`, scoped to one client organisation) see only `/portal`. Row-level
security limits them to their own organisation; the `projects` view also redacts budget, spend
and risk notes for them. The portal is closed until the `portal.enabled` feature flag is on.
