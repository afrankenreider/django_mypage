# DESIGN.md

Visual design system for the portfolio frontend (`frontend/`). Read by the
impeccable design skill (`.github/skills/impeccable`) alongside PRODUCT.md.

## Theme

The whole site is one drawing sheet. Two hairline rails run the full height
of the page, every section boundary is a rule with a small registration
cross where it meets each rail, and figures carry a number and callouts. The references are Linear, Meridian, Scalar, and Gradient Labs
for the restraint, and the Anatomy agent skill (`wheresryan22/anatomy`) for
the imagery. Take the feel, never the brand.

- **Zinc** neutrals at near-zero chroma: near-white in light mode, near-black
  in dark. Both are first-class, and the site follows the OS until the
  header toggle pins one.
- **Signal orange** is the one accent: the hero marker, the current role in
  the current role in the career timeline, the lit display module in the
  hero figure, focus rings, and fitted lines in the demos.
- **Mint, Sky, Amber, Red** live only inside data visuals and figures.
- Structure comes from 1px rules and shared-border grids (`gap: 1px` over a
  hairline background), not shadows or floating cards. Radii are small:
  4px, 6px, 10px.
- No stock photography. The isometric figure, the demo glyphs, and the
  career timeline are the imagery.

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
| `--data-teal` | Mint | `#0f7a63` | `#5fd4b3` | Logic board, positive values |
| `--data-blue` | Sky | `#0c6ea8` | `#62c3f2` | Chassis, C.H. Robinson |
| `--accent` | Amber | `#8a5a00` | `#f0b95e` | Small markers in the demos |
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
  is Signal and C.H. Robinson is Sky. In the hero figure the display module
  is Signal, the logic board Mint, and the chassis Sky.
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
  figure numbers, periods, part counts, timeline years and lengths, spec
  table keys. Never for prose or headings.

Other rules:

- Sentence case everywhere, with no uppercase labels.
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
  shared-border grids, the hero sheet, and the demo header.
- Grids of cells share borders: a `gap: 1px` grid over a `--hairline`
  background with `--page-bg` cells (`.bento`).
- Home is the hero sheet, selected work (a ruled ledger, `.work-row`), the
  demo bento, the career timeline, and the contact block. About opens
  with experience, then recognition, tools, and education, with no prose
  background section; there is no
  separate skills page (`/skills` redirects to `/about`). Facts on both
  pages come from the resume, through `src/data/career.ts` and
  `src/data/profile.ts`. The public email is the only contact detail on
  the site.
- How it's built (`/how-its-built`, `HowItsBuilt.tsx`) opens with Fig. 6
  on a sticky drawing grid beside the layer ledger (`.build-sheet`), then
  the request trace, the token sheet and type specimens, the painter's
  order figure, the API list, the deploy pipeline, and a note on agents.
  Its facts live in `src/data/siteBuild.ts`; keep that file in step with
  `App.tsx`, `base_app/urls.py`, the Procfile, and CI.
- Inner pages open with `PageHeader`: title left, lede right on its
  baseline, then the first frame rule.

## Figures

Isometric figures live in `frontend/src/components/anatomy/`.

- `iso.ts` is the drawing kit: projection, box and cylinder solids, marks on
  faces, and `paintOrder`, which sorts parts back to front.
- `machineModel.ts` describes a generic machine as three assemblies of
  parts: a display module, a logic board, and a chassis. It is a decorative
  drawing, not a diagram of any real system, so its names and captions stay
  neutral and never point at work projects.
- `ExplodedFigure.tsx` renders any stack of assemblies (`Assembly` in
  `iso.ts`): a caption with the figure number and part count, the drawing,
  callouts, and one Assemble/Explode toggle (`.fig-toggle`). Hovering an
  assembly isolates it; a parent can drive the isolation through `active`
  and `onActiveChange`.
- `MachineFigure.tsx` uses it for the right half of the home hero
  (`.hero-sheet` / `.hero-canvas`).
- `stackModel.ts` is the exception to the neutral rule: it draws this site
  (browser, Django, Heroku), and its repeated parts are sized from
  `src/data/siteBuild.ts`, one per route, endpoint, forecast model, and
  worker. It is still a drawing of this site only, never of work systems.
- `PaintOrderFigure.tsx` steps through `paintOrder` for the hero's display
  module, with unpainted parts as dashed outlines.

Rules, after the Anatomy skill:

- Draw a real object whose parts are the idea. No boxes and arrows.
- Solids, not wireframes. Tone hierarchy: base parts `lo`, structure `mid`,
  the subject `hi`. Color appears only on lit parts, in the layer's color.
- Callouts are a leader inside each assembly (so it moves with the lift)
  and an HTML label positioned in the same coordinates. They show only
  when the figure is apart and the viewport is at least 40rem wide.
- Part counts come from the model, never typed in.
- Figure numbering is site-wide and comes from `src/data/figures.ts`, never
  typed in: Fig. 1 is the hero machine, the demos follow in `demos.ts`
  order (home bento, project plates, demo headers), and How it's built
  numbers its four figures after the last demo. Adding a demo renumbers
  those four on its own.

## Motion

Ease-out-expo and ease-out-quart (`--ease-out-expo`, `--ease-out-quart`).
Content pages use the CSS `.enter` class staggered with `enterIndex()`.
Framer Motion is reserved for the demos and loads with them through
`DemoLayout`.

- Home load: the name rises line by line (`.reveal-line`), the hero figure
  fades up (`.enter-visual`), and the machine comes apart with callouts
  following each assembly.
- Career timeline bars grow from their start date (`.grow-x`, a scale on a
  view timeline) as the section scrolls in, oldest role first, so they draw
  in the direction time runs.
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
- `CareerTimeline`: the career as a Gantt-style list, newest role first.
  Each row is the period, the title and company, and a track where a bar
  spans the role's dates on a shared year scale; the length sits beside
  the bar. Company color comes from `src/data/career.ts`, and the current
  role ends in a ring at a dashed "now" rule. `detailed` adds each role's
  summary (About). Below 64rem the track drops under the role text. The
  track is `aria-hidden`; the text carries every fact.
- `.bento` and `.demo-tile`: the home demo grid, cells with alternating
  widths, each a glyph on a `.dot-grid` with its figure number. An odd last
  cell spans the full row.
- Project plates (`Projects.tsx`): a `.project-visual` with `.crop-marks`
  and the sheet grid beside a `.spec` table (Runs, Stack, Try), alternating
  sides. The data comes from `src/data/demos.ts`.
- `.spec`: a ruled definition list, mono keys and sans values. Used on
  project plates, demo headers, and the Tools list on About.
- `DemoHeader`: back link, title, lede, a `.spec` with category and runtime,
  optional actions, and the demo's plate (hidden on phones).
- `DemoTabs` / `.demo-tabs`: a segmented control for demo sections.
- DAG scheduler demo (`DagSchedulerDemo.tsx`): the engine is pure
  TypeScript in `src/utils/dagScheduler.ts`, the pipeline and scenarios in
  `src/data/financePipeline.ts`, and the graph and timeline in
  `components/dag/`. Task states map to colors in one place
  (`components/dag/states.ts`): running is Signal, success Mint, queued
  Sky, up for retry Amber, failed and upstream failed Red, and waiting and
  skipped are hollow in the control border color. Every state is also
  named in text on the node, so color is never the only cue.
- Gradient boosting demo (`GradientBoostingDemo.tsx`): the algorithm is in
  `src/utils/gradientBoosting.ts` and matches scikit-learn's
  GradientBoostingRegressor with squared error to floating-point rounding;
  datasets are in `src/data/boostingDatasets.ts` and the charts in
  `components/boosting/`. The charts draw at their real pixel width
  (`useElementWidth`), so tick labels stay legible on phones.
- Monte Carlo demo (`MonteCarloDemo.tsx`): the engine exists twice, in
  Rust (`frontend/rust/montecarlo`, compiled to WebAssembly with no
  wasm-bindgen) and in TypeScript (`src/utils/monteCarlo.ts`), with the
  same generator and operation order so a seed gives the same paths. Both
  run in `src/workers/monteCarloWorker.ts`. Charts are in
  `components/montecarlo/`: percentile bands are Signal at two opacities
  with a Signal median, the worst 5% of endings are Signal, and the race
  shows Rust in Signal and TypeScript in Sky. Runs over 40M random draws
  wait for the Run button; runs over 400M are refused.
- BPE tokenizer demo (`TokenizerDemo.tsx`): the trainer and encoder are
  Rust only (`frontend/rust/tokenizer`), loaded through
  `src/utils/tokenizer.ts` and run in `src/workers/tokenizerWorker.ts`.
  Token chips (`.tk-chip`) separate the three kinds by fill and border,
  not color alone: learned tokens carry a light Sky tint, single bytes are
  neutral, and pieces of a multi-byte character have a dashed border and
  show as hex. Adjacent chips alternate two tints so boundaries read. In
  chip text a space is shown as a middle dot and a line break as a return
  arrow. The default training text is the 2009 to 2021 State of the Union
  addresses (`src/assets/corpus/`, public domain; see the README there),
  fetched only when chosen.
- Chart series colors: Sky for data (points, residuals, training error),
  Signal for the model (the fit, the newest tree, the best stopping point),
  and ink for a second neutral series (test error). Mint is not used as a
  chart series: it fails the chroma floor in light mode and reads as gray.
  Lines with two or more series carry a legend and labels at the line ends.
- Page copy that counts demos uses `countWord` and `browserDemoCount` from
  `demos.ts`, so it follows the list.
- Footer: wordmark and role beside a row of page links, then a closing rule
  with the copyright, email, and social links.
- Icons: Material Icons (`@mui/icons-material`) only.

## UX writing

- First person, plain, specific (see PRODUCT.md Voice).
- Buttons name the action and object: "Open the demo", "View projects",
  never "Submit" or "Learn more".
- Be accurate about the stack: the regression, k-means, and neural network
  demos compute in the browser; only the finance dashboard calls Django.
- Sentence case; no exclamation marks; no "X, not Y" slogans.
- Demo copy says what the demo does and what it runs on. It never claims
  the demo is used to teach or explain something to a team or the business.
- No generic filler: no lists of industries a method is "used in", no
  conversational headings ("Want to talk shop?"), no lines that only set a
  mood. If a sentence carries no fact, cut it.
