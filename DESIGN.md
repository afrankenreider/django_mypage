# DESIGN.md

Visual design system for the portfolio frontend (`frontend/`). Read by the
impeccable design skill (`.github/skills/impeccable`) alongside PRODUCT.md.

## Theme

The whole site is one drawing sheet. Two hairline rails run the full height
of the page, every section boundary is a rule with a small registration
cross where it meets each rail, and figures carry a number, callouts, and a
title block. The references are Linear, Meridian, Scalar, and Gradient Labs
for the restraint, and the Anatomy agent skill (`wheresryan22/anatomy`) for
the imagery. Take the feel, never the brand.

- **Zinc** neutrals at near-zero chroma: near-white in light mode, near-black
  in dark. Both are first-class, and the site follows the OS until the
  header toggle pins one.
- **Signal orange** is the one accent: the hero marker, the current role in
  the career trace, the AI chat layer, focus rings, and fitted lines in the
  demos.
- **Mint, Sky, Amber, Red** live only inside data visuals and figures.
- Structure comes from 1px rules and shared-border grids (`gap: 1px` over a
  hairline background), not shadows or floating cards. Radii are small:
  4px, 6px, 10px.
- No stock photography. The isometric figure, the demo glyphs, and the
  career trace are the imagery.

## Color

Tokens live in `frontend/src/index.css`. Each one keeps its raw light and
dark value (`--x-light`, `--x-dark`) and resolves through `light-dark()`,
with a selector fallback for browsers without it. The block is generated
from one table, so values change in pairs.

| Token | Name | Light | Dark | Role |
|---|---|---|---|---|
| `--page-bg` | Zinc 100 / Zinc 975 | `#f4f4f5` | `#08080a` | Page background |
| `--surface-strong` | | `#ffffff` | `#111114` | Selected cells, menus, cards |
| `--well` | | `#ebebed` | `#0c0c0e` | Figure plates, demo panels |
| `--text-primary` | Ink | `#09090b` | `#f4f4f5` | Headings, primary button fill |
| `--text-body` | | `#303037` | `#c6c6cd` | Running copy |
| `--text-secondary` | | `#5c5c66` | `#8f8f99` | Muted copy, annotations |
| `--hairline` | | `rgba(9,9,11,0.1)` | `rgba(255,255,255,0.08)` | Rails, rules, shared borders |
| `--line` | | `#dfdfe3` | `#1e1e23` | Solid card borders |
| `--control-border` | | `#80808b` | `#686872` | Control edges, registration crosses (3:1) |
| `--signal` | Signal | `#c2410c` | `#ff7a3d` | The accent |
| `--signal-ink` | | `#ffffff` | `#08080a` | Text on an accent fill |
| `--signal-hover` | | `#9a3412` | `#ff9a66` | Accent fill hover |
| `--data-teal` | Mint | `#0f7a63` | `#5fd4b3` | Application layer, positive values |
| `--data-blue` | Sky | `#0c6ea8` | `#62c3f2` | Infrastructure, C.H. Robinson |
| `--accent` | Amber | `#8a5a00` | `#f0b95e` | Small markers, the Data skill group |
| `--negative` | Red | `#c2253a` | `#ff8a93` | Negative values and errors |
| `--band-bg` | Panel | `#0c0c0e` | same | Always-dark panel (`.ink-band`) |
| `--fig-*` | | | | Face tones for the isometric figure |

Every text color above meets WCAG AA (4.5:1) on both the page and the
strong surface in its scheme. The lowest pair is the light signal on the
page, at 4.7:1.

Tailwind aliases every semantic token through `color-mix()`, so opacity
modifiers work: `text-ink`, `text-body`, `text-muted`, `bg-page`, `bg-well`,
`border-line`, `bg-hover`, `bg-signal`, `text-signal-ink`, `text-fairway`,
`text-river`, `text-aspen`, `text-negative`, and so on. Never write raw hex
or Tailwind palette colors in components. Recharts takes `var(--signal)`
directly, so charts follow the scheme with no JavaScript.

Rules:

- The accent marks things: a dot, a rule, a step, a lit part. It never fills
  a large area, and body text never uses it. The primary button is ink.
- Data colors encode meaning and map the same way everywhere: Caterpillar
  and the AI chat layer are Signal, C.H. Robinson and infrastructure are
  Sky, the application is Mint.
- Hairlines are decoration. Anything that marks a control's edge uses
  `--control-border`.
- The names `--data-teal`, `--data-blue`, `--accent`, `--cedar`,
  `--sand-line` and the aliases `fairway`, `river`, `aspen`, `spruce`,
  `cedar`, `sand` predate this palette. They stay so the demo pages need no
  renaming.

### Color scheme

The site follows the OS color scheme by default. The header toggle is a
two-state override stored in `localStorage` under `color-scheme` and
reflected in `<meta name="color-scheme">`; CSS maps that meta onto the
`color-scheme` property. Tailwind's `dark:` variant follows the same signal,
so there is no `.dark` class. In JavaScript, read the scheme from
`useTheme()`.

## Typography

Three self-hosted variable families, imported in `main.tsx`:

- **Funnel Display** (`--font-display`, Tailwind `font-display`) for
  headings. `.display-heading` sets weight and tracking (never tighter than
  -0.04em); size comes from `.display-hero`, `.display-page`, or
  `.display-section`, all `clamp()` scales capped at 6rem.
- **Funnel Sans** (`--font-sans`) for body and UI. Same design family as
  the display face, so the pair reads as one voice at two sizes.
- **Geist Mono** (`--font-mono`) for annotations only, through `.annot`:
  figure numbers, periods, part counts, title block values, spec table keys.
  Never for prose or headings.

Other rules:

- Sentence case everywhere. The only uppercase is the key row of the title
  block, which is a drawing convention.
- `.body-copy` for running text, `.apple-copy` for muted supporting text.
  Measure 55-65ch.
- Headings use `text-wrap: balance`; paragraphs use `text-wrap: pretty`.
- No kicker above every section. The home hero has one mono role line; that
  is the only eyebrow on the site.

## Layout: the frame

- `--frame` (76rem) is the drawing width and `--gutter` the space outside
  it. `.site-frame` (on the layout root) draws the two rails with a
  `::before` at the frame edges.
- `.apple-section` is the content column: exactly the frame width, padded by
  `--pad` inside it.
- `.frame-section` starts a section: a full-width rule with a cross at each
  rail. Every page is a stack of these; do not add other dividers between
  sections.
- `.frame-bleed` pulls a block out to the rails (negative `--pad`), for
  shared-border grids, the anatomy sheet, and the demo header.
- Grids of cells share borders: a `gap: 1px` grid over a `--hairline`
  background with `--page-bg` cells (`.bento`, `.role-grid`, the skills
  matrix, the title block).
- Inner pages open with `PageHeader`: title left, lede right on its
  baseline, then the first frame rule.

## Figures

Isometric figures live in `frontend/src/components/anatomy/`.

- `iso.ts` is the drawing kit: projection, box and cylinder solids, marks on
  faces, and `paintOrder`, which sorts parts back to front.
- `platformModel.ts` describes the platform as three assemblies of parts:
  the AI chat module, the application board, and the infrastructure chassis.
- `PlatformFigure.tsx` is the whole anatomy sheet: the drawing on a sheet
  grid, callouts, the layer index (lettered A, B, C) with the take-apart
  control, and the title block (`.title-block`) along the bottom.

Rules, after the Anatomy skill:

- Draw a real object whose parts are the idea. No boxes and arrows.
- Solids, not wireframes. Tone hierarchy: base parts `lo`, structure `mid`,
  the subject `hi`. Color appears only on lit parts, in the layer's color.
- Callouts are a leader inside each assembly (so it moves with the lift)
  and an HTML label positioned in the same coordinates. They show only
  when the figure is apart and the viewport is at least 40rem wide.
- Numbers in the index and title block come from the model, never typed in.
  The title block records only facts: no invented revision or dates.
- Figure numbering is site-wide: Fig. 1 is the platform; Fig. 2 to 5 are
  the demos, in `demos.ts` order, on the home bento, project plates, and
  demo headers.

## Motion

Ease-out-expo and ease-out-quart (`--ease-out-expo`, `--ease-out-quart`).
Content pages use the CSS `.enter` class staggered with `enterIndex()`.
Framer Motion is reserved for the demos and loads with them through
`DemoLayout`.

- Home load: the name rises line by line (`.reveal-line`), the anatomy sheet
  fades up (`.enter-visual`), and the machine comes apart with callouts
  following each assembly.
- The career trace wipes in left to right (`.trace-wipe`, a clip-path), so
  it draws in the direction time runs.
- Hover: 150-250ms, color, background, and small translates only. The
  contact address draws its underline from the left.
- No bounce or elastic easing.
- Every animation is declared under `prefers-reduced-motion: no-preference`
  or has a reduced alternative next to it. Content is visible by default;
  animations only enhance it.

## Components

- Site header (`Navbar.tsx`): translucent bar, one `<nav>` list that is a
  native popover while collapsed and a row once it fits. The current page
  gets a filled pill.
- `.quiet-link` (ink-filled primary), `.ghost-link` (outlined secondary),
  `.text-link` (underlined inline), `.arrow-link` (arrow that nudges on
  hover), `.social-link` and `.icon-button` (44px icon controls with a
  `.visually-hidden` label).
- `PageHeader`: title and lede for inner pages.
- `CareerTrace`: the career as a stepped chart. Time runs left to right,
  each step up is a change in scope (`level` in `src/data/career.ts`),
  color marks the company. Under it, a `.role-grid` of buttons carries the
  same facts for keyboard and screen reader users; `showDetail` adds the
  selected role's summary in a live region.
- `.bento` and `.demo-tile`: the home demo grid, four cells with alternating
  widths, each a glyph on a `.dot-grid` with its figure number.
- Project plates (`Projects.tsx`): a `.project-visual` with `.crop-marks`
  and the sheet grid beside a `.spec` table (Runs, Stack, Try), alternating
  sides. The data comes from `src/data/demos.ts`.
- `.spec`: a ruled definition list, mono keys and sans values. Used on
  project plates, demo headers, and the footer colophon.
- `.skill-cell`: one tool in the skills matrix; takes its category color on
  hover via `--chip-color`.
- `DemoHeader`: back link, title, lede, a `.spec` with category and runtime,
  optional actions, and the demo's plate (hidden on phones).
- `DemoTabs` / `.demo-tabs`: a segmented control for demo sections.
- Footer: wordmark, role, and social links; a pages column; a colophon
  `.spec`; then a closing rule with the copyright and email.
- Icons: Material Icons (`@mui/icons-material`) only.

## UX writing

- First person, plain, specific (see PRODUCT.md Voice).
- Buttons name the action and object: "Open the demo", "View projects",
  never "Submit" or "Learn more".
- Be accurate about the stack: the regression, k-means, and neural network
  demos compute in the browser; only the finance dashboard calls Django.
- Sentence case; no exclamation marks; no "X, not Y" slogans.
