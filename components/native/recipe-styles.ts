// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// Night-blue field, pale tool card, gold record button. The geometry is the
// platform's layout kit (app/frame.css); the look is this recipe and globals.css.
export const recipeStyles: string = `:root{
  --background:#f6f1e7;
  --surface:#f6f1e7;
  --text:#1a2030;
  --ink:#1a2030;
  --text-muted:#4a453c;
  --accent:#e2b15a;
  --on-accent:#1a2030;
  --secondary:#7eb8a2;
  --line:#2a3d62;
  --radius:12px;
  --radius-control:10px;
  --font-display:"Bricolage Grotesque", "Segoe UI", sans-serif;
  --font-body:"Literata", Georgia, serif;
}
body{background:#0e1a33;color:#f6f1e7;font-family:var(--font-body)}
h1,h2,h3,.brand-wordmark{font-family:var(--font-display);text-wrap:balance}
.ss-tool,.ss-header-drop,.ss-header-drawer{color:var(--ink);background:var(--surface)}
a:focus-visible,button:focus-visible{outline:3px solid #e2b15a;outline-offset:2px}
`;