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
    '<link rel="icon" href="/icons/icon.svg" type="image/svg+xml"><link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192"><meta property="og:image" content="https://pocketstone.github-undermost293.workers.dev/icons/icon-512.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Pocketstone">\n<meta name="theme-color" content="#F3F3E9" media="(prefers-color-scheme: light)">')
# profiles: storage key per person
rep("const KEY='pebble.v1';", "const KEY='pebble.v1';let PROF=(()=>{try{return localStorage.getItem('pebble.profile')||'me'}catch(e){return 'me'}})();const PKEY=()=>PROF==='me'?KEY:KEY+'.p.'+PROF;")
rep("try{S=norm(JSON.parse(localStorage.getItem(KEY)||'null'))}", "try{S=norm(JSON.parse(localStorage.getItem(PKEY())||'null'))}")
rep("localStorage.setItem(KEY,JSON.stringify(", "localStorage.setItem(PKEY(),JSON.stringify(", 2)
# renewal details from /api/me
rep("cancelled:!!j.cancelled,credits:j.credits||null});", "cancelled:!!j.cancelled,credits:j.credits||null,renewAt:j.renewAt||0,price:j.price||null,manage:j.manage||''});")
# open offline when the account was recently confirmed
rep("try{cfg=await (await fetch('/api/config',{cache:'no-store'})).json()}catch(e){fail();return}", "try{cfg=await (await fetch('/api/config',{cache:'no-store'})).json()}catch(e){if(offlineOpen())return;fail();return}")
rep("}catch(e){console.error(e);fail(tr('Sign-in couldn’t load. Check your connection and try again.'));return}", "}catch(e){console.error(e);if(offlineOpen())return;fail(tr('Sign-in couldn’t load. Check your connection and try again.'));return}")
# list header shows when you'd finish
rep("(rem?' · '+esc(trf('about {t} left',{t:fmt(rem)})):'')", "(rem?' · '+esc(trf('about {t} left',{t:fmt(rem)}))+' · '+esc(trf('done around {t}',{t:etaAt(rem)})):'')")
# reminders while open: the switch label no longer implies that is the only kind
rep("${SW('remind','Reminders while Pocketstone is open','A sound and a message when a timed task is due')}", "${SW('remind','Reminders while Pocketstone is open','A sound and a message when a timed task is due. For reminders when it’s closed, see below.')}")
# FAQ: where lists live, plus new questions
rep("['Where are my lists kept?','In your browser, on this device. Text you send to an AI helper goes to Google Gemini to get the answer.']",
    "['Where are my lists kept?','In your account, so they’re on every device you sign in on, and on each device too, so they work offline. Text you send to an AI helper goes to Google Gemini to get the answer. You can delete everything at any time from Settings.'],['Will the price go up?','Not for you. Whatever you pay when you subscribe stays your price for as long as you stay subscribed.'],['Does it work on Android and Windows?','Yes. Pocketstone works in any modern browser on iPhone, iPad, Android, Mac, Windows and Chromebook, and you can install it like an app.']")
# Trial: 7 days free, card taken at Gumroad checkout, plan starts automatically after.
# The welcome page shows prices and savings only; the full trial terms sit at the bottom of the plan screen, right before checkout.
rep("['Do I need a card for the free trial?','No. Every plan starts with 7 days free. When the trial ends, you pick monthly, every 3 months or yearly, or you stop.']",
    "['How does the free trial work?','The 3-month and yearly plans start with 7 days free, with every tool and 300 AI credits. The monthly plan starts right away, with no trial. You’ll see all the details before you check out.']")
rep("Free for 7 days, no card needed. Then $14.99 a month, or save up to 17% paying yearly.", "7 days free on the 3-month and yearly plans. Save up to 17% paying yearly.")
rep("${tr0?`<div class=\"ptrial\"><button class=\"btn pri\" data-g=\"trial\" type=\"button\">${esc(tr('Start your 7-day free trial'))}</button><p class=\"hint\">${esc(tr('No card needed. Every plan includes it. Pick a plan any time.'))}</p></div>`:''}", "")
s = s.replace("pl('Monthly','$14.99','Billed every month'", "pl('Monthly','$14.99','The simple way'", 1)
s = s.replace("pl('Every 3 months','$39.99','$13.33 a month, billed every 3 months'", "pl('Every 3 months','$39.99','$13.33 a month'", 1)
s = s.replace("pl('Yearly','$149','$12.42 a month, billed yearly'", "pl('Yearly','$149','$12.42 a month'", 1)
TERMS = "<p class=\"terms\">${esc(tr('Payment terms: a card is needed at checkout. Monthly has no free trial: your card is charged $14.99 today, then every month until you cancel. The 3-month and yearly plans start with 7 days free. When the 7 days end, your card is charged the price shown, then again every 3 months or every year until you cancel. Cancel before the 7 days end and you won’t be charged. You can cancel any time from Settings.'))}</p>"
rep("Secure checkout by Gumroad. Subscriptions renew automatically and you can cancel anytime.'))}</p><p class=\"hint\"><button class=\"linkbtn\" data-g=\"link\" type=\"button\">${esc(tr('Already paid? Link your purchase'))}</button></p>${who}`}",
    "Secure checkout by Gumroad.'))}</p><p class=\"hint\"><button class=\"linkbtn\" data-g=\"link\" type=\"button\">${esc(tr('Already paid? Link your purchase'))}</button></p>${who}" + TERMS + "`}")

rep("['Can I cancel?','Yes, anytime, from the link in your Gumroad receipt. Subscriptions renew automatically until you cancel.']", "['Can I cancel?','Yes, anytime, in one tap from Settings or from the link in your Gumroad receipt.']")
for a in ['Choose 3 months','Choose yearly']:
    rep("esc(tr('%s'))}</button></div>" % a, "esc(tr('Start 7 days free'))}</button></div>")
rep("['Renews every month','Cancel anytime']", "['Every tool included','Cancel anytime']")
# Monthly has no free trial: only the 3-month and yearly cards say "7 days free"
rep("Every plan has all {n} tools and 300 AI credits a month, and starts with 7 days free. Pay longer, pay less.", "Every plan has all {n} tools and 300 AI credits a month. The 3-month and yearly plans start with 7 days free.")
rep('''<span class="ribbon">${esc(tr(best?'Best value · 7 days free':'7 days free'))}</span><h3>${esc(tr(n))}</h3><div class="price">${p}''', '''${save?`<span class="ribbon">${esc(tr(best?'Best value · 7 days free':'7 days free'))}</span>`:''}<h3>${esc(tr(n))}</h3><div class="price">${p}''')
rep('''data-g="up" type="button">${esc(tr('Start 7 days free'))}</button></div>`,''', '''data-g="up" type="button">${esc(tr(save?'Start 7 days free':'Choose monthly'))}</button></div>`,''')
# Changing plan: Gumroad keeps each plan as its own subscription, so say so before someone pays for two.
rep("<div class=\"plans\">\n<div class=\"plan\"><h3 aria-level=\"2\">${esc(tr('Monthly'))}", "${AUTH.ok&&['month','quarter','year'].includes(AUTH.plan)&&!AUTH.cancelled?`<div class=\"note swap\"><p>${esc(trf('You’re on the {p} plan. A new plan is a separate subscription, so cancel your current one too, or you’ll pay for both.',{p:tr(PLANLAB[AUTH.plan]||AUTH.plan)}))}</p><p><a href=\"${esc(AUTH.manage||'https://app.gumroad.com/library')}\" target=\"_blank\" rel=\"noopener\">${esc(tr('Cancel my current plan in Gumroad'))}</a></p></div>`:''}<div class=\"plans\">\n<div class=\"plan\"><h3 aria-level=\"2\">${esc(tr('Monthly'))}")
rep("${esc(tr('Already paid? Link your purchase'))}</button></p>${who}", "${esc(tr('Already paid? Link your purchase'))}</button>${AUTH.ok?` · <button class=\"linkbtn\" data-g=\"close\" type=\"button\">${esc(tr('Back to Pocketstone'))}</button>`:''}</p>${who}")
# modules
css = open('src/extra.css', encoding='utf-8').read()
js = open('src/extra.js', encoding='utf-8').read()
i = s.rfind('</style>'); s = s[:i] + css + s[i:]
rep("window.addEventListener('hashchange',()=>{route();", js + "\nwindow.addEventListener('hashchange',()=>{route();")
open('index.html', 'w', encoding='utf-8').write(s)
print('built index.html', len(s))
