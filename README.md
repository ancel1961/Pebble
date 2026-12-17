# Pebble

Small tools for when things feel too big: break tasks down, focus on one thing, get unstuck, sort a brain dump, plan your day, check your tone, write call scripts, and more.

This copy runs on Google's Gemini API (Gemini 4 Hydrogen, falling back to Gemini 3.8 Flash and 3.5 Flash-Lite when busy).

## Accounts, free trial and payments

Visitors create an account (Clerk: Google, any email address including private relay addresses, Microsoft, GitHub) and then choose a plan. The owner's email, listed in `OWNER_EMAILS`, gets free access.

Plans: 3 months $59 (renews every 3 months), Annual $129 (renews yearly, with a one-time 3-day free trial in Pebble that needs no card), Lifetime $1,199 (one payment). Subscriptions renew automatically; customers cancel from their Gumroad receipt or library.

Payments go through Gumroad: debit and credit cards, PayPal, Apple Pay and Google Pay. Gumroad is the merchant of record, so it handles sales tax and VAT and pays out to you. Fees are 10% + $0.50 per sale plus card processing.

How access is granted:

1. A customer picks a plan and Gumroad checkout opens with their Pebble email filled in.
2. When the sale completes, Gumroad's Ping calls `/api/gumroad-ping`. Pebble checks the license key with Gumroad and unlocks the account with the same email.
3. If they paid with a different email, they paste the license key from their receipt (Settings → Link a purchase).
4. Every 12 hours Pebble re-checks each subscription with Gumroad. Renewals keep access; cancelled subscriptions keep access until the paid period ends; failed renewals, refunds and chargebacks end it.
5. Each license key can be linked to one Pebble account.

### AI credits

Customers pay for their own AI use. 1 credit = 1 cent of real Gemini cost (Gemini 4 Hydrogen paid tier: $1.50 per million input tokens, $7.50 per million output and thinking tokens; set `AI_RATE_IN` and `AI_RATE_OUT` if Google changes prices). A typical answer uses 1 to 2 credits.

- Every plan includes 300 credits a month (about $3 of AI cost); the free trial includes 50. Monthly credits don't roll over.
- Extra packs never expire: 500 credits for $15 (3x cost) and 2,000 for $49 (2.45x cost). They're used after the monthly credits run out.
- The owner is never charged. When credits run out, the AI tools pause and offer a top-up.
- Pack products: `GUMROAD_PACK500_ID`, `GUMROAD_PACK500_URL`, `GUMROAD_PACK2000_ID`, `GUMROAD_PACK2000_URL`.

### Gumroad setup (about 15 minutes)

1. Make a free account at gumroad.com and add your payout details there.
2. Create three products, each with "Generate a unique license key per sale" turned on:
   - Pebble 3 months: Membership, $59, quarterly
   - Pebble Annual: Membership, $129, yearly
   - Pebble Lifetime: Digital product, $1,199
3. Settings → Advanced → Ping: set it to `https://pebble-black.vercel.app/api/gumroad-ping`.
4. For each product, copy its product ID (shown under License key on the product page) and its share link into Vercel.

Environment variables (Vercel → Settings → Environment Variables):

- `GEMINI_API_KEY`: Google AI Studio key
- `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (or `CLERK_PUBLISHABLE_KEY`): from Clerk, added automatically by the Vercel Clerk integration
- `OWNER_EMAILS`: your sign-in email (comma-separate several)
- `GUMROAD_QUARTER_ID`, `GUMROAD_YEAR_ID`, `GUMROAD_LIFE_ID`: the product IDs
- `GUMROAD_QUARTER_URL`, `GUMROAD_YEAR_URL`, `GUMROAD_LIFE_URL`: the product links, for example https://yourname.gumroad.com/l/pebble-annual

No Gumroad password or API token is needed: license checks use Gumroad's public verify endpoint.

## Set up the AI

1. Get a free API key at https://aistudio.google.com/apikey
2. In Vercel, open this project's Settings → Environment Variables and add `GEMINI_API_KEY` with your key.
3. Redeploy.

Note: Google may use what's sent on the free tier to improve its products, so avoid putting very sensitive information into the AI tools.

## Files

- `index.html`: the whole app (lists are saved in the browser)
- `api/ai.js`: a small server function that forwards prompts to Gemini, so the key is never in the page
- `api/_lib.js`: sign-in checks, plan rules and Gumroad license checks
- `api/me.js`, `api/trial.js`, `api/link-license.js`, `api/gumroad-ping.js`, `api/config.js`: account, trial and payment endpoints
