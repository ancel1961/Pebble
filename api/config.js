// Public settings the page needs before sign-in.
import { CLERK_PK, configured, checkoutUrl, PLANS, SELLING, PACKS, packUrl, MONTHLY, TRIAL_DAYS } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const checkout = {}, prices = {}; for (const k of SELLING) { checkout[k] = checkoutUrl(k); prices[k] = PLANS[k].usd; }
  if (checkoutUrl('gift')) checkout.gift = checkoutUrl('gift');
  const packs = {}; for (const k of Object.keys(PACKS)) packs[k] = { url: packUrl(k), credits: PACKS[k].credits, usd: PACKS[k].usd };
  res.status(200).json({ clerkPublishableKey: CLERK_PK(), ready: configured(), checkout, prices, trialDays: TRIAL_DAYS, packs, monthly: MONTHLY });
}
