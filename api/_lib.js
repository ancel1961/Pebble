// Shared helpers: Clerk sign-in checks, plan storage on the Clerk user, and Gumroad license checks.
// No SDKs: plain fetch and Node crypto, so nothing needs installing.
import crypto from 'node:crypto';

export const PLANS = {
  month: { name: 'Monthly', usd: 14.99, env: 'MONTH' },
  quarter: { name: 'Every 3 months', usd: 39.99, env: 'QUARTER' },
  year: { name: 'Yearly', usd: 149, env: 'YEAR' },
  // No longer sold; kept so anyone who bought it keeps access.
  life: { name: 'Lifetime', usd: 1199, env: 'LIFE', legacy: true },
  // A one-time gift: a year of Pocketstone for someone else, started when they link the key.
  gift: { name: 'Gift year', usd: 149, env: 'GIFT', legacy: true, days: 365 },
};
export const SELLING = Object.keys(PLANS).filter(k => !PLANS[k].legacy);
// The 3-month and yearly plans start with a 7-day trial in Gumroad's checkout. This length is kept for older in-app trials.
export const TRIAL_DAYS = 7;
// Gumroad product ids and checkout links for each plan, set in Vercel.
export const product = k => String(process.env['GUMROAD_' + PLANS[k].env + '_ID'] || '').trim();
export const checkoutUrl = k => String(process.env['GUMROAD_' + PLANS[k].env + '_URL'] || '').trim();
export const gumroadReady = () => SELLING.every(k => product(k) && /^https:\/\//.test(checkoutUrl(k)));

// AI credits. 1 credit = 1 cent of real Gemini cost, so a typical answer uses about 1 to 2 credits.
// Plans include a monthly allowance; extra packs sell at 5¢ and 4¢ a credit (500 for $25, 2,000 for $79).
export const CREDIT_USD = 0.01;
export const MONTHLY = { month: 300, quarter: 300, year: 300, life: 300, gift: 300, trial: 50 };
export const PACKS = {
  p500: { name: '500 AI credits', credits: 500, usd: 25, env: 'PACK500' },
  p2000: { name: '2,000 AI credits', credits: 2000, usd: 79, env: 'PACK2000' },
};
export const packProduct = k => String(process.env['GUMROAD_' + PACKS[k].env + '_ID'] || '').trim();
export const packUrl = k => String(process.env['GUMROAD_' + PACKS[k].env + '_URL'] || '').trim();
// Paid-tier Gemini prices in USD per million tokens (thinking counts as output). The highest current rate is used for every model.
const RATE_IN = Number(process.env.AI_RATE_IN || 1.5), RATE_OUT = Number(process.env.AI_RATE_OUT || 7.5);
export function creditsFor(usage) {
  const u = usage || {};
  const inT = Number(u.promptTokenCount || 0), outT = Number(u.candidatesTokenCount || 0) + Number(u.thoughtsTokenCount || 0);
  const usd = (inT * RATE_IN + outT * RATE_OUT) / 1e6;
  return Math.max(0.1, Math.round(usd / CREDIT_USD * 100) / 100);
}
const monthKey = () => new Date().toISOString().slice(0, 7);
// Works out a user's credit balance from their stored metadata.
export function balance(plan, m) {
  if (plan === 'owner') return { unlimited: true, left: 1e9, monthly: 0, usedMonth: 0, extra: 0 };
  const monthly = MONTHLY[plan] || 0;
  const ai = m.ai || {};
  const usedMonth = ai.m === monthKey() ? Number(ai.used || 0) : 0;
  const extra = Math.max(0, Number(ai.bonus || 0) - Number(ai.bonusUsed || 0));
  const left = Math.max(0, monthly - usedMonth) + extra;
  const d = new Date(); const resets = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1000;
  return { unlimited: false, left: Math.round(left * 10) / 10, monthly, usedMonth: Math.round(usedMonth * 10) / 10, extra: Math.round(extra * 10) / 10, resets };
}
// Takes credits for one AI answer: this month's allowance first, then extra pack credits.
export async function charge(userId, plan, cost) {
  if (plan === 'owner') return null;
  const u = await getUser(userId);
  const m = u.meta.pebble || {};
  const ai = { ...(m.ai || {}) };
  const mk = monthKey();
  if (ai.m !== mk) { ai.m = mk; ai.used = 0; }
  const monthlyLeft = Math.max(0, (MONTHLY[plan] || 0) - ai.used);
  const fromMonth = Math.min(monthlyLeft, cost);
  ai.used = Math.round((ai.used + fromMonth) * 100) / 100;
  ai.bonusUsed = Math.round((Number(ai.bonusUsed || 0) + (cost - fromMonth)) * 100) / 100;
  ai.total = Math.round((Number(ai.total || 0) + cost) * 100) / 100;
  // Clerk merges what we send into what it has, so send only the part that changed.
  await saveMeta(userId, { pebble: { ai } });
  return balance(plan, { ...m, ai });
}
// Adds a credit pack's credits once per license key.
export function addPack(m, key, packKey) {
  const ai = { ...(m.ai || {}) };
  const packs = Array.isArray(ai.packs) ? ai.packs.slice() : [];
  if (packs.includes(key)) return null;
  packs.push(key);
  ai.packs = packs;
  ai.bonus = Number(ai.bonus || 0) + PACKS[packKey].credits;
  return { ...m, ai };
}

const CLERK_SECRET = () => process.env.CLERK_SECRET_KEY || '';
export const CLERK_PK = () => process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '';
export const configured = () => ({ clerk: !!(CLERK_SECRET() && CLERK_PK()), payments: gumroadReady(), packs: Object.keys(PACKS).every(k => packProduct(k) && /^https:\/\//.test(packUrl(k))) });

let jwks = null, jwksAt = 0;
async function getJwks() {
  if (jwks && Date.now() - jwksAt < 3600e3) return jwks;
  const r = await fetch('https://api.clerk.com/v1/jwks', { headers: { Authorization: 'Bearer ' + CLERK_SECRET() } });
  if (!r.ok) throw new Error('jwks ' + r.status);
  jwks = (await r.json()).keys || []; jwksAt = Date.now();
  return jwks;
}
const b64 = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

// Returns the Clerk user id for a valid session token, or null.
export async function verify(req) {
  const h = String(req.headers.authorization || '');
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token || !CLERK_SECRET()) return null;
  const [hd, pl, sg] = token.split('.');
  if (!sg) return null;
  try {
    const head = JSON.parse(b64(hd).toString()), body = JSON.parse(b64(pl).toString());
    const keys = await getJwks();
    const jwk = keys.find(k => k.kid === head.kid) || keys[0];
    if (!jwk || head.alg !== 'RS256') return null;
    const ok = crypto.verify('RSA-SHA256', Buffer.from(hd + '.' + pl), crypto.createPublicKey({ key: jwk, format: 'jwk' }), b64(sg));
    const now = Math.floor(Date.now() / 1000);
    if (!ok || !body.sub || (body.exp && body.exp < now - 5) || (body.nbf && body.nbf > now + 5)) return null;
    return body.sub;
  } catch { return null; }
}

async function clerk(path, opt = {}) {
  const r = await fetch('https://api.clerk.com/v1' + path, { ...opt, headers: { Authorization: 'Bearer ' + CLERK_SECRET(), 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  if (!r.ok) throw new Error('clerk ' + r.status);
  return r.json();
}
export async function getUser(id) {
  const u = await clerk('/users/' + encodeURIComponent(id));
  const em = (u.email_addresses || []).find(e => e.id === u.primary_email_address_id) || (u.email_addresses || [])[0];
  return { id: u.id, email: (em && em.email_address || '').toLowerCase(), meta: u.private_metadata || {} };
}
export async function saveMeta(id, meta) {
  await clerk('/users/' + encodeURIComponent(id) + '/metadata', { method: 'PATCH', body: JSON.stringify({ private_metadata: meta }) });
}

// Asks Gumroad about a license key. Returns the purchase, or null if the key isn't valid for that product.
export async function gumroadVerify(productId, key, increment) {
  const r = await fetch('https://api.gumroad.com/v2/licenses/verify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: increment ? 'true' : 'false' }).toString() });
  let j = {}; try { j = await r.json(); } catch {}
  // 404 means "no such key for this product". Anything else that isn't OK means Gumroad couldn't answer, which must never end someone's plan.
  if (!r.ok && r.status !== 404) throw new Error('gumroad ' + r.status);
  return j && j.success ? { purchase: j.purchase || {}, uses: j.uses || 0 } : null;
}
// A purchase gives access unless it was refunded or disputed, or (for memberships) has ended or failed to renew.
export function purchaseActive(plan, p) {
  if (!p || p.refunded || p.chargebacked || p.disputed) return false;
  if (plan === 'life' || plan === 'gift') return true;
  return !p.subscription_ended_at && !p.subscription_failed_at;
}
// When a membership next renews, worked out from the first sale date and how often it bills.
const STEP = { monthly: 1, quarterly: 3, biannually: 6, yearly: 12, every_two_years: 24 };
// Adds months without spilling over: Jan 31 + 1 month is Feb 28, not Mar 3.
export function addMonths(d, n) {
  const x = new Date(d), day = x.getUTCDate();
  x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n);
  x.setUTCDate(Math.min(day, new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate()));
  return x;
}
// Always returns both fields, so switching plans never leaves an old renewal date behind.
export function renewInfo(p) {
  if (!p || !p.subscription_id) return { subId: '', renewAt: 0 };
  const months = STEP[String(p.recurrence || '').toLowerCase()];
  let renewAt = 0;
  const trialEnd = Date.parse(p.free_trial_ends_at || p.subscription_free_trial_ends_at || '');
  if (trialEnd && trialEnd > Date.now() && !p.subscription_cancelled_at && !p.subscription_ended_at) return { subId: String(p.subscription_id), renewAt: Math.floor(trialEnd / 1000) };
  const start = Date.parse((trialEnd && trialEnd <= Date.now() ? p.free_trial_ends_at || p.subscription_free_trial_ends_at : '') || p.sale_timestamp || p.created_at || '');
  if (months && start && !p.subscription_cancelled_at && !p.subscription_ended_at) {
    let d = new Date(start); const nowMs = Date.now();
    for (let i = 1; i < 600 && d.getTime() <= nowMs; i++) d = addMonths(start, i * months);
    renewAt = Math.floor(d.getTime() / 1000);
  }
  return { subId: String(p.subscription_id), renewAt };
}
export async function findUserByEmail(email) {
  const list = await clerk('/users?limit=2&email_address=' + encodeURIComponent(email));
  return Array.isArray(list) && list.length ? list[0].id : null;
}

export const isOwner = email => !!email && String(process.env.OWNER_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(email);

// Works out whether this user can use Pocketstone right now. Subscriptions are re-checked with Gumroad every 12 hours,
// so renewals keep access going and cancellations, failed payments and refunds end it.
export async function access(userId) {
  const u = await getUser(userId);
  const m = u.meta.pebble || {};
  const base = { email: u.email, user: u, trialUsed: !!m.trialUsed };
  if (isOwner(u.email)) return { ok: true, plan: 'owner', ...base };
  const now = Math.floor(Date.now() / 1000);
  const lic = m.license;
  if (lic && PLANS[lic.plan] && product(lic.plan)) {
    let active = lic.active, cancelled = lic.cancelled;
    if (!lic.checkedAt || now - lic.checkedAt > 43200) {
      try {
        const v = await gumroadVerify(product(lic.plan), lic.key, false);
        active = !!(v && purchaseActive(lic.plan, v.purchase));
        cancelled = !!(v && v.purchase.subscription_cancelled_at);
        Object.assign(lic, v ? renewInfo(v.purchase) : {});
        await saveMeta(u.id, { pebble: { license: { ...lic, active, cancelled, checkedAt: now } } });
      } catch (e) { console.error('gumroad check failed', String(e)); }
    }
    if (active && lic.plan === 'gift' && now > (lic.linkedAt || now) + 365 * 86400) active = false;
    if (active) return { ok: true, plan: lic.plan, cancelled: !!cancelled, renewAt: lic.renewAt || 0, subId: lic.subId || '', until: lic.plan === 'gift' ? (lic.linkedAt || now) + 365 * 86400 : undefined, ...base };
  }
  if (m.plan === 'trial' && m.until > now) return { ok: true, plan: 'trial', until: m.until, ...base };
  return { ok: false, plan: (lic || m.trialUsed) ? 'expired' : 'none', lastPlan: lic ? lic.plan : (m.trialUsed ? 'trial' : null), ...base };
}

export function json(res, code, obj) { res.status(code).setHeader('Cache-Control', 'no-store'); res.json(obj); }
export function sameOrigin(req) { const o = req.headers.origin; return !o || !req.headers.host || o.endsWith('//' + req.headers.host); }
