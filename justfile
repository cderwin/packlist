# Tasks for the webapp (Vue + Vite). `just` lists recipes.

default:
    @just --list --unsorted

# --- everything (what CI runs)

# Unit tests
test: web-test

# All static checks
check: web-typecheck web-lint

# --- webapp (vite)

[group('webapp')]
web-install:
    npm ci

# Dev server on http://localhost:5173, with hot reload
[group('webapp')]
web-dev:
    npm run dev

# Vitest, once (`just web-test --watch` to keep running; args pass through)
[group('webapp')]
web-test *args:
    npx vitest run {{ args }}

[group('webapp')]
web-typecheck:
    npm run typecheck

# Style guardrails: no hard-coded colors or fonts outside the design tokens (STYLE.md)
[group('webapp')]
web-lint:
    npm run lint
    npm run lint:style

# Production build into dist/
[group('webapp')]
web-build:
    npm run build

# Serve the production build locally
[group('webapp')]
web-preview: web-build
    npm run preview
