// Shared helpers: Clerk sign-in checks, plan storage on the Clerk user, and Stripe calls.
// No SDKs: plain fetch and Node crypto, so nothing needs installing.
import crypto from 'node:crypto';

export const PLANS = {
  quarter: { name: 'Pebble · 3 months', amount: 5900, interval: 'month', count: 3 },
  year: { name: 'Pebble · 1 year', amount: 12900, interval: 'year', count: 1 },
  life: { name: 'Pebble · Lifetime', amount: 119900 },
};

const CLERK_SECRET = () => process.env.CLERK_SECRET_KEY || '';
export const CLERK_PK = () => process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '';
const STRIPE_KEY = () => process.env.STRIPE_SECRET_KEY || '';
export const configured = () => ({ clerk: !!(CLERK_SECRET() && CLERK_PK()), stripe: !!STRIPE_KEY() });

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

export async function stripe(path, params, method) {
  const opt = { method: method || (params ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + STRIPE_KEY() } };
  if (params) { opt.headers['Content-Type'] = 'application/x-www-form-urlencoded'; opt.body = new URLSearchParams(params).toString(); }
  const r = await fetch('https://api.stripe.com/v1' + path, opt);
  const j = await r.json();
  if (!r.ok) throw new Error('stripe ' + r.status + ' ' + (j.error && j.error.message || ''));
  return j;
}
export const periodEnd = s => (s && (s.current_period_end || (s.items && s.items.data && s.items.data[0] && s.items.data[0].current_period_end))) || 0;

export const isOwner = email => !!email && String(process.env.OWNER_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(email);

// Works out whether this user can use Pebble right now, refreshing from Stripe when a period has ended.
export async function access(userId) {
  const u = await getUser(userId);
  if (isOwner(u.email)) return { ok: true, plan: 'owner', email: u.email, user: u };
  const m = u.meta.pebble || {};
  const now = Math.floor(Date.now() / 1000);
  if (m.plan === 'life') return { ok: true, plan: 'life', email: u.email, user: u };
  if ((m.plan === 'quarter' || m.plan === 'year') && m.until > now) return { ok: true, plan: m.plan, until: m.until, email: u.email, user: u };
  if ((m.plan === 'quarter' || m.plan === 'year') && m.sub && STRIPE_KEY()) {
    try {
      const s = await stripe('/subscriptions/' + encodeURIComponent(m.sub));
      const end = periodEnd(s);
      if ((s.status === 'active' || s.status === 'trialing' || s.status === 'past_due') && end > now) {
        const nm = { ...m, until: end };
        await saveMeta(u.id, { ...u.meta, pebble: nm });
        return { ok: true, plan: m.plan, until: end, email: u.email, user: u };
      }
    } catch (e) { console.error('refresh failed', String(e)); }
  }
  return { ok: false, plan: m.plan ? 'expired' : 'none', email: u.email, user: u, customer: m.customer };
}

export function json(res, code, obj) { res.status(code).setHeader('Cache-Control', 'no-store'); res.json(obj); }
export function sameOrigin(req) { const o = req.headers.origin; return !o || !req.headers.host || o.endsWith('//' + req.headers.host); }
