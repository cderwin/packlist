# CLAUDE.md

Guidance for AI coding agents working in this repo. Read `README.md` for the
overview and `STYLE.md` before touching styles.

## What this is

A frontend-only Vue 3 + Vite + TypeScript SPA for managing packing lists:
template lists, a catalog of items that can be swapped between lists, and
trip-specific lists started from a template. There is no backend; it's hosted on
GitHub Pages under `/packlist/` (Vite's `base`), and merging to `main` deploys, so
don't merge without being asked. It's a PWA (`vite-plugin-pwa`): a service
worker precaches the build so it works offline, and a new version takes over on
the next load.

## Commands

```sh
just web-dev     # dev server
just test        # Vitest unit tests (src/**/*.test.ts)
just check       # vue-tsc typecheck + ESLint + Stylelint
just web-build   # production build
```

Verify with `just test` and `just check` (and `just web-build` for
build-affecting changes) before reporting done. CI runs all three.

## Conventions

- `<script setup lang="ts">` single-file components; strict TypeScript
  (`exactOptionalPropertyTypes`, `noUnused*`). Import from `src/` via `@/`.
- Group code by feature (`src/<feature>/` with its `components/`, types and
  composables) as it grows; `src/views/` holds route-level pages, `src/components/`
  shared ones.
- Build UI from the shared pieces in `src/components/` (`AppButton`, `AppDialog`, `AppSelect`,
  `confirm()`, the `field` utility; see STYLE.md) and Reka UI for anything
  interactive beyond them (menus, popovers).
- Style with Tailwind utilities in templates. Colors and fonts come only from
  the design tokens (`src/styles/tokens.css`, `--pl-*`, exposed as Tailwind
  colors like `bg-surface`); Tailwind's own palette is off and the lint
  guardrails enforce the rest. Icons are Lucide (`@lucide/vue`).
- **Data** lives in `src/library/`: one versioned JSON document (`Library`) in
  localStorage. `schema.ts` (valibot) is the source of truth for its types and
  validates anything read from storage or an imported file. Templates and trips
  reference inventory items by id; items still in use are archived, not deleted.
  Each template and trip has its own categories (like its bags), unrelated to the inventory's.
  Changes go through the plain functions in `categories.ts` / `items.ts` / `lists.ts` (which take
  the library as an argument, so they're unit-tested without Vue); components
  pass them `library` from `store.ts`.
- **Changing the stored format** means bumping `LIBRARY_VERSION` and adding a
  migration in `src/library/migrations/` with a test; never support two formats
  side by side.
- Keep changes small and focused; don't refactor or reformat code you weren't
  asked to touch.
