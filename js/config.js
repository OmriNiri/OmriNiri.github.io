// Site-wide constants for JavaScript features. Edit here, not in feature files.
// index.html holds the same links as static markup (for no-JS and SEO);
// `npm run check` verifies the two stay in sync.

export const SITE = {
  name: 'Omri Niri',
  email: 'omrin23@gmail.com',
  github: 'https://github.com/OmriNiri',
  linkedin: 'https://www.linkedin.com/in/omri-niri-620643231',
  cv: 'assets/cv/omri-niri-cv.pdf',
};

// Command palette entries: [group, title, subtitle, href | 'copy', icon, extra keywords]
export const SEARCH_ITEMS = [
  ['Sections', 'About', 'Who I am', '#about', 'hash', 'intro me zhaw'],
  ['Sections', 'Selected work', 'Projects and case studies', '#work', 'hash', 'projects portfolio'],
  ['Sections', 'Skills', 'Tools I use every day', '#skills', 'hash', 'stack tech'],
  ['Sections', 'Background', 'Experience timeline', '#background', 'hash', 'cv experience career'],
  ['Sections', 'Contact', 'Get in touch', '#contact', 'hash', 'email reach hire'],
  ['Projects', 'Coordinated jobs across pods & databases', 'Nexxen · PostgreSQL advisory locks', '#project-nexxen', 'box', 'nexxen postgres advisory lock pods cron kafka privacy projects'],
  ['Projects', 'Cited RAG with Evals', 'pgvector · evals · citations', '#project-rag', 'box', 'rag llm ai pgvector ollama evals projects'],
  ['Links & actions', 'GitHub', 'github.com/OmriNiri', SITE.github, 'ext', 'code repos'],
  ['Links & actions', 'LinkedIn', 'Profile', SITE.linkedin, 'ext', 'social'],
  ['Links & actions', 'Email', SITE.email, 'mailto:' + SITE.email, 'mail', 'contact mail'],
  ['Links & actions', 'Copy email address', SITE.email, 'copy', 'copy', 'clipboard contact'],
  ['Links & actions', 'Download CV (PDF)', 'Résumé', SITE.cv, 'down', 'resume cv'],
];
