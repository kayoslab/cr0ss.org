# Design System & UX Guidelines

This document records the research basis and rules behind the site's visual
system so page-level decisions stay consistent. The public site sets the
direction; the dashboard consumes the same tokens and primitives.

## Principles

1. **Editorial and calm.** Warm paper/ink surfaces, Geist typography, generous
   whitespace, monochrome UI, with colour reserved for data and semantics.
2. **Readable before decorative.** Layout widths follow reading-measure
   research; images align to the same column rather than dictating a wider one.
3. **Accessible by default.** AA contrast, visible focus, generous targets,
   keyboard support, reduced-motion support and reflow at 320px are baseline.
4. **Progressive enhancement.** The WebGPU hero field is optional; a static
   poster and the copy remain usable without it.

## Layout Rules

- **Browsing and grid pages** (home, blog index, coffee collection, portfolio
  index, search) use `Container` (`max-w-7xl`, 20/24/32px gutters). Card grids
  need horizontal room and stay aligned with the header and footer.
- **Long-form reading** uses a **38rem (608px)** column at `prose-lg` (18px).
  Measured in production it produces **55–70 characters average, 80 max**,
  inside Baymard's 50–75 target and WCAG 1.4.8's 80-character ceiling.
  - Applies to blog article back link, metadata, title, summary, hero image,
    body and author note; portfolio detail content and image; static pages
    (`/page/[slug]`) prose.
  - Article and portfolio hero images use the same column width as the copy.
    Only "Related writing" returns to the full grid container.
- **Split static pages** keep the square image on the left (18/20/24rem at
  `md`/`lg`/`xl`) and the prose on the right capped at 38rem; below `md` they
  stack with the image centered.
- **Home hero** is a two-column layout at `lg+` (copy left, square field
  right). Below `lg`, the field becomes a full-bleed absolute background
  behind the copy with a `paper` wash for legibility; pointer events pass
  through so CTAs remain usable.
- **Breakpoint** for switching from mobile/grid flow to desktop columns is
  `lg` (1024px), matching the header navigation.

## Typography

- Families: Geist (sans) and Geist Mono (metadata, code, technical labels).
- Scale tokens: `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-lead`,
  `text-meta`; headings are semibold, tight tracking, balanced wrapping.
- Body prose: 18px / 1.625 line-height at `prose-lg`; paragraphs are not
  justified. Metadata is 12px mono uppercase and never used for body copy.
- One `h1` per page; headings stay in order (`h1` → `h2` → `h3`). Rich-text
  headings are offset by one so article/page content does not create a second
  `h1`.
- Contentful soft line breaks (`\n`) render as `<br>` elements in the shared
  rich-text renderer.

## Colour and Themes

- Semantic tokens in `app/globals.css`: `paper`, `surface`, `surface-2`, `ink`,
  `ink-soft`, `ink-muted`, `rule`, `rule-strong`, `control`, `inverse`, `focus`,
  `danger`.
- **Contrast targets:** body text ≥ 4.5:1 (WCAG 1.4.3 AA), large text and
  non-text graphics ≥ 3:1 (WCAG 1.4.11). The chart palette is validated at
  ≥ 3:1 against the card surface in both themes. Destructive buttons use
  `text-background` so contrast holds in light and dark themes; green/orange
  action buttons use `-700`/`-800` shades (≥ 5.1:1 with white).
- **Theme selection:** `next-themes` defaults to `system` and follows
  `prefers-color-scheme`. The header theme control offers three explicit
  choices: System (computer/monitor icon), Light (sun) and Dark (moon); it
  exposes the current choice through its accessible name and `aria-pressed`
  options, and persists the selection in `localStorage`. `color-scheme` is set
  per theme so native controls match. Dark mode uses elevated dark grey
  surfaces rather than pure black, with light text.
- Charts keep a separate multi-hue palette; semantic UI stays monochrome.

## Interaction and Accessibility

- **Focus:** global `:focus-visible` 2px outline in `--site-focus` with 2px
  offset; card links use an inset ring. All keyboard stops inspected show a
  visible indicator.
- **Targets:** WCAG 2.5.8 minimum 24×24px is the hard floor; public
  icon buttons, header/footer links and standalone text links target 44×44px
  (Apple HIG 44pt, Material 48dp touch / 44dp pointer). Inline links in prose
  are exempt. Category tags are 27px high (above 24px minimum).
- **Navigation:** current section is marked with `aria-current='page'` and a
  pill surface; the mobile menu and lightbox use native modal `<dialog>`
  (browser focus trap, Escape, inert background). Breadcrumb/back links are
  present on detail pages.
- **Search:** desktop uses a collapsible icon button with a `/` shortcut; the
  mobile menu exposes an always-visible input. Search has combobox semantics,
  live status, keyboard navigation and an accessible label.
- **Motion:** `prefers-reduced-motion: reduce` disables non-essential CSS
  animation/transition durations and makes the hero field draw a single still
  frame. The field also pauses offscreen and caps DPR at 2.
- **Reflow:** no horizontal overflow at 320px CSS width across page templates;
  all spacing uses rem/relative units where practical.
- **Forms:** every dashboard input has an associated label (`htmlFor`/`id`) or
  accessible name; selects and icon controls expose names.

## Verification Snapshot

Measured against a production build with real content:

- axe-core WCAG A/AA (light + dark): **0 violations** across home, blog,
  article, portfolio, portfolio detail, contact, imprint, coffee, coffee
  detail, search, and dashboard routes (including settings, travel, workouts,
  habits, coffee, insights).
- Reading measure: article avg 70 / max 80 chars; portfolio detail avg 64 /
  max 76; contact avg 55 / max 75.
- Touch targets: no visible target below 24px; public controls at 44px except
  the 27px category tag and the visually hidden skip link.
- Focus: all inspected keyboard stops have visible focus styling.
- Motion: CSS reduced-motion rule and shader still-frame path present.
- Reflow: no horizontal overflow at 320px.

Repeat the audit after changing layout, tokens or shared components.

## Deliberate Trade-offs / Follow-ups

- **Desktop search discoverability:** NN/g recommends a visible search box
  for content-rich sites. The current header uses an icon + `/` shortcut to
  keep the minimal editorial bar; revisit if the archive grows or search use
  becomes important.
- **Dashboard settings** forms are dense internal tooling; they follow the
  same tokens but use compact control sizes (≥ 24px WCAG minimum) rather than
  the 44px public targets.

## Research Sources

- [Baymard — Readability: The Optimal Line Length](https://baymard.com/research-articles/line-length-readability)
  (50–75 characters optimal; longer lines hurt readability).
- [W3C WAI — Understanding SC 1.4.8 Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)
  (≤ 80 characters, non-justified, line spacing, 200% resize).
- [W3C WAI — Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
  (4.5:1 text; 3:1 large text).
- [W3C WAI — Understanding SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
  (24×24 CSS px minimum with spacing/inline exceptions).
- [WCAG 2.2 — Reflow (1.4.10)](https://www.w3.org/TR/WCAG22/#reflow)
  (320 CSS px without horizontal scrolling).
- [Apple HIG — Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
  (44×44 pt hit region guidance).
- [Material Design 3 — Accessibility designing](https://m3.material.io/foundations/designing/structure)
  (48dp touch targets, 44dp pointer targets, spacing).
- [Apple HIG — Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
  (respect system appearance, test both modes).
- [NN/g — 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)
  and [Navigation: You Are Here](https://www.nngroup.com/articles/navigation-you-are-here/)
  (current-location feedback).
- [NN/g — Search: Visible and Simple](https://www.nngroup.com/articles/search-visible-and-simple/)
  (search as a visible field on content-rich sites).
- [MDN — Using media queries for accessibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility)
  and [web.dev — prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion)
  (reduce non-essential motion).
