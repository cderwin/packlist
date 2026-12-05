# Packlist style

The webapp's look comes from one set of design tokens. This is the reference for
using them; `src/styles/tokens.css` holds the values.

## Tokens (`src/styles/tokens.css`)

Every color is a CSS custom property, `--pl-*`, written in OKLCH (so tokens at the
same lightness look equally heavy), with values for both themes:
`[data-bs-theme="dark"]` (the default) and `[data-bs-theme="light"]`.

| Group | Tokens | Use |
| --- | --- | --- |
| Surfaces | `--pl-bg`, `--pl-surface`, `--pl-raised`, `--pl-line` | Page, panels/cards/popovers, inputs/chips/hovered rows, borders |
| Text | `--pl-ink`, `--pl-muted`, `--pl-link`, `--pl-on-accent` | Primary text, secondary text, links, text on accent fills |
| Accent | `--pl-accent` | Primary buttons, active states, focus |
| Status | `--pl-{good,warning,danger}` and `-bg` / `-fg` | Dots, icons and lines; tinted chip fill and its text |

Bootstrap is themed from these in `src/styles/bootstrap-theme.scss`: its runtime
`--bs-*` variables, buttons, forms, modals, dropdowns, tables, list groups and the
contextual classes (`text-bg-success` → good, `warning` → warning, `danger` →
danger, `info` → accent). Use stock Bootstrap components and classes; style a
component yourself only when Bootstrap has nothing for it.

Need a new color? Add a token to `tokens.css`, for both themes, and list it here
first.

## Theme (`src/theme/`)

`useTheme()`: the theme (`dark` | `light`), `setTheme`, `toggle`. It starts from
`localStorage.packlistTheme`, else the OS preference, else dark.

## Icons

[Lucide](https://lucide.dev) via `@lucide/vue`. The favicon (`public/favicon.svg`)
is a placeholder; it can't read CSS variables, so it holds approximate token
colors as hex.

## Typography

One family, Geist (`var(--pl-font)`, self-hosted from `@fontsource/geist`, weights
400–700). No monospace anywhere; numbers that line up use `.tnum`
(`font-variant-numeric: tabular-nums`). Body and controls are 14px; overlines
(`.overline`) are 11px / 500, uppercase.

## Guardrails

`just web-lint` (and CI) runs ESLint (no color literals in `.ts`/`.vue` outside
`src/theme/` and `src/styles/`) and Stylelint (no hex, named colors or color
functions, and no `font-family` but `var(--pl-font)`, outside `tokens.css`).
