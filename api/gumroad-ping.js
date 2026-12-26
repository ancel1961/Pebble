// Gumroad calls this after each sale ("Ping" in Gumroad settings). It links the purchase to the Pocketstone account with
// the same email, so buyers are unlocked automatically. Every ping is double-checked with Gumroad before trusting it.
import { getUser, saveMeta, PLANS, product, gumroadVerify, purchaseActive, renewInfo, findUserByEmail, PACKS, packProduct, addPack } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  let b = req.body; if (typeof b === 'string') { b = Object.fromEntries(new URLSearchParams(b)); }
  b = b || {};
  const key = String(b.license_key || ''), pid = String(b.product_id || ''), email = String(b.email || '').toLowerCase().trim();
  const plan = Object.keys(PLANS).find(k => product(k) && product(k) === pid);
  const pack = Object.keys(PACKS).find(k => packProduct(k) && packProduct(k) === pid);
  // A gift is bought by one person for another, so its key must stay unused until the friend links it.
  if (!key || !email || plan === 'gift' || (!plan && !pack)) { res.status(200).end('ignored'); return; }
  if (pack) {
    try {
      const v = await gumroadVerify(pid, key, false);
      if (!v || !purchaseActive('life', v.purchase) || String(v.purchase.email || '').toLowerCase() !== email) { res.status(200).end('not valid'); return; }
      const uid = await findUserByEmail(email);
      if (!uid) { res.status(200).end('no account yet'); return; }
      const u = await getUser(uid);
      const next = addPack(u.meta.pebble || {}, key, pack);
      if (!next) { res.status(200).end('already added'); return; }
      if (v.uses >= 1) { res.status(200).end('already linked'); return; }
      await saveMeta(uid, { pebble: { ai: next.ai } });
      await gumroadVerify(pid, key, true).catch(e => console.error('marking key used failed', String(e)));
      res.status(200).end('ok');
    } catch (e) { console.error('ping failed', String(e)); res.status(500).end('error'); }
    return;
  }
  try {
    const v = await gumroadVerify(pid, key, false);
    if (!v || !purchaseActive(plan, v.purchase) || String(v.purchase.email || '').toLowerCase() !== email) { res.status(200).end('not valid'); return; }
    const uid = await findUserByEmail(email);
    if (!uid) { res.status(200).end('no account yet'); return; }
    const u = await getUser(uid);
    const m = u.meta.pebble || {};
    const isNew = !(m.license && m.license.key === key);
    if (isNew && v.uses >= 1) { res.status(200).end('already linked'); return; }
    const now = Math.floor(Date.now() / 1000);
    await saveMeta(uid, { pebble: { license: { key, plan, active: true, cancelled: !!v.purchase.subscription_cancelled_at, checkedAt: now, linkedAt: (!isNew && m.license.linkedAt) || now, ...renewInfo(v.purchase) } } });
    if (isNew) await gumroadVerify(pid, key, true).catch(e => console.error('marking key used failed', String(e)));
    res.status(200).end('ok');
  } catch (e) {
    console.error('ping failed', String(e));
    res.status(500).end('error');
  }
}
