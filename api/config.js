// Public settings the page needs before sign-in.
import { CLERK_PK, configured } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ clerkPublishableKey: CLERK_PK(), ready: configured() });
}
