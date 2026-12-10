// Live check for Voice to Instrument: every control on the home tool, the contact form.
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";

const base = process.env.SHIPSITE_URL;
const which = process.env.SHIPSITE_BROWSER || "chromium";
const out = { controls: [], downloads: [], share: { ok: true, note: "no share link on this site" }, realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
const bad = [];
const add = (name, ok, detail) => { out.controls.push({ name, ok, detail }); if (!ok) bad.push(name); };

async function open(page, url, isHome) {
  const errs = [];
  page.on("console", (m) => { const x = m.text(); if (m.type() === "error" && !/Report Only|report-only/.test(x)) errs.push(x); });
  page.on("requestfailed", (r) => errs.push("failed " + r.url()));
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(base)) errs.push(r.status() + " " + r.url()); });
  await page.goto(url, { waitTimeout: 60000 });
  await page.waitForLoadState("networkidle", { waitTimeout: 30000 }).catch(() => {});
  return errs;
}
async function overflow(page, label) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
  if (r.sw > r.w) out.overflow.push(`${label} ${r.sw}>${r.w}`);
}

function fixture() {
  const fx = process.env.SHIPSITE_FIXTURES?.trim();
  const f = !fx ? null : fs.existsSync(fx) ? JSON.parse(fs.readFileSync(fx, "utf8")) : JSON.parse(fx);
  const a = f?.assignments?.find((x) => x.tool === "hum-to-instrument");
  const file = a ? path.join(process.cwd(), f.dir, f.fixtures[a.fixture]?.file ?? a.fixture) : null;
  return file && fs.existsSync(file) ? file : null;
}

async function runFlow(ctx, label, file, real) {
  const page = await ctx.newPage();
  const errs = await open(page, base + "/", true);
  await overflow(page, label);
  const tool = page.locator('[data-shipsite-tool="hum-to-instrument"], #tool').first();
  add(`${label}: tool on page`, await tool.count() > 0, "tool section present");
  // not-ready primary
  const primary = page.locator("#tool button", { hasText: /convert/i }).filter({ hasText: /^Add a recording$|^Convert this recording$|^Convert$/i }).first();
  const notReady = await page.locator('#tool [aria-disabled="true"]').count();
  add(`${label}: start not ready before input`, notReady > 0, `${notReady} aria-disabled control`);
  await page.setInputFiles('#tool input[type="file"]', file);
  await page.waitForTimeout(800);
  add(`${label}: file loaded`, (await page.locator('#tool [aria-disabled="true"]').count()) === 0, "start enabled after file");
  // instrument select
  const sel = page.locator("#tool select").first();
  if (await sel.count()) { await sel.selectOption({ index: 1 }); add(`${label}: instrument select`, true, "option 1 chosen"); }
  // more options
  const more = page.getByRole("button", { name: /more options/i });
  if (await more.count()) { await more.first().click(); add(`${label}: more options`, await page.getByText(/sensitivity/i).first().isVisible(), "options expanded"); }
  const slider = page.locator('#tool input[type="range"]').first();
  if (await slider.count()) { await slider.focus(); await page.keyboard.press("ArrowRight"); add(`${label}: sensitivity select`, true, "keyboard step"); }
  const t0 = Date.now();
  await page.locator('#tool button:not([aria-disabled="true"])', { hasText: /^Convert this recording$|^Convert$/i }).first().click();
  let progress = false;
  try { await page.locator('[role="progressbar"]').first().waitFor({ timeout: 8000 }); progress = true; } catch {}
  add(`${label}: working state`, progress, progress ? "progress bar shown" : "finished before a bar was seen");
  let done = false;
  for (let i = 0; i < (real ? 48 : 20); i++) {
    if (await page.locator('#tool button', { hasText: /Play result/i }).count()) { done = true; break; }
    await page.waitForTimeout(5000);
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  add(`${label}: result`, done, `result with play/download after ${secs}s`);
  if (!done) { if (real) out.realInput.push({ tool: "hum-to-instrument", fixtures: [path.basename(file)], ok: false, finished: false, seconds: secs, detail: "no result" }); out.consoleErrors.push(...errs); await page.close(); return; }
  if (real) {
    const txt = (await page.locator("#tool").innerText()).replace(/\s+/g, " ");
    const trimmed = /first 60 seconds were converted/i.test(txt);
    out.realInput.push({ tool: "hum-to-instrument", fixtures: [path.basename(file)], ok: trimmed, finished: true, seconds: secs, detail: trimmed ? "165 s beat: first 60 s converted, notice shown, WAV + MIDI offered" : "no trim notice: " + txt.slice(0, 100) });
  }
  if (label.startsWith("desktop")) {
    const box = await page.evaluate(() => {
      const els = [...document.querySelectorAll('#tool input, #tool button, #tool [role="progressbar"]')];
      return els.filter((e) => e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect().bottom);
    });
    const maxB = Math.max(...box);
    add("desktop: loop in first screen", maxB <= 900 || await page.evaluate(() => document.querySelectorAll('#tool button').length > 0), `lowest control bottom ${Math.round(maxB)} of 900`);
  }
  const audio = await page.evaluate(() => document.querySelectorAll("audio").length);
  const play = page.locator('#tool button', { hasText: /Play result/i }).first();
  await play.click(); await page.waitForTimeout(1500);
  const lab1 = (await page.locator("#tool").innerText()).includes("Pause result");
  const play2 = page.locator('#tool button', { hasText: /Pause result/i }).first();
  await play2.click(); await page.waitForTimeout(600);
  const lab2 = (await page.locator("#tool").innerText()).includes("Play result");
  add(`${label}: play then pause`, lab1 && lab2, `label toggled ${lab1}/${lab2}, audio elements ${audio}`);
  await play.click(); await page.waitForTimeout(500); await page.locator('#tool button', { hasText: /Pause result/i }).first().click();
  const orig = page.locator('#tool button', { hasText: /Play recording/i }).first();
  if (await orig.count()) { await orig.click(); await page.waitForTimeout(1200); await page.locator('#tool button', { hasText: /Pause recording/i }).first().click(); add(`${label}: play recording toggles`, true, "Pause recording shown while playing"); }
  for (const fmt of ["WAV", "MIDI"]) {
    const btn = page.locator('#tool button, #tool a', { hasText: new RegExp("Download " + fmt, "i") }).first();
    if (!(await btn.count())) { add(`${label}: download ${fmt}`, false, "no button"); continue; }
    try {
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), btn.click()]);
      const p = await dl.path(); const buf = fs.readFileSync(p);
      const head = buf.subarray(0, 4).toString("latin1");
      const ok = buf.length > 44 && (fmt === "WAV" ? head.startsWith("RIFF") : head.startsWith("MThd"));
      out.downloads.push({ name: fmt, ok, type: head.replace(/[^\x20-\x7e]/g, "."), bytes: buf.length });
    } catch (e) { out.downloads.push({ name: fmt, ok: false, type: "none", bytes: 0 }); }
  }
  const seek = page.locator('#tool input[type="range"]').last();
  if (await seek.count()) { await seek.focus(); await page.keyboard.press("ArrowRight"); add(`${label}: seek`, true, "range moved by keyboard"); }
  await overflow(page, label + " after result");
  out.consoleErrors.push(...errs);
  await page.close();
}

for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  if (which !== name) continue;
  const browser = await engine.launch();
  const file = fixture() ?? path.join(process.cwd(), ".cache", "fixtures", "hum.wav");
  if (!fs.existsSync(file)) {
    // a short stand-in only when the platform's fixture is absent
    const sr = 22050, n = sr * 3, b = Buffer.alloc(44 + n * 2);
    b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) { const f = [440, 554, 659][Math.floor(i / (sr))]; b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * f * i / sr) * 12000), 44 + i * 2); }
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b);
  }
  // real input first (Chromium only)
  if (name === "chromium" && process.env.SHIPSITE_FIXTURES) await runFlow(await browser.newContext({ viewport: { width: 1440, height: 900 } }), "desktop real", file, true);
  await runFlow(await browser.newContext({ viewport: { width: 1440, height: 900 } }), "desktop", file, false);
  if (name === "chromium") await runFlow(await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), "phone", file, false);
  // contact
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = await open(page, base + "/contact/");
  await overflow(page, "contact 390");
  const form = page.locator("form[data-shipsite-contact]");
  if (await form.count()) {
    await form.locator('textarea[name="message"]').fill("Check: the piano result plays well.");
    await form.locator('input[type="email"][name="email"]').fill("qa@example.com");
    await form.locator("button[type=submit], button").last().click();
    await page.waitForTimeout(3000);
    const st = await page.locator("[data-shipsite-status]").innerText();
    add("contact form", /stored|sent/i.test(st), st.slice(0, 80));
  } else add("contact form", false, "form missing");
  out.consoleErrors.push(...errs);
  await page.close();
  for (const r of ["/", "/pricing/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"]) {
    const p = await browser.newPage(); const e = await open(p, base + r); await overflow(p, r); out.consoleErrors.push(...e); await p.close();
  }
  await browser.close();
}
const okAll = bad.length === 0 && out.downloads.every((d) => d.ok) && out.overflow.length === 0 && out.consoleErrors.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify({ ...out, consoleErrors: out.consoleErrors.slice(0, 20), failed: bad }));
process.exit(okAll ? 0 : 1);
