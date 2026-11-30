# Design

- **Palette:** navy `#041734` / `#17202e` / `#202a3e` (hero, contact), parchment `#f2f0eb` (body), eggshell `#fdfcfc` (cards), accent Merlot `#8b1538` on light and `#f0587d` on navy (`--accent` / `--accent-on-dark`; everything else derives from these). All text pairs are at least 4.5:1.
- **Fonts:** Zodiak (serif display, variable) for headings and Satoshi (variable) for body. The system mono stack is used for labels and key hints. All fonts are self-hosted as WOFF2 under the ITF Free Font License.
- **Type scale:** 12 / 14 / 16 / 18 / 24 / 32–48 / 48–104px (fluid `clamp`). Display tracking is −0.025em and body tracking is +0.01em.
- **Spacing:** 4px base (4, 8, 12, 16, 24, 32, 48, 64, 96, 128). Max width 1200px, section gap 96–128px.
- **Shape:** radii of 6px for controls, 12px for cards, 20px for panels and pills; 1px hairlines; almost no shadow.
- **Motion:** `cubic-bezier(0.19,1,0.22,1)`. Reveals take 0.8s, colour changes 0.4s, hovers 0.2s. Headings reveal word by word and display type has a scroll-linked sheen. All motion is off under `prefers-reduced-motion`.
- **Unique element:** the hero is a canvas particle sphere that morphs into a brain; it tilts toward the cursor and scatters on scroll. The projects are Apple-style pinned scroll stories, each with its own live diagram (Nexxen: pods racing for a PostgreSQL advisory lock; Cited RAG: question → similarity gate → pgvector → LLM → verbatim citation check).
- **Also:** a ⌘K / `/` command palette (Ctrl+K elsewhere) to jump to sections, projects and links.
- **References:** idleFinance and checkly (navy), superHuman (parchment, blur header), Luro / impossibleFoods (burgundy), Linear (precision), monopo (easing), Auros (hero motion).
