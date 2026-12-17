// Checks a pasted Base transaction: a confirmed USDC transfer of the exact invoice amount to the owner's wallet.
import { verify, getUser, saveMeta, json, sameOrigin, PLANS, WALLET, USDC, rpc } from './_lib.js';
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
  const uid = await verify(req);
  if (!uid) return json(res, 401, { error: 'Please sign in first.' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const m0 = String((b && b.tx) || '').match(/0x[0-9a-fA-F]{64}/);
  if (!m0) return json(res, 400, { error: 'Paste the transaction ID (it starts with 0x and is 66 characters long) or its BaseScan link.' });
  const tx = m0[0].toLowerCase();
  try {
    const u = await getUser(uid);
    const m = u.meta.pebble || {};
    const inv = m.invoice;
    const now = Math.floor(Date.now() / 1000);
    if (!inv || !PLANS[inv.plan]) return json(res, 400, { error: 'Choose a plan first, then send the payment.' });
    if ((m.paid || []).includes(tx)) return json(res, 409, { error: 'That payment has already been used.' });
    const rc = await rpc('eth_getTransactionReceipt', [tx]);
    if (!rc) return json(res, 404, { error: 'That transaction isn’t on Base yet. If you just sent it, wait a few seconds and try again.' });
    if (rc.status !== '0x1') return json(res, 400, { error: 'That transaction failed on the blockchain, so no money moved.' });
    const w = WALLET(), want = BigInt(inv.amount6);
    const hit = (rc.logs || []).find(l => String(l.address).toLowerCase() === USDC && l.topics && l.topics[0] === TRANSFER && String(l.topics[2] || '').toLowerCase().endsWith(w.slice(2)) && BigInt(l.data) === want);
    if (!hit) {
      const any = (rc.logs || []).find(l => String(l.address).toLowerCase() === USDC && l.topics && l.topics[0] === TRANSFER && String(l.topics[2] || '').toLowerCase().endsWith(w.slice(2)));
      return json(res, 400, { error: any ? `The amount doesn’t match. Please send exactly ${(Number(want) / 1e6).toFixed(6)} USDC. If you sent a different amount, contact us and we’ll sort it out.` : 'That transaction isn’t a USDC payment to Pebble on Base.' });
    }
    const blk = await rpc('eth_getBlockByNumber', [rc.blockNumber, false]);
    const ts = parseInt(blk && blk.timestamp, 16) || 0;
    if (ts && ts < inv.created - 300) return json(res, 400, { error: 'That payment was sent before these payment details were created.' });
    const p = PLANS[inv.plan];
    const np = { ...m, plan: inv.plan, paid: [...(m.paid || []), tx].slice(-30), lastPaidAt: now };
    if (inv.plan === 'life') delete np.until;
    else { const from = (m.plan === inv.plan || m.plan === 'trial' || m.plan === 'quarter' || m.plan === 'year') && m.until > now ? m.until : now; np.until = from + p.days * 86400; }
    delete np.invoice;
    await saveMeta(uid, { ...u.meta, pebble: np });
    return json(res, 200, { ok: true, plan: np.plan, until: np.until || null });
  } catch (e) {
    console.error('verify failed', String(e));
    return json(res, 502, { error: 'Couldn’t check the blockchain right now. Try again in a minute.' });
  }
}
