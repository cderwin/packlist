# packlist

A webapp for managing packing lists: template lists, a catalog of items to swap
between lists, and trip-specific lists started from a template. (Name not final.)

Frontend only: a Vue 3 + Vite + TypeScript SPA with vue-router, styled with
Tailwind themed from design tokens (see [STYLE.md](STYLE.md)) and Lucide icons.
Hosted on GitHub Pages at https://cderwin.github.io/packlist/: merging to `main`
deploys (`.github/workflows/deploy.yml`).

It's an installable PWA that works offline: open it once, then use "Add to Home
Screen" (iOS Safari) or "Install app" (Chrome). All data lives in the browser
(export it from Settings to back it up or move it between devices).

## Development

Needs Node 26 and [just](https://github.com/casey/just).

```sh
just web-install   # npm ci
just web-dev       # dev server on http://localhost:5173/packlist/
just test          # unit tests (Vitest)
just check         # typecheck + ESLint/Stylelint guardrails
just web-build     # production build into dist/
```

## Layout

| Path | Role |
| --- | --- |
| `src/main.ts` | App entry: fonts, tokens, Tailwind, router, theme init |
| `src/router/` | Routes |
| `src/views/` | Route-level pages |
| `src/library/` | The data: `schema.ts` (types and validation), operations (`categories.ts`, `items.ts`, `lists.ts`), `weights.ts`, `storage.ts` and `migrations/` (JSON in browser storage and exported files), `store.ts` (the app's reactive copy, saved on every change) |
| `src/import/` | The Markdown list import's preview (the parsing and import live in `src/library/markdown.ts`) |
| `src/inventory/` | The inventory page's dialogs (items, categories) and rows |
| `src/lists/` | The list editor shared by templates and trips (`ListEditor`: entries, categories, bags, item picker, swap) and the weight panel; the group-by preference |
| `src/templates/` | The template pages' dialogs |
| `src/trips/` | Packing a trip (`PackList`), its details dialog and progress bar |
| `src/settings/` | Per-device preferences (weight unit) and data export/import |
| `src/components/` | Shared components: the app's navigation (`AppNav`, `sections.ts`), `AppButton`, `AppDialog` and `confirm()`, `PageHeader`, `EmptyState`, `SegmentedControl`, `QuantityStepper`, `ActionMenu` |
| `src/styles/` | `tokens.css` (every color and the typeface) and `tailwind.css` (Tailwind themed from them) |
| `src/theme/` | `useTheme()`: dark/light theme, persisted in localStorage |
| `src/assets/main.css` | Global layout rules |
| `.github/workflows/` | `ci.yml` (checks and build, on PRs), `deploy.yml` (CI, then GitHub Pages, on pushes to `main`) |
| `public/` | Static files served as-is (favicon) |
