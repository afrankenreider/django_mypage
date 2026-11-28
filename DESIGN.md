# DESIGN.md

Visual design system for the portfolio frontend (`frontend/`). Read by the
impeccable design skill (`.github/skills/impeccable`) alongside PRODUCT.md.

## Theme

An engineering drawing sheet for software: graphite surfaces, fine rules,
one iris accent, and a wide grotesque. The references are Linear, Meridian,
Scalar, and Gradient Labs for the restraint, and the Anatomy agent skill
(`wheresryan22/anatomy`) for the imagery. Take the feel, never the brand.

- **Graphite** page in dark mode; **cool paper** in light mode. Both are
  first-class, and the site follows the OS until the header toggle pins one.
- **Iris** is the one accent: short labels, the active tab rule, focus
  rings, fitted lines in charts, and the lit parts of the AI chat layer.
- **Mint, Sky, Amber, Red** live only inside data visuals and figures.
- Structure comes from 1px rules and shared-border grids, not shadows.
  Radii are small: 4px, 6px, 10px.
- No stock photography. The isometric figures and the data visuals are the
  imagery.

The signature is the isometric figure: a system drawn as a real machine made
of many small solids, which comes apart to show its layers. The home page
has one (Fig. 1, the platform). Everything around it stays quiet.

## Color

Tokens live in `frontend/src/index.css` as CSS custom properties. Each token
keeps its raw light and dark values and resolves through `light-dark()`, with a
`prefers-color-scheme` fallback. Tailwind exposes them as `text-ink`,
`text-body`, `text-muted`, `bg-page`, and `border-control`.

| Token | Name | Light | Dark | Role |
|---|---|---|---|---|
| `--page-bg` | Paper / Graphite | `#f7f7f9` | `#0a0b0f` | Page background |
| `--surface-strong` | | `#ffffff` | `#12141b` | Cards, plates, menus |
| `--surface` | | `rgba(255,255,255,0.82)` | `rgba(18,20,27,0.8)` | Translucent surface |
| `--well` | | `#eeeff3` | `#0e1016` | Sunken backgrounds: demo panels |
| `--text-primary` | Ink | `#0e1016` | `#f2f3f7` | Headings, primary button fill |
| `--text-body` | | `#2c303b` | `#c9ccd6` | Running copy |
| `--text-secondary` | | `#5a5f6d` | `#9296a3` | Muted copy |
| `--hairline` | | `rgba(14,16,22,0.1)` | `rgba(255,255,255,0.09)` | Section rules, sheet grid |
| `--line` | | `#e2e4ea` | `#1f222c` | Solid borders on cards and grids |
| `--control-border` | | `#7b8090` | `#6b7080` | Control boundaries (3:1) |
| `--sand-line` | | `#c9ccd6` | `#343846` | Quiet dividers |
| `--signal` | Iris | `#4a48d4` | `#8b93ff` | The accent |
| `--signal-ink` | | `#ffffff` | `#0a0b0f` | Text on an accent fill |
| `--signal-hover` | | `#3836b8` | `#a5abff` | Accent fill hover |
| `--cedar` | | `#565d82` | `#b3b8d6` | Cool secondary text, rarely used |
| `--data-teal` | Mint | `#0f7a63` | `#5fd4b3` | Application layer, positive values |
| `--data-blue` | Sky | `#0c6ea8` | `#62c3f2` | Infrastructure, C.H. Robinson, data series |
| `--accent` | Amber | `#8a5a00` | `#f0b95e` | Small markers, the Data skill group |
| `--negative` | Red | `#c2253a` | `#ff8a93` | Negative values and errors |
| `--band-bg` | Panel | `#0e1016` | same | Always-dark panel (`.ink-band`): demo headers |
| `--fig-*` | | | | Face tones for isometric figures (see Figures) |
| `--radius-sm`, `--radius`, `--radius-lg` | | `4px`, `6px`, `10px` | | Chips, controls, plates and cards |

Tailwind aliases every semantic token through `color-mix()`, so opacity
modifiers work: `text-ink`, `text-body`, `text-muted`, `bg-page`,
`bg-surface`, `bg-well`, `border-line`, `bg-hover`, `bg-signal`,
`text-signal-ink`, `bg-signal-hover`, `text-fairway`, `text-river`,
`text-aspen`, `text-negative`, `bg-spruce`, and so on. Never write raw hex or
Tailwind palette colors (`text-red-500`) in components; status colors are
Mint (positive), Amber (warning), and Red (negative).

Recharts accepts CSS variables in `stroke` and `fill`, so chart colors are
written as `var(--signal)` and follow the scheme with no JavaScript.

Rules:

- The accent is for labels, rules, and small lit marks. It never fills a
  large area, and body text never uses it. The primary button is filled
  with the ink, not the accent.
- Data colors encode meaning (a layer, a company, a skill group) and map the
  same way wherever they appear. The AI chat layer and Caterpillar are Iris,
  the application is Mint, infrastructure and C.H. Robinson are Sky.
- Every text pairing above meets WCAG AA on its own page background. Muted
  copy uses `text-muted`, which keeps at least 4.5:1.
- Hairlines are decoration only. Anything that marks the edge of a control
  uses `--control-border`.
- Token names `--data-teal`, `--data-blue`, `--accent`, `--cedar`, and
  `--sand-line`, and the Tailwind aliases `fairway`, `river`, `aspen`,
  `pine`/`spruce`, `cedar`, and `sand`, predate this palette. They are kept
  so the demo pages did not need renaming.

### Color scheme

The site follows the OS color scheme by default. The header toggle is a
two-state override stored in `localStorage` under `color-scheme` and reflected
in `<meta name="color-scheme">`; CSS maps that meta back onto the
`color-scheme` property. Tailwind's `dark:` variant is configured in
`tailwind.config.js` to follow the same signal, so there is no `.dark` class.
In JavaScript (canvas, charts), read the rendered scheme from `useTheme()`.

## Typography

- One family for text: Archivo (variable, self-hosted via
  `@fontsource-variable/archivo`, weight and width axes, imported in
  `main.tsx`). The width axis separates display from body.
- Display headings: `.display-heading` sets Archivo at 112% width, weight
  560, tight tracking (never below -0.04em). Size comes from `.display-hero`
  (home), `.display-page` (page titles), or `.display-section` (section
  headings), all `clamp()` scales with rem bounds. Tailwind: `font-display`.
- Body and UI: Archivo at normal width. Buttons, nav links, and tabs are
  14px, sentence case. No tracked capitals anywhere.
- Mono: Martian Mono (variable, `@fontsource-variable/martian-mono`) at 85%
  width, through `font-mono`. It is for figure plates, dates, and numbers in
  the demos, not for prose or general labels.
- Labels: `.eyebrow` is a short sentence-case line in the accent. Used for
  the hero role and for demo and project categories. Not above every heading.
- Wordmark: `Wordmark.tsx`, the isometric block mark beside the name.
- Body: `.body-copy` for running text, `.apple-copy` for muted supporting
  text. Measure capped around 55-70ch.
- Headings use `text-wrap: balance`; paragraphs and list items use
  `text-wrap: pretty`. `font-size-adjust: from-font` keeps the fallback
  stable while the fonts load.

## Layout

- Content column: `.apple-section` is `max-w-6xl` with responsive padding.
- Rhythm: sections are separated by a hairline that spans the content
  column; spacing steps follow the Tailwind 4pt grid.
- Cards: `.apple-card` and `.apple-card-solid` are the same solid surface
  with a `--line` border. Do not nest cards.
- Grids of links share borders (`.demo-grid`) instead of floating as
  separate cards.
- `.sheet-grid` is the drawing-sheet backdrop: fine rules that fade at the
  edges. It sits behind figure plates and demo headers only.

## Figures

Isometric figures live in `frontend/src/components/anatomy/`.

- `iso.ts` is the drawing kit: projection, box and cylinder solids, marks
  on faces (`onTop`, `onLeft`, `onRight`), and `paintOrder`, which sorts
  parts back to front so nearer solids hide the ones behind them.
- `platformModel.ts` describes the platform as three assemblies of parts:
  the AI chat module, the application board, and the infrastructure chassis.
- `PlatformFigure.tsx` renders it inside a `.plate`: figure number and title
  on top, the drawing, then a readout and the take-apart control.

Rules, after the Anatomy skill:

- Draw a real object whose parts are the idea. No boxes and arrows.
- Solids, not wireframes. Every part is filled and painted in order.
- Tone hierarchy: base parts are `lo`, structure is `mid`, the subject is
  `hi`. Color appears only on the lit parts (`lit`, `lit-line`), in the
  layer's own color.
- Every line sits on a face. Words stay out of the drawing; the legend and
  caption carry them.
- Numbers in the readout come from the model (part counts), never typed in.
- Motion is a transform on whole assemblies, eased out, and only under
  `prefers-reduced-motion: no-preference`.

## Motion

Ease-out-expo and ease-out-quart curves (`--ease-out-expo`,
`--ease-out-quart`). The site shell and content pages use the CSS `.enter`
class (stagger with the `enterIndex()` helper). Framer Motion is reserved for
the interactive demos and loads with them through `DemoLayout`.

- Home load is one sequence: the name rises line by line from a mask
  (`.reveal-line`), the figure plate unmasks (`.enter-visual`), and the
  machine comes apart.
- SVG primitives: `.draw-in` (stroke draw, needs `pathLength="1"`),
  `.grow-x`, `.pop-in`, `.drop-in`. Inside an `.on-scroll` container they
  follow a named view timeline (`--reveal`) instead of page load, and
  `.scroll-reveal` fades HTML children in the same way.
- Micro-interactions (hover, focus): 100-200ms, color and background only.
- No bounce or elastic easing.
- Reduced motion is handled where each animation is declared, not with a
  global override: entrances only run under `prefers-reduced-motion:
  no-preference`, spinners slow down instead of stopping, and `DemoLayout`
  sets `MotionConfig reducedMotion="user"`.
- Anything that moves indefinitely needs a pause control.

## Components

- Site header (`Navbar.tsx`): a translucent bar in the page color with a
  hairline beneath it once stuck. One `<nav>` list at every width: a native
  popover while collapsed, an inline row once it fits. The current page gets
  a filled pill, not color alone.
- `.quiet-link`: primary button, filled with the ink.
- `.ghost-link`: secondary button, same shape, outlined.
- `.text-link`: inline link with a thin underline that takes the accent on
  hover.
- `.social-link`, `.icon-button`: 44px square icon controls. Icon-only
  controls carry a `.visually-hidden` text label.
- `.loading-spinner`: a native indeterminate `<progress>`; add
  `.loading-spinner-sm` inside buttons.
- `.ink-band`: always-dark panel that remaps the text, hairline, and data
  tokens so anything inside reads correctly. Used for demo headers.
- `.plate`, `.plate-row`: the frame around a figure.
- `.layer-key`: toggle buttons with a color swatch, used as a figure legend.
- Footer: wordmark and role on the left, links on the right, then a rule,
  the copyright line, and social links.
- `CareerTimeline`: one bar from 2018 to today, colored by company, with a
  tick at each role change and a marker at today.
- `DemoGlyph`: small SVG illustration per demo (home grid, projects list,
  demo headers). The demo list lives in `src/data/demos.ts`.
- `DemoHeader`: opening panel on every demo page: back link, category,
  title, lede, optional actions, and the demo's glyph (hidden on phones)
  over the sheet grid.
- `DemoTabs` / `.demo-tab`: section switcher over a hairline; the active
  tab gets an accent underline. Scrolls sideways on narrow screens.
- `.demo-icon`: accent-tinted icon mark beside demo headings. `.step-badge`:
  numbered steps as mono numerals on a Mint tint.
- Demo chart conventions: data series in Sky, fitted and forecast lines in
  the accent, positive values in Mint, negative in Red, k-means clusters
  cycle accent, Mint, Sky, Amber, Red. Centroids are ring markers.
- `.metric-tile`, `.signal-strip`: dashboard widgets for the demos.
- Icons: Material Icons (`@mui/icons-material`) only, sized 16-18px inline.

## UX writing

- First person, plain, specific (see PRODUCT.md Voice).
- Buttons name the action and object: "Open demo", "Email me", never
  "Submit", "Learn more", or "Start a conversation".
- Sentence case for headings; no exclamation marks; no "X, not Y" slogans.
