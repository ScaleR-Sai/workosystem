# Design system
- Colours: oklch tokens in `src/contracts/tokens.css`, vendored from `workos-platform/contracts/tokens.css` so both apps use identical tokens (checked for drift). Brand blue from the Scale-R logo (`--brand`). Dark is default; light fully supported.
- Status tones: neutral, brand, success, warning, danger, info via `<Pill tone>`.
- Building blocks (`src/components/workos/primitives.tsx`): PageHeader, Panel, Metric, Pill, EmptyState, BackendNotice, ControlCentreNote, Avatar, Bar; DataTable; ActionDialog.
- Numbers use `tabular` (JetBrains Mono, tabular figures). Headings use Space Grotesk. Fonts are self-hosted (@fontsource), no Google Fonts request.
- Logo mark: `src/assets/scale-r-mark.png`; favicon `public/favicon.png`. A full wordmark logo has not been supplied.
