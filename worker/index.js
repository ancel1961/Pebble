// Cloudflare Worker entry: serves the page from static assets and runs the same
// api/*.js handlers the site used on Vercel, through a small req/res adapter.
import ai from '../api/ai.js';
import config from '../api/config.js';
import me from '../api/me.js';
import trial from '../api/trial.js';
import linkLicense from '../api/link-license.js';
import gumroadPing from '../api/gumroad-ping.js';
import { ROUTES2, schema, sendDue } from './server.js';

const ROUTES = {
  '/api/ai': ai,
  '/api/config': config,
  '/api/me': me,
  '/api/trial': trial,
  '/api/link-license': linkLicense,
  '/api/gumroad-ping': gumroadPing,
};

// Copies string settings and secrets onto process.env, where the handlers read them.
function loadEnv(env) {
  globalThis.process = globalThis.process || {};
  process.env = process.env || {};
  for (const [k, v] of Object.entries(env || {})) if (typeof v === 'string') process.env[k] = v;
}

async function readBody(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return undefined;
  const type = request.headers.get('content-type') || '';
  const text = await request.text();
  if (!text) return undefined;
  if (type.includes('application/json')) { try { return JSON.parse(text); } catch { return text; } }
  if (type.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(text));
  return text;
}

// Runs a Node/Vercel-style handler and turns what it writes into a Response.
// The Response is returned as soon as the handler starts writing, so streamed AI answers stream.
function run(handler, req, ctx) {
  return new Promise(resolve => {
    let status = 200, sent = false, ended = false;
    const headers = new Headers({ 'x-content-type-options': 'nosniff' });
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const enc = new TextEncoder();
    writer.closed.catch(() => {}); // the visitor may close the page mid-answer
    const commit = () => { if (!sent) { sent = true; res.headersSent = true; resolve(new Response(readable, { status, headers })); } };
    const res = {
      headersSent: false,
      status(code) { status = code; return res; },
      setHeader(k, v) { if (!sent) headers.set(k, String(v)); return res; },
      getHeader(k) { return headers.get(k); },
      json(obj) { if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); return res; },
      write(chunk) { commit(); writer.write(typeof chunk === 'string' ? enc.encode(chunk) : chunk).catch(() => {}); return true; },
      end(chunk) {
        if (ended) return res;
        ended = true;
        if (chunk !== undefined && chunk !== null) res.write(chunk); else commit();
        writer.close().catch(() => {});
        return res;
      },
    };
    const work = Promise.resolve()
      .then(() => handler(req, res))
      .then(() => { if (!ended) res.end(); })
      .catch(e => {
        console.error('handler crashed', String(e && e.stack || e));
        if (!sent) { status = 500; headers.set('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ error: 'Something went wrong. Try again in a moment.' })); }
        else if (!ended) { ended = true; writer.close().catch(() => {}); }
      });
    if (ctx) ctx.waitUntil(work); // finish (and count credits) even if the visitor leaves
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const h2 = ROUTES2[path];
    if (h2) {
      loadEnv(env);
      if (!env.DB) return Response.json({ error: 'The database isn’t connected yet.' }, { status: 503 });
      try { await schema(env.DB); return await h2(request, env, url); }
      catch (e) { console.error('route failed', path, String(e && e.stack || e)); return Response.json({ error: 'Something went wrong. Try again in a moment.' }, { status: 500 }); }
    }
    const handler = ROUTES[path];
    if (!handler) return path.startsWith('/api') ? Response.json({ error: 'Not found.' }, { status: 404 }) : env.ASSETS.fetch(request);
    loadEnv(env);
    const h = {};
    request.headers.forEach((v, k) => { h[k] = v; });
    h.host = url.host;
    // Cloudflare sets cf-connecting-ip itself; x-forwarded-for can be faked by the visitor.
    if (h['cf-connecting-ip']) h['x-forwarded-for'] = h['cf-connecting-ip'];
    const req = { method: request.method, url: url.pathname + url.search, headers: h, query: Object.fromEntries(url.searchParams), body: await readBody(request) };
    return run(handler, req, ctx);
  },
  async scheduled(event, env, ctx) {
    loadEnv(env);
    if (env.DB) ctx.waitUntil(sendDue(env).catch(e => console.error('reminders failed', String(e))));
  },
};
