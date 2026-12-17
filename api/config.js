// Public settings the page needs before sign-in.
import { CLERK_PK, configured, checkoutUrl, PLANS, PACKS, packUrl, MONTHLY } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const checkout = {}; for (const k of Object.keys(PLANS)) checkout[k] = checkoutUrl(k);
  const packs = {}; for (const k of Object.keys(PACKS)) packs[k] = { url: packUrl(k), credits: PACKS[k].credits, usd: PACKS[k].usd };
  res.status(200).json({ clerkPublishableKey: CLERK_PK(), ready: configured(), checkout, packs, monthly: MONTHLY });
}
