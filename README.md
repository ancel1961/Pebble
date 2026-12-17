# Pebble

Small tools for when things feel too big: break tasks down, focus on one thing, get unstuck, sort a brain dump, plan your day, check your tone, write call scripts, and more.

This copy runs on Google's Gemini API (Gemini 4 Hydrogen, falling back to Gemini 3.8 Flash and 3.5 Flash-Lite when busy).

## Accounts and payments

Visitors must create an account (Clerk: Google or email) and buy a plan (Stripe) before using Pebble. The owner's email, listed in `OWNER_EMAILS`, gets free access.

Plans: 3 months $59 (renews), Annual $129 (renews, highlighted as best value), Lifetime $1,199 (one payment).

Environment variables (Vercel → Settings → Environment Variables):

- `GEMINI_API_KEY`: Google AI Studio key
- `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (or `CLERK_PUBLISHABLE_KEY`): from Clerk, added automatically by the Vercel Clerk integration
- `STRIPE_SECRET_KEY`: from Stripe → Developers → API keys
- `OWNER_EMAILS`: your sign-in email (comma-separate several)
- `STRIPE_AUTOMATIC_TAX=1` (optional): turns on Stripe Tax at checkout

No webhooks are needed: Pebble confirms payments when people return from checkout, and refreshes renewals from Stripe when a period ends. Turn on Stripe's customer portal (Settings → Billing → Customer portal) so "Manage billing" works.

## Set up the AI

1. Get a free API key at https://aistudio.google.com/apikey
2. In Vercel, open this project's Settings → Environment Variables and add `GEMINI_API_KEY` with your key.
3. Redeploy.

Note: Google may use what's sent on the free tier to improve its products, so avoid putting very sensitive information into the AI tools.

## Files

- `index.html`: the whole app (lists are saved in the browser)
- `api/ai.js`: a small server function that forwards prompts to Gemini, so the key is never in the page
