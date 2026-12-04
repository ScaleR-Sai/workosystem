# Relationship with WorkOSystem Control Centre

Both apps share `src/styles.css` tokens, fonts (Space Grotesk / Inter / JetBrains Mono), `src/components/workos/primitives.tsx` conventions, and `src/lib/domain/types.ts`. Consolidate into a shared package later.

- Link: sidebar "Control Centre", shown to admin, c_suite and technical_lead; active when `VITE_CONTROL_CENTRE_URL` is set.
- Each module page ends with an "Administered in Control Centre" panel listing its admin needs.
- Control Centre must not gain mailbox content access just because it administers connections.
- No admin interface needed: Today (personal view), Client portal preview (mirrors client permissions defined in Control Centre).
