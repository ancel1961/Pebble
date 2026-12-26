// Pocketstone AI proxy: sends prompts to Google's Gemini API using a key kept on the server.
// Fastest model first (3.5 Flash-Lite), then 3.8 Flash when it is busy, rate-limited or unavailable.
const MODELS = {
  default: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
  quick: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
};
import { verify, access, configured, balance, charge, creditsFor } from './_lib.js';
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MAX_CHARS = 40000;
const hits = new Map(); // best-effort per-IP limit (per warm instance)

function limited(ip) {
  const now = Date.now(), win = 60000, max = 30;
  const a = (hits.get(ip) || []).filter(t => now - t < win);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > max;
}

// Thinking makes answers slower and costs output tokens, so keep it short.
// Quick background jobs think as little as possible; tools think a little.
const LEVELS = { quick: ['minimal', 'low', null], default: ['low', null] };
const refused = new Map(); // model -> levels it rejected (per warm instance)

function body(messages, json, level) {
  const gc = {};
  if (json) gc.responseMimeType = 'application/json';
  if (level) gc.thinkingConfig = { thinkingLevel: level };
  return JSON.stringify({
    contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '') }] })),
    generationConfig: gc,
  });
}

function textOf(j) {
  const parts = (j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  return parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('');
}

async function call(model, key, messages, json, tier, stream) {
  const url = BASE + model + (stream ? ':streamGenerateContent?alt=sse' : ':generateContent');
  const headers = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
  const skip = refused.get(model) || new Set();
  const levels = LEVELS[tier].filter(l => !skip.has(l));
  let last = null;
  for (const level of levels) {
    const r = await fetch(url, { method: 'POST', headers, body: body(messages, json, level) });
    if (r.ok) return { ok: true, r };
    const t = await r.text();
    last = { ok: false, status: r.status, detail: t };
    // A model that doesn't take this thinking level: remember, then try the next level down.
    if (r.status === 400 && level && /thinking/i.test(t)) { skip.add(level); refused.set(model, skip); continue; }
    return last;
  }
  return last || { ok: false, status: 400, detail: 'no thinking level accepted' };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return; }
  const origin = req.headers.origin;
  if (origin && req.headers.host && !origin.endsWith('//' + req.headers.host)) { res.status(403).json({ error: 'Not allowed.' }); return; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  if (limited(ip)) { res.status(429).json({ error: 'Lots of requests just now. Give it a minute and try again.' }); return; }

  if (!configured().clerk) { res.status(503).json({ error: 'Pocketstone is still being set up. Please check back soon.' }); return; }
  const uid = await verify(req);
  if (!uid) { res.status(401).json({ error: 'Please sign in to use the AI tools.' }); return; }
  let acc;
  try { acc = await access(uid); } catch (e) { console.error('access failed', String(e)); res.status(500).json({ error: 'Couldn’t check your account. Try again in a moment.' }); return; }
  if (!acc.ok) { res.status(402).json({ error: 'Choose a plan to use the AI tools.', paywall: true }); return; }
  const bal = balance(acc.plan, acc.user.meta.pebble || {});
  if (!bal.unlimited && bal.left <= 0) { res.status(402).json({ error: 'You’ve used all your AI credits for now. Add more credits to keep going, or wait for your monthly credits to refill.', credits: true, balance: bal }); return; }
  const bill = async usage => { try { const b2 = await charge(uid, acc.plan, creditsFor(usage)); if (b2 && !res.headersSent) res.setHeader('x-credits-left', String(b2.left)); return b2; } catch (e) { console.error('charge failed', String(e)); return null; } };
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(503).json({ error: 'The AI isn’t set up yet. Please check back soon.' }); return; }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  const messages = Array.isArray(b && b.messages) ? b.messages.filter(m => m && typeof m === 'object' && m.content).slice(-24) : null;
  if (!messages || !messages.length) { res.status(400).json({ error: 'Nothing to send.' }); return; }
  if (messages.reduce((n, m) => n + String(m.content || '').length, 0) > MAX_CHARS) { res.status(413).json({ error: 'That’s too long. Try a shorter text.' }); return; }
  const json = !!b.json, stream = !!b.stream, tier = b.tier === 'quick' ? 'quick' : 'default';

  let last = null;
  for (const model of MODELS[tier]) {
    let out;
    try { out = await call(model, key, messages, json, tier, stream); } catch (e) { last = { status: 502, detail: String(e) }; continue; }
    if (!out.ok) {
      last = out;
      if (out.status === 401 || out.status === 403) break; // bad key: no point trying other models
      continue; // 404 (model gone), 429 (quota), 5xx: try the next model
    }
    res.setHeader('x-model', model);
    res.setHeader('Cache-Control', 'no-store');
    if (!stream) {
      const j = await out.r.json();
      await bill(j.usageMetadata);
      res.status(200).setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(textOf(j));
      return;
    }
    res.status(200);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const reader = out.r.body.getReader(), dec = new TextDecoder();
    let buf = '', usage = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        try { const c = JSON.parse(line.slice(5)); if (c.usageMetadata) usage = c.usageMetadata; const t = textOf(c); if (t) res.write(t); } catch {}
      }
    }
    await bill(usage);
    res.end();
    return;
  }
  const s = last && last.status;
  console.error('gemini failed', s, last && String(last.detail).slice(0, 300));
  if (s === 401 || s === 403 || (s === 400 && /api key/i.test(String(last.detail)))) { res.status(401).json({ error: 'The Gemini key was refused. Check the key in Settings or on the server.' }); return; }
  if (s === 429) { res.status(429).json({ error: 'Today’s free AI allowance is used up, or it’s busy. Try again in a bit.' }); return; }
  res.status(502).json({ error: 'The AI didn’t answer. Try again in a moment.' });
}
