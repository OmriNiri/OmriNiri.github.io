# omriniri.github.io

Personal portfolio of **Omri Niri**, a full-stack engineer in Zürich.
Live at **https://omriniri.github.io/**

It is a static, single-page site built with plain HTML, CSS and vanilla JavaScript (ES modules). There is no framework, no build step and no tracking.

## Features

- A command palette opened with **⌘K** / **Ctrl K** / **`/`**, which jumps to sections and projects and opens links.
- A live distributed-systems diagram in the hero: two pods race for a PostgreSQL advisory lock.
- Self-hosted Zodiak and Satoshi fonts (Fontshare, ITF Free Font License).
- Respects `prefers-reduced-motion`, works fully with the keyboard, and keeps text contrast at 4.5:1 or higher.

## Structure

```
.
├── index.html            # the page
├── 404.html              # GitHub Pages not-found page
├── css/
│   ├── styles.css        # design tokens (:root), base, layout, sections
│   ├── search.css        # command palette
│   └── diagram.css       # hero diagram
├── js/
│   ├── main.js           # entry: header state, scroll reveals, module init
│   ├── search.js         # command palette
│   └── diagram.js        # diagram animation controller
├── assets/
│   ├── fonts/            # WOFF2 + license
│   ├── img/              # favicon, touch icon, Open Graph image
│   └── cv/               # downloadable CV (PDF)
├── docs/
│   ├── PORTFOLIO_BRIEF.md
│   └── design-references/
├── DESIGN.md             # palette, type, spacing, signature element
└── .nojekyll             # serve files as-is (no Jekyll processing)
```

## Local preview

ES modules need an HTTP server, so opening `index.html` as a file will not work:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Quality checks (optional, need Node):

```sh
npx lighthouse http://localhost:8000 --view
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
