// The site's pages below the design's recipe: header, footer, home tool,
// content sections, pricing, contact and legal pages. All tokens come from
// recipe-styles.ts; nothing here redefines the palette.
export const siteStyles: string = `
:root{--font:"Atkinson Hyperlegible",system-ui,sans-serif;--font-display:"Fugaz One",Impact,sans-serif;--display:var(--font-display),var(--font);--ink-2:#3A1F2C;--line:#F3C9DA;--max-prose:82ch;--display-h1:56px;--container:1240px}

.vt-container{box-sizing:border-box;max-width:var(--container);margin:0 auto;padding:0 var(--space-5)}
.vt-skip{position:absolute;left:var(--space-3);top:-60px;z-index:50;background:var(--ink);color:var(--on-field);padding:var(--space-3) var(--space-4);border-radius:var(--radius-control)}
.vt-skip:focus{top:var(--space-3)}
.vt-header{background:var(--accent);color:var(--on-field)}
.vt-header-row{display:flex;align-items:center;gap:var(--space-6);min-height:72px}
.vt-brand{display:inline-flex;align-items:center;gap:var(--space-3);color:inherit;text-decoration:none;font:400 22px/1 var(--display);letter-spacing:.2px}
.vt-brand img{width:34px;height:34px}
.vt-nav{display:flex;align-items:center;gap:var(--space-5)}
.vt-nav a{color:var(--on-field);text-decoration:none;padding:var(--space-2) var(--space-1);border-bottom:2px solid transparent}
.vt-nav a:hover{color:var(--secondary);border-bottom-color:var(--secondary)}
.vt-nav a[aria-current=page]{border-bottom-color:var(--secondary)}
.vt-header-cta{margin-left:auto;color:var(--ink);background:var(--secondary);text-decoration:none;font-weight:700;padding:var(--space-2) var(--space-4);border-radius:var(--radius-control);min-height:40px;display:inline-flex;align-items:center}
.vt-header-cta:hover{background:#FFE08C}
.vt-menu-btn{display:none}
.vt-phone-menu{display:none}
.vt-footer{background:var(--ink);color:var(--on-field);margin-top:var(--space-9);padding:var(--space-8) 0 var(--space-6)}
.vt-footer-grid{display:grid;grid-template-columns:2fr repeat(auto-fit,minmax(160px,1fr));gap:var(--space-7) var(--space-6)}
.vt-footer .vt-brand{color:var(--on-field)}
.vt-footer-brand a[href^=mailto]{display:block;margin-top:var(--space-3);color:var(--secondary)}
.vt-footer-group p{margin:0 0 var(--space-2);font:400 16px/1.3 var(--display);color:var(--secondary)}
.vt-footer-group ul{list-style:none;margin:0;padding:0}
.vt-footer-group li{margin:0 0 var(--space-1)}
.vt-footer-group a{color:var(--on-field);text-decoration:none}
.vt-footer-group a:hover{color:var(--secondary);text-decoration:underline}
.vt-footer-note{margin:var(--space-7) 0 0;padding-top:var(--space-5);font-size:var(--step-small);color:#E7C9D5;max-width:var(--max-prose)}
.vt-hero{padding-top:var(--space-7);padding-bottom:var(--space-5)}
.vt-hero h1{font:400 var(--display-h1)/1.05 var(--display);margin:0;max-width:16ch;color:var(--text)}
.vt-hero .vt-lede{font-size:20px;max-width:60ch;margin:var(--space-4) 0 0;color:var(--ink-2)}
.vt-ctas{display:flex;flex-wrap:wrap;gap:var(--space-3);margin-top:var(--space-5)}
.vt-btn-primary:not(:disabled):not([aria-disabled=true]){background:var(--accent);color:var(--on-field);border-color:var(--accent)}
.vt-btn-primary:not(:disabled):not([aria-disabled=true]):hover{background:#8f1043;border-color:#8f1043}
.vt-btn-primary:not(:disabled):not([aria-disabled=true]):active{background:#6e0c33;border-color:#6e0c33}
main .vt-btn-secondary{color:var(--text);border-color:var(--text)}
.vt-console .vt-btn-secondary{color:var(--on-field);border-color:var(--on-field)}
.vt-console .vt-btn-secondary:hover{background:#3A1F2C;border-color:var(--secondary);color:var(--secondary)}
main .vt-btn-secondary:hover{background:var(--text);color:var(--background);border-color:var(--text)}
.vt-section{padding-top:var(--space-8);padding-bottom:var(--space-8)}
.vt-section h2{font:400 var(--step-h2)/1.2 var(--display);margin:0 0 var(--space-3);max-width:28ch}
.vt-section .vt-body{max-width:var(--max-prose);margin:0 0 var(--space-5);font-size:var(--step-body)}
.vt-section .vt-body p{margin:0 0 var(--space-3)}
.vt-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:var(--space-4);padding:0;list-style:none;margin:0}
.vt-cards li{background:var(--surface);border-radius:var(--radius-card);padding:var(--space-5)}
.vt-cards h3{margin:0 0 var(--space-2);font-size:var(--step-body)}
.vt-cards p{margin:0}
.vt-steps{list-style:none;counter-reset:s;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:var(--space-4)}
.vt-steps li{position:relative;padding-top:var(--space-6)}
.vt-steps li::before{counter-increment:s;content:counter(s);position:absolute;top:0;left:0;width:36px;height:36px;border-radius:50%;background:var(--accent);color:var(--on-field);font:700 18px/36px var(--font);text-align:center}
.vt-steps h3{margin:0 0 var(--space-2);font-size:var(--step-body)}
.vt-steps p{margin:0}
.vt-table-wrap{overflow-x:auto}
.vt-table-wrap caption{text-align:left;font-weight:700;padding:0 0 var(--space-3)}
.vt-table-wrap table{background:var(--surface);border-radius:var(--radius-card);overflow:hidden;font-size:16px}
.vt-table-wrap td{min-width:180px;vertical-align:top}
.vt-faq{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr));gap:var(--space-4) var(--space-7)}
.vt-faq h3{font-size:var(--step-body);margin:0 0 var(--space-2)}
.vt-faq p{margin:0;color:var(--ink-2)}
.vt-closing{background:var(--accent);color:var(--on-field);border-radius:var(--radius-card)}
.vt-closing h2{color:var(--on-field);max-width:none}
.vt-closing p{max-width:var(--max-prose)}
.vt-plain-page{padding:var(--space-7) 0 var(--space-5)}
.vt-plain-page h1{font:400 var(--display-h1)/1.05 var(--display);margin:0}
.vt-plain-page .vt-lede{font-size:20px;color:var(--ink-2);max-width:60ch;margin:var(--space-3) 0 0}
.vt-plain-body{display:grid;grid-template-columns:minmax(0,82ch);margin-top:var(--space-6)}
.vt-plain-body .vt-section{padding-top:var(--space-6);padding-bottom:var(--space-6);border-top:1px solid var(--line)}
.vt-plain-body .vt-section:first-child{border-top:0}
.vt-form{display:grid;gap:var(--space-4);background:var(--surface);padding:var(--space-6);border-radius:var(--radius-card)}
.vt-form label{font-weight:700;display:grid;gap:var(--space-2)}
.vt-form input,.vt-form textarea,.vt-form select{appearance:none;background:var(--on-field);color:var(--text);border:2px solid var(--text);border-radius:var(--radius-control);min-height:48px;padding:var(--space-3) var(--space-4);font:inherit;width:100%;box-sizing:border-box}
.vt-form textarea{min-height:140px}
.vt-form input:hover,.vt-form textarea:hover,.vt-form select:hover{border-color:var(--accent)}
.vt-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:var(--space-4);margin-top:var(--space-5)}
.vt-plan{background:var(--surface);border-radius:var(--radius-card);padding:var(--space-6)}
.vt-plan.is-featured{background:var(--ink);color:var(--on-field)}
.vt-plan h3{margin:0;font:400 22px/1.2 var(--display)}
.vt-price{font:400 44px/1 var(--display);margin:var(--space-4) 0 var(--space-1)}
.vt-plan ul{padding-left:1.2em;margin:var(--space-4) 0 0}
.vt-plan li{margin-bottom:var(--space-2)}
.vt-console{padding:var(--space-6);margin-top:var(--space-5);background:var(--ink);color:var(--on-field);border-radius:var(--radius-card)}
.vt-tool-label{margin:0 0 var(--space-4);font:400 22px/1.2 var(--display);color:var(--secondary)}
.vt-grid{display:grid;grid-template-columns:5fr 6fr;gap:var(--space-6)}
.vt-inputs{display:grid;gap:var(--space-4);align-content:start}
.vt-input-row{display:grid;gap:var(--space-2)}
.vt-record{display:inline-flex;align-items:center;gap:var(--space-3);justify-self:start;background:var(--on-field);color:var(--ink);border:0;border-radius:var(--radius-control);min-height:48px;padding:0 var(--space-5);font:700 18px/1 var(--font);cursor:pointer}
.vt-record:hover{background:var(--secondary)}
.vt-record:active{transform:translateY(1px)}
.vt-record-dot{width:14px;height:14px;border-radius:50%;background:var(--accent)}
.vt-record.is-recording{background:#5A0F2C;color:var(--on-field);min-width:160px}
.vt-record.is-recording .vt-record-dot{background:var(--secondary);animation:vt-blink 1s steps(2) infinite}
@keyframes vt-blink{50%{opacity:.2}}
.vt-dropzone{display:flex;align-items:center;gap:var(--space-4);padding:var(--space-5);cursor:pointer}
.vt-dropzone.has-file{border-style:solid;border-color:var(--secondary)}
.vt-drop-copy{flex:1 1 14rem;min-width:12rem}
.vt-inputs .vt-dropzone{max-width:560px}
.vt-drop-copy p{margin:0;overflow-wrap:anywhere}
.vt-drop-title{font-weight:700}
.vt-drop-body{font-size:var(--step-small);color:#E7C9D5}
.vt-file{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.vt-btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--space-2);min-height:48px;padding:0 var(--space-5);border-radius:var(--radius-control);border:2px solid transparent;font:700 18px/1 var(--font);cursor:pointer;transition:background-color .18s var(--ease),color .18s var(--ease),border-color .18s var(--ease),transform .18s var(--ease)}
.vt-btn-secondary{background:transparent;color:var(--on-field);border-color:var(--on-field)}
.vt-btn-secondary:hover{background:#3A1F2C;border-color:var(--secondary);color:var(--secondary)}
.vt-btn-secondary:active{background:#4A2636;transform:translateY(1px)}
.vt-btn-quiet{background:transparent;color:var(--secondary);min-height:40px;padding:0 var(--space-2);text-decoration:underline;text-underline-offset:3px;justify-self:start}
.vt-btn-quiet:hover{color:#FFE08C}
.vt-choose{flex:none}
.vt-convert{width:100%;min-height:56px;background:var(--accent);color:var(--on-field);border-color:var(--accent)}
.vt-convert:hover{background:#A0144C;border-color:#A0144C}
.vt-convert:active{background:#7E0F3A;transform:translateY(1px)}
.vt-convert[aria-disabled=true]{opacity:.5;cursor:not-allowed}
.vt-convert[aria-disabled=true]:hover{background:var(--accent)}
.vt-convert[aria-busy=true]{background:#5A0F2C;border-color:#5A0F2C}
.vt-field{display:grid;gap:var(--space-2)}
.vt-field label,.vt-seek span{font-weight:700}
.vt-select-wrap{position:relative}
.vt-select-wrap::after{content:"";position:absolute;right:16px;top:50%;width:10px;height:10px;border-right:3px solid var(--secondary);border-bottom:3px solid var(--secondary);transform:translateY(-70%) rotate(45deg);pointer-events:none}
.vt-select-wrap select{width:100%;padding-right:44px}
.vt-options{display:grid;gap:var(--space-4);background:#2A1620;padding:var(--space-4);border-radius:var(--radius-control)}
.vt-hint{margin:0;font-size:var(--step-small);color:#E7C9D5}
.vt-hint:not(.vt-console *){color:var(--text)}
.vt-progress-inline{width:14px;height:14px;border:2px solid var(--on-field);border-top-color:transparent;border-radius:50%;animation:vt-spin .8s linear infinite}
@keyframes vt-spin{to{transform:rotate(360deg)}}
input[type=range]{appearance:none;width:100%;height:28px;background:transparent;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{height:6px;background:#4A2636;border-radius:3px}
input[type=range]::-moz-range-track{height:6px;background:#4A2636;border-radius:3px}
input[type=range]::-webkit-slider-thumb{appearance:none;width:22px;height:22px;margin-top:-8px;border-radius:50%;background:var(--secondary);border:2px solid var(--ink)}
input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--secondary);border:2px solid var(--ink)}
input[type=range]:hover::-webkit-slider-thumb{background:#FFE08C}
input[type=range]:focus-visible{outline:3px solid var(--secondary);outline-offset:2px;border-radius:6px}
.vt-result{min-height:120px;align-self:start}
.vt-landing{color:#B79AA6;margin:0}
.vt-progress{height:14px;background:#3A1F2C;border-radius:7px;overflow:hidden}
.vt-progress span{display:block;height:100%;background:var(--secondary);transition:width .3s var(--ease)}
.vt-stage{font-weight:700;margin:var(--space-3) 0}
.vt-steps-done{list-style:none;margin:0;padding:0;display:grid;gap:var(--space-1);font-size:var(--step-small)}
.vt-steps-done li{color:#9C7F8B}
.vt-steps-done li.is-on,.vt-steps-done li.is-done{color:var(--on-field)}
.vt-steps-done li.is-done::before{content:"✓ ";color:var(--secondary)}
.vt-steps-done li.is-on::before{content:"● ";color:var(--secondary)}
.vt-error{background:#5A0F2C;border-radius:var(--radius-control);padding:var(--space-4)}
.vt-error p{margin:0 0 var(--space-3)}
.vt-error-inline{margin:0;font-size:14px;line-height:1.5;color:#FFB3C7}.vt-notice{color:var(--secondary);font-size:var(--step-small)}
.vt-done{display:grid;gap:var(--space-4);animation:note-in .4s var(--ease) both}
.vt-result-title{margin:0;font:400 22px/1.2 var(--display);color:var(--secondary)}
.vt-roll{width:100%;height:auto;background:#120A0E;border-radius:var(--radius-control)}
.vt-roll-grid{stroke:#3A1F2C;stroke-width:1}
.vt-roll-trace{fill:none;stroke:#7E5A68;stroke-width:1.5}
.vt-roll-note{fill:var(--secondary)}
.vt-figures{display:grid;grid-template-columns:repeat(4,auto);gap:var(--space-5);margin:0;justify-content:start}
.vt-figures dt{font-size:var(--step-small);color:#B79AA6}
.vt-figures dd{margin:0;font:400 24px/1.1 var(--display);color:var(--on-field)}
.vt-players{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-3)}
.vt-players .vt-btn-secondary{background:#3A1F2C}
.vt-seek{display:grid;grid-column:1/-1;gap:var(--space-2)}
.vt-downloads{display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center}
.vt-downloads .vt-btn-secondary{background:#3A1F2C}
.vt-footer,.vt-closing,.vt-header{margin-top:0}
.vt-closing{margin-top:var(--space-9);padding:var(--space-8) clamp(16px,4vw,48px)}
@media (max-width:900px){:root{--display-h1:34px}
.vt-header-row{gap:var(--space-3);flex-wrap:wrap;min-height:60px;padding-top:var(--space-2);padding-bottom:var(--space-2)}
.vt-nav,.vt-header-cta{display:none}
.vt-menu-btn{display:inline-flex;margin-left:auto;align-items:center;min-height:44px;padding:0 var(--space-4);background:transparent;color:var(--on-field);border:2px solid var(--on-field);border-radius:var(--radius-control);font:700 16px/1 var(--font)}
.vt-menu-btn:hover{background:#8f1043}
.vt-phone-menu{display:grid;padding:var(--space-2) var(--space-5) var(--space-4)}
.vt-phone-menu a{color:var(--on-field);text-decoration:none;padding:var(--space-3) 0;border-top:1px solid #D94A80}
.vt-phone-menu a[aria-current=page]{color:var(--secondary)}
.vt-grid,.vt-players{grid-template-columns:1fr}
.vt-console{padding:var(--space-4)}
.vt-figures{grid-template-columns:1fr 1fr;gap:var(--space-4)}
.vt-footer-grid{grid-template-columns:1fr}
.vt-hero{padding-top:var(--space-5)}
.vt-steps{grid-template-columns:1fr}
.vt-hero,.vt-header-row{padding-left:var(--space-5);padding-right:var(--space-5)}
.vt-dropzone{flex-wrap:wrap;gap:var(--space-3)}
.vt-drop-copy{flex:1 1 100%}
.vt-dropzone .vt-btn{width:100%}
.vt-table-wrap td{min-width:0}
}.vt-in-soon{margin:var(--space-3) 0 0;font-size:var(--step-small);font-weight:600}
.vt-in-page{padding-bottom:var(--space-8)}
.vt-in-hero{padding:var(--space-7) 0 var(--space-6)}
.vt-in-hero h1{font:400 var(--display-h1)/1.05 var(--display);margin:0;max-width:20ch;color:var(--text);text-wrap:balance}
.vt-in-hero .vt-in-lede{font-size:20px;line-height:1.5;max-width:60ch;margin:var(--space-4) 0 0;color:var(--ink-2)}
.vt-in-actions{display:flex;flex-wrap:wrap;gap:var(--space-3);margin-top:var(--space-5)}
.vt-in-rates{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-5);margin:var(--space-6) 0 0}
.vt-in-tier{background:var(--surface);border-radius:var(--radius-card);padding:var(--space-6)}
.vt-in-tier h3{margin:0;font:400 var(--step-h2)/1.2 var(--display);color:var(--text)}
.vt-in-price{display:flex;align-items:baseline;gap:var(--space-2);margin:var(--space-4) 0}
.vt-in-amount{font:400 44px/1 var(--display);color:var(--accent);font-variant-numeric:tabular-nums}
.vt-in-per{font-size:16px;color:var(--ink-2)}
.vt-in-way{margin:0 0 var(--space-3);color:var(--ink-2);line-height:1.5}
.vt-in-terms,.vt-in-proof{margin:var(--space-2) 0 0;font-size:var(--step-small);color:var(--ink-2);max-width:68ch;line-height:1.5}
.vt-in-tier ul{margin:0;padding:0;list-style:none;display:grid;gap:var(--space-2)}
.vt-in-tier li{padding-left:1.2em;position:relative;line-height:1.5}
.vt-in-tier li:before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;background:var(--accent)}
.vt-in-tier.is-entry{background:var(--ink);color:var(--on-field)}
.vt-in-tier.is-entry h3,.vt-in-tier.is-entry .vt-in-amount{color:var(--secondary)}
.vt-in-tier.is-entry .vt-in-way,.vt-in-tier.is-entry .vt-in-proof,.vt-in-tier.is-entry .vt-in-per{color:#E7C9D5}
.vt-in-tier.is-entry .vt-in-terms{color:#F6E3EB}
.vt-in-tier.is-entry li:before{background:var(--secondary)}
.vt-in-sec{padding-top:var(--space-7)}
.vt-in-sec h2{margin:0 0 var(--space-4);font:400 var(--step-h2)/1.2 var(--display);color:var(--text);text-wrap:balance}
.vt-in-sec .vt-in-list{margin:0;padding:0;list-style:none;display:grid;gap:var(--space-3);max-width:70ch}
.vt-in-sec .vt-in-list li{line-height:1.6}
.vt-in-sec .vt-in-list li p{margin:0}
.vt-in-rows{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-3)}
.vt-in-closing{background:var(--surface);border-radius:var(--radius-card);padding:var(--space-6);margin-top:var(--space-7);text-align:left}
.vt-in-closing h2{margin:0 0 var(--space-2);font:400 var(--step-h2)/1.2 var(--display);color:var(--text)}
.vt-in-closing p{margin:0;color:var(--ink-2);line-height:1.5}
.vt-in-num{display:inline-block;min-width:1.6em;font-weight:700;color:var(--accent);font-variant-numeric:tabular-nums}
@media (max-width:900px){.vt-in-rates,.vt-in-rows{grid-template-columns:1fr}.vt-in-hero{padding:var(--space-5) 0}}
.vt-account{display:flex;align-items:center;min-height:40px}
.vt-account a,.vt-account button{font-size:var(--step-small)}
.vt-in-rates{grid-template-columns:1.15fr 1fr .85fr;align-items:start}
.vt-in-tier{margin:0}
.vt-in-tier h2{margin:0 0 var(--space-4);font:400 var(--step-h2)/1.2 var(--display);color:var(--text)}
.vt-in-rows{display:grid;gap:var(--space-4)}
.vt-in-rows li{padding:var(--space-4);border-radius:var(--radius-card);background:var(--background);line-height:1.5;display:grid;gap:var(--space-2)}
.vt-in-rows li:before{display:none}
.vt-in-rows li.is-entry{background:var(--ink);color:#F6E3EB}
	.vt-in-rows li.is-entry .vt-in-amount{color:var(--secondary)}
	.vt-in-rows li.is-entry .vt-in-terms,.vt-in-rows li.is-entry .vt-in-proof{color:#F6E3EB}
.vt-in-rows .vt-btn{justify-self:start;min-width:200px}
.vt-in-rows .vt-btn-secondary{color:var(--text)}
.vt-in-amount{font:400 var(--step-h1)/1.1 var(--display);font-variant-numeric:tabular-nums}
.vt-in-per,.vt-in-way{display:block;font-size:var(--step-small);color:inherit}
.vt-in-way{font-weight:700}
.vt-in-billed{margin:0;font-size:var(--step-small)}
.vt-in-free{display:grid;gap:var(--space-3)}
.vt-in-free p{margin:0}
.vt-in-terms{max-width:70ch}
.vt-in-closing{display:grid;gap:var(--space-4);justify-items:start}
@media (max-width:1100px){.vt-in-rates{grid-template-columns:1fr 1fr}.vt-in-free{grid-column:1/-1}}
@media (max-width:700px){.vt-in-rates{grid-template-columns:1fr}.vt-in-rows .vt-btn{justify-self:stretch;min-width:0}}
.vt-in-rows .vt-btn:focus-visible,.vt-account a:focus-visible,.vt-account button:focus-visible{outline:3px solid var(--secondary);outline-offset:2px}
/* pricing: tiers share one column line, prices never wrap */
.vt-in-rates{grid-template-columns:repeat(3,minmax(0,1fr))}
.vt-in-price{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:var(--space-3) 0}
.vt-in-price .vt-in-amount{white-space:nowrap}
.vt-in-tier .vt-btn{margin-top:var(--space-4);white-space:normal;text-align:center}
.vt-in-free{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,2fr);gap:var(--space-5);align-items:start;background:var(--surface);border-radius:var(--radius-card);padding:var(--space-6)}
.vt-in-free h2{margin:0}
.vt-in-free p{max-width:70ch}
@media (max-width:900px){.vt-in-rates{grid-template-columns:1fr}.vt-in-free{grid-template-columns:1fr}}
`;
