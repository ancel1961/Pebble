// Cloudflare-only features, backed by the D1 database bound as env.DB:
// sync across devices, reminders that arrive when the app is closed, a calendar feed,
// a free guest try on the welcome page, and deleting an account with all its data.
import { verify } from '../api/_lib.js';
import { makeVapid, sendPush } from './push.js';

const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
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

// Reminders are only ever sent to the browsers' own push services.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
const goodPush = ep => { try { const u = new URL(ep); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname); } catch { return false; } };
// Saved lists live under "main", "profiles", or "p:<person>".
const goodKey = k => /^(main|profiles|p:[A-Za-z0-9]{1,24})$/.test(k);
const TRY_EACH = 2, TRY_ALL = 300, MAX_KEYS = 14, MAX_BYTES = 1500000;
const bytes = s => new TextEncoder().encode(s).length;
// A visitor's network address is only ever stored scrambled, and only for the day.
async function scramble(db, ip, day) {
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(day + '|' + net + '|' + (await vapid(db)).jwk.d));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function body(request) { try { return await request.json(); } catch { return {}; } }

export const ROUTES2 = {
  // Saved lists, per account. k is "main", "p:<person>", or "profiles".
  async '/api/sync'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    const db = env.DB;
    if (request.method === 'GET') {
      const k = String(url.searchParams.get('k') || 'main').slice(0, 40);
      const r = await db.prepare('SELECT json, updated FROM data WHERE uid=? AND k=?').bind(uid, k).first();
      return J(r ? { json: r.json, updated: r.updated } : { json: null, updated: 0 });
    }
    if (!sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 403);
    if (request.method === 'DELETE') { // removing a person you plan for removes their lists and reminders too
      const k = String(url.searchParams.get('k') || ''), pre = 'd:' + uid + ':' + k + ':';
      if (!/^p:/.test(k) || !goodKey(k)) return J({ error: 'Not allowed.' }, 400);
      await db.batch([db.prepare('DELETE FROM data WHERE uid=? AND k=?').bind(uid, k), db.prepare('DELETE FROM rem WHERE uid=? AND substr(id,1,?)=?').bind(uid, pre.length, pre)]);
      return J({ ok: true });
    }
    if (request.method !== 'PUT') return J({ error: 'Not allowed.' }, 405);
    const b = await body(request);
    const k = String(b.k || 'main'), json = String(b.json || '');
    // A device whose clock runs ahead must not block the others, so times from the future are pulled back.
    const updated = Math.min(Math.floor(+b.updated || 0), now() + 60000);
    if (!goodKey(k)) return J({ error: 'Not allowed.' }, 400);
    if (!json || json.length > MAX_BYTES || bytes(json) > MAX_BYTES) return J({ error: 'That is too big to save.' }, 413);
    const cur = (await db.prepare('SELECT k, updated FROM data WHERE uid=?').bind(uid).all()).results || [];
    if (!cur.some(x => x.k === k) && cur.length >= MAX_KEYS) return J({ error: 'That’s the most people you can plan for.' }, 409);
    const w = await db.prepare('INSERT INTO data(uid,k,json,updated) VALUES(?,?,?,?) ON CONFLICT(uid,k) DO UPDATE SET json=excluded.json, updated=excluded.updated WHERE excluded.updated >= data.updated AND (? = 0 OR data.updated = ?)').bind(uid, k, json, updated, +b.base ? 1 : 0, Math.floor(+b.base || 0)).run();
    if (!w.meta.changes) { const c = await db.prepare('SELECT updated FROM data WHERE uid=? AND k=?').bind(uid, k).first(); return J({ ok: false, newer: true, updated: c ? c.updated : 0 }); }
    return J({ ok: true, updated });
  },

  async '/api/push/key'(request, env) { return J({ key: (await vapid(env.DB)).pub }); },

  async '/api/push/sub'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (!sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 403);
    const b = await body(request), s = b.sub || {};
    if (request.method === 'DELETE') { await env.DB.prepare('DELETE FROM subs WHERE endpoint=? AND uid=?').bind(String(s.endpoint || ''), uid).run(); return J({ ok: true }); }
    const ep = String(s.endpoint || ''), keys = s.keys || {};
    if (!goodPush(ep) || !keys.p256dh || !keys.auth) return J({ error: 'That subscription looks wrong.' }, 400);
    await env.DB.prepare('INSERT INTO subs(endpoint,uid,p256dh,auth,created) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, p256dh=excluded.p256dh, auth=excluded.auth').bind(ep, uid, String(keys.p256dh), String(keys.auth), now()).run();
    // Ten devices is plenty; the oldest drop off.
    await env.DB.prepare('DELETE FROM subs WHERE uid=? AND endpoint NOT IN (SELECT endpoint FROM subs WHERE uid=? ORDER BY created DESC LIMIT 10)').bind(uid, uid).run();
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
    const k = goodKey(String(b.k || 'main')) ? String(b.k || 'main') : 'main', pre = 'd:' + uid + ':' + k + ':';
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 300).filter(x => x && x.id && +x.at > now() - 60000 && +x.at < now() + 45 * 864e5)
      .map(x => ({ id: pre + String(x.id).slice(0, 80) + ':' + Math.floor(+x.at), at: Math.floor(+x.at), t: String(x.title || 'Pocketstone').slice(0, 120), b: String(x.body || '').slice(0, 240), u: /^\/(#[a-z]*)?$/.test(x.url || '') ? x.url : '/#today' }));
    // Only this person's unsent reminders are replaced. One that was just sent keeps its row, so it can't go out twice.
    await env.DB.batch([
      env.DB.prepare('DELETE FROM rem WHERE uid=? AND sent=0 AND (substr(id,1,?)=? OR (?=\'main\' AND substr(id,1,2)=\'c:\'))').bind(uid, pre.length, pre, k),
      env.DB.prepare("INSERT OR IGNORE INTO rem(id,uid,at,title,body,url,sent) SELECT value->>'id', ?, value->>'at', value->>'t', value->>'b', value->>'u', 0 FROM json_each(?)").bind(uid, JSON.stringify(items)),
    ]);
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
    const db = env.DB, day = new Date().toISOString().slice(0, 10), k = 't:' + day + ':' + await scramble(db, request.headers.get('cf-connecting-ip') || 'x', day), all = 't:' + day + ':all';
    const add = (key, by) => db.prepare('INSERT INTO tries(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+? RETURNING n').bind(key, by);
    const [mine, total] = (await db.batch([add(k, 1), add(all, 1)])).map(x => x.results[0].n);
    if (mine > TRY_EACH) return J({ error: 'That’s today’s free tries. Pick a plan to keep going. The 3-month and yearly plans start with 7 days free.', limit: true }, 429);
    // Free tries share the AI allowance with paying customers, so there is a daily ceiling for everyone together.
    if (total > TRY_ALL) return J({ error: 'Free tries are used up for today. Pick a plan to keep going, or come back tomorrow.', limit: true }, 429);
    const prompt = `You help people who freeze in front of big jobs. Break this job into 4 to 7 small, concrete steps. Make the first step take under 2 minutes. Reply in the same language as the job. Job: ${JSON.stringify(task)}\nReturn only JSON: {"steps":[{"text":"…","min":3}]}`;
    for (const model of ['gemini-3.5-flash-lite', 'gemini-3.8-flash']) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY || '' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 600 } }) });
        if (!r.ok) continue;
        const j = await r.json();
        const t = ((j.candidates || [])[0] || {}).content?.parts?.filter(p => !p.thought).map(p => p.text).join('') || '';
        const o = JSON.parse(t.replace(/^```(json)?|```$/g, '').trim());
        const steps = (o.steps || []).filter(s => s && s.text).slice(0, 8).map(s => ({ text: String(s.text).slice(0, 140), min: Math.max(1, Math.min(120, Math.round(+s.min || 5))) }));
        if (steps.length) return J({ steps, left: Math.max(0, TRY_EACH - mine) });
      } catch (e) { /* try the next model */ }
    }
    await db.batch([add(k, -1), add(all, -1)]); // our fault, so it doesn't use up a try
    return J({ error: 'The AI didn’t answer. Try again in a moment.' }, 502);
  },

  // Deletes everything: lists, reminders, calendar link, and the account itself.
  async '/api/account/delete'(request, env, url) {
    const uid = await uidOf(request); if (!uid) return J({ error: 'Please sign in.' }, 401);
    if (request.method !== 'POST' || !sameOrigin(request, url)) return J({ error: 'Not allowed.' }, 405);
    const db = env.DB;
    await db.batch(['data', 'subs', 'rem', 'feeds'].map(t => db.prepare(`DELETE FROM ${t} WHERE uid=?`).bind(uid)));
    const r = await fetch('https://api.clerk.com/v1/users/' + encodeURIComponent(uid), { method: 'DELETE', headers: { Authorization: 'Bearer ' + (env.CLERK_SECRET_KEY || '') } });
    if (!r.ok && r.status !== 404) return J({ error: 'Your lists are deleted, but the account itself couldn’t be removed yet. Please try again in a minute.' }, 502);
    return J({ ok: true });
  },
};

// Runs every minute: sends reminders that are due, then tidies up old rows.
// Cloudflare's free plan allows 50 outside calls per run, so a rush is spread over the next few minutes.
const PER_RUN = 12, CHUNK = 4; // devices per minute; 12 stays inside the free plan's 10 ms of processing
export async function sendDue(env) {
  const db = env.DB; await schema(db);
  const t = now(), late = t - 6 * 3600e3, day = new Date(t).toISOString().slice(0, 10);
  await db.batch([
    db.prepare('UPDATE rem SET sent=1 WHERE sent=0 AND at<=? AND (at<? OR NOT EXISTS (SELECT 1 FROM subs WHERE subs.uid=rem.uid))').bind(t, late),
    db.prepare('DELETE FROM rem WHERE sent=1 AND at<?').bind(t - 2 * 864e5),
    db.prepare("DELETE FROM tries WHERE k<? OR k>='tr'").bind('t:' + day),
  ]);
  const due = (await db.prepare('SELECT * FROM rem WHERE sent=0 AND at<=? ORDER BY at LIMIT ?').bind(t, PER_RUN).all()).results || [];
  if (!due.length) return;
  const subs = (await db.prepare('SELECT * FROM subs WHERE uid IN (SELECT value FROM json_each(?))').bind(JSON.stringify([...new Set(due.map(r => r.uid))])).all()).results || [];
  const plan = []; let count = 0;
  for (const r of due) {
    const mine = subs.filter(x => x.uid === r.uid);
    if (count && count + mine.length > PER_RUN) break;
    count += mine.length; plan.push({ r, mine });
  }
  const v = await vapid(db), subj = subject(env), gone = new Set(), again = [];
  // A few at a time, each marked just before it goes out: if a run is cut short, the rest go out a minute later and nothing is sent twice.
  while (plan.length) {
    const part = []; let n = 0; while (plan.length && (!n || n + plan[0].mine.length <= CHUNK)) { n += plan[0].mine.length; part.push(plan.shift()); }
    await db.prepare('UPDATE rem SET sent=1 WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(part.map(x => x.r.id))).run();
    await Promise.all(part.map(async ({ r, mine }) => {
      const st = await Promise.all(mine.map(sub => sendPush(sub, { title: r.title, body: r.body, url: r.url, tag: r.id }, v, subj).catch(() => 0).then(x => { if (x === 404 || x === 410) gone.add(sub.endpoint); return x; })));
      // The push service was busy or down for every device: try again next minute, for up to 15 minutes.
      if (st.length && st.every(x => x === 0 || x === 429 || x >= 500) && t - r.at < 15 * 60e3) again.push(r.id);
    }));
  }
  if (again.length) await db.prepare('UPDATE rem SET sent=0 WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(again)).run();
  if (gone.size) await db.prepare('DELETE FROM subs WHERE endpoint IN (SELECT value FROM json_each(?))').bind(JSON.stringify([...gone])).run();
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
  return out.map(fold).join('\r\n') + '\r\n';
}
// Calendar files allow 75 bytes a line. Long lines wrap between characters, never through the middle of an emoji.
function fold(l) {
  if (bytes(l) <= 75) return l;
  const out = []; let cur = '', n = 0;
  for (const ch of l) { const c = bytes(ch); if (n + c > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += c; }
  return out.concat(cur).join('\r\n ');
}
