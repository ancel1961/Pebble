// Opens Stripe's billing page where subscribers can change card, see receipts or cancel.
import { verify, getUser, stripe, json, sameOrigin } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  try {
    const u = await getUser(uid);
    const c = (u.meta.pebble || {}).customer;
    if (!c) return json(res, 404, { error: 'There’s no billing account yet.' });
    const s = await stripe('/billing_portal/sessions', { customer: c, return_url: 'https://' + req.headers.host + '/#settings' });
    return json(res, 200, { url: s.url });
  } catch (e) {
    console.error('portal failed', String(e));
    return json(res, 502, { error: 'Couldn’t open the billing page. Try again in a moment.' });
  }
}
