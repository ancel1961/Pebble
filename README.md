# Pebble

Small tools for when things feel too big: break tasks down, focus on one thing, get unstuck, sort a brain dump, plan your day, check your tone, write call scripts, and more.

This copy runs on Google's Gemini API (Gemini 4 Hydrogen, falling back to Gemini 3.8 Flash and 3.5 Flash-Lite when busy).

## Accounts, free trial and payments

Visitors create an account (Clerk: Google, any email address including private relay addresses, Microsoft, GitHub) and then choose a plan. The owner's email, listed in `OWNER_EMAILS`, gets free access.

Plans: 3 months $59 (90 days), Annual $129 (365 days, with a one-time 3-day free trial that needs no payment), Lifetime $1,199. Plans don't renew automatically; people extend from Settings.

Payments are in USDC on the Base network, sent straight to the owner's wallet. Each payment request has a unique exact amount (for example 129.004217 USDC). After paying, the customer pastes the transaction ID or BaseScan link and the server checks the blockchain: a successful USDC transfer of that exact amount to the wallet, sent after the request was made, not used before. No payment company is involved.

Environment variables (Vercel → Settings → Environment Variables):

- `GEMINI_API_KEY`: Google AI Studio key
- `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (or `CLERK_PUBLISHABLE_KEY`): from Clerk, added automatically by the Vercel Clerk integration
- `CRYPTO_WALLET`: your Base (Ethereum-style, 0x…) wallet address that receives USDC
- `OWNER_EMAILS`: your sign-in email (comma-separate several)
- `BASE_RPC_URL` (optional): a Base RPC address if the public one is busy

## Set up the AI

1. Get a free API key at https://aistudio.google.com/apikey
2. In Vercel, open this project's Settings → Environment Variables and add `GEMINI_API_KEY` with your key.
3. Redeploy.

Note: Google may use what's sent on the free tier to improve its products, so avoid putting very sensitive information into the AI tools.

## Files

- `index.html`: the whole app (lists are saved in the browser)
- `api/ai.js`: a small server function that forwards prompts to Gemini, so the key is never in the page
