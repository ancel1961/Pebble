// Public settings the page needs before sign-in.
import { CLERK_PK, configured, checkoutUrl, PLANS } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const checkout = {}; for (const k of Object.keys(PLANS)) checkout[k] = checkoutUrl(k);
  res.status(200).json({ clerkPublishableKey: CLERK_PK(), ready: configured(), checkout });
}
