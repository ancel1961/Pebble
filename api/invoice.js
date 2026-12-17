// Creates a payment request: a unique exact USDC amount for this person and plan.
import crypto from 'node:crypto';
import { verify, getUser, saveMeta, json, sameOrigin, PLANS, WALLET, USDC, CHAIN_ID, configured } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  if (!configured().clerk || !WALLET()) return json(res, 503, { error: 'Payments aren’t switched on yet. Please check back soon.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const key = b && b.plan, p = PLANS[key];
  if (!p) return json(res, 400, { error: 'Pick a plan.' });
  try {
    const u = await getUser(uid);
    const now = Math.floor(Date.now() / 1000);
    const old = (u.meta.pebble || {}).invoice;
    let inv;
    if (old && old.plan === key && old.created > now - 172800) inv = old; // reuse an open one for the same plan
    else {
      const micro = BigInt(p.usd) * 1000000n + BigInt(1 + crypto.randomInt(9999)); // 6-decimal USDC, unique tail
      inv = { plan: key, amount6: micro.toString(), created: now };
      await saveMeta(uid, { ...u.meta, pebble: { ...(u.meta.pebble || {}), invoice: inv } });
    }
    const amount = (Number(BigInt(inv.amount6)) / 1e6).toFixed(6);
    const w = WALLET();
    return json(res, 200, { plan: key, name: p.name, usd: p.usd, amount, amount6: inv.amount6, wallet: w, token: USDC, chainId: CHAIN_ID, network: 'Base', expires: inv.created + 172800, link: `ethereum:${USDC}@${CHAIN_ID}/transfer?address=${w}&uint256=${inv.amount6}` });
  } catch (e) {
    console.error('invoice failed', String(e));
    return json(res, 500, { error: 'Couldn’t create your payment details. Try again in a moment.' });
  }
}
