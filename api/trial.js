// The old free trial inside the app is closed: trials now start in Gumroad's checkout, on the 3-month and yearly plans.
import { json } from './_lib.js';
export default function handler(req, res) {
  return json(res, 410, { error: 'The free trial now starts when you choose the 3-month or yearly plan.' });
}
