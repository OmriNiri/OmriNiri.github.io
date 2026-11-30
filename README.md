# omriniri.github.io

Personal portfolio of **Omri Niri**, a full-stack engineer in Zürich.
Live at **https://omriniri.github.io/**

It is a static, single-page site built with plain HTML, CSS and vanilla JavaScript (ES modules). There is no framework, no build step, no dependencies and no tracking.

## Features

- **Hero:** a particle sphere that morphs into a brain (canvas), reacting to the cursor and to scrolling.
- **Project scroll stories (Apple-style):** each project's animation is pinned while you scroll, then glides aside as the case study slides in.
  - Nexxen: two pods race for a PostgreSQL advisory lock.
  - Cited RAG: question → similarity gate → pgvector → LLM → verbatim citation check.
- **Command palette:** **⌘K** / **Ctrl K** / **`/`**.
- **Scroll text effects:** word-by-word headline reveals and a scroll-linked sheen on display type.
- **Self-hosted fonts:** Zodiak and Satoshi (Fontshare, ITF Free Font License).
- **Accessibility:** respects `prefers-reduced-motion`, works fully with the keyboard, and keeps text contrast at 4.5:1 or higher.

## Structure

```
.
├── index.html                  # all content (static, readable without JS)
├── 404.html
├── css/
│   ├── tokens.css              # fonts + design tokens — the ONLY file with raw colors
│   ├── base.css                # reset, typography, buttons, header
│   ├── sections.css            # hero, sections, cards, diagram primitives, motion
│   └── components/             # one file per feature (search, brain, story, effects, diagrams)
├── js/
│   ├── main.js                 # entry: wires every module
│   ├── config.js               # site links + command-palette entries (single source for JS)
│   ├── lib/
│   │   ├── motion.js           # reduced motion, visibility, rAF loop, scroll helpers
│   │   └── tokens.js           # read CSS tokens from JS/canvas
│   ├── features/search.js      # command palette
│   └── animations/             # brain, story, text-effects, lock-diagram, rag-pipeline
├── assets/
│   ├── fonts/                  # WOFF2 + license
│   ├── img/                    # favicon, touch icon, OG image (generated — see below)
│   └── cv/                     # downloadable CV (PDF)
├── scripts/
│   ├── build-brand.mjs         # npm run brand
│   ├── build-cv.mjs            # npm run cv
│   ├── lib/chrome.mjs          # shared headless-Chrome helper
│   ├── check.mjs               # npm run check
│   └── brand/                  # favicon + OG templates (use tokens)
├── docs/                       # brief + design references
├── DESIGN.md
├── package.json                # scripts only — no dependencies
└── .nojekyll
```

## How to change things

| I want to change… | Edit | Then |
|---|---|---|
| The accent color | `--accent` and `--accent-on-dark` in `css/tokens.css` | `npm run brand` to regenerate the favicon, touch icon and OG image |
| Any other color, font, spacing or radius | the `:root` tokens in `css/tokens.css` | `npm run brand` if it affects navy/cream |
| Email / GitHub / LinkedIn / CV path | `js/config.js` **and** the matching links in `index.html` | `npm run check` confirms they match |
| Command-palette entries | `SEARCH_ITEMS` in `js/config.js` | — |
| Text, projects, skills | `index.html` | — |
| Animation speed or density | the `CONFIG` object at the top of each `js/animations/*.js` | — |
| How long each project's scroll phase lasts | `CONFIG.screens` in `js/animations/story.js` (`big`, `transition`, `hold`, in screens of scrolling; each one only affects its own phase) | — |
| The OG image layout | `scripts/brand/og.html` | `npm run brand` |
| The downloadable CV | the private master `cv/omriNiriCV.html` (gitignored; mark phone/address lines `data-private`) | `npm run cv` rebuilds `assets/cv/omri-niri-cv.pdf` and refuses if private data would leak |

`npm run check` fails if a color is hard-coded outside `css/tokens.css`, if config and HTML drift apart, or if a phone number or street address appears in a tracked file.

## Local preview

ES modules need an HTTP server, so opening `index.html` as a file will not work:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Tooling (needs Node ≥ 20; no dependencies to install):

```sh
npm run serve        # same as above
npm run check        # consistency + privacy checks
npm run brand        # regenerate favicon / touch icon / OG image from tokens (needs Chrome)
npm run cv           # build the public CV PDF from the private master (needs Chrome)
npm run lighthouse   # performance / a11y audit (server must be running)
```

## Deploy (GitHub Pages)

1. Push to `main` on `github.com/OmriNiri/OmriNiri.github.io`.
2. In **Settings → Pages**, set **Source: Deploy from a branch**, **Branch: `main`**, **Folder: `/ (root)`**.
3. The site goes live at `https://omriniri.github.io/` within a minute or two.
4. *Optional custom domain:* add a `CNAME` file containing the domain (e.g. `omriniri.dev`). At your DNS provider, create `A` records for the apex pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, or a `CNAME` record for `www` pointing to `omriniri.github.io`. Then enable **Enforce HTTPS**.

## Workflow

`main` is always deployable. Work happens on short-lived branches (`feat/*`, `fix/*`, `docs/*`, `chore/*`) with small [Conventional Commits](https://www.conventionalcommits.org/), merged via pull request.

## License

Code © Omri Niri. Fonts are licensed separately; see `assets/fonts/LICENSE-FFL.txt`.
