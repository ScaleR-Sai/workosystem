# API contracts

The API is the Supabase database built from `workos-platform/supabase/migrations`. Types live
in `src/contracts/domain.ts`; error codes in `src/contracts/errors.ts`.

## Reads: public views

Every resource in `Resources` (`src/lib/services/api.ts`) maps to a `public.*` view with
`security_invoker`, so row-level security decides which rows each user sees. Columns are
camelCase and match the contract types. Money is `{ amountMinor, currency }`; fields a user
may not see (e.g. client lifetime value without `finance.read`, project budget for client
accounts) come back as `null`.

## Writes: database functions

`public.<fn>(p jsonb, idempotency_key text)`. Each function:

1. replays the stored result if the key was already used by the same user,
2. checks the permission and that the system is writable (maintenance mode),
3. validates the payload and, if `version` is sent, that the record has not changed,
4. writes, records an audit event and activity, and stores the result under the key.

Errors use SQLSTATE codes that `toServiceError` maps to: `unauthenticated`, `forbidden`,
`not_found`, `conflict`, `validation`, `offline`, `backend_unavailable`.

## Calculations

The server is authoritative; the same rules are in `src/contracts/rules.ts` and the platform
tests check the views and rules agree.

- Invoice outstanding = total − paid, never below 0; draft/void/refunded are not receivable.
- Weighted pipeline = Σ value × (deal probability ?? stage probability); won/lost are excluded.
- A journal entry posts only if Σ debits = Σ credits > 0, into an open period.
- Task buckets (mutually exclusive, in order): done, blocked, awaiting_external, overdue,
  due_today, upcoming, no_date.
