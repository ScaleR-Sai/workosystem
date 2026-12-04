# API contracts for the backend (to implement via Claude Code)

All endpoints are authenticated, permission-checked server-side, and return the types in `src/lib/domain/types.ts`.
Errors map to `ServiceError.code`: unauthenticated, forbidden, not_found, conflict, offline, backend_unavailable, validation.

| Resource | Reads | Writes (idempotency key required) |
|---|---|---|
| people | list, get | invite, update status, offboard (triggers reassignment) |
| pipelineStages | list (config) | admin: reorder, rename, set probability |
| leads / deals | list w/ filters, get, transitions history | create, move stage, convert lead→client (atomic), merge duplicates |
| clients | list, get (contacts, timeline) | create, update, archive/restore, merge, transfer owner |
| projects / tasks | list, get | create (from template), update, bulk reassign, complete; optimistic concurrency via `version` |
| invoices / expenses / journal / ledgerAccounts | list, statements (server-computed) | issue invoice, record (partial) payment, refund, approve expense; postings atomic & balanced |
| objectives, packages, subscriptions, proposals, campaigns, content | list, get | CRUD + approvals; proposal→project conversion |
| meetings, threads | list, get | schedule, send message, attach file |
| documents | list, search, versions | upload (resumable), approve, archive, share |
| systems, incidents, deployments, qaSessions | list | declare/resolve incident, record deployment |
| tickets, feedback | list | create, assign, escalate, resolve |
| workflows, workflowRuns | list, run history | enable/disable, version, approve run, retry (same idempotency key) |
| integrations | list w/ real status | connect (OAuth, scoped), revoke |
| notifications | list (unresolved only) | mark read, archive, snooze, preferences |
| identities | list | add + verify, set primary, remove, grant/revoke mailbox access (separate scope) |
| search | `GET /search?q` permission-filtered | — |

## Calculations (server is authoritative)
- Invoice outstanding = total − paid, ≥ 0; draft/void/refunded not receivable.
- Paid and pending reported separately.
- Weighted pipeline = Σ value × (deal probability ?? stage probability); won/lost excluded from open.
- Journal entry postable only if Σdebits = Σcredits > 0.
- Task buckets: done, blocked, awaiting_external, overdue, due_today, upcoming, no_date (mutually exclusive, in that order).
