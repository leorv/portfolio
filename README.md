# Leonardo R. Vendramini — Portfolio

A hand-built, static portfolio designed as an **engineering dossier**: part portfolio, part
technical drawing sheet. The visual language borrows from structural engineering — sheet
numbers, title blocks, dimension marks, load paths — and applies it to software.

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
index.html                 single-page portfolio (all content, SEO, JSON-LD)
404.html                   custom not-found sheet
css/
  base.css                 tokens, reset, typography, primitives, motion
  site.css                 header, hero, proof band, profile, selected work
  sections.css             experience sheet, systems, console, contact, dialogs, footer
js/
  app.js                   palette, case files, tabs, terminal, reveal, scroll UI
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
  updates the page copy, dynamic content, `<html lang>` and social meta. Default is English.
  The hero CV download follows the selected language; the contact list offers both files.
- **Command palette** — `⌘K` / `Ctrl K`; keyboard navigation, copy email, both CVs.
- **Case files** — each selected project opens a native `<dialog>` with problem, build,
  engineering notes, stack and links.
- **Systems explorer** — accessible tabs (arrow keys / Home / End) across four layers.
- **Console** — a working client-side shell (`help`, `whoami`, `stack`, `projects`,
  `experience`, `cv pt`, `sudo hire-me`, …), with history and tab completion. Suggested
  commands sit above the terminal; the shell answers in the current language.
- **Editorial details** — sheet rail, progress line, sticky portrait plate, registration
  marks, reveal-on-scroll; all disabled or simplified under `prefers-reduced-motion`.

## Content source of truth

Identity and headline come from LinkedIn (`linkedin.com/in/leorv`), refreshed against the
latest English and Portuguese CVs (Dec 2026). Recent achievements at e.Mix (query performance,
storage reduction, integration fixes) are taken from the CV. The e.Mix role ended in
November 2026; the site presents the engineer as available for new roles, based in Marília.

Project status and stack were checked against GitHub and the live sites in December 2026:

- **Mais Construções** — live preview, stack per the previous portfolio.
- **Finanças Pessoais** — repository `leorv/app-financas`.
- **Clips** — repository `leorv/mascotes-desktop`, release v1.0 and README details.
- **QuickBuy** and **Cabeleleila** — archive copy updated to the current repos
  (.NET 8 / Angular 19 and .NET 6 / Angular 16, respectively).
- The old Refine experiment was dropped: its repository no longer exists.

The phone number present in the CV was intentionally left off the site. CVs are linked as
PDF downloads in `assets/resume/`; replace those files to update them without touching HTML.

## Deployment

The site is static. Deploy the repository root as-is (Netlify, Vercel, GitHub Pages, S3…).
`404.html` is picked up automatically by Netlify and can be configured on other hosts.

The canonical URL is set to **https://leonardorv.netlify.app/** (the URL in the CV). If the
site moves, update:

- `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` in `index.html`
- `url` in the JSON-LD block
- `robots.txt` and `sitemap.xml`

## Languages

The site is one static page with a client-side EN/PT toggle. Static copy translates through
`js/i18n.js`, keyed by the English source string; dynamic pieces (terminal answers, palette,
case files, toasts, meta) carry their Portuguese versions in `js/app.js` and `js/i18n.js`.
Missing keys fall back to English rather than breaking the page.

The initial HTML and social cards stay in English for indexing and link previews; Portuguese
is a client-side layer. If you later need PT indexed at its own URL, the natural next step is
a static `/pt/` route using the same dictionaries.

The custom 404 page is English-only.

## Accessibility & performance

- Axe (WCAG 2.1 A/AA + best practices): **0 violations** on desktop and mobile, in English
  and Portuguese.
- Keyboard support for nav, palette, case dialogs, tabs and console; visible focus styles.
- `prefers-reduced-motion` respected; no autoplay or blocking overlays.
- One font request (Google Fonts, three families) with preconnect; all images are WebP and
  lazy-loaded except the hero portrait. No analytics, cookies, third-party JS or trackers.
- Fonts are the only third-party request — self-host them if you need zero external calls.
- Optional structural check: `npx html-validate index.html` (`.htmlvalidate.json` is included).

## The previous version

`history/` holds the pre-refactor site (`index.html`, `style.css`, `script.js`, `img/`) and
still works when opened from that folder. A link to it is kept in the footer.
