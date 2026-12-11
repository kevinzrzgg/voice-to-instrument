// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#1c2740;--surface:#f4f1ea;--text:#1a2030;--accent:#e23b2f;--secondary:#2f6b4f;--on-accent:#fff8f4}body{background:var(--background);color:#f4f1ea}a:focus-visible,button:focus-visible{outline:3px solid #e23b2f;outline-offset:2px}";
