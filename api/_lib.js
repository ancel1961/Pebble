// Shared helpers: Clerk sign-in checks, plan storage on the Clerk user, and Stripe calls.
// No SDKs: plain fetch and Node crypto, so nothing needs installing.
import crypto from 'node:crypto';

export const PLANS = {
  quarter: { name: '3 months', usd: 59, days: 90 },
  year: { name: 'Annual', usd: 129, days: 365, trialDays: 3 },
  life: { name: 'Lifetime', usd: 1199 },
};
export const USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'; // native USDC on Base (Circle)
export const CHAIN_ID = 8453;
export const RPC = () => process.env.BASE_RPC_URL || 'https://mainnet.base.org';
export const WALLET = () => { const w = String(process.env.CRYPTO_WALLET || '').trim().toLowerCase(); return /^0x[0-9a-f]{40}$/.test(w) ? w : ''; };

const CLERK_SECRET = () => process.env.CLERK_SECRET_KEY || '';
export const CLERK_PK = () => process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '';
export const configured = () => ({ clerk: !!(CLERK_SECRET() && CLERK_PK()), wallet: !!WALLET() });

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

export async function rpc(method, params) {
  const r = await fetch(RPC(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error('rpc ' + (j.error.message || j.error.code));
  return j.result;
}

export const isOwner = email => !!email && String(process.env.OWNER_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean).includes(email);

// Works out whether this user can use Pebble right now.
export async function access(userId) {
  const u = await getUser(userId);
  const m = u.meta.pebble || {};
  const base = { email: u.email, user: u, trialUsed: !!m.trialUsed };
  if (isOwner(u.email)) return { ok: true, plan: 'owner', ...base };
  const now = Math.floor(Date.now() / 1000);
  if (m.plan === 'life') return { ok: true, plan: 'life', ...base };
  if ((m.plan === 'quarter' || m.plan === 'year' || m.plan === 'trial') && m.until > now) return { ok: true, plan: m.plan, until: m.until, ...base };
  return { ok: false, plan: m.plan ? 'expired' : 'none', lastPlan: m.plan || null, ...base };
}

export function json(res, code, obj) { res.status(code).setHeader('Cache-Control', 'no-store'); res.json(obj); }
export function sameOrigin(req) { const o = req.headers.origin; return !o || !req.headers.host || o.endsWith('//' + req.headers.host); }
