# Builds index.html from src/base.html (the v9 page) plus the v10 features in src/extra.js and src/extra.css.
import re, sys
s = open('src/base.html', encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit(f'expected {n} match(es), found {c}: {a[:80]}')
    s = s.replace(a, b)

# PWA tags
rep('<meta name="theme-color" content="#F3F3E9" media="(prefers-color-scheme: light)">',
    '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Pocketstone">\n<meta name="theme-color" content="#F3F3E9" media="(prefers-color-scheme: light)">')
# profiles: storage key per person
rep("const KEY='pebble.v1';", "const KEY='pebble.v1';let PROF=(()=>{try{return localStorage.getItem('pebble.profile')||'me'}catch(e){return 'me'}})();const PKEY=()=>PROF==='me'?KEY:KEY+'.p.'+PROF;")
rep("try{S=norm(JSON.parse(localStorage.getItem(KEY)||'null'))}", "try{S=norm(JSON.parse(localStorage.getItem(PKEY())||'null'))}")
rep("function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}", "function saveLocal(){try{localStorage.setItem(PKEY(),JSON.stringify(S))}catch(e){}}")
# renewal details from /api/me
rep("cancelled:!!j.cancelled,credits:j.credits||null});", "cancelled:!!j.cancelled,credits:j.credits||null,renewAt:j.renewAt||0,price:j.price||null,manage:j.manage||''});")
# open offline when the account was recently confirmed
rep("try{cfg=await (await fetch('/api/config',{cache:'no-store'})).json()}catch(e){gate('error');return}", "try{cfg=await (await fetch('/api/config',{cache:'no-store'})).json()}catch(e){if(offlineOpen())return;gate('error');return}")
rep("}catch(e){console.error(e);gate('error',tr('Sign-in couldn’t load. Check your connection and try again.'));return}", "}catch(e){console.error(e);if(offlineOpen())return;gate('error',tr('Sign-in couldn’t load. Check your connection and try again.'));return}")
# list header shows when you'd finish
rep("(rem?' · '+esc(trf('about {t} left',{t:fmt(rem)})):'')", "(rem?' · '+esc(trf('about {t} left',{t:fmt(rem)}))+' · '+esc(trf('done around {t}',{t:etaAt(rem)})):'')")
# reminders while open: the switch label no longer implies that is the only kind
rep("${SW('remind','Reminders while Pocketstone is open','A sound and a message when a timed task is due')}", "${SW('remind','Reminders while Pocketstone is open','A sound and a message when a timed task is due. For reminders when it’s closed, see below.')}")
# FAQ: where lists live, plus new questions
rep("['Where are my lists kept?','In your browser, on this device. Text you send to an AI helper goes to Google Gemini to get the answer.']",
    "['Where are my lists kept?','In your account, so they’re on every device you sign in on, and on each device too, so they work offline. Text you send to an AI helper goes to Google Gemini to get the answer. You can delete everything at any time from Settings.'],['Will the price go up?','Not for you. Whatever you pay when you subscribe stays your price for as long as you stay subscribed. We also remind you 3 days before every renewal.'],['Does it work on Android and Windows?','Yes. Pocketstone works in any modern browser on iPhone, iPad, Android, Mac, Windows and Chromebook, and you can install it like an app.']")
# paywall promise
rep("Subscriptions renew automatically and you can cancel anytime.'))}</p>", "Subscriptions renew automatically and you can cancel anytime.'))} ${esc(tr('Your price never goes up while you stay subscribed, and we remind you 3 days before each renewal.'))}</p>")
# modules
css = open('src/extra.css', encoding='utf-8').read()
js = open('src/extra.js', encoding='utf-8').read()
i = s.rfind('</style>'); s = s[:i] + css + s[i:]
rep("window.addEventListener('hashchange',()=>{route();", js + "\nwindow.addEventListener('hashchange',()=>{route();")
open('index.html', 'w', encoding='utf-8').write(s)
print('built index.html', len(s))
