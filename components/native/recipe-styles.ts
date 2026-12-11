// The site's own visual recipe. Night indigo field, pale tool card, gold
// record button. Geometry stays in app/frame.css; the look is this file
// plus app/globals.css.
export const recipeStyles: string = `:root{
  --background:#f4f7fc;
  --surface:#f4f7fc;
  --surface-alt:#e7eef8;
  --text:#14233f;
  --ink:#14233f;
  --text-muted:#3d5278;
  --accent:#e8a317;
  --on-accent:#14233f;
  --accent-ink:#14233f;
  --secondary:#2f5eae;
  --secondary-ink:#1e3a6e;
  --line:#2a4a86;
  --radius:12px;
  --radius-control:10px;
  --font-display:"Bricolage Grotesque", "Segoe UI", sans-serif;
  --font-body:"Literata", Georgia, serif;
}
body{background:#1e3a6e;color:#f4f7fc;font-family:var(--font-body)}
h1,h2,h3,.brand-wordmark{font-family:var(--font-display);text-wrap:balance}
.ss-hero-head,.ss-hero-lead{color:#f4f7fc}
.ss-tool,.ss-header-drop,.ss-header-drawer{color:#14233f;background:#f4f7fc}
.ss-primary{background:#e8a317;color:#14233f;border-radius:10px;min-height:52px}
.ss-primary[aria-disabled="true"]{opacity:0.55}
a:focus-visible,button:focus-visible{outline:3px solid #2f5eae;outline-offset:2px}
`;
