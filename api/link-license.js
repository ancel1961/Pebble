// Links a Gumroad purchase to the signed-in account using the license key from the receipt.
import { verify, getUser, saveMeta, json, sameOrigin, PLANS, product, gumroadVerify, purchaseActive } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const key = String((b && b.key) || '').trim();
  if (!/^[A-Za-z0-9-]{16,64}$/.test(key)) return json(res, 400, { error: 'Paste the license key from your Gumroad receipt. It looks like A1B2C3D4-E5F60718-9ABCDEF0-1234ABCD.' });
  try {
    const u = await getUser(uid);
    const m = u.meta.pebble || {};
    if (m.license && m.license.key === key) return json(res, 200, { ok: !!m.license.active, plan: m.license.plan });
    for (const plan of Object.keys(PLANS)) {
      if (!product(plan)) continue;
      const peek = await gumroadVerify(product(plan), key, false);
      if (!peek) continue;
      if (!purchaseActive(plan, peek.purchase)) return json(res, 400, { error: 'That purchase has ended, was refunded, or a renewal failed.' });
      if (peek.uses >= 1) return json(res, 409, { error: 'That license key is already linked to a Pebble account. Sign in with that account, or contact us.' });
      await gumroadVerify(product(plan), key, true); // mark the key as used
      const now = Math.floor(Date.now() / 1000);
      await saveMeta(uid, { ...u.meta, pebble: { ...m, license: { key, plan, active: true, cancelled: !!peek.purchase.subscription_cancelled_at, checkedAt: now, linkedAt: now, saleId: peek.purchase.sale_id || peek.purchase.id || '' } } });
      return json(res, 200, { ok: true, plan });
    }
    return json(res, 404, { error: 'That license key wasn’t found. Check you copied all of it from your Gumroad receipt.' });
  } catch (e) {
    console.error('link failed', String(e));
    return json(res, 502, { error: 'Couldn’t reach Gumroad. Try again in a minute.' });
  }
}
