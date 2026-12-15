# Leonardo R. Vendramini — Portfolio

A bilingual portfolio about .NET APIs, integrations and SQL performance. Drawing numbers,
title blocks and the paper timeline reflect Leonardo’s background in civil engineering.

No framework, no build step, no dependencies. HTML, CSS and vanilla JavaScript.

## Quick start

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173
```

Any static server works. The page has no build step and all internal paths are relative, so
it also opens from `file://`; a local server is recommended for clean routing and testing.

## Structure

```
index.html                 page structure, English copy, SEO, JSON-LD
404.html                   custom not-found sheet
css/
  base.css                 tokens, reset, typography, primitives, motion
  site.css                 header, hero, proof band, profile, selected work
  sections.css             experience sheet, systems, console, contact, dialogs, footer
js/
  app.js                   palette, case files, tabs, terminal, reveal, scroll UI
  portrait.js              portrait slider and animated code rain
  cases.js                 bilingual project details, screenshots and calculation example
  i18n.js                  PT-BR layer: static copy map, UI strings, palette, meta
assets/
  img/                     portrait + project evidence
  og/og-cover.jpg          1200×630 social card
  resume/                  Leonardo-English.pdf + Leonardo-PT-BR.pdf (linked, not generated)
  favicon.svg, apple-touch-icon.png
history/                   the previous version, kept intact and self-contained
robots.txt, sitemap.xml
```

## The interactions

- **EN / PT toggle** — in the header; the choice persists in `localStorage` (`lrv-lang`) and
  updates the page copy, dynamic content, `<html lang>` and social meta. On first visit, a Portuguese browser selects PT-BR. Other locales default to English.
  The hero CV download follows the selected language; the contact list offers both files.
- **Command palette** — `⌘K` / `Ctrl K`; keyboard navigation, copy email, both CVs.
- **Education** — `#education` lists all three programs. The two expandable studies at
  `#ai` describe model and prompt evaluations with simulated customer conversations.
  Both languages use summaries without publishing private academic documents.
- **Case studies** — select a project image to open its gallery or, for a single image,
  the case study. Use thumbnails, arrow keys or swipes to browse. Click to zoom, drag
  to pan or select an area on the active thumbnail. The zoom keys are +, − and 0.
  Escape closes the top dialog. The construction case includes an interactive markup calculation.
  The reporting case is also available directly at `#sql`.
- **Systems explorer** — accessible tabs (arrow keys / Home / End) across four layers.
- **Console** — a working client-side shell (`help`, `whoami`, `stack`, `projects`,
  `experience`, `cv pt`, `sudo hire-me`, …), with history and tab completion. Suggested
  commands sit above the terminal. Tab completes commands and arguments or lists matches,
  keeping focus in the input even with no matches or repeated presses. Shift+Tab moves
  back. Escape focuses the submit button so Tab can move on. Try `education` for the
  academic background and `ai` (alias `ia`) for the studies. Use `projects`
  and `project 1` through `project 4` to access the same studies as the cards.
  Drag the bottom-right grip to resize the terminal or focus it and use the arrow keys.
  Click the grip or press Enter on it to restore the default size.
- **Portrait** — move the pointer left across the photo or drag on touch to reveal
  falling code and illuminated circuits. The arrow keys adjust the slider, Home
  reveals the digital portrait and End or Escape restores the original. The rain
  pauses when hidden and stays still with reduced motion. The SVG silhouette in
  `index.html` and `assets/img/portrait-circuits.svg` follow the framing of
  `leonardo.webp`. Adjust both if you change the portrait.
- **Editorial details** — sheet rail, progress line and reveal-on-scroll.
  Motion effects respect `prefers-reduced-motion`.

## Project evidence

- **Mais Construções** uses the budget and dashboard screenshots. The calculation example
  follows the fixture in `BudgetSpreadsheetTotalsTests` (two units at R$15 with 20% BDI).
  `ConstructionMeasurementTests` covers batch validation and remaining quantities.
  `BudgetSpreadsheetWriteAmplificationTests` checks the SQL writes on rename and concurrent edits.
- **COMEX** describes the January 2026 assignment at e.Mix. The port illustration is
  conceptual. Keep the separate SQL reporting result, storage savings and processing-load
  figures under the job entry. Those measures describe different changes.
- **Meu Bolso** (`leorv/app-financas`) shows transactions and a monthly report with
  its own filters. The two screenshots are separate views.
- **Clips** (`leorv/mascotes-desktop`) links to its source and releases.
- **Generative AI Product Review Platform** (`leorv/engajamento-avaliacao-produto`) shows
  the AI summary alongside customer reviews and a separate catalog view.

Cards, dialogs and terminal entries share the project IDs in `index.html`. Each card has
a corresponding entry in `js/cases.js`. Card order determines terminal numbering.
English and Portuguese CVs are linked directly from `assets/resume/`.

## Deployment

The site is static. Deploy the repository root as-is (Netlify, Vercel, GitHub Pages, S3…).
`404.html` is picked up automatically by Netlify and can be configured on other hosts.

The canonical URL is set to **https://leonardorv.netlify.app/** (the URL in the CV). If the
site moves, update:

- `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` in `index.html`
- `url` in the JSON-LD block
- `robots.txt` and `sitemap.xml`

## Languages

Each translated element has a stable `data-i18n` ID pointing to `text` in `js/i18n.js`.
Only the first nonempty direct text node is translated, preserving child elements and icons.
Wrap separate text runs in spans when they need different translations. For attributes,
use `data-i18n-alt`, `data-i18n-title`, `data-i18n-placeholder` or `data-i18n-aria-label`.
Changing English copy does not require renaming the ID. The stored `lrv-lang` preference
overrides browser language detection.

The initial HTML and social cards stay in English for indexing and link previews; Portuguese
is a client-side layer. If you later need PT indexed at its own URL, the natural next step is
a static `/pt/` route using the same dictionaries.

The custom 404 page is English-only.

## Accessibility & performance

- Check the page and open dialogs with axe (WCAG 2.1 A/AA and best practices) in both
  languages. Test keyboard navigation, dialog focus return, terminal completion and reduced motion.
- The hero portrait loads eagerly. Project screenshots are lossless WebP files loaded on
  demand. Clips uses its original transparent PNG and a silent, cropped video in the gallery.
  Keep raw screen recordings outside the site root.
- Google Fonts supplies three font families. No analytics, cookies or third-party JavaScript.
- Optional structural check with `npx html-validate index.html`.

## The previous version

`history/` holds the pre-refactor site (`index.html`, `style.css`, `script.js`, `img/`) and
still works when opened from that folder. A link to it is kept in the footer.
