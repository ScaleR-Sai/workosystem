# Relationship with the Control Centre

- Separate apps, one backend. Shared code only via `src/contracts/` (vendored, checked for drift by `npm run contracts:check` in `workos-platform`).
- Link: sidebar "Control Centre", shown to users with the `controlcentre.access` permission; active only when `VITE_CONTROL_CENTRE_URL` is set.
- Module pages end with an "Administered in Control Centre" panel that deep-links to the relevant section.
- Roles, permissions, feature flags, pipeline stages, configuration, invitations and account blocks are managed in the Control Centre and enforced by the database in both apps.
- The Control Centre must not gain mailbox content access just because it administers connections.
