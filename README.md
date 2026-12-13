# Pebble

Small tools for when things feel too big: break tasks down, focus on one thing, get unstuck, sort a brain dump, plan your day, check your tone, write call scripts, and more.

This copy runs on Google's Gemini API (Gemini 4 Hydrogen, falling back to Gemini 3.8 Flash and 3.5 Flash-Lite when busy).

## Set up the AI

1. Get a free API key at https://aistudio.google.com/apikey
2. In Vercel, open this project's Settings → Environment Variables and add `GEMINI_API_KEY` with your key.
3. Redeploy.

People can also paste their own key in Pebble's Settings; it stays in their browser.

Note: Google may use what's sent on the free tier to improve its products, so avoid putting very sensitive information into the AI tools.

## Files

- `index.html`: the whole app (lists are saved in the browser)
- `api/ai.js`: a small server function that forwards prompts to Gemini, so the key is never in the page
