// Starts a Stripe Checkout for one of the three plans and returns its address.
import { verify, getUser, stripe, json, sameOrigin, PLANS, configured } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  if (!configured().stripe) return json(res, 503, { error: 'Payments aren’t switched on yet. Please check back soon.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const key = b && b.plan, p = PLANS[key];
  if (!p) return json(res, 400, { error: 'Pick a plan.' });
  try {
    const u = await getUser(uid);
    const origin = 'https://' + req.headers.host;
    const q = {
      mode: key === 'life' ? 'payment' : 'subscription',
      client_reference_id: uid,
      'metadata[plan]': key,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][unit_amount]': String(p.amount),
      'line_items[0][price_data][product_data][name]': p.name,
      success_url: origin + '/?paid={CHECKOUT_SESSION_ID}',
      cancel_url: origin + '/?cancelled=1',
      allow_promotion_codes: 'true',
    };
    if (p.interval) { q['line_items[0][price_data][recurring][interval]'] = p.interval; q['line_items[0][price_data][recurring][interval_count]'] = String(p.count); q['subscription_data[metadata][plan]'] = key; q['subscription_data[metadata][user]'] = uid; }
    else { q.customer_creation = 'always'; q['payment_intent_data[metadata][plan]'] = key; q['payment_intent_data[metadata][user]'] = uid; }
    const cust = (u.meta.pebble || {}).customer;
    if (cust) q.customer = cust; else if (u.email) q.customer_email = u.email;
    if (process.env.STRIPE_AUTOMATIC_TAX === '1') q['automatic_tax[enabled]'] = 'true';
    const s = await stripe('/checkout/sessions', q);
    return json(res, 200, { url: s.url });
  } catch (e) {
    console.error('checkout failed', String(e));
    return json(res, 502, { error: 'Couldn’t open checkout. Try again in a moment.' });
  }
}
