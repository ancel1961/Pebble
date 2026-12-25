// Cloudflare-only features, backed by the D1 database bound as env.DB:
// sync across devices, reminders that arrive when the app is closed, a calendar feed,
// a free guest try on the welcome page, and deleting an account with all its data.
import { verify } from '../api/_lib.js';
import { makeVapid, sendPush } from './push.js';

const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const now = () => Date.now();
let READY = null;
export function schema(db) {
  if (!READY) READY = db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS data(uid TEXT, k TEXT, json TEXT, updated INTEGER, PRIMARY KEY(uid,k))'),
    db.prepare('CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, uid TEXT, p256dh TEXT, auth TEXT, created INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS subs_uid ON subs(uid)'),
    db.prepare('CREATE TABLE IF NOT EXISTS rem(id TEXT PRIMARY KEY, uid TEXT, at INTEGER, title TEXT, body TEXT, url TEXT, sent INTEGER DEFAULT 0)'),
    db.prepare('CREATE INDEX IF NOT EXISTS rem_due ON rem(sent, at)'),
    db.prepare('CREATE TABLE IF NOT EXISTS feeds(token TEXT PRIMARY KEY, uid TEXT, created INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY, n INTEGER)'),
  ]).catch(e => { READY = null; throw e; });
  return READY;
}

async function vapid(db) {
  const row = await db.prepare("SELECT v FROM meta WHERE k='vapid'").first();
  if (row) return JSON.parse(row.v);
  const v = await makeVapid();
  await db.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('vapid',?)").bind(JSON.stringify(v)).run();
  const again = await db.prepare("SELECT v FROM meta WHERE k='vapid'").first();
  return JSON.parse(again.v);
}
const subject = env => 'mailto:' + (String(env.OWNER_EMAILS || 'hello@pocketstone.app').split(',')[0].trim() || 'hello@pocketstone.app');
const uidOf = request => verify({ headers: { authorization: request.headers.get('authorization') || '' } });
const sameOrigin = (request, url) => { const o = request.headers.get('origin'); return !o || o === url.origin; };
const token = () => [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 28);

async function body(request) { try { return await request.json(); } catch { return {}; } }

export const ROUTES2 = {
  // Saved lists, per account. k is "main", a profile id, or "profiles".
  async '/api/sync'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    const db = env.DB;
    if (request.method === 'GET') {
      const k = String(url.searchParams.get('k') || 'main').slice(0, 40);
      const r = await db.prepare('SELECT json, updated FROM data WHERE uid=? AND k=?').bind(uid, k).first();
      return J(r ? { json: r.json, updated: r.updated } : { json: null, updated: 0 });
    }
    if (request.method !== 'PUT' || !sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 405);
    const b = await body(request);
    const k = String(b.k || 'main').slice(0, 40), json = String(b.json || ''), updated = Math.floor(+b.updated || 0);
    if (!json || json.length > 900000) return J({ error: 'That is too big to save.' }, 413);
    const cur = await db.prepare('SELECT updated FROM data WHERE uid=? AND k=?').bind(uid, k).first();
    if (cur && cur.updated > updated) return J({ ok: false, newer: true, updated: cur.updated });
    await db.prepare('INSERT INTO data(uid,k,json,updated) VALUES(?,?,?,?) ON CONFLICT(uid,k) DO UPDATE SET json=excluded.json, updated=excluded.updated').bind(uid, k, json, updated).run();
    return J({ ok: true, updated });
  },

  async '/api/push/key'(request, env) { return J({ key: (await vapid(env.DB)).pub }); },

  async '/api/push/sub'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (!sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 403);
    const b = await body(request), s = b.sub || {};
    if (request.method === 'DELETE') { await env.DB.prepare('DELETE FROM subs WHERE endpoint=? AND uid=?').bind(String(s.endpoint || ''), uid).run(); return J({ ok: true }); }
    const ep = String(s.endpoint || ''), keys = s.keys || {};
    if (!/^https:\/\//.test(ep) || !keys.p256dh || !keys.auth) return J({ error: 'That subscription looks wrong.' }, 400);
    await env.DB.prepare('INSERT INTO subs(endpoint,uid,p256dh,auth,created) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, p256dh=excluded.p256dh, auth=excluded.auth').bind(ep, uid, String(keys.p256dh), String(keys.auth), now()).run();
    if (b.test) {
      const v = await vapid(env.DB);
      const st = await sendPush({ endpoint: ep, p256dh: String(keys.p256dh), auth: String(keys.auth) }, { title: 'Reminders are on', body: 'This is what a Pocketstone reminder looks like.', url: '/#today' }, v, subject(env)).catch(() => 0);
      return J({ ok: true, sent: st >= 200 && st < 300 });
    }
    return J({ ok: true });
  },

  // The app sends every upcoming timed task here; the server sends each one when it's due.
  async '/api/reminders'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (request.method !== 'POST' || !sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 405);
    const b = await body(request);
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 300).filter(x => x && x.id && +x.at > now() - 60000 && +x.at < now() + 45 * 864e5);
    const db = env.DB, pre = 'c:' + uid + ':';
    const st = [db.prepare("DELETE FROM rem WHERE uid=? AND sent=0 AND id LIKE 'c:%'").bind(uid)];
    for (const x of items) st.push(db.prepare('INSERT OR REPLACE INTO rem(id,uid,at,title,body,url,sent) VALUES(?,?,?,?,?,?,0)').bind(pre + String(x.id).slice(0, 80) + ':' + Math.floor(+x.at), uid, Math.floor(+x.at), String(x.title || 'Pocketstone').slice(0, 120), String(x.body || '').slice(0, 240), String(x.url || '/#today').slice(0, 80)));
    await db.batch(st);
    return J({ ok: true, n: items.length });
  },

  // A private link that calendar apps can subscribe to.
  async '/api/feed'(request, env, url) {
    const db = env.DB;
    if (request.method === 'GET' && url.searchParams.get('t')) {
      const f = await db.prepare('SELECT uid FROM feeds WHERE token=?').bind(String(url.searchParams.get('t'))).first();
      if (!f) return new Response('Not found', { status: 404 });
      const r = await db.prepare("SELECT json FROM data WHERE uid=? AND k='main'").bind(f.uid).first();
      return new Response(ics(r ? r.json : null, url.searchParams.get('tz')), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
    }
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (!sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 403);
    if (request.method === 'DELETE') { await db.prepare('DELETE FROM feeds WHERE uid=?').bind(uid).run(); return J({ ok: true }); }
    let f = await db.prepare('SELECT token FROM feeds WHERE uid=?').bind(uid).first();
    if (!f && request.method === 'POST') { f = { token: token() }; await db.prepare('INSERT INTO feeds(token,uid,created) VALUES(?,?,?)').bind(f.token, uid, now()).run(); }
    return J({ token: f ? f.token : null });
  },

  // One free "break it down" on the welcome page, no account needed. Two a day per network.
  async '/api/try'(request, env, url) {
    if (request.method !== 'POST' || !sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 405);
    const b = await body(request), task = String(b.task || '').trim().slice(0, 160);
    if (task.length < 2) return J({ error: 'Type a job first.' }, 400);
    const ip = request.headers.get('cf-connecting-ip') || 'x', day = new Date().toISOString().slice(0, 10), k = 'try:' + day + ':' + ip;
    const row = await env.DB.prepare('SELECT n FROM tries WHERE k=?').bind(k).first();
    if (row && row.n >= 2) return J({ error: 'That’s today’s free tries. Start your 7-day free trial to keep going.', limit: true }, 429);
    await env.DB.prepare('INSERT INTO tries(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1').bind(k).run();
    const prompt = `You help people who freeze in front of big jobs. Break this job into 4 to 7 small, concrete steps. Make the first step take under 2 minutes. Reply in the same language as the job. Job: ${JSON.stringify(task)}\nReturn only JSON: {"steps":[{"text":"…","min":3}]}`;
    for (const model of ['gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY || '' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 600 } }) });
        if (!r.ok) continue;
        const j = await r.json();
        const t = ((j.candidates || [])[0] || {}).content?.parts?.filter(p => !p.thought).map(p => p.text).join('') || '';
        const o = JSON.parse(t.replace(/^```(json)?|```$/g, '').trim());
        const steps = (o.steps || []).filter(s => s && s.text).slice(0, 8).map(s => ({ text: String(s.text).slice(0, 140), min: Math.max(1, Math.min(120, Math.round(+s.min || 5))) }));
        if (steps.length) return J({ steps, left: Math.max(0, 2 - ((row ? row.n : 0) + 1)) });
      } catch (e) { /* try the next model */ }
    }
    return J({ error: 'The AI didn’t answer. Try again in a moment.' }, 502);
  },

  // Deletes everything: lists, reminders, calendar link, and the account itself.
  async '/api/account/delete'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (request.method !== 'POST' || !sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 405);
    const db = env.DB;
    await db.batch(['data', 'subs', 'rem', 'feeds'].map(t => db.prepare(`DELETE FROM ${t} WHERE uid=?`).bind(uid)));
    const r = await fetch('https://api.clerk.com/v1/users/' + encodeURIComponent(uid), { method: 'DELETE', headers: { Authorization: 'Bearer ' + (env.CLERK_SECRET_KEY || '') } });
    return J({ ok: r.ok || r.status === 404 });
  },
};

// Runs every minute: sends reminders that are due, then tidies up old ones.
export async function sendDue(env) {
  const db = env.DB; await schema(db);
  const due = (await db.prepare('SELECT * FROM rem WHERE sent=0 AND at<=? ORDER BY at LIMIT 100').bind(now()).all()).results || [];
  if (due.length) {
    const v = await vapid(db), subj = subject(env);
    await db.batch(due.map(r => db.prepare('UPDATE rem SET sent=1 WHERE id=?').bind(r.id)));
    for (const r of due) {
      if (now() - r.at > 6 * 3600e3) continue; // too late to be useful
      const subs = (await db.prepare('SELECT * FROM subs WHERE uid=?').bind(r.uid).all()).results || [];
      for (const s of subs) {
        const st = await sendPush(s, { title: r.title, body: r.body, url: r.url, tag: r.id }, v, subj).catch(() => 0);
        if (st === 404 || st === 410) await db.prepare('DELETE FROM subs WHERE endpoint=?').bind(s.endpoint).run();
      }
    }
  }
  if (Math.random() < 0.05) await db.prepare('DELETE FROM rem WHERE sent=1 AND at<?').bind(now() - 7 * 864e5).run();
}

// Schedules a one-off server reminder (used for renewal notices). Same id never fires twice.
export async function scheduleOnce(env, id, uid, at, title, text, link) {
  await schema(env.DB);
  await env.DB.prepare('INSERT OR IGNORE INTO rem(id,uid,at,title,body,url,sent) VALUES(?,?,?,?,?,?,0)').bind(id, uid, at, title, text, link).run();
}

// Builds an .ics calendar from the saved lists: tasks with a date, timed ones as events.
function ics(json, tz) {
  let S = null; try { S = JSON.parse(json || 'null'); } catch { }
  const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pocketstone//Tasks//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Pocketstone', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  const walk = (arr, list) => (arr || []).forEach(it => {
    if (it && it.due && !it.done && /^\d{4}-\d\d-\d\d$/.test(it.due)) {
      const d = it.due.replace(/-/g, '');
      out.push('BEGIN:VEVENT', 'UID:' + esc(it.id) + '-' + d + '@pocketstone', 'DTSTAMP:' + stamp, 'SUMMARY:' + esc((it.emo ? it.emo + ' ' : '') + it.text), 'DESCRIPTION:' + esc((list ? 'List: ' + list + '\n' : '') + (it.note || '')));
      if (/^\d\d:\d\d$/.test(it.at || '')) {
        const [h, m] = it.at.split(':').map(Number), mins = Math.max(15, +it.est || 30), end = h * 60 + m + mins;
        const t = (x) => String(Math.floor(x / 60) % 24).padStart(2, '0') + String(x % 60).padStart(2, '0') + '00';
        const zone = /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(tz || '') ? ';TZID=' + tz : '';
        out.push(`DTSTART${zone}:${d}T${t(h * 60 + m)}`, `DTEND${zone}:${d}T${end >= 1440 ? t(1439) : t(end)}`);
      } else {
        const n = new Date(it.due + 'T00:00:00Z'); n.setUTCDate(n.getUTCDate() + 1);
        out.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + n.toISOString().slice(0, 10).replace(/-/g, ''));
      }
      out.push('END:VEVENT');
    }
    walk(it && it.kids, list);
  });
  if (S && Array.isArray(S.lists)) S.lists.forEach(l => walk(l.items, l.name));
  out.push('END:VCALENDAR');
  return out.map(l => l.length > 74 ? l.match(/.{1,74}/g).join('\r\n ') : l).join('\r\n') + '\r\n';
}
