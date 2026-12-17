// Starts the one-time 3-day free trial of the annual plan. No payment needed.
import { verify, getUser, saveMeta, json, sameOrigin, PLANS, configured } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  if (!configured().clerk) return json(res, 503, { error: 'Pebble is still being set up.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  try {
    const u = await getUser(uid);
    const m = u.meta.pebble || {};
    if (m.trialUsed) return json(res, 409, { error: 'You’ve already used your free trial.' });
    const now = Math.floor(Date.now() / 1000);
    if ((m.plan === 'life') || ((m.plan === 'quarter' || m.plan === 'year') && m.until > now)) return json(res, 409, { error: 'You already have a plan.' });
    const p = { ...m, plan: 'trial', until: now + PLANS.year.trialDays * 86400, trialUsed: true, trialStarted: now };
    await saveMeta(uid, { ...u.meta, pebble: p });
    return json(res, 200, { ok: true, until: p.until });
  } catch (e) {
    console.error('trial failed', String(e));
    return json(res, 500, { error: 'Couldn’t start your trial. Try again in a moment.' });
  }
}
