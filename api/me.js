// Who is signed in and what they can use.
import { verify, access, json } from './_lib.js';
export default async function handler(req, res) {
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in.' });
  try {
    const a = await access(uid);
    const inv = (a.user.meta.pebble || {}).invoice || null;
    return json(res, 200, { ok: a.ok, plan: a.plan, until: a.until || null, email: a.email, trialUsed: a.trialUsed, invoice: inv && inv.created > Date.now() / 1000 - 172800 ? inv : null });
  } catch (e) {
    console.error('me failed', String(e));
    return json(res, 500, { error: 'Couldn’t check your account. Try again in a moment.' });
  }
}
