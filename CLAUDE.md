# CLAUDE.md

Guidance for AI coding agents working in this repo. Read `README.md` for the
overview and `STYLE.md` before touching styles.

## What this is

A frontend-only Vue 3 + Vite + TypeScript SPA for managing packing lists:
template lists, a catalog of items that can be swapped between lists, and
trip-specific lists started from a template. There is no backend.

## Commands

```sh
just web-dev     # dev server
just check       # vue-tsc typecheck + ESLint + Stylelint (what CI runs)
just web-build   # production build
```

Verify with `just check` (and `just web-build` for build-affecting changes)
before reporting done.

## Conventions

- `<script setup lang="ts">` single-file components; strict TypeScript
  (`exactOptionalPropertyTypes`, `noUnused*`). Import from `src/` via `@/`.
- Group code by feature (`src/<feature>/` with its `components/`, types and
  composables) as it grows; `src/views/` holds route-level pages, `src/components/`
  shared ones.
- Colors and fonts come only from the design tokens (`src/styles/tokens.css`,
  `--pl-*`); the lint guardrails enforce it. Prefer stock Bootstrap classes.
- Keep changes small and focused; don't refactor or reformat code you weren't
  asked to touch.
