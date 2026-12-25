// Who is signed in and what they can use.
import { verify, access, json, balance, PLANS } from './_lib.js';
export default async function handler(req, res) {
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in.' });
  try {
    const a = await access(uid);
    return json(res, 200, { ok: a.ok, plan: a.plan, until: a.until || null, email: a.email, trialUsed: a.trialUsed, lastPlan: a.lastPlan || null, cancelled: !!a.cancelled, renewAt: a.renewAt || 0, price: (PLANS[a.plan] || {}).usd || null, manage: a.subId ? 'https://app.gumroad.com/subscriptions/' + encodeURIComponent(a.subId) + '/manage' : 'https://app.gumroad.com/library', credits: a.ok ? balance(a.plan, a.user.meta.pebble || {}) : null });
  } catch (e) {
    console.error('me failed', String(e));
    return json(res, 500, { error: 'Couldn’t check your account. Try again in a moment.' });
  }
}
