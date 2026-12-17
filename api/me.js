// Who is signed in and what they can use. With ?session_id=… it also confirms a finished Stripe checkout.
import { verify, access, getUser, saveMeta, stripe, periodEnd, json, PLANS } from './_lib.js';

export default async function handler(req, res) {
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in.' });
  try {
    const sid = String(req.query.session_id || '');
    if (sid.startsWith('cs_')) {
      const s = await stripe('/checkout/sessions/' + encodeURIComponent(sid) + '?expand[]=subscription');
      const plan = s.metadata && s.metadata.plan;
      if (s.client_reference_id === uid && s.status === 'complete' && PLANS[plan] && (s.payment_status === 'paid' || s.payment_status === 'no_payment_required')) {
        const u = await getUser(uid);
        const p = { plan, customer: s.customer || (u.meta.pebble || {}).customer || '', paidAt: Math.floor(Date.now() / 1000) };
        if (plan !== 'life' && s.subscription) { p.sub = typeof s.subscription === 'string' ? s.subscription : s.subscription.id; p.until = periodEnd(s.subscription) || 0; }
        await saveMeta(uid, { ...u.meta, pebble: p });
      }
    }
    const a = await access(uid);
    return json(res, 200, { ok: a.ok, plan: a.plan, until: a.until || null, email: a.email, canManage: !!((a.user.meta.pebble || {}).customer) });
  } catch (e) {
    console.error('me failed', String(e));
    return json(res, 500, { error: 'Couldn’t check your account. Try again in a moment.' });
  }
}
