// The site's own API: sign-in (Google), payments (Stripe), saved works and the contact form.
// Every route answers the backend contract's codes; a service whose key the owner has not
// added yet answers its honest not-connected state and turns on by itself once it is there.

const SESSION_COOKIE = "shipsite_session";
const SESSION_DAYS = 30;
const PAID_TIERS = ["plus", "plus-annual", "studio", "studio-annual"];
const TIER_OF = { plus: "plus", plus_yearly: "plus-annual", "plus-annual": "plus-annual", studio: "studio", studio_yearly: "studio-annual", "studio-annual": "studio-annual" };
const BASE_PLAN = { plus: "plus", "plus-annual": "plus", studio: "studio", "studio-annual": "studio" };
// The pricing contract's limits, keyed by base plan. An annual tier shares its monthly twin.
const LIMITS = {
  free: { conversions_per_month: 0, max_seconds: 20, instruments: 3, saved_works: 0 },
  plus: { conversions_per_month: 200, max_seconds: 60, instruments: 7, saved_works: 30 },
  studio: { conversions_per_month: 600, max_seconds: 180, instruments: 14, saved_works: 200 },
};
const CONTACT_PER_HOUR = 5;
const enc = new TextEncoder();

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const fail = (status, error) => json({ error }, status);
const now = () => new Date().toISOString();
const sha = async (text) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text))), (b) => b.toString(16).padStart(2, "0")).join("");
const randomId = (bytes = 16) => crypto.getRandomValues(new Uint8Array(bytes)).reduce((s, b) => s + b.toString(16).padStart(2, "0"), "");
const isScript = (request) => (request.headers.get("accept") || "").includes("application/json") || request.headers.get("sec-fetch-mode") === "cors";

export function hasGoogle(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
export function paymentKey(env) {
  const live = env.SHIPSITE_ENVIRONMENT === "production";
  const key = live ? env.PAYMENT_SECRET_KEY : env.PAYMENT_TEST_SECRET_KEY;
  return key || null;
}
function prices(env) {
  try { return JSON.parse(env.PAYMENT_PRICES || "{}"); } catch { return {}; }
}
function stripe(env, path, form) {
  const key = paymentKey(env);
  if (!key) return Promise.resolve(null);
  const body = form instanceof FormData ? form : new URLSearchParams(form || {});
  return fetch(`https://api.stripe.com/v1${path}`, { method: "POST", headers: { authorization: `Bearer ${key}` }, body }).then((r) => r.json());
}

function cookie(request, name) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}
function sessionCookie(value, maxAge) {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

async function currentUser(request, env) {
  const token = cookie(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const row = await env.DB.prepare("SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .bind(await sha(token), now()).first();
  return row || null;
}

async function planOf(env, user) {
  const base = BASE_PLAN[user?.plan] || "free";
  const plan = user?.status === "active" && LIMITS[base] ? user.plan : "free";
  return { plan: plan === "free" ? "free" : base, limits: LIMITS[base], status: user?.status || "none" };
}

async function withPlan(env, user) {
  if (!user) return { ...user, plan: "free", status: "none" };
  const p = await env.DB.prepare("SELECT plan, status, stripe_customer_id, stripe_subscription_id, pending_session_id, pending_plan, pending_at FROM plans WHERE user_id = ?").bind(user.id).first();
  return { ...user, ...(p || { plan: "free", status: "none" }) };
}

// ---- auth ----
async function authConfig(_request, env) {
  return json({ sign_in_ready: hasGoogle(env) });
}
async function googleStart(request, env) {
  const url = new URL(request.url);
  const returnTo = url.searchParams.get("return_to") || "/";
  const safeReturn = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";
  if (!hasGoogle(env)) {
    if (isScript(request)) return fail(409, "google_auth_not_configured");
    return Response.redirect(new URL(`/?sign_in=google_auth_not_configured`, url.origin), 302);
  }
  const state = randomId();
  const redirect = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  redirect.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    response_type: "code",
    scope: "openid email profile",
    state,
    redirect_uri: `${url.origin}/api/auth/google/callback`,
    access_type: "online",
    prompt: "select_account",
  }).toString();
  return new Response(null, { status: 302, headers: { location: redirect.toString(), "set-cookie": `${sessionCookie(`${state}|${safeReturn}`, 600)}`.replace(SESSION_COOKIE, "shipsite_oauth") } });
}
async function googleCallback(request, env) {
  const url = new URL(request.url);
  const saved = cookie(request, "shipsite_oauth");
  const [state, returnTo = "/"] = (saved || "").split("|");
  if (!saved || !url.searchParams.get("state") || url.searchParams.get("state") !== state) return fail(400, "invalid_state");
  if (!url.searchParams.get("code")) return fail(400, "missing_code");
  const token = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: url.searchParams.get("code"), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: "authorization_code" }),
  }).then((r) => r.json());
  if (!token.id_token) return fail(502, "google_token_failed");
  const claims = JSON.parse(atob(token.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  if (!claims.email) return fail(502, "google_token_failed");
  const id = "u_" + (await sha(claims.email)).slice(0, 24);
  await env.DB.prepare("INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name")
    .bind(id, claims.email.toLowerCase(), claims.name || null, now()).run();
  const session = randomId(24);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now()),
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(await sha(session), id, expires),
  ]);
  return new Response(null, { status: 302, headers: { location: returnTo, "set-cookie": `${sessionCookie(session, SESSION_DAYS * 86400)}, ${sessionCookie("", 0).replace(SESSION_COOKIE, "shipsite_oauth")}` } });
}
async function authMe(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ signed_in: false, email: null, plan: "free", limits: LIMITS.free });
  const p = await planOf(env, await withPlan(env, user));
  return json({ signed_in: true, email: user.email, name: user.name, plan: p.plan, status: p.status, limits: p.limits });
}
async function logout(request, env) {
  const token = cookie(request, SESSION_COOKIE);
  const user = await currentUser(request, env);
  if (!user) return fail(401, "not_signed_in");
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha(token)).run();
  return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
}

// ---- payments ----
async function checkout(request, env) {
  const url = new URL(request.url);
  const plan = TIER_OF[url.searchParams.get("plan")];
  if (!plan) return fail(400, "bad_plan");
  if (!paymentKey(env)) return fail(503, "payment_not_connected");
  const user = await currentUser(request, env);
  if (!user) {
    if (isScript(request)) return fail(401, "not_signed_in");
    return Response.redirect(new URL(`/api/auth/google/start?return_to=${encodeURIComponent(url.pathname + url.search)}`, url.origin), 302);
  }
  const price = prices(env)[plan];
  if (!price?.id) return fail(503, "payment_not_connected");
  const row = await withPlan(env, user);
  const fresh = row.pending_session_id && row.pending_plan === plan && row.pending_at && Date.now() - Date.parse(row.pending_at) < 864e5;
  if (fresh) {
    const old = await stripe(env, `/checkout/sessions/${encodeURIComponent(row.pending_session_id)}`);
    if (old?.url && old.status === "open") return json({ url: old.url });
  }
  const lifetime = plan === "plus-lifetime";
  const session = await stripe(env, "/checkout/sessions", {
    mode: lifetime ? "payment" : "subscription",
    line_items: JSON.stringify([{ price: price.id, quantity: 1 }]),
    customer_email: user.email,
    ...(row.stripe_customer_id ? { customer: row.stripe_customer_id } : {}),
    client_reference_id: user.id,
    success_url: `${url.origin}${url.searchParams.get("return_to")?.startsWith("/") ? url.searchParams.get("return_to") : "/"}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${url.origin}/pricing/?checkout=cancelled`,
    metadata: { user_id: user.id, plan, shipsite_project_id: env.SHIPSITE_PROJECT_ID || "", shipsite_tier_id: plan },
    subscription_data: lifetime ? {} : { metadata: { user_id: user.id, plan } },
    allow_promotion_codes: "true",
  });
  if (!session?.id) return fail(502, "checkout_failed");
  await env.DB.prepare("INSERT INTO plans (user_id, plan, status, pending_session_id, pending_plan, pending_at, updated_at) VALUES (?, 'free', 'none', ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET pending_session_id = excluded.pending_session_id, pending_plan = excluded.pending_plan, pending_at = excluded.pending_at")
    .bind(user.id, session.id, plan, now(), now()).run();
  return json({ url: session.url });
}
async function payReturn(request, env) {
  const id = new URL(request.url).searchParams.get("session_id") || "";
  if (!paymentKey(env)) return fail(503, "payment_not_connected");
  if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return fail(400, "bad_session");
  const session = await stripe(env, `/checkout/sessions/${id}`);
  if (!session?.id) return fail(400, "bad_session");
  if (session.payment_status === "paid") return json({ status: "paid", plan: session.metadata?.plan || null });
  if (session.status === "open") return json({ status: "open" });
  return json({ status: "processing" });
}
async function verifyStripe(request, env, body) {
  const secret = env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return null;
  const sig = request.headers.get("stripe-signature") || "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=").map((s) => s.trim())));
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return null;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const bytes = (hex) => Uint8Array.from((hex.match(/../g) || []).map((h) => parseInt(h, 16)));
  const signed = enc.encode(`${parts.t}.${body}`);
  for (const candidate of (parts.v1 || "").split(" ")) {
    if (candidate && (await crypto.subtle.verify("HMAC", key, bytes(candidate), signed))) return parts;
  }
  return null;
}
async function webhook(request, env) {
  if (!paymentKey(env)) return fail(503, "payment_not_connected");
  const body = await request.text();
  const sig = await verifyStripe(request, env, body);
  if (!sig) return fail(400, "invalid_signature");
  let event;
  try { event = JSON.parse(body); } catch { return fail(400, "invalid_signature"); }
  const type = event.type || "";
  const obj = event.data?.object || {};
  const meta = { ...(obj.subscription?.metadata || {}), ...(obj.metadata || {}) };
  const userId = meta.user_id || obj.client_reference_id;
  const plan = PAID_TIERS.includes(meta.plan) ? meta.plan : null;
  const customerId = obj.customer || obj.subscription?.customer || null;
  const refunded = type === "charge.refunded" && typeof obj.amount_refunded === "number";
  const amount = typeof obj.amount_total === "number" ? obj.amount_total : typeof obj.amount_paid === "number" ? obj.amount_paid : refunded ? obj.amount_refunded : null;
  const insertOrder = async (status) => {
    if (!userId || !plan || amount === null) return true;
    try {
      await env.DB.prepare("INSERT INTO orders (id, user_id, plan, amount_usd, status, stripe_event_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind("o_" + randomId(10), String(userId), plan, Math.round(amount), status, event.id, now()).run();
    } catch (e) {
      if (String(e).includes("UNIQUE")) return false; // already applied: answer 200 without applying twice
      throw e;
    }
    return true;
  };
  let fresh = true;
  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
    fresh = await insertOrder(obj.payment_status === "paid" ? "paid" : "processing");
    if (fresh && userId && plan) {
      const subscription = obj.subscription || null;
      await env.DB.prepare("INSERT INTO plans (user_id, plan, stripe_customer_id, stripe_subscription_id, status, updated_at) VALUES (?, ?, ?, ?, 'active', ?) ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, status = 'active', stripe_customer_id = coalesce(excluded.stripe_customer_id, plans.stripe_customer_id), stripe_subscription_id = excluded.stripe_subscription_id, pending_session_id = NULL, updated_at = excluded.updated_at")
        .bind(String(userId), plan, customerId ? String(customerId) : null, subscription ? String(subscription) : null, now()).run();
    }
  } else if (type === "invoice.paid" && obj.subscription) {
    const metaPlan = obj.subscription?.metadata?.plan || (await env.DB.prepare("SELECT plan FROM plans WHERE stripe_subscription_id = ?").bind(String(obj.subscription)).first()?.plan);
    if (metaPlan && PAID_TIERS.includes(metaPlan)) { meta.plan = metaPlan; }
    fresh = await insertOrder("paid");
  } else if (type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
    const sub = String(obj.id);
    const status = type.endsWith("deleted") ? "canceled" : ["active", "past_due", "trialing", "unpaid"].includes(obj.status) ? obj.status : "active";
    await env.DB.prepare("UPDATE plans SET status = ?, updated_at = ? WHERE stripe_subscription_id = ?").bind(status, now(), sub).run();
  } else if (type === "charge.refunded") {
    const tier = customerId ? (await env.DB.prepare("SELECT plan FROM plans WHERE stripe_customer_id = ?").bind(String(customerId)).first()?.plan) : null;
    if (PAID_TIERS.includes(tier)) { meta.plan = tier; fresh = await insertOrder("refunded"); }
  }
  return json({ received: true });
}
async function payPlan(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  if (sessionId) {
    if (!env.DB) return json({ status: "pending", plan: null, paid: false });
    const order = await env.DB.prepare("SELECT plan, status FROM orders WHERE stripe_session_id = ?").bind(sessionId).first();
    if (!order) return json({ status: "pending", plan: null, paid: false });
    const status = order.status === "refunded" ? "refunded" : order.status === "canceled" ? "canceled" : order.status === "paid" ? "active" : "pending";
    return json({ status, plan: order.plan || null, paid: status === "active" });
  }
  const user = await currentUser(request, env);
  const p = await planOf(env, await withPlan(env, user));
  const paid = p.plan !== "free";
  const plans = {};
  for (const id of ["free", "plus", "plus-annual", "studio", "studio-annual"]) {
    plans[id] = { limits: LIMITS[BASE_PLAN[id] || id] };
  }
  return json({ paid, plan: paid ? p.plan : null, limits: p.limits, used: { conversions_per_month: 0 }, status: p.status, plans });
}
const PLAN_AMOUNTS = {
  "plus-monthly": { amount_usd: 12, interval: "month", intro_amount_usd: 1, intro_period_months: 1 },
  "studio-monthly": { amount_usd: 29, interval: "month" },
  "plus-annual": { amount_usd: 120, interval: "year" },
  "studio-annual": { amount_usd: 290, interval: "year" },
};
async function payStatus(_request, env) {
  const key = paymentKey(env);
  const catalog = Object.entries(PLAN_AMOUNTS).map(([id, plan]) => ({ id, ...plan }));
  return json({ keysBound: Boolean(key), mode: key ? (/^sk_live_|^rk_live_/.test(key) ? "live" : "test") : null, project: env.SHIPSITE_PROJECT_ID || null, products: Object.fromEntries(Object.entries(prices(env)).map(([k, v]) => [k, v.id || v])), catalog });
}
async function portal(request, env) {
  if (!paymentKey(env)) return fail(503, "payment_not_connected");
  const row = await withPlan(env, await currentUser(request, env));
  if (!row?.stripe_customer_id) return fail(404, "no_billing_account");
  const session = await stripe(env, "/billing_portal/sessions", { customer: row.stripe_customer_id, return_url: new URL(request.url).origin + "/pricing/" });
  if (!session?.url) return fail(502, "portal_failed");
  return json({ url: session.url });
}

// ---- contact ----
async function contact(request, env) {
  if (!env.DB) return fail(503, "storage_not_connected");
  let data;
  try {
    const ct = request.headers.get("content-type") || "";
    if (ct.includes("multipart/form-data") || ct.includes("application/x-www-form-urlencoded")) { data = Object.fromEntries((await request.formData()).entries()); }
    else data = await request.json();
  } catch { return fail(400, "missing_field"); }
  const name = String(data?.name ?? "").trim().slice(0, 120);
  const email = String(data?.email ?? "").trim().slice(0, 200);
  const message = String(data?.message ?? "").trim().slice(0, 5000);
  if (!email || !message) return fail(400, "missing_field");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "missing_field");
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await sha(`${env.SHIPSITE_PROJECT_ID || ""}:${ip}`);
  const since = new Date(Date.now() - 36e5).toISOString();
  let recent = 0;
  try {
    const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM shipsite_contact_messages WHERE ip_hash = ? AND created_at > ?").bind(ipHash, since).first();
    recent = row?.count || 0;
  } catch {
    recent = 0;
  }
  if (recent >= CONTACT_PER_HOUR) return fail(429, "rate_limited");
  const id = "msg_" + randomId(8);
  const created = now();
  const pagePath = String(data?.path ?? "/contact/").slice(0, 200) || "/contact/";
  const visitor = name || "Visitor";
  const payload = JSON.stringify({ name: visitor, email, message });
  // The live table is id, name, email, message, ip_hash, created_at. path and payload
  // exist only after migration 0006, so a missing column must not drop the message.
  try {
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, name, email, message, ip_hash, created_at, path, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, visitor, email, message, ipHash, created, pagePath, payload).run();
  } catch {
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, name, email, message, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, visitor, email, message, ipHash, created).run();
  }
  return json({ ok: true });
}

// ---- analytics events and conversion proof ----
// A browser event is evt_ + 16 hex. Payment events (purchase, refund, checkout_*)
// are written by the Worker itself with evs_ and are never accepted here.
const BROWSER_EVENT = new Set(["page_view", "tool_open", "tool_job", "output_showcase", "paywall_view", "checkout_click", "task_start", "task_complete", "task_error", "export", "paywall_shown", "cta_click"]);
const PAYMENT_EVENT = /^(purchase|refund|checkout_started|checkout_completed|checkout_abandoned)$/;

async function siteEvents(request, env) {
  if (!env.DB) return fail(503, "storage_not_connected");
  let body;
  try { body = await request.json(); } catch { return fail(400, "bad_event"); }
  const list = Array.isArray(body?.events) ? body.events.slice(0, 20) : body?.name ? [body] : [];
  if (!list.length) return fail(400, "bad_event");
  const stmt = env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, ip_hash, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await sha(`${env.SHIPSITE_PROJECT_ID || ""}:${ip}`);
  const batch = [];
  for (const item of list) {
    const name = String(item?.name ?? "");
    if (!BROWSER_EVENT.has(name) || PAYMENT_EVENT.test(name)) continue;
    const id = /^evt_[0-9a-f]{16}$/.test(String(item?.id ?? "")) ? String(item.id) : "evt_" + randomId(8);
    const at = String(item?.occurred_at ?? item?.at ?? "");
    const when = Number.isNaN(Date.parse(at)) ? now() : new Date(at).toISOString();
    const props = item?.props && typeof item.props === "object" ? { ...item.props } : {};
    delete props.email;
    if (name === "tool_job" && props.outcome !== "success" && props.outcome !== "error") props.outcome = "error";
    if (name === "output_showcase" && props.consent !== "yes") continue;
    const path = String(item?.path ?? "/").slice(0, 200) || "/";
    const sid = typeof item?.sid === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(item.sid) ? item.sid : (typeof body.sid === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(body.sid) ? body.sid : null);
    batch.push(stmt.bind(id, name, path, JSON.stringify(props).slice(0, 4000), ipHash, when, sid));
  }
  if (!batch.length) return fail(400, "bad_event");
  await env.DB.batch(batch);
  return json({ ok: true, stored: batch.length });
}

async function conversionProof(env) {
  const empty = { usage: "off", testimonials: "off", showcase: "off", results_7d: 0, comments: [] };
  if (!env.DB) return json(empty);
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  let results = 0;
  try {
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM shipsite_events WHERE name = 'tool_job' AND occurred_at >= ? AND json_extract(props, '$.outcome') = 'success' AND COALESCE(json_extract(props, '$.probe'), 0) != 1"
    ).bind(since).first();
    results = Number(row?.count || 0);
  } catch {
    return json(empty);
  }
  let comments = [];
  try {
    const { results: rows } = await env.DB.prepare(
      "SELECT props FROM shipsite_events WHERE name = 'output_showcase' AND occurred_at >= ? AND json_extract(props, '$.consent') = 'yes' ORDER BY occurred_at DESC LIMIT 12"
    ).bind(since).all();
    comments = (rows || []).map((row) => {
      const props = JSON.parse(row.props || "{}");
      const text = String(props.comment || props.text || "").trim().slice(0, 280);
      if (!text) return null;
      return { text, name: props.name ? String(props.name).slice(0, 60) : null };
    }).filter(Boolean);
  } catch { comments = []; }
  return json({
    usage: results > 0 ? "live" : "off",
    testimonials: comments.length ? "live" : "off",
    showcase: "off",
    results_7d: results,
    comments,
  });
}

// ---- saved works ----
const WORK_LIMIT_BYTES = 60 * 1024 * 1024;
async function works(request, env, id) {
  const user = await currentUser(request, env);
  if (!user) return fail(401, "not_signed_in");
  if (!env.DB || !env.WORKS) return fail(503, "storage_not_connected");
  const plan = await planOf(env, await withPlan(env, user));
  const own = () => env.DB.prepare("SELECT * FROM works WHERE id = ? AND user_id = ?").bind(id, user.id);
  if (request.method === "GET") {
    const { results } = await env.DB.prepare("SELECT id, name, instrument, duration_seconds, created_at FROM works WHERE user_id = ? ORDER BY created_at DESC LIMIT 500").bind(user.id).all();
    return json({ works: results || [], limit: plan.limits.saved_works });
  }
  if (request.method === "DELETE") {
    const row = await own().first();
    if (!row) return fail(404, "not_found");
    for (const key of [row.r2_key_recording, row.r2_key_render]) if (key) await env.WORKS.delete(key);
    await env.DB.prepare("DELETE FROM works WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  if (request.method === "PUT") {
    const row = await own().first();
    if (!row) return fail(404, "not_found");
    let body;
    try { body = await request.json(); } catch { return fail(400, "bad_name"); }
    const name = String(body?.name ?? "").trim().slice(0, 120);
    if (!name) return fail(400, "bad_name");
    await env.DB.prepare("UPDATE works SET name = ? WHERE id = ?").bind(name, id).run();
    return json({ ok: true });
  }
  if (request.method === "POST") {
    const key = request.headers.get("idempotency-key");
    if (key) {
      const prior = await env.DB.prepare("SELECT id FROM works WHERE user_id = ? AND idempotency_key = ?").bind(user.id, key.slice(0, 128)).first();
      if (prior) return json({ id: prior.id, saved_works: plan.limits.saved_works, limit: plan.limits.saved_works, reused: true });
    }
    const form = await request.formData();
    const name = String(form.get("name") ?? "").trim().slice(0, 120);
    const instrument = String(form.get("instrument") ?? "piano").slice(0, 40);
    const duration = Math.max(0, Math.min(3600, Number(form.get("duration_seconds")) || 0));
    if (!name) return fail(400, "bad_name");
    const { count } = await env.DB.prepare("SELECT COUNT(*) AS count FROM works WHERE user_id = ?").bind(user.id).first();
    if ((count || 0) >= plan.limits.saved_works) return fail(402, "plan_limit_reached");
    const workId = "w_" + randomId(5);
    const keys = {};
    for (const field of ["recording", "render"]) {
      const file = form.get(field);
      if (typeof file === "object" && file && file.size > 0) {
        if (file.size > WORK_LIMIT_BYTES) return fail(413, "file_too_large");
        keys[field] = `works/${user.id}/${workId}/${field}`;
        await env.WORKS.put(keys[field], file.stream(), { httpMetadata: { contentType: file.type || "application/octet-stream" } });
      }
    }
    await env.DB.prepare("INSERT INTO works (id, user_id, name, instrument, duration_seconds, r2_key_recording, r2_key_render, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(workId, user.id, name, instrument, duration, keys.recording || null, keys.render || null, key ? key.slice(0, 128) : null, now()).run();
    const saved = ((count || 0) + 1);
    return json({ id: workId, saved_works: saved, limit: plan.limits.saved_works }, 201);
  }
  return fail(405, "method_not_allowed");
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method;
  try {
    if (path === "/api/auth/config" && method === "GET") return await authConfig(request, env);
    if (path === "/api/auth/google/start" && method === "GET") return await googleStart(request, env);
    if (path === "/api/auth/google/callback" && method === "GET") return await googleCallback(request, env);
    if (path === "/api/auth/me" && method === "GET") return await authMe(request, env);
    if (path === "/api/auth/logout" && method === "POST") return await logout(request, env);
    if (path === "/api/pay/checkout" && method === "GET") return await checkout(request, env);
    if (path === "/api/pay/return" && method === "GET") return await payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return await webhook(request, env);
    if (path === "/api/pay/plan" && method === "GET") return await payPlan(request, env);
    if (path === "/api/pay/status" && method === "GET") return await payStatus(request, env);
    if (path === "/api/pay/portal" && method === "GET") return await portal(request, env);
    if ((path === "/api/contact" || path === "/api/_site/contact") && method === "POST") return await contact(request, env);
    if (path === "/api/_site/events" && method === "POST") return await siteEvents(request, env);
    if (path === "/api/conversion-proof" && method === "GET") return await conversionProof(env);
    if (path === "/api/works" && ["GET", "POST"].includes(method)) return await works(request, env, null);
    const work = path.match(/^\/api\/works\/([A-Za-z0-9_-]+)$/);
    if (work && ["PUT", "DELETE"].includes(method)) return await works(request, env, work[1]);
    return fail(404, "not_found");
  } catch (error) {
    console.error(`api-error:${path}`, error?.message || error);
    return fail(503, "service_unavailable");
  }
}
