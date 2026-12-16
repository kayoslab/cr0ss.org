# Design System & UX Guidelines

This document is the source of truth for the site's visual system and page
composition rules. The public site sets the direction; the dashboard consumes
the same tokens and primitives.

The rules below incorporate the December 2026 cross-site UX and UI audits. Some
page templates have not yet been migrated to the target shells; the gap and
rollout order are tracked in [Implementation Status](#implementation-status).

## Principles

1. **Editorial and calm.** Warm paper/ink surfaces, Geist typography, generous
   whitespace, monochrome UI, with colour reserved for data and semantics.
2. **The canvas is wide, the measure is narrow, and the relationship must be
   visible.** Prose never runs the full 1216px canvas, but reading pages must
   visually anchor their narrower measure with a frame, rail, rules or wider
   media—never an unexplained floating column.
3. **Readable before decorative.** Body text follows reading-measure research;
   media is allowed to be wider than prose so the composition reads as
   editorial contrast rather than an apology.
4. **Accessible by default.** AA contrast, visible focus, generous targets,
   keyboard support, reduced-motion support and reflow at 320px are baseline.
5. **Progressive enhancement.** The WebGPU hero field is optional; a static
   poster and the copy remain usable without it.

## Research Basis

- **Reading measure:** 50–75 characters optimal
  ([Baymard](https://baymard.com/research-articles/line-length-readability));
  never exceed 80 characters
  ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)).
  Measured at 18px, `38rem` (608px) gives ~55–70 average and 80 max characters.
- **Contrast:** 4.5:1 text and 3:1 large/non-text
  ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).
- **Targets:** 24×24px minimum
  ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html));
  44×44px public controls ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/buttons),
  [Material 3](https://m3.material.io/foundations/designing/structure)).
- **Location and search:** current navigation state and a discoverable search
  field ([NN/g](https://www.nngroup.com/articles/navigation-you-are-here/),
  [NN/g](https://www.nngroup.com/articles/search-visible-and-simple/)).
- **Motion and reflow:** reduced-motion alternatives
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility))
  and 320px reflow ([WCAG 1.4.10](https://www.w3.org/TR/WCAG22/#reflow)).

## Layout System

### Width scale

Named tokens live in `app/globals.css`:

| Token            | Utility         | Value                        | Purpose                                                          |
| ---------------- | --------------- | ---------------------------- | ---------------------------------------------------------------- |
| `--site-canvas`  | `max-w-canvas`  | 80rem / 1216px inner at 1440 | Page canvas for nav, footer, headers, grids and full-width rules |
| `--site-frame`   | `max-w-frame`   | 56rem / 896px                | Reading-shell frame, hero media, related strip                   |
| `--site-measure` | `max-w-measure` | 38rem / 608px                | Prose only                                                       |
| `--site-rail`    | `max-w-rail`    | 12rem / 192px                | Metadata, TOC, captions, links                                   |

- **Outer canvas is always `max-w-canvas`** via `Container` (20/24/32px
  gutters). Do not override the outer container with `max-w-2xl` or similar;
  constrain inner columns instead.
- **Prose is always `max-w-measure`.** Never widen body text to the canvas.
- **Inline width literals are legacy.** New layout work uses the named tokens
  and shell primitives; replace old `max-w-[38rem]` / `max-w-2xl` usages as
  templates are migrated.

### Page archetypes

#### Browsing / index pages

Home, blog index, category, search, coffee collection, portfolio index.

- Fill the canvas with card grids or lists.
- Use `PageHeader` for all index headers: title capped at `max-w-4xl`,
  description capped at `max-w-2xl` (`text-lead`).
- Card grids: three columns at `lg`, two at `sm`, one on mobile. Keep one
  shared `PageHeader` grammar and vertical offset across index pages.
- Lists must not bury content: the first card/row should enter the initial
  viewport at 1440×900 and 390×844.

#### Reading shell

Blog article and portfolio detail share one shell:

- Outer `Container` (`max-w-canvas`).
- Inner centered frame (`max-w-frame`, 896px) that contains back link, meta,
  title, summary, actions and prose.
- Prose sits at `max-w-measure` (608px) inside the frame.
- Page chrome (back link, title, summary) aligns to the frame edge; prose can
  be centered or rail-aligned inside the frame once a rail exists.
- **Media may use the frame width (896px) or a deliberate canvas breakout** so
  it is wider than prose. Do not squeeze heroes into the 608px measure unless
  the content is a narrow diagram.
- “Related writing” / “More work” stays aligned to the same frame (e.g. 2-col
  cards inside 896px); never snap back to 1216px mid-page.
- Use one shared top-offset token for detail headers so article, project,
  static and index pages do not drift between 56, 89 and 132px.
- At `xl`, the frame can grow into a 12-column grid with a left rail for
  metadata (date/tags/TOC on articles; links/actions on projects),
  giving the gutter a visible job.

#### Split static pages

`/page/contact`, `/page/imprint`:

- Switch to the image + text split at **`lg`**, not `md`. Below `lg`, stack the
  image (centered, max 20rem) above full-measure prose. At `md` the current
  split leaves only ~400px of text (35–50 characters per line), which is too
  narrow.
- At `lg+`, place the pair in a centered frame (`max-w-frame`): image
  16–20rem + 3rem gap + `max-w-measure` prose. Adding a right metadata rail is
  optional for short pages; avoid a large dead gutter on the right.
- Keep the square portrait/image treatment, but do not let it dominate a
  four-line page.

#### Home

- Two-column hero at `lg+` (copy left, square visual right); below `lg` the
  field is an absolute background behind the copy with a `paper` wash.
- Trim hero + featured vertical padding so the “Featured posts” heading is not
  sliced at the 900px fold; ideally the first card row enters the fold.

### Breakpoints and spacing

- `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px.
- `lg` is the switch from single-column mobile flow to desktop columns and
  multipane compositions, matching header navigation.
- `md` may refine card columns or type size, but must not create cramped
  prose columns.
- Use the 4px spacing grid. Standard vertical rhythm:
  - content top offset: `pt-8 pb-24 sm:pt-10` across index, static, reading,
    search and portfolio templates
  - section gaps: `mt-16` to `mt-20`; do not stack `py-20` + `pt-20` around a
    section seam without checking the fold.

## Typography and Editorial Content

- Families: Geist (sans) and Geist Mono (metadata, code, technical labels).
- Scale tokens: `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-lead`,
  `text-meta`. Headings are semibold, tight tracking, balanced wrapping.
- **Lead copy floor:** `--text-lead` must be at least 1.25rem (20px) below
  `lg`; at 768px the current 18px minimum inside a 42rem cap yields 84–86
  characters per line. Cap lead blocks at `max-w-2xl` (42rem) or
  `max-w-measure` if they become long.
- Body prose: 18px / relaxed line-height at `prose-lg`, not justified,
  `max-w-measure`. Mobile article summary must read as a distinct deck
  (≥20px) from the 18px body.
- Metadata: 12px mono uppercase, never body copy. Group byline + date as one
  non-wrapping cluster and render tags on their own row so mobile does not end
  a line with a dangling slash.
- One `h1` per page; headings stay in order (`h1` → `h2` → `h3`); rich-text
  headings offset by one so content never creates a second `h1`.
- Contentful soft line breaks (`\n`) render as `<br>` in the shared renderer.

### Editorial guardrails for Contentful

- Long-form articles should use an `h2`/`h3` roughly every 350–500 words; avoid
  paragraphs over ~800–1,000 characters.
- Show reading time in article metadata; add a compact TOC for essays over
  ~1,500 words.
- Article cards and headers show reading time/category consistently.
- Required/desired fields: hero focal point and intrinsic aspect ratio; project
  links and 2–3 outcome paragraphs for case studies.

## Media and Imagery

- **Do not force every image into 16:9 `object-cover`.** Inspect intrinsic
  aspect ratios: wide banners (3:1–4:1) must retain their ratio, squares use a
  square frame, and diagrams/logos should use `object-contain` on
  `bg-surface-2` with a sensible max height.
- Store focal point and aspect metadata in Contentful; use
  `object-position` per asset when a crop is required.
- Hero/media in reading shells use frame width (896px) or a deliberate
  breakout; blog and project media should open in the shared lightbox.
- Alt text must describe content, not filenames (`aamon-banner`, `header`).
- Article hero crops should preserve faces/subjects; prefer 3:2 or a focal
  point over automatic 16:9.

## Components and Patterns

### Cards

Two intentional variants:

- **Media card** (blog index, related, featured work): 3:2 or 16:9 media band,
  mono metadata row, title, clamped 2–3 line summary, footer CTA. Hover must be
  clearly visible (media scale or surface tint + border + arrow), not a hairline
  border shift. On mobile use a compact variant: 16:9 or horizontal thumbnail,
  tighter padding, fixed two-line title height, no repeated full-width CTA row.
- **Compact row** (search results, archive lists, secondary project lists):
  64–80px thumbnail or index number, title, matched excerpt/metadata, clear
  action; scannable without a large image card.
- **Text tile** (portfolio index, More work): `surface` card with a 1px rule,
  rounded corners, title + arrow, and a short summary; no media or metadata.
- Grid cadence: blog uses 3 columns `lg`, 2 `sm`, 1 mobile; portfolio uses 2
  columns `sm+`, 1 mobile.

### List/search/category headers

- Share one listing header across blog, category and search: breadcrumb/“All
  writing”, `h1`, description and result/article count. Do not render category
  selector chips on `/blog`.
- Search results contain a visible prefilled search form in `main`, a result
  count (“N results for …”), query highlighting, matched excerpts and compact
  result rows. Pagination must be reachable within a few mobile viewports.
- Category views pass the active category to cards and render it first (or
  suppress trailing category labels in a category view) so cards never appear
  mis-filtered.
- Desktop header search is the compact icon control that expands on click,
  with the `/` shortcut preserved. This is a deliberate product preference over
  the earlier “always-visible field” research recommendation.

### Navigation and page chrome

- Desktop and mobile menus share active-link logic: `aria-current='page'` plus
  a visible pill. Back/breadcrumb links stay at the top of detail pages.
- Coffee is intentionally absent from `NAV_LINKS`; if the collection remains
  public content, surface it in the footer or a “Collections” entry rather than
  leaving it orphaned—or document the deliberate orphan decision.
- Portfolio index leads with the About content: `PageHeader` title “Who am I?”
  plus the three intro paragraphs above the work grid, because the text is
  important. The work section uses “Things I've been building” and a compact
  2-column grid of text tiles.
- Project detail pages use the reading shell: back link, title, summary,
  primary/secondary actions at 44px, aspect-safe media, prose and “More work”.
  Do not render year/type/source metadata rows, facts strips or card metadata;
  labels match destination (“Open dashboard”, “Browse coffee journal”);
  external links behave consistently.
- Static pages pair image + prose in a centered frame or add a metadata rail so
  short pages do not leave a large dead gutter.

### Buttons and controls

- Public CTAs: `h-11` (44px) primary/secondary; project actions use one primary
  action for the live project + one secondary for GitHub.
- Public icon buttons, nav/footer links and standalone text links target
  44×44px. WCAG 2.5.8 24px is the hard floor; inline prose links are exempt.
- Theme control: System (computer/monitor icon), Light (sun), Dark (moon);
  accessible name includes current choice, `aria-pressed` options.

## Colour and Themes

- Semantic tokens in `app/globals.css`: `paper`, `surface`, `surface-2`, `ink`,
  `ink-soft`, `ink-muted`, `rule`, `rule-strong`, `control`, `inverse`, `focus`,
  `danger`, plus layout widths `canvas`, `frame`, `measure`, `rail`.
- **Contrast:** body text ≥4.5:1; large/non-text ≥3:1. Chart palette validated
  at ≥3:1 against card surfaces in both themes. Destructive buttons use
  `text-background`; green/orange action buttons use `-700`/`-800` shades.
- **Themes:** `next-themes` defaults to `system`, follows
  `prefers-color-scheme`, and offers explicit System/Light/Dark choices;
  selection persists in `localStorage`; `color-scheme` is set per theme. Dark
  surfaces use elevated dark grey, not pure black. Preserve the warm paper
  identity in dark mode where possible (optional future polish: slight warm
  chroma/elevation in dark paper).
- Charts keep a separate multi-hue palette; semantic UI stays monochrome.

## Interaction and Accessibility

- **Focus/selection:** global `:focus-visible` 2px outline with 2px offset;
  `--site-focus` is the monochrome ink token (no blue focus markers). Text
  selection and input selection use ink background with paper text; inputs use
  an ink caret. Native WebKit search decoration/cancel controls are hidden so
  the expanded search field has no blue native glyphs.
- Card links use an inset ring.
- **Motion:** `prefers-reduced-motion: reduce` disables non-essential CSS
  animation/transitions; the WebGPU field draws one still frame, pauses
  offscreen and caps DPR at 2.
- **Reflow:** no horizontal overflow at 320px; spacing uses rem/relative units.
- **Semantics:** native modal `<dialog>` for menu/lightbox; combobox search
  with live status; correct SVG map semantics; labeled dashboard fields.
- **Dashboard:** consumes the same tokens; compact control sizes (≥24px WCAG
  minimum) are acceptable for dense internal forms.

## Verification Snapshot

Automated/measured results on the production build after the page pass:

- axe-core WCAG A/AA (light + dark): **0 violations** across home, blog,
  article, category, search, portfolio, project detail, contact, imprint and
  coffee/dashboard routes.
- Reading measure: `38rem` at `prose-lg` measures ~55–70 average and 80 max
  characters. Article prose and static prose stay at `max-w-measure`; static
  pages stack below `lg` so tablet prose remains full measure (608px, not
  400px).
- Layout geometry at 1440: canvas 1216px; reading frame 896px; prose 608px;
  blog hero media 896px; project media aspect-safe (e.g. Aamon 3.16:1 banner
  renders 896×283; Signal square renders 510×510); related/more-work grids
  stay inside the 896px frame.
- Touch targets: public controls at 44px (pagination, project actions, header
  search/theme/menu, back/“all” links); category tags 27px; visually hidden
  skip link excluded.
- Reflow: no horizontal overflow at 320px across public templates; 1024px
  header fits the collapsed search icon and navigation without overflow.
- Focus uses the monochrome ink outline, and reduced-motion and theme
  System/Light/Dark checks pass.

## Implementation Status

Completed in the design-system page pass:

- **Layout:** shared `ReadingShell` (896px frame) + `ReadingMeasure` (608px)
  primitives; named width tokens adopted across containers, prose, static
  pages, blog, search and portfolio; static split moved to `lg`; `text-lead`
  floor raised to 20px; top offsets unified; dark paper warmed slightly.
- **Home/navigation:** hero + featured fold spacing trimmed; desktop search is
  a collapsed icon button with the `/` shortcut and ink focus/selection; mobile
  menu shows active `aria-current` state; three-option System/Light/Dark theme
  control.
- **Blog:** shared listing header with count (no category selector chips);
  compact mobile cards (16:9 media, tighter padding, fixed title height);
  byline/date/reading time; reading time in cards; heading anchors + conditional
  TOC for long essays; hero media frame-width with near-square focal handling;
  related writing inside the reading frame.
- **Search/category:** visible prefilled search form in `main`, result count,
  query highlighting, compact result rows with thumbnails and reading time,
  reachable pagination; category views pass the active category into cards so
  labels match the filter.
- **Portfolio:** About intro and “Who am I?” header above the work grid;
  compact 2-column text tiles with title, arrow and summary (no media or
  metadata); project detail uses the reading shell with title/summary/actions,
  aspect-safe lightbox media, prose, descriptive alt and “More work” text
  tiles; no year/type/source metadata or facts strip.
- **Verification:** metrics tests added for word count/reading time/heading ids;
  type-check, lint, format, unit tests, production build and Playwright smoke
  tests pass.

Remaining content-level follow-ups (not template blockers):

- Author editorial guardrails in Contentful: subheads every ~350–500 words,
  split very long paragraphs, add project outcome copy and richer case-study
  sections for thin project pages.
- Optional Contentful schema fields for explicit image focal points; current
  templates use aspect-aware framing without requiring schema changes.
- Coffee navigation remains intentionally removed from the header per product
  decision; revisit via a collections/footer entry only if discoverability
  becomes a problem.
- Dashboard settings remain compact internal tooling (≥24px WCAG minimum)
  rather than matching the 44px public touch targets.

## Research Sources

- [Baymard — Readability: The Optimal Line Length](https://baymard.com/research-articles/line-length-readability)
- [W3C WAI — Understanding SC 1.4.8 Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)
- [W3C WAI — Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [W3C WAI — Understanding SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [WCAG 2.2 — Reflow (1.4.10)](https://www.w3.org/TR/WCAG22/#reflow)
- [Apple HIG — Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Material Design 3 — Accessibility designing](https://m3.material.io/foundations/designing/structure)
- [Apple HIG — Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [NN/g — 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)
- [NN/g — Navigation: You Are Here](https://www.nngroup.com/articles/navigation-you-are-here/)
- [NN/g — Search: Visible and Simple](https://www.nngroup.com/articles/search-visible-and-simple/)
- [MDN — Using media queries for accessibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility)
- [web.dev — prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion)
