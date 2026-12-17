// Shared helpers: Clerk sign-in checks, plan storage on the Clerk user, and Gumroad license checks.
// No SDKs: plain fetch and Node crypto, so nothing needs installing.
import crypto from 'node:crypto';

export const PLANS = {
  quarter: { name: '3 months', usd: 59, env: 'QUARTER' },
  year: { name: 'Annual', usd: 129, env: 'YEAR', trialDays: 3 },
  life: { name: 'Lifetime', usd: 1199, env: 'LIFE' },
};
// Gumroad product ids and checkout links for each plan, set in Vercel.
export const product = k => String(process.env['GUMROAD_' + PLANS[k].env + '_ID'] || '').trim();
export const checkoutUrl = k => String(process.env['GUMROAD_' + PLANS[k].env + '_URL'] || '').trim();
export const gumroadReady = () => Object.keys(PLANS).every(k => product(k) && /^https:\/\//.test(checkoutUrl(k)));

const CLERK_SECRET = () => process.env.CLERK_SECRET_KEY || '';
export const CLERK_PK = () => process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '';
export const configured = () => ({ clerk: !!(CLERK_SECRET() && CLERK_PK()), payments: gumroadReady() });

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
  if (r.status >= 500) throw new Error('gumroad ' + r.status);
  return j && j.success ? { purchase: j.purchase || {}, uses: j.uses || 0 } : null;
}
// A purchase gives access unless it was refunded or disputed, or (for memberships) has ended or failed to renew.
export function purchaseActive(plan, p) {
  if (!p || p.refunded || p.chargebacked || p.disputed) return false;
  if (plan === 'life') return true;
  return !p.subscription_ended_at && !p.subscription_failed_at;
}
export async function findUserByEmail(email) {
  const list = await clerk('/users?limit=2&email_address=' + encodeURIComponent(email));
  return Array.isArray(list) && list.length ? list[0].id : null;
}

export const isOwner = email => !!email && String(process.env.OWNER_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(email);

// Works out whether this user can use Pebble right now. Subscriptions are re-checked with Gumroad every 12 hours,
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
        await saveMeta(u.id, { ...u.meta, pebble: { ...m, license: { ...lic, active, cancelled, checkedAt: now } } });
      } catch (e) { console.error('gumroad check failed', String(e)); }
    }
    if (active) return { ok: true, plan: lic.plan, cancelled: !!cancelled, ...base };
  }
  if (m.plan === 'trial' && m.until > now) return { ok: true, plan: 'trial', until: m.until, ...base };
  return { ok: false, plan: (lic || m.trialUsed) ? 'expired' : 'none', lastPlan: lic ? lic.plan : (m.trialUsed ? 'trial' : null), ...base };
}

export function json(res, code, obj) { res.status(code).setHeader('Cache-Control', 'no-store'); res.json(obj); }
export function sameOrigin(req) { const o = req.headers.origin; return !o || !req.headers.host || o.endsWith('//' + req.headers.host); }
