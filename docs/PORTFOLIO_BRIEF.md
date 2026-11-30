# Brief: Personal Portfolio Website (Omri)

## Goal
Build a small, fast, static portfolio site. It supports job applications for full-stack software roles in the Zürich area. Recruiters and engineers read it in about 30 seconds. It must show capability and design taste.

## Hard rules
- Static site only. No server, no database, no backend.
- Host on GitHub Pages. Output must work from a plain repo.
- No phone number anywhere on the site.
- No street address. Show "Zürich, Switzerland" only.
- Do not invent facts, projects, metrics, or dates. Use only the content below. Mark gaps with `TODO:` comments and ask the owner.
- Do not name confidential employer details. Describe work in general terms.
- English only.

## Tech
- Default: plain HTML, CSS, and small vanilla JavaScript. No framework.
- Alternative (only if the owner asks): Astro or Vite with TypeScript.
- No heavy libraries. Keep total page weight small.
- Self-host fonts (WOFF2). No third-party tracking. No cookie banner needed.
- Add a `.nojekyll` file. Add a `README.md` with local preview and deploy steps.

## Design inputs (the owner provides these)
The owner gives you: example design pages, font files, and any color or brand notes. Do this first:
1. Study the examples. List what they share (layout, spacing, type scale, motion, color use).
2. Pick a palette and a type pairing from the provided fonts.
3. Define them as CSS custom properties in one `:root` block. No hard-coded colors elsewhere.
4. Write a short `DESIGN.md` (10 lines max) with the palette, fonts, spacing scale, and the unique element.

### Required: one unique element
The site needs one signature feature that makes it feel personal. Examples:
- A distinctive hero (large type with a subtle interactive effect).
- A custom cursor or hover behavior.
- An animated diagram that shows a distributed-systems idea (pods, locks, queues).
- An unusual layout grid or section transitions.

Propose two options to the owner. Build the one they choose. Keep it light. It must not hurt speed or readability.

## Page structure (single page, anchored sections)
1. **Hero:** name, one-line title, location, links.
   - Title: "Full-stack engineer — TypeScript, NestJS, Angular, PostgreSQL".
2. **Intro:** 3 to 4 short sentences. Owner supplies or approves the text.
3. **Selected work:** 3 to 4 project cards. Each has: problem, my part, stack, result.
   - Distributed systems work at Nexxen (ad-tech): pod orchestration, PostgreSQL advisory locks. Keep it general.
   - AI-powered investment research pipeline (personal project).
   - Thesis topic: only if the owner confirms it can be public.
4. **Skills:** a plain grouped list. No percentages or progress bars.
5. **Background:** BSc Computer Science (Reichman University). Exchange semester at ZHAW. Part-time MSc Engineering at ZHAW starting September 2026.
6. **Contact:** email (mailto link), GitHub, LinkedIn. Plus a "Download CV (PDF)" button.
7. **Footer:** year and one line. Nothing else.

## Content to confirm with the owner before launch
- Public email address.
- GitHub username and LinkedIn URL.
- Photo: use `profile.jpg`, or no photo.
- Which projects to show, and what may be said publicly about each.
- Final intro text.
- CV PDF file to link (place it in `/assets/`).

## Quality requirements
- Responsive: test at 375px, 768px, and 1440px wide.
- Light and dark mode, only if the design examples support it. Respect `prefers-color-scheme`.
- Respect `prefers-reduced-motion`. Turn off animations for those users.
- Accessibility: semantic HTML, visible focus states, alt text, color contrast of at least 4.5:1, full keyboard use.
- Performance: Lighthouse score of 95 or higher in all four categories.
- SEO basics: `<title>`, meta description, Open Graph tags and image, favicon.
- No console errors. No broken links.

## File layout
```
/
├── index.html
├── css/styles.css
├── js/main.js
├── assets/ (fonts, images, cv.pdf)
├── DESIGN.md
├── README.md
└── .nojekyll
```

## Deployment (document in README)
1. Create a GitHub repo. Push the files to `main`.
2. In repo Settings → Pages, set source to `main`, root folder.
3. The site goes live at `https://<username>.github.io/<repo>/`.
4. Optional: add a custom domain with a `CNAME` file and DNS records.

## Process
1. Read the owner's design inputs. Write `DESIGN.md`. Show it. Wait for approval.
2. Propose two unique-element options. Wait for a choice.
3. Build the page. Preview it locally.
4. Run the quality checks above. Fix all failures.
5. Report: what you built, what is still `TODO`, and the deploy steps.

## Out of scope
Blog, CMS, login, analytics, contact form backend, multi-language, animations that block content.
