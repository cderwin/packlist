# Packlist style

The webapp's look comes from one set of design tokens. This is the reference for
using them; `src/styles/tokens.css` holds the values.

## Tokens (`src/styles/tokens.css`)

Every color is a CSS custom property, `--pl-*`, written in OKLCH (so tokens at the
same lightness look equally heavy), with values for both themes:
`[data-theme="dark"]` (the default) and `[data-theme="light"]`.

| Group | Tokens | Use |
| --- | --- | --- |
| Surfaces | `--pl-bg`, `--pl-surface`, `--pl-raised`, `--pl-line` | Page, panels/cards/popovers, inputs/chips/hovered rows, borders |
| Text | `--pl-ink`, `--pl-muted`, `--pl-link`, `--pl-on-accent` | Primary text, secondary text, links, text on accent fills |
| Accent | `--pl-accent` | Primary buttons, active states, focus |
| Status | `--pl-{good,warning,danger}` and `-bg` / `-fg` | Dots, icons and lines; tinted chip fill and its text |

Components use them through Tailwind (v4), themed in `src/styles/tailwind.css`:
each token is a Tailwind color, so classes read `bg-surface`, `text-muted`,
`border-line`, `bg-accent text-on-accent`, `bg-danger-bg text-danger-fg`, and
opacity modifiers work (`bg-surface/95`). The surface color is `page` (`bg-page`).
Tailwind's own palette is turned off (`--color-*: initial`), so `bg-red-500`
and friends don't exist. Tokens switch with the theme, so components need no
`dark:` variants. Borders default to `--pl-line`.

Building blocks:

- `AppButton` (`primary` / `secondary` / `ghost` / `danger`, an optional Lucide
  `icon`; icon-only buttons need `label`; `to` makes it a router link).
- `AppDialog` (Reka UI): a bottom sheet on phones, centered above; actions in its
  `footer` slot. Ask before destructive steps with `confirm()` from
  `src/components/confirm.ts`, never `window.confirm`.
- The `field` utility styles inputs and textareas; checkboxes and radios take the
  accent color on their own.
- `AppSelect` (`components/select/`, Reka UI's combobox) for every dropdown, never a
  native `<select>` or `<datalist>`. Typing searches straight away. Each use says
  how loosely text matches and what's offered first (`config`: `match`, `recent`,
  `limit`; options can carry a `group`, `hint`, `keywords` and `weight`), and can
  offer to create what's typed (`createLabel`). `mode="text"` makes a text field
  with suggestions instead. `size="sm"` is the compact one for list rows;
  `size="chip"` is a tag-like picker inside a row (its empty value drawn dashed, as
  unset).
- `slide()` (`components/slide.ts`): make a change that moves rows (by
  `data-drag-id`) and animate them to their new places instead of jumping. It
  respects reduced motion.
- `EditableName`: a name edited where it stands: a double click makes it a text field that looks like the text
  around it. A double click elsewhere on its row or heading opens the details (`openDetails()` in
  `components/details.ts`).
- `ActionMenu` (Reka UI): a ⋮ menu of actions, the destructive ones last.
- `v-sortable` (`components/sortable.ts`, SortableJS) and `DragHandle`: rows dragged
  by a grip, within a list or between lists sharing a group; with
  `handle: 'section'` (and `<DragHandle drags="section">`), whole sections of a page,
  like category groups. Draggables carry `data-drag-id`; the directive reports drops (`onDrop`) and leaves the page to be
  redrawn from the library. Give anything draggable another way to move it too
  (a bag or category field), since dragging needs a pointer.
- `SegmentedControl`, `QuantityStepper`, `PageHeader`, `EmptyState`.

Need a new color? Add a token to `tokens.css`, for both themes, and list it here
first.

## Theme (`src/theme/`)

`useTheme()`: the theme (`dark` | `light`, as `data-theme` on `<html>`), `setTheme`,
`toggle`. It starts from
`localStorage.packlistTheme`, else the OS preference, else dark.

## Icons

[Lucide](https://lucide.dev) via `@lucide/vue`. The favicon (`public/favicon.svg`)
is a placeholder; it can't read CSS variables, so it holds approximate token
colors as hex. It's also the source of the app icons: the build renders the
PNGs (192, 512, maskable, Apple touch) and `favicon.ico` from it
(`vite-plugin-pwa`'s `pwaAssets` in `vite.config.ts`, padded in the tile's
color). Keep it valid XML: no `--` inside comments.

## Typography

One family, Geist (`var(--pl-font)`, self-hosted from `@fontsource/geist`, weights
400–700; Tailwind's `font-sans` and `font-mono` are both it). No monospace
anywhere; numbers that line up use `tabular-nums`.

| Role | Classes |
| --- | --- |
| Wordmark | `text-[19px] font-semibold tracking-tight` |
| Page title | `text-2xl font-semibold tracking-tight` |
| Body and controls | `text-sm` (the body default) |
| Chips, segmented controls | `text-xs font-medium` |
| Eyebrow label above a group | `eyebrow` (11px / 500, uppercase, `text-muted`) |

## Guardrails

`just web-lint` (and CI) runs ESLint (no color literals in `.ts`/`.vue` outside
`src/theme/` and `src/styles/`) and Stylelint (no hex, named colors or color
functions, and no `font-family` but `var(--pl-font)`, outside `tokens.css`).
With Tailwind's palette off, color utilities can only name tokens; don't reach
around that with arbitrary values (`bg-[#…]`).
