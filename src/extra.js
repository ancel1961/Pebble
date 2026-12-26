/* ===== v10: features from the competitor review ===== */
Object.assign(I,{day:'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M8 14h4',routine:'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4 4v4.2h4.2M12 8v4l2.5 2',habit:'M4 12l5 5L20 6M4 20h16',checkin:'M12 21a9 9 0 1 0 0-18a9 9 0 1 0 0 18zM8.5 14.5c1.9 2 5.1 2 7 0M9 9.5h.01M15 9.5h.01',inbox:'M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5',gift:'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C10 3 6 3 6 5.5S12 7 12 7zm0 0c2-4 6-4 6-1.5S12 7 12 7',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',phone:'M8 3h8v18H8zM11 18h2'});
Object.assign(DSET,{chimes:true,voice:false,buddy:false,morning:true,ckAt:'09:00'});
Object.assign(PLANLAB,{gift:'Gift year'});
function fixS(){S.set=Object.assign({...DSET},S.set||{});['routines','habits','moods','cal'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});if(!S.pal||typeof S.pal!=='object')S.pal={name:'Pip'}}
fixS();
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const hm=m=>{m=Math.max(0,Math.min(1439,Math.round(m)));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const toMin=a=>{const[h,m]=String(a||'0:0').split(':').map(Number);return(h||0)*60+(m||0)};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
function etaAt(mins){const d=new Date(Date.now()+num(mins)*60000);return d.toLocaleTimeString(loc(),{hour:'numeric',minute:'2-digit'})}
function speakLine(t){if(!S.set.voice||!TTS)return;try{TTS.speak(String(t))}catch(e){}}
function softChime(){if(!AC||!S.set.sound)return;try{const o=AC.createOscillator(),g=AC.createGain(),t0=AC.currentTime;o.frequency.value=740;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.14,t0+.03);g.gain.exponentialRampToValueAtTime(.0001,t0+.7);o.connect(g).connect(AC.destination);o.start(t0);o.stop(t0+.75)}catch(e){}}
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- companion: Pip, a small stone that grows things as you finish them. It never shrinks. ---------- */
const PIPSTAGE=[[0,'A plain stone, ready when you are'],[5,'A first sprout'],[15,'Two leaves'],[40,'A small flower'],[100,'Moss and a flower'],[250,'A whole little garden'],[500,'In full bloom']];
function pipStage(){const n=S.log.length;let k=0;PIPSTAGE.forEach((s,i)=>{if(n>=s[0])k=i});return k}
function pipSVG(stage,cls=''){const g=[];
 if(stage>=1)g.push('<path d="M50 30 C50 22 50 18 50 14" stroke="#3f6b2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
 if(stage>=1)g.push('<ellipse cx="44.5" cy="17" rx="5.5" ry="3" transform="rotate(-28 44.5 17)" fill="#5d8f3f"/>');
 if(stage>=2)g.push('<ellipse cx="55.5" cy="14" rx="5.5" ry="3" transform="rotate(26 55.5 14)" fill="#6fa34d"/>');
 if(stage>=3)g.push('<g transform="translate(50 9)"><circle r="2.6" fill="#f4c542"/>'+[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-4.4" rx="2.4" ry="3.2" transform="rotate(${a})" fill="#E33529"/>`).join('')+'<circle r="2.2" fill="#f4c542"/></g>');
 if(stage>=4)g.push('<path d="M22 44c4-5 10-6 15-4 3-3 9-3 12 0-6 2-17 4-27 4z" fill="#6fa34d" opacity=".9"/>');
 if(stage>=5)g.push('<g transform="translate(76 38)"><path d="M-1 0v7" stroke="#e9dfc9" stroke-width="2.4" stroke-linecap="round"/><path d="M-6 1c0-5 10-5 10 0z" fill="#CC2C21"/><circle cx="-2.5" cy="-1" r=".9" fill="#fff"/></g>');
 if(stage>=6)g.push('<g transform="translate(30 36)">'+[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-3" rx="1.6" ry="2.4" transform="rotate(${a})" fill="#f6b3c4"/>`).join('')+'<circle r="1.4" fill="#f4c542"/></g>');
 return `<svg class="pip ${cls}" viewBox="0 0 100 80" aria-hidden="true"><ellipse cx="50" cy="74" rx="34" ry="4" fill="currentColor" opacity=".1"/><path d="M14 54c0-15 15-25 36-25s36 9 36 23-15 22-36 22-36-6-36-20z" fill="#8c958f"/><path d="M20 50c3-10 15-17 30-17" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/><g class="eyes"><ellipse cx="40" cy="52" rx="2.6" ry="3.2" fill="#1d2a25"/><ellipse cx="60" cy="52" rx="2.6" ry="3.2" fill="#1d2a25"/></g><path d="M45 59q5 4 10 0" stroke="#1d2a25" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="33" cy="58" rx="3.6" ry="2" fill="#E33529" opacity=".25"/><ellipse cx="67" cy="58" rx="3.6" ry="2" fill="#E33529" opacity=".25"/>${g.join('')}</svg>`}
function pipCard(){const k=pipStage(),n=S.log.length,nx=PIPSTAGE[k+1];
 return `<div class="card pipcard">${pipSVG(k)}<div class="col"><h3 aria-level="2"><span data-nt>${esc(S.pal.name||'Pip')}</span></h3><p>${esc(tr(PIPSTAGE[k][1]))}. ${esc(trf('{n} wins so far.',{n}))}</p>${nx?`<p class="hint">${esc(trf('Something new grows at {m} wins. Pip never shrinks, even if you take a break.',{m:nx[0]}))}</p>`:`<p class="hint">${esc(tr('Pip has everything now, thanks to you.'))}</p>`}<div class="row"><button class="btn sm ghost" id="pipname" type="button">${esc(tr('Rename'))}</button></div></div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('#pipname');if(!b)return;const v=prompt(tr('What should your stone be called?'),S.pal.name||'Pip');if(v&&v.trim()){S.pal.name=v.trim().slice(0,24);save();refresh()}});

/* ---------- Wins: no streaks that reset, plus planned vs actual and Pip ---------- */
const renderWins0=renderWins;
renderWins=function(){renderWins0();const el=$('#wbody');if(!el)return;const res=$('.res',el);if(!res)return;
 const days=new Set(S.log.map(w=>ymd(new Date(w.t)))).size;
 const st=$('.stats',el);if(st){const c=st.children[2];if(c)c.innerHTML=`<p>${esc(tr('Days you showed up'))}</p><b class="huge">${days}</b>`}
 const wk=S.log.filter(w=>w.t>Date.now()-7*864e5&&w.a>0&&w.p>0);let pv='';
 if(wk.length){const P=wk.reduce((a,w)=>a+w.p,0),A=wk.reduce((a,w)=>a+w.a,0),r=A/P;pv=`<div class="card col"><h3 aria-level="2">${esc(tr('Planned vs actual, last 7 days'))}</h3><div class="stats"><div><p>${esc(tr('Planned'))}</p><b class="huge">${esc(fmt(P))}</b></div><div><p>${esc(tr('Actually took'))}</p><b class="huge">${esc(fmt(A))}</b></div></div><p class="hint">${esc(r>1.15?trf('Things took about {x}× what you planned. That’s normal, and now you know your number. Time check can pad estimates for you.',{x:r.toFixed(1)}):r<.85?tr('You finished faster than planned. Nice.'):tr('Your plans and real time are close. That’s a real skill.'))}</p></div>`}
 res.insertAdjacentHTML('afterbegin',pipCard());if(pv)res.insertAdjacentHTML('beforeend',pv)};

/* ---------- Focus: time warnings, real time spent, and a camera-free body double ---------- */
const BUDDY={on:false,last:'',said:{},msg:''};
const BLINES={start:['I’m here. Let’s start with: {t}','Working alongside you. First up: {t}','Okay, together. {t}'],mid:['Still with it? You’re doing fine.','Halfway-ish. Keep the pace gentle.','I’m still here, working too.'],late:['Nearly there. Finish the bit you’re on.','Last stretch. You’ve got this.'],done:['That’s done. I saw it.','Nice. One less thing.','Done. Want the next one?']};
const pick=a=>a[Math.floor(Math.random()*a.length)];
function buddyPanel(){const k=pipStage();
 return `<div class="buddy${BUDDY.on?' on':''}" id="buddy">${pipSVG(k,BUDDY.on&&T.run?'work':'')}<div class="col"><div class="row between"><b>${esc(BUDDY.on?trf('{n} is working with you',{n:S.pal.name||'Pip'}):tr('Work alongside someone'))}</b><button class="btn sm${BUDDY.on?'':' pri'}" data-bd="toggle" type="button">${esc(tr(BUDDY.on?'Work alone':'Start together'))}</button></div>
<p class="hint" id="bdmsg" aria-live="polite">${esc(BUDDY.msg||tr('A quiet companion that checks in now and then. No camera, no strangers, no one to cancel on you.'))}</p>
${BUDDY.ask?`<div class="row"><button class="btn sm" data-bd="ok" type="button">${esc(tr('Still going'))}</button><button class="btn sm ghost" data-bd="stuck" type="button">${esc(tr('I’m stuck'))}</button></div>`:''}</div></div>`}
function buddySay(t,ask){BUDDY.msg=t;BUDDY.ask=!!ask;const b=$('#buddy');if(b)b.outerHTML=buddyPanel();speakLine(t)}
const renderFocus0=renderFocus;
renderFocus=function(){renderFocus0();const fc=$('#fc');if(!fc)return;
 const L0=curList(),rem=L0.items.reduce((a,i)=>a+left(i),0),h=$('#fc .hint');
 if(h&&rem)h.insertAdjacentHTML('beforeend',' · '+esc(trf('whole list done around {t}',{t:etaAt(rem)})));
 const Lc=T.id&&locate(T.id);if(Lc&&Lc.it.act>59&&h)h.insertAdjacentHTML('beforeend',' · '+esc(trf('{t} spent so far',{t:fmt(Math.round(Lc.it.act/60))})));
 if(!$('#buddy'))fc.insertAdjacentHTML('beforeend',buddyPanel())};
document.addEventListener('click',e=>{const b=e.target.closest('[data-bd]');if(!b)return;const a=b.dataset.bd;
 if(a==='toggle'){BUDDY.on=!BUDDY.on;BUDDY.said={};BUDDY.ask=false;const Lc=T.id&&locate(T.id);BUDDY.msg=BUDDY.on?trf(pick(BLINES.start),{t:Lc?Lc.it.text:tr('the next small thing')}):'';const p=$('#buddy');if(p)p.outerHTML=buddyPanel();if(BUDDY.on){speakLine(BUDDY.msg);if(!T.run){wakeAudio();startTimer()}}return}
 if(a==='ok'){buddySay(tr('Good. I’ll keep quiet for a bit.'))}
 if(a==='stuck'){const Lc=T.id&&locate(T.id);const t=Lc?Lc.it.text:'';location.hash='unstuck';setTimeout(()=>{const i=$('#uin');if(i){i.value=t;i.focus()}},60)}});
const TW={};
let ACT0=0;
setInterval(()=>{if(!T.run||!T.id){ACT0=0;return}const nowT=Date.now(),gone=ACT0?Math.max(0,Math.min(3600,Math.round((nowT-ACT0)/1000))):1;if(!gone)return;ACT0=nowT;
 if(!T.brk){const Lc=locateAny(T.id);if(Lc){const a0=Lc.it.act||0;Lc.it.act=a0+gone;if(Math.floor(Lc.it.act/30)!==Math.floor(a0/30))saveLocal()}}
 if(S.set.chimes&&!T.brk)[[60,'One minute left.',15],[300,'Five minutes left.',240]].forEach(([s,l,lo])=>{const k=T.id+':'+s+':'+T.total;if(T.total>s+30&&T.sec<=s&&!TW[k]){TW[k]=1;if(T.sec>lo){softChime();toast(tr(l));speakLine(tr(l))}}else if(T.sec>s)delete TW[k]});
 if(BUDDY.on&&!T.brk&&T.total>=240){const f=1-T.sec/T.total,k=T.id+':'+T.total;
  if(f>=.34&&!BUDDY.said[k+'m']){BUDDY.said[k+'m']=1;buddySay(tr(pick(BLINES.mid)),true)}
  else if(f>=.75&&!BUDDY.said[k+'l']){BUDDY.said[k+'l']=1;buddySay(tr(pick(BLINES.late)))}}},1000);
const complete0=complete;
complete=function(Lc,v,list){complete0(Lc,v,list);if(v){const w=S.log[S.log.length-1];if(w&&w.id===Lc.it.id){w.p=num(Lc.it.est)||0;w.a=Math.round((Lc.it.act||0)/60);saveLocal()}if(BUDDY.on&&VIEW==='focus')setTimeout(()=>buddySay(tr(pick(BLINES.done))),400)}};

/* ---------- My day: a timeline you can drag on, with Replan ---------- */
let DAYD=null;const PXM=1.1,D0=6*60,D1=24*60;
function dayItems(d){const out=[];allItems().forEach(x=>{const it=x.it;if(!it.text||it.done||it.due!==d)return;if((it.kids||[]).some(k=>!k.done&&k.at))return;out.push(x)});return out}
function dayRoutines(d){const wd=pd(d).getDay();return S.routines.filter(r=>r.at&&(r.days||[]).includes(wd))}
function dayCal(d){return S.cal.filter(c=>c.d===d)}
function busy(d,skip){const b=[];dayItems(d).forEach(x=>{if(x.it.at&&x.it.id!==skip)b.push([toMin(x.it.at),toMin(x.it.at)+Math.max(15,left(x.it)||30)])});dayCal(d).forEach(c=>b.push([toMin(c.s),toMin(c.e)]));dayRoutines(d).forEach(r=>b.push([toMin(r.at),toMin(r.at)+rTotal(r)]));return b.sort((a,c)=>a[0]-c[0])}
function freeSlot(d,len,from){let s=Math.ceil(Math.max(from,D0)/15)*15;for(const[a,e]of busy(d)){if(s+len<=a)break;if(e>s)s=Math.ceil(e/15)*15}return s+len<=22*60?s:-1}
function renderDay(){const el=$('#dbody');if(!el)return;const d=DAYD||today(),isT=d===today();
 const items=dayItems(d),timed=items.filter(x=>x.it.at),tray=items.filter(x=>!x.it.at),now=nowMin();
 const blocks=[...timed.map(x=>({k:'t',id:x.it.id,s:toMin(x.it.at),len:Math.max(15,left(x.it)||30),t:(x.it.emo?x.it.emo+' ':'')+x.it.text,sub:x.list.name,missed:isT&&toMin(x.it.at)+Math.max(15,left(x.it)||30)<now})),...dayCal(d).map(c=>({k:'c',s:toMin(c.s),len:Math.max(15,toMin(c.e)-toMin(c.s)),t:c.t,sub:tr('Calendar')})),...dayRoutines(d).map(r=>({k:'r',rid:r.id,s:toMin(r.at),len:Math.max(15,rTotal(r)),t:(r.emo?r.emo+' ':'')+r.name,sub:tr('Routine')}))];
 const hours=[];for(let m=D0;m<D1;m+=60)hours.push(m);const missed=blocks.filter(b=>b.missed).length;
 const planned=timed.reduce((a,x)=>a+Math.max(15,left(x.it)||30),0);
 el.innerHTML=`<div class="card col"><div class="row between"><div class="chips" role="group"><button type="button" data-dy="d" data-v="${today()}" aria-pressed="${isT}">${esc(tr('Today'))}</button><button type="button" data-dy="d" data-v="${addDays(today(),1)}" aria-pressed="${d===addDays(today(),1)}">${esc(tr('Tomorrow'))}</button></div><input type="date" id="dydate" value="${d}" aria-label="${esc(tr('Pick a day'))}" style="max-width:12em"></div>
<p class="hint">${esc(trf('{n} planned · {t}',{n:timed.length,t:fmt(planned)}))}${isT&&timed.length?' · '+esc(trf('last thing ends around {t}',{t:fmtTime(hm(Math.max(...blocks.filter(b=>b.k==='t').map(b=>b.s+b.len))))})):''}</p>
<div class="row">${isT?`<button class="btn sm${missed?' pri':''}" data-dy="replan" type="button">${ico('rep')}${esc(missed?trf('Replan {n} missed',{n:missed}):tr('Replan the rest of today'))}</button>`:''}<button class="btn sm" data-dy="tom" type="button">${esc(tr('Move unfinished to tomorrow'))}</button><label class="btn sm ghost" style="cursor:pointer">${ico('down')}${esc(tr('Add events from a calendar file'))}<input type="file" id="dyics" accept=".ics,text/calendar" hidden></label></div></div>
${tray.length?`<div class="card col"><h3 aria-level="2">${esc(tr('Not scheduled yet'))}</h3><p class="hint">${esc(tr('Drag onto the timeline, or let Pocketstone find a gap.'))}</p><ul class="tray">${tray.map(x=>`<li data-id="${x.it.id}" class="tblock drag"><span data-nt>${x.it.emo?esc(x.it.emo)+' ':''}${esc(x.it.text)}</span><em>${esc(fmt(Math.max(15,left(x.it)||30)))}</em><button class="btn sm" data-dy="fit" type="button">${esc(tr('Fit it in'))}</button></li>`).join('')}</ul></div>`:''}
<div class="card tl-card"><div class="tl" id="tl" style="height:${(D1-D0)*PXM}px">${hours.map(m=>`<div class="hr" style="top:${(m-D0)*PXM}px"><span>${esc(fmtTime(hm(m)))}</span></div>`).join('')}
${isT&&now>D0&&now<D1?`<div class="nowl" style="top:${(now-D0)*PXM}px"><span>${esc(tr('Now'))}</span></div>`:''}
${blocks.map(b=>`<div class="blk k${b.k}${b.missed?' missed':''}${b.k==='t'?' drag':''}" ${b.id?`data-id="${b.id}"`:''} style="top:${(Math.max(b.s,D0)-D0)*PXM}px;height:${Math.max(26,b.len*PXM-3)}px"><div class="bt"><b data-nt>${esc(b.t)}</b><span>${esc(fmtTime(hm(b.s)))}–${esc(fmtTime(hm(b.s+b.len)))} · <span data-nt>${esc(b.sub)}</span></span></div>${b.k==='t'?`<div class="bacts"><button class="tw" data-dy="m15" type="button" aria-label="${esc(tr('15 minutes earlier'))}">−</button><button class="tw" data-dy="p15" type="button" aria-label="${esc(tr('15 minutes later'))}">+</button><button class="tw" data-dy="un" type="button" aria-label="${esc(tr('Take off the timeline'))}">×</button></div>`:b.k==='r'?`<a class="tw" href="#routines" aria-label="${esc(tr('Open routines'))}">›</a>`:''}</div>`).join('')}</div></div>`;
 if(isT){const tl=$('#tl');const y=Math.max(0,(now-D0-60)*PXM);const c=tl&&tl.parentElement;if(c&&!renderDay.scrolled){c.scrollTop=y;renderDay.scrolled=1}}}
function setAt(id,d,m){const Lc=locateAny(id);if(!Lc)return;pushUndo();Lc.it.due=d;Lc.it.at=m==null?'':hm(Math.round(m/15)*15);Lc.it.fired='';save();renderDay()}
T_.day={name:'My day',short:'Your day on a timeline',icon:'day',
html:()=>`${H('My day','See your day as time, not a list. Drag things to move them. If the day goes sideways, Replan moves what’s left into the gaps.')}<div id="dbody" class="res"></div>`,
bind(m){renderDay.scrolled=0;renderDay();
 m.addEventListener('change',e=>{if(e.target.id==='dydate'&&e.target.value){DAYD=e.target.value;renderDay()}if(e.target.id==='dyics'){const f=e.target.files[0];if(f)f.text().then(t=>{const n=importICS(t);toast(n?trf('Added {n} calendar events.',{n}):tr('No upcoming events found in that file.'));renderDay()})}});
 m.addEventListener('click',e=>{const b=e.target.closest('[data-dy]');if(!b)return;const a=b.dataset.dy,d=DAYD||today();
  if(a==='d'){DAYD=b.dataset.v;renderDay();return}
  if(a==='replan'){replan();return}
  if(a==='tom'){pushUndo();let n=0;dayItems(d).forEach(x=>{x.it.due=addDays(d,1);x.it.at='';x.it.fired='';n++});save();renderDay();toast(n?trf('Moved {n} to tomorrow. Fresh start.',{n}):tr('Nothing left to move.'));return}
  const id=(b.closest('[data-id]')||{}).dataset?.id;if(!id)return;const Lc=locateAny(id);if(!Lc)return;
  if(a==='fit'){const len=Math.max(15,left(Lc.it)||30),s=freeSlot(d,len,d===today()?nowMin():D0+3*60);if(s<0){toast(tr('No gap big enough today. Try tomorrow.'));return}setAt(id,d,s);toast(trf('Fitted in at {t}.',{t:fmtTime(hm(s))}))}
  if(a==='m15'||a==='p15')setAt(id,d,toMin(Lc.it.at)+(a==='p15'?15:-15));
  if(a==='un')setAt(id,d,null)});
 // dragging: blocks on the timeline and items in the tray
 let DR=null;
 m.addEventListener('pointerdown',e=>{const el=e.target.closest('.drag');if(!el||e.target.closest('button,a,input'))return;const tl=$('#tl');if(!tl)return;e.preventDefault();
  const r=el.getBoundingClientRect();DR={id:el.dataset.id,el,dy:e.clientY-r.top,ghost:null,moved:false,x0:e.clientX,y0:e.clientY};
  if(!el.classList.contains('blk')){const g=el.cloneNode(true);g.classList.add('ghost');g.style.width=r.width+'px';document.body.appendChild(g);DR.ghost=g;g.style.left=r.left+'px';g.style.top=r.top+'px'}
  el.setPointerCapture&&el.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{if(!DR)return;if(Math.abs(e.clientY-DR.y0)+Math.abs(e.clientX-DR.x0)>4)DR.moved=true;const tl=$('#tl');const tr0=tl.getBoundingClientRect();
  if(DR.ghost){DR.ghost.style.top=(e.clientY-DR.dy)+'px';DR.ghost.style.left=(e.clientX-20)+'px'}
  else{const y=Math.max(0,Math.min(tr0.height-20,e.clientY-tr0.top-DR.dy));DR.el.style.top=(Math.round(y/PXM/15)*15*PXM)+'px';DR.el.classList.add('moving')}});
 const end=e=>{if(!DR)return;const d=DAYD||today(),tl=$('#tl'),r=tl.getBoundingClientRect(),D=DR;DR=null;if(D.ghost)D.ghost.remove();if(!D.moved){renderDay();return}
  if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right){renderDay();return}
  const y=e.clientY-r.top-(D.ghost?0:D.dy);setAt(D.id,d,D0+y/PXM)};
 m.addEventListener('pointerup',end);m.addEventListener('pointercancel',()=>{if(DR&&DR.ghost)DR.ghost.remove();DR=null;renderDay()})}};
function replan(){const d=today(),now=nowMin();pushUndo();let moved=0,tom=0;
 const miss=dayItems(d).filter(x=>x.it.at&&toMin(x.it.at)+Math.max(15,left(x.it)||30)<=now).concat(dayItems(d).filter(x=>!x.it.at));
 miss.forEach(x=>{x.it.at='';});
 miss.forEach(x=>{const len=Math.max(15,left(x.it)||30),s=freeSlot(d,len,now+5);if(s>=0){x.it.at=hm(s);moved++}else{x.it.due=addDays(d,1);tom++}x.it.fired=''});
 save();renderDay();toast(moved||tom?trf('Replanned: {a} fitted into today, {b} moved to tomorrow.',{a:moved,b:tom}):tr('Nothing to replan. You’re on track.'))}

/* ---------- calendar files (.ics) in and out ---------- */
function importICS(t){t=String(t).replace(/\r?\n[ \t]/g,'');const evs=t.split('BEGIN:VEVENT').slice(1);let n=0;const lim=addDays(today(),60),from=addDays(today(),-1);
 const val=(e,k)=>{const m=e.match(new RegExp('\\n'+k+'[^:\\n]*:([^\\n\\r]*)'));return m?m[1].trim():''};
 const dt=s=>{const m=String(s).match(/(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?(\d\d)?(Z)?/);if(!m)return null;let d=new Date(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0));if(m[7])d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)));return{d,allDay:!m[4]}};
 for(const raw of evs){const e='\n'+raw;const s=dt(val(e,'DTSTART'));if(!s||s.allDay)continue;const en=dt(val(e,'DTEND'))||{d:new Date(s.d.getTime()+3600e3)};const title=val(e,'SUMMARY').replace(/\\([,;\\])/g,'$1').replace(/\\n/g,' ')||tr('Event');
  const rr=val(e,'RRULE');const reps=/FREQ=WEEKLY/.test(rr)?8:/FREQ=DAILY/.test(rr)?30:1;const step=/FREQ=DAILY/.test(rr)?1:7;
  for(let i=0;i<reps;i++){const a=new Date(s.d),b=new Date(en.d);a.setDate(a.getDate()+i*step);b.setDate(b.getDate()+i*step);const d=ymd(a);if(d<from||d>lim)continue;
   const c={d,s:hm(a.getHours()*60+a.getMinutes()),e:hm(Math.min(1439,b.getHours()*60+b.getMinutes()||1439)),t:title.slice(0,120)};if(!S.cal.some(x=>x.d===c.d&&x.s===c.s&&x.t===c.t)){S.cal.push(c);n++}}}
 S.cal=S.cal.filter(c=>c.d>=from).slice(-600);save();return n}
function icsOf(){const st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pocketstone//EN'];const e=s=>String(s).replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 allItems().forEach(({it,list})=>{if(!it.due||it.done||!it.text)return;const d=it.due.replace(/-/g,'');L.push('BEGIN:VEVENT','UID:'+it.id+'@pocketstone','DTSTAMP:'+st,'SUMMARY:'+e((it.emo?it.emo+' ':'')+it.text),'DESCRIPTION:'+e(list.name));
  if(it.at){const s=toMin(it.at),en=Math.min(1439,s+Math.max(15,left(it)||30)),f=m=>String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0')+'00';L.push('DTSTART:'+d+'T'+f(s),'DTEND:'+d+'T'+f(en))}else L.push('DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+addDays(it.due,1).replace(/-/g,''));L.push('END:VEVENT')});L.push('END:VCALENDAR');return L.join('\r\n')}
function todoistCSV(){const rows=[['TYPE','CONTENT','DESCRIPTION','PRIORITY','INDENT','AUTHOR','RESPONSIBLE','DATE','DATE_LANG','TIMEZONE']];
 S.lists.forEach(l=>{rows.push(['section',l.name,'','','','','','','','']);const w=(arr,d)=>arr.forEach(it=>{if(!it.text)return;rows.push(['task',(it.emo?it.emo+' ':'')+it.text,it.note||'',4,d,'','',it.due?(it.due+(it.at?' '+it.at:'')):'','en','']);w(it.kids||[],Math.min(4,d+1))});w(l.items,1)});
 return rows.map(r=>r.map(v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n')}
function plainText(){return S.lists.map(l=>l.name+'\n'+(function w(arr,d){return arr.map(it=>'  '.repeat(d)+(it.done?'[x] ':'[ ] ')+it.text+'\n'+w(it.kids||[],d+1)).join('')})(l.items,0)).join('\n')}
const importText0=importText;
importText=function(text,out){const t=String(text||'').trim();if(/BEGIN:VCALENDAR/.test(t)){const n=importICS(t);toast(n?trf('Added {n} calendar events to My day.',{n}):tr('No upcoming events found in that file.'),'#day');return}
 if(/^TYPE,CONTENT/.test(t)){const lines=t.split(/\r?\n/).slice(1);const items=[];lines.forEach(l=>{const c=l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)||[];const v=c.map(x=>x.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"'));if(v[0]==='task'&&v[1])items.push({text:v[1]})});if(items.length){addToList(items.map(x=>({text:x.text})));return}}
 importText0(text,out)};

/* ---------- Routines ---------- */
const RTPL=[{name:'Morning',emo:'☀️',steps:[['Drink a glass of water',1],['Take any medication',1],['Wash your face',3],['Get dressed',5],['Eat something small',10],['Check today’s plan',2]]},
{name:'Leaving the house',emo:'🔑',steps:[['Phone, keys, wallet',1],['Bag packed',3],['Shoes and coat',2],['Lights and stove off',1],['Lock the door',1]]},
{name:'Start work',emo:'💻',steps:[['Clear the desk',3],['Write today’s one big thing',2],['Close extra tabs',1],['Turn on Do Not Disturb',1],['Start the first small step',2]]},
{name:'Ten-minute tidy',emo:'🧺',steps:[['Dishes to the sink',2],['Clothes in the basket',2],['Rubbish in the bin',2],['Clear one surface',3],['Done. Stop here',1]]},
{name:'Wind down',emo:'🌙',steps:[['Set out tomorrow’s clothes',3],['Phone on the charger, away from bed',1],['Brush teeth',3],['Lights low',1],['Read or stretch',10]]},
{name:'Shower',emo:'🚿',steps:[['Towel and clothes ready',2],['Shampoo',3],['Body wash',3],['Rinse',2],['Dry and dress',6]]}];
const rTotal=r=>(r.steps||[]).reduce((a,s)=>a+num(s.m),0);
const DAYN=()=>[0,1,2,3,4,5,6].map(i=>new Date(2026,0,4+i).toLocaleDateString(loc(),{weekday:'short'}));
let RPLAY=null,REDIT=null;
function renderRoutines(){const el=$('#rbody');if(!el)return;
 if(RPLAY){const r=S.routines.find(x=>x.id===RPLAY.id);if(!r){RPLAY=null;return renderRoutines()}const st=r.steps[RPLAY.i],remain=r.steps.slice(RPLAY.i).reduce((a,s)=>a+num(s.m),0);
  el.innerHTML=`<div class="card focus col rplay"><p class="crumb">${esc(r.emo||'')} <span data-nt>${esc(r.name)}</span> · ${esc(trf('step {a} of {b}',{a:RPLAY.i+1,b:r.steps.length}))}</p><h2 class="now" data-nt><span class="mk hi">${esc(st.t)}</span></h2>
<p class="hint">${esc(trf('about {m} min',{m:num(st.m)||1}))} · ${esc(trf('routine done around {t}',{t:etaAt(remain)}))}</p><div class="rtime" aria-live="off"><b id="rsec">${mmss(RPLAY.sec)}</b></div>
<div class="row"><button class="btn pri" data-rp="next" type="button">${ico('check')}${esc(tr(RPLAY.i<r.steps.length-1?'Done, next':'Done, finish'))}</button><button class="btn" data-rp="pause" type="button">${esc(tr(RPLAY.run?'Pause':'Resume'))}</button><button class="btn ghost" data-rp="skip" type="button">${esc(tr('Skip this step'))}</button><button class="btn ghost" data-rp="stop" type="button">${esc(tr('Stop'))}</button></div>
${r.steps[RPLAY.i+1]?`<div class="next"><span class="lab">${esc(tr('Up next'))}</span><ol data-nt>${r.steps.slice(RPLAY.i+1,RPLAY.i+4).map(s=>`<li>${esc(s.t)}</li>`).join('')}</ol></div>`:''}</div>`;return}
 if(REDIT){const r=REDIT;const dn=DAYN();
  el.innerHTML=`<div class="card col"><h3 aria-level="2">${esc(tr(r.id?'Edit routine':'New routine'))}</h3><div class="row"><input type="text" id="ren" value="${esc(r.emo||'')}" placeholder="🙂" style="max-width:4.5em" aria-label="${esc(tr('Emoji'))}"><input type="text" id="rname" value="${esc(r.name||'')}" placeholder="${esc(tr('Name, like Morning'))}" style="flex:1"></div>
<div class="f"><label class="lab" for="rsteps">${esc(tr('Steps, one per line. Add minutes in brackets, like “Brush teeth (3)”'))}</label><textarea id="rsteps" rows="7" data-nt>${esc((r.steps||[]).map(s=>s.t+(s.m?` (${s.m})`:'')).join('\n'))}</textarea></div>
<div class="row" style="align-items:end"><div class="f" style="flex:0 1 10em"><label class="lab" for="rat">${esc(tr('Remind me at'))}</label><input type="time" id="rat" value="${esc(r.at||'')}"></div><div class="f" style="flex:1"><span class="lab">${esc(tr('On these days'))}</span><div class="chips" data-chips="rdays" data-multi="true" role="group">${dn.map((n,i)=>`<button type="button" data-o="${i}" aria-pressed="${(r.days||[]).includes(i)}">${esc(n)}</button>`).join('')}</div></div></div>
<div class="row"><button class="btn pri" data-rt="save" type="button">${esc(tr('Save routine'))}</button><button class="btn ghost" data-rt="cancel" type="button">${esc(tr('Cancel'))}</button></div></div>`;return}
 const mine=S.routines;
 el.innerHTML=`<div class="card col"><div class="addbar"><div class="ta"><input type="text" id="rai" placeholder="${esc(tr('Describe a routine you want, like “getting the kids out the door”'))}" autocomplete="off">${MIC('rai')}</div><button class="btn pri" id="raigo" type="button">${ico('wand')}${esc(tr('Make it for me'))}</button></div><div class="row"><button class="btn sm" data-rt="new" type="button">${ico('plus')}${esc(tr('Write my own'))}</button></div></div>
${mine.length?`<div class="rgrid">${mine.map(r=>`<div class="card col rcard" data-rid="${r.id}"><h3 aria-level="2"><span>${esc(r.emo||'')}</span> <span data-nt>${esc(r.name)}</span></h3><p class="hint">${esc(trf('{n} steps · about {m} min',{n:r.steps.length,m:rTotal(r)}))}${r.at?' · '+esc(fmtTime(r.at))+' '+esc((r.days||[]).length===7?tr('every day'):(r.days||[]).map(i=>DAYN()[i]).join(' ')):''}</p><div class="row"><button class="btn sm pri" data-rt="play" type="button">${esc(tr('Start'))}</button><button class="btn sm" data-rt="today" type="button">${esc(tr('Add to today'))}</button><button class="btn sm ghost" data-rt="edit" type="button">${esc(tr('Edit'))}</button><button class="btn sm ghost" data-rt="del" type="button" aria-label="${esc(trf('Delete {n}',{n:r.name}))}">${ico('trash')}</button></div></div>`).join('')}</div>`:''}
<div class="card col"><h3 aria-level="2">${esc(tr('Ready-made routines'))}</h3><p class="hint">${esc(tr('Start from one of these and change anything.'))}</p><div class="chips">${RTPL.map((t,i)=>`<button type="button" data-rt="tpl" data-i="${i}">${esc(t.emo)} ${esc(tr(t.name))}</button>`).join('')}</div></div>`}
let RIV=null;
function rTick(){clearInterval(RIV);let t0=Date.now();RIV=setInterval(()=>{const t1=Date.now(),gone=Math.round((t1-t0)/1000);if(!gone)return;t0+=gone*1000;if(!RPLAY||!RPLAY.run)return;if(RPLAY.sec>0){RPLAY.sec=Math.max(0,RPLAY.sec-gone);if(RPLAY.sec===0){softChime();speakLine(tr('Time for the next step when you’re ready.'))}}const s=$('#rsec');if(s)s.textContent=mmss(RPLAY.sec);else if(VIEW!=='routines')clearInterval(RIV)},1000)}
function rStep(r){const st=r.steps[RPLAY.i];RPLAY.sec=(num(st.m)||1)*60;speakLine(st.t);renderRoutines()}
T_.routines={name:'Routines',short:'Same steps, less thinking',icon:'routine',
html:()=>`${H('Routines','Save the steps you repeat, then run them one at a time with a timer, so mornings and evenings need fewer decisions.')}<div id="rbody" class="res"></div>`,
bind(m){renderRoutines();
 m.addEventListener('click',e=>{const g=e.target.closest('#raigo');if(!g)return;const v=$('#rai').value.trim();if(!v)return need('#rai',tr('Describe the routine first.'));run(g,null,async()=>{const o=await ai(`${base()}\nMake a short practical routine for: ${JSON.stringify(v)}. 4 to 9 concrete steps, each with honest minutes. Pick one fitting emoji.\nReturn only JSON: {"name":"short name","emo":"🙂","steps":[{"t":"…","m":3}]}`,{tier:'quick'});REDIT={name:o.name||v,emo:o.emo||'',steps:(o.steps||[]).filter(s=>s&&s.t).map(s=>({t:String(s.t),m:num(s.m)||1})),days:[],at:''};renderRoutines()})});
 m.addEventListener('click',e=>{const b=e.target.closest('[data-rt],[data-rp]');if(!b)return;
  if(b.dataset.rp){const a=b.dataset.rp,r=S.routines.find(x=>x.id===RPLAY.id);if(!r)return;
   if(a==='pause'){RPLAY.run=!RPLAY.run;renderRoutines();return}
   if(a==='stop'){RPLAY=null;clearInterval(RIV);renderRoutines();return}
   if(a==='next'||a==='skip'){if(RPLAY.i<r.steps.length-1){RPLAY.i++;rStep(r)}else{RPLAY=null;clearInterval(RIV);if(a==='next'){S.log.push({id:uid(),t:Date.now(),x:r.name,e:r.emo||'',l:tr('Routine')});save();chime();toast(trf('{n} done. That counts.',{n:r.name}));speakLine(trf('{n} done. That counts.',{n:r.name}))}renderRoutines()}}return}
  const a=b.dataset.rt,card=b.closest('[data-rid]'),r=card&&S.routines.find(x=>x.id===card.dataset.rid);
  if(a==='new'){REDIT={name:'',emo:'',steps:[],days:[],at:''};renderRoutines();return}
  if(a==='tpl'){const t=RTPL[+b.dataset.i];REDIT={name:tr(t.name),emo:t.emo,steps:t.steps.map(s=>({t:tr(s[0]),m:s[1]})),days:[],at:''};renderRoutines();return}
  if(a==='cancel'){REDIT=null;renderRoutines();return}
  if(a==='save'){const name=$('#rname').value.trim();const steps=$('#rsteps').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const mm=l.match(/^(.*?)\s*\((\d+)\s*(?:min|m)?\)\s*$/i);return mm?{t:mm[1],m:+mm[2]}:{t:l,m:2}});if(!name)return need('#rname',tr('Give the routine a name.'));if(!steps.length)return need('#rsteps',tr('Add at least one step.'));
   const days=getChip('rdays').map(Number),at=$('#rat').value||'';const o={id:REDIT.id||uid(),name,emo:[...$('#ren').value.trim()].slice(0,6).join(''),steps,at,days:at&&!days.length?[0,1,2,3,4,5,6]:days};const i=S.routines.findIndex(x=>x.id===o.id);if(i>=0)S.routines[i]=o;else S.routines.push(o);REDIT=null;save();renderRoutines();toast(tr('Routine saved'));return}
  if(!r)return;
  if(a==='play'){wakeAudio();RPLAY={id:r.id,i:0,sec:0,run:true};rStep(r);rTick();return}
  if(a==='edit'){REDIT=JSON.parse(JSON.stringify(r));renderRoutines();return}
  if(a==='today'){pushUndo();const it=mk((r.emo?'':'')+r.name,rTotal(r));it.emo=r.emo||'';it.due=today();it.at=r.at||'';it.kids=r.steps.map(s=>mk(s.t,s.m));it.open=true;curList().items.push(it);save();toast(trf('Added to “{l}” for today',{l:curList().name}),'#today');return}
  if(a==='del'){confirm2(b,()=>{S.routines=S.routines.filter(x=>x.id!==r.id);save();renderRoutines()})}})}};

/* ---------- Habits: “X times a week”, no streaks to break ---------- */
function weekDays(){const d=new Date();const off=(d.getDay()+6)%7;d.setDate(d.getDate()-off);return[0,1,2,3,4,5,6].map(i=>{const x=new Date(d);x.setDate(d.getDate()+i);return ymd(x)})}
function renderHabits(){const el=$('#hbody');if(!el)return;const wk=weekDays(),t=today();
 el.innerHTML=`<div class="card col"><div class="addbar"><div class="ta"><input type="text" id="hname" placeholder="${esc(tr('A habit, like “walk outside” or “take meds”'))}" autocomplete="off">${MIC('hname')}</div><button class="btn pri" id="hgo" type="button">${ico('plus')}${esc(tr('Add habit'))}</button></div>
<div class="row" style="align-items:end"><div class="f" style="flex:1 1 18em"><span class="lab">${esc(tr('How many times a week?'))}</span>${CH('hper',['1','2','3','4','5','6','7'],'3')}</div><div class="f" style="flex:0 1 10em"><label class="lab" for="hat">${esc(tr('Nudge me at (optional)'))}</label><input type="time" id="hat"></div></div>
<p class="hint">${esc(tr('Any week you hit your number counts. Missing a day never resets anything.'))}</p></div>
${S.habits.length?`<div class="card col"><ul class="habits">${S.habits.map(h=>{const n=wk.filter(d=>h.log.includes(d)).length,done=h.log.includes(t);return `<li data-hid="${h.id}"><button class="hck${done?' on':''}" data-hb="tog" type="button" aria-pressed="${done}" aria-label="${esc(trf('Did it today: {h}',{h:h.name}))}">${ico('check')}</button><div class="col"><b data-nt>${esc(h.name)}</b><span class="hint">${esc(trf('{n} of {p} this week',{n,p:h.per}))}${n>=h.per?' · '+esc(tr('week done')):''} · ${esc(trf('{t} times so far',{t:h.log.length}))}${h.at?' · '+esc(fmtTime(h.at)):''}</span></div><div class="dots" aria-hidden="true">${wk.map(d=>`<i class="${h.log.includes(d)?'on':''}${d===t?' td':''}"></i>`).join('')}</div><button class="tw" data-hb="del" type="button" aria-label="${esc(tr('Delete habit'))}">${ico('trash')}</button></li>`}).join('')}</ul></div>`:''}`;
 const add=()=>{const v=$('#hname').value.trim();if(!v)return need('#hname',tr('Name the habit first.'));S.habits.push({id:uid(),name:v.slice(0,80),per:+getChip('hper')||3,at:$('#hat').value||'',log:[]});save();renderHabits();toast(tr('Habit added'))};
 $('#hgo').onclick=add;$('#hname').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}})}
T_.habits={name:'Habits',short:'Times a week, never a streak',icon:'habit',
html:()=>`${H('Habits','Set how many times a week, not every day. Tick it when you do it. Nothing turns red and nothing resets.')}<div id="hbody" class="res"></div>`,
bind(m){renderHabits();m.addEventListener('click',e=>{const b=e.target.closest('[data-hb]');if(!b)return;const li=b.closest('[data-hid]'),h=S.habits.find(x=>x.id===li.dataset.hid);if(!h)return;
 if(b.dataset.hb==='tog'){const t=today(),i=h.log.indexOf(t);if(i>=0){h.log.splice(i,1);S.log=S.log.filter(w=>!(w.id==='h:'+h.id+':'+t))}else{h.log.push(t);S.log.push({id:'h:'+h.id+':'+t,t:Date.now(),x:h.name,e:'',l:tr('Habit')});softChime()}h.log=h.log.slice(-1500);save();renderHabits()}
 if(b.dataset.hb==='del')confirm2(b,()=>{S.habits=S.habits.filter(x=>x.id!==h.id);save();renderHabits()})})}};

/* ---------- Check-in: energy and mood, a gentle plan, and patterns over time ---------- */
const EN=['Running on empty','Low','Okay','Good','Lots'],MO=['Rough','Low','Okay','Good','Great'];
let CKOUT=null;
function renderCheckin(){const el=$('#cbody');if(!el)return;const last=S.moods.filter(x=>x.d===today()).slice(-1)[0];
 const days=[];for(let i=13;i>=0;i--){const d=addDays(today(),-i);const m=S.moods.filter(x=>x.d===d).slice(-1)[0];days.push({d,m,w:S.log.filter(w=>ymd(new Date(w.t))===d).length})}
 el.innerHTML=`<div class="card col"><h3 aria-level="2">${esc(tr(last?'Checked in today. Update it any time.':'How are you arriving today?'))}</h3>
<div class="f"><span class="lab">${esc(tr('Energy'))}</span>${CH('cken',EN.map(x=>tr(x)),last?tr(EN[last.e]):'')}</div>
<div class="f"><span class="lab">${esc(tr('Mood'))}</span>${CH('ckmo',MO.map(x=>tr(x)),last?tr(MO[last.m]):'')}</div>
<div class="f">${IN('cknote','Anything on your mind? Optional')}</div>
<div class="row"><button class="btn pri" id="ckgo" type="button">${ico('wand')}${esc(tr('Save and plan my day gently'))}</button><button class="btn" id="cksave" type="button">${esc(tr('Just save'))}</button></div></div>
<div id="ckout">${CKOUT||''}</div>
<div class="card col"><h3 aria-level="2">${esc(tr('The last two weeks'))}</h3><div class="mgrid" role="img" aria-label="${esc(tr('Energy, mood and wins for each day'))}">${days.map(x=>`<div><i class="e" style="height:${x.m?(x.m.e+1)*18:4}%"></i><i class="m" style="height:${x.m?(x.m.m+1)*18:4}%"></i><span>${esc(pd(x.d).toLocaleDateString(loc(),{weekday:'narrow'}))}</span><em>${x.w||''}</em></div>`).join('')}</div>
<p class="hint"><span class="key e"></span> ${esc(tr('Energy'))} <span class="key m"></span> ${esc(tr('Mood'))} · ${esc(tr('numbers are wins that day'))}</p>${S.moods.length>=5?`<div class="row"><button class="btn sm" id="ckpat" type="button">${ico('explain')}${esc(tr('What do my patterns say?'))}</button></div><div id="ckpatout"></div>`:''}</div>
<div class="card col"><h3 aria-level="2">${esc(tr('Morning nudge'))}</h3>${SW('morning','Ask me each morning','A small banner when you open Pocketstone, and a reminder if reminders are on')}<div class="row" style="align-items:end"><div class="f" style="flex:0 1 10em"><label class="lab" for="ckat">${esc(tr('Reminder time'))}</label><input type="time" id="ckat" value="${esc(S.set.ckAt||'09:00')}"></div></div></div>`;
 $('#ckat').onchange=e=>{S.set.ckAt=e.target.value||'09:00';save()};
 const rec=()=>{const e=EN.map(x=>tr(x)).indexOf(getChip('cken')),m=MO.map(x=>tr(x)).indexOf(getChip('ckmo'));if(e<0||m<0){toast(tr('Pick an energy and a mood first.'));return null}const o={d:today(),t:Date.now(),e,m,n:$('#cknote').value.trim().slice(0,300)};S.moods=S.moods.filter(x=>x.d!==o.d).concat(o).slice(-400);S.ck=today();save();return o};
 $('#cksave').onclick=()=>{if(rec()){toast(tr('Saved. Thanks for checking in.'));renderCheckin()}};
 $('#ckgo').onclick=e=>{const o=rec();if(!o)return;const due=allItems().filter(x=>x.it.text&&!x.it.done&&!x.anc.length&&(x.it.due?ddiff(x.it.due)<=0:true)).slice(0,40).map(x=>({id:x.it.id,t:x.it.text,min:left(x.it)||null,due:x.it.due||null,at:x.it.at||null}));
  run(e.currentTarget,$('#ckout'),async()=>{const r=await ai(`${base()}\nThe user checked in. Energy: ${EN[o.e]}. Mood: ${MO[o.m]}.${o.n?' They said: '+JSON.stringify(o.n)+'.':''}\nTheir open tasks (overdue, due today, or undated): ${JSON.stringify(due)}\nPick at most ${o.e<=1?1:o.e===2?2:3} task(s) that fit this energy, favouring overdue or due-today ones and small ones when energy is low. For each, give the very first physical step (under 2 minutes). Be warm and brief. Never guilt. If energy is very low, say rest also counts.\nReturn only JSON: {"say":"one or two kind sentences","picks":[{"id":"task id from the list","why":"short reason","first":"first tiny step"}],"let_go":"one short sentence about what can wait"}`);
   const picks=(r.picks||[]).map(p=>({...p,L:locateAny(p.id)})).filter(p=>p.L);
   CKOUT=`<div class="res"><div class="card col"><p class="big">${esc(r.say||'')}</p>${picks.length?`<ol class="ckpicks">${picks.map(p=>`<li data-id="${p.L.it.id}"><b data-nt>${esc(p.L.it.text)}</b><span class="hint">${esc(p.why||'')}</span><span>${esc(tr('First step:'))} <em>${esc(p.first||'')}</em></span><div class="row"><button class="btn sm pri" data-ck="focus" type="button">${esc(tr('Start in Focus'))}</button><button class="btn sm" data-ck="day" type="button">${esc(tr('Put it on My day'))}</button></div></li>`).join('')}</ol>`:''}${r.let_go?`<p class="hint">${esc(r.let_go)}</p>`:''}</div></div>`;$('#ckout').innerHTML=CKOUT})};
 const pb=$('#ckpat');if(pb)pb.onclick=e=>run(e.currentTarget,$('#ckpatout'),async()=>{const data=S.moods.slice(-30).map(x=>({d:x.d,energy:EN[x.e],mood:MO[x.m],wins:S.log.filter(w=>ymd(new Date(w.t))===x.d).length,note:x.n||undefined}));const r=await ai(`${base()}\nHere are the user's recent check-ins with how many things they finished each day: ${JSON.stringify(data)}\nPoint out 2 or 3 gentle, practical patterns (for example which days are harder, whether low energy days still had wins). No diagnosis, no guilt.\nReturn only JSON: {"points":["…"]}`);$('#ckpatout').innerHTML=`<ul>${lis(r.points)}</ul>`})}
T_.checkin={name:'Check-in',short:'Energy, mood, a gentle plan',icon:'checkin',
html:()=>`${H('Check-in','A ten-second check-in. Pocketstone picks what fits the energy you actually have today, and shows patterns over time.')}<div id="cbody" class="res"></div>`,
bind(m){renderCheckin();m.addEventListener('click',e=>{const b=e.target.closest('[data-ck]');if(!b)return;const id=b.closest('[data-id]').dataset.id,Lc=locateAny(id);if(!Lc)return;
 if(b.dataset.ck==='focus'){S.active=Lc.list.id;FOCUSID=id;save();location.hash='focus'}
 else{const len=Math.max(15,left(Lc.it)||30),s=freeSlot(today(),len,nowMin()+5);pushUndo();Lc.it.due=s>=0?today():addDays(today(),1);Lc.it.at=s>=0?hm(s):'';save();toast(s>=0?trf('On My day at {t}.',{t:fmtTime(hm(s))}):tr('No gap today, so it’s on tomorrow.'),'#day')}})}};

/* ---------- Inbox to tasks: paste an email or message ---------- */
T_.inbox={name:'Inbox to tasks',short:'Emails into to-dos and replies',icon:'inbox',
html:()=>`${H('Inbox to tasks','Paste an email or message. Get the to-dos out of it with any dates, plus a reply you can send if one is needed.')}
<div class="card col">${TA('iin','Paste the email or message here',7)}${GO('Find the to-dos','inbox')}</div>${OUT('inbox')}`,
bind(){
 const show=(o,i)=>{const O=$('#out');O.hidden=false;const ts=(o.tasks||[]).filter(t=>t&&t.text);CLIP.set('ireply',o.reply||'');
  O.innerHTML=`<div class="res">${o.summary?`<div class="card col"><span class="lab">${esc(tr('In short'))}</span><p>${esc(o.summary)}</p></div>`:''}
${ts.length?`<div class="card col"><h3 aria-level="2">${esc(tr('To-dos'))}</h3><ul class="ipick">${ts.map((t,k)=>`<li><label><input type="checkbox" data-ik="${k}" checked> <span>${esc(t.text)}</span>${t.due?` <span class="due">${esc(pd(t.due).toLocaleDateString(loc(),{weekday:'short',month:'short',day:'numeric'}))}${t.at?' '+esc(fmtTime(t.at)):''}</span>`:''}</label></li>`).join('')}</ul><div class="row"><button class="btn pri" id="iadd" type="button">${ico('plus')}${esc(tr('Add the ticked ones'))}</button></div></div>`:`<div class="card"><p>${esc(tr('No to-dos found in that.'))}</p></div>`}
${o.reply?`<div class="card col"><h3 aria-level="2">${esc(tr('A reply you could send'))}</h3><div class="tx" data-nt>${esc(o.reply)}</div>${ACTS('ireply',`<button class="btn sm" data-shift="ireply" type="button">${ico('tone')}${esc(tr('Change the tone'))}</button>`)}</div>`:''}</div>`;
  const ab=$('#iadd');if(ab)ab.onclick=()=>{pushUndo();const L0=curList();let n=0;$$('[data-ik]').forEach(c=>{if(!c.checked)return;const t=ts[+c.dataset.ik];const it=mk(t.text,t.min);if(/^\d{4}-\d\d-\d\d$/.test(t.due||''))it.due=t.due;if(/^\d\d:\d\d$/.test(t.at||''))it.at=t.at;L0.items.push(it);n++});save();toast(trf('Added {n} to “{l}”',{n,l:L0.name}),'#todo')}};
 const fill=i=>{$('#iin').value=i.text};
 $('#go').onclick=e=>{const text=$('#iin').value.trim();if(!text)return need('#iin',tr('Paste an email or message first.'));const i={text,label:text.split('\n')[0].slice(0,60)};
  run(e.currentTarget,$('#out'),async()=>{const o=await ai(`${base()}\nToday is ${today()} (${new Date().toLocaleDateString('en',{weekday:'long'})}). Read this email or message and pull out what the reader needs to do.\nMessage:\n${text.slice(0,12000)}\nReturn only JSON: {"summary":"one sentence","tasks":[{"text":"short action starting with a verb","due":"YYYY-MM-DD or empty","at":"HH:MM or empty","min":10}],"reply":"a short, polite reply in the reader's voice if a reply is expected, otherwise empty"}`);show(o,i);remember('inbox',i,o)})};
 return{fill,show}}};

/* ---------- menu ---------- */
GROUPS[0].ids=['todo','today','day','focus','routines','unstuck','dump','plan','est'];
GROUPS[1].ids=['tone','read','script','inbox'];
GROUPS[3].ids=['wins','checkin','habits','settings'];
const refresh0=refresh;
refresh=function(){refresh0();if(VIEW==='day')renderDay();else if(VIEW==='routines'&&!RPLAY&&!REDIT)renderRoutines();else if(VIEW==='habits')renderHabits();else if(VIEW==='checkin')renderCheckin()};

/* ---------- morning check-in banner ---------- */
function ckBanner(){let b=$('#ckbar');if(!S.set.morning||S.ck===today()||new Date().getHours()<4||VIEW==='checkin'||(HOSTED&&!AUTH.ok)||sessionStorage.getItem('pebble.ckskip')===today()){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='ckbar';b.className='aibar ckbar';b.setAttribute('role','region');b.setAttribute('aria-label',tr('Check-in'));const a=$('#aibar');a.parentNode.insertBefore(b,a.nextSibling)}
 b.innerHTML=`<div class="trialbar"><span>${esc(tr(new Date().getHours()<12?'Good morning. Ten-second check-in?':'Hi. Ten-second check-in?'))}</span><span class="row"><a class="btn sm pri" href="#checkin">${esc(tr('Check in'))}</a><button class="btn sm ghost" id="ckno" type="button">${esc(tr('Not today'))}</button></span></div>`;
 $('#ckno').onclick=()=>{try{sessionStorage.setItem('pebble.ckskip',today())}catch(e){}b.remove()}}
const route0=route;route=function(){route0();ckBanner()};

/* ---------- profiles: plan for someone else too, like a child ---------- */
const cleanProfs=p=>{const seen=new Set();const l=vObj(p).filter(x=>/^[A-Za-z0-9]{1,24}$/.test(x.id)&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({id:x.id,name:vStr(x.name,30)||'?'})).slice(0,12);if(l.length&&!l.some(x=>x.id==='me'))l.unshift({id:'me',name:tr('Me')});return l};
function profs(){try{const p=cleanProfs(JSON.parse(localStorage.getItem('pebble.profiles')||'null'));if(p.length)return p}catch(e){}return[{id:'me',name:tr('Me')}]}
function setProfs(p,push=true){try{localStorage.setItem('pebble.profiles',JSON.stringify(p))}catch(e){}if(push&&HOSTED&&AUTH.ok)api('/api/sync',{method:'PUT',body:JSON.stringify({k:'profiles',json:JSON.stringify(p),updated:Date.now()})})}
function profName(){const p=profs().find(x=>x.id===PROF);return p?p.name:tr('Me')}
function switchProf(id){if(id===PROF)return;saveLocal();hostedFlush();PROF=id;try{localStorage.setItem('pebble.profile',id)}catch(e){}
 let n=null;try{n=JSON.parse(localStorage.getItem(PKEY())||'null')}catch(e){}
 if(n)S=norm(n);else{const set=S.set;S=defaults();S.set=set;S.sample=false;S.lists=[{id:'l1',name:tr('My list'),items:[]}];S.updated=0}
 fixS();UNDO=[];RPLAY=null;REDIT=null;CKOUT=null;HS.t&&clearTimeout(HS.t);applySet();profChip();route();hostedPull(true);toast(trf('Now planning for {n}',{n:profName()}))}
function profChip(){let c=$('#profchip');const ps=profs();if(ps.length<2){if(c)c.remove();return}
 if(!c){c=document.createElement('div');c.id='profchip';c.className='profchip';const nv=$('#nav');nv.parentNode.insertBefore(c,nv)}
 c.innerHTML=`<label class="lab" for="profsel">${esc(tr('Planning for'))}</label><select id="profsel">${ps.map(p=>`<option value="${esc(p.id)}"${p.id===PROF?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`;
 $('#profsel').onchange=e=>switchProf(e.target.value)}

/* ---------- sync on the hosted site (D1 database) ---------- */
// Each device remembers the last copy it shared with the account. If another device changed things too, both sets of changes are kept.
const HS={t:0,busy:false,again:false,pulled:0,mem:{}};
const skey=()=>PROF==='me'?'main':'p:'+PROF;
const bGet=k=>{if(HS.mem[k])return HS.mem[k];try{const b=JSON.parse(localStorage.getItem('pebble.base.'+k)||'null');if(b&&b.u&&b.s)return HS.mem[k]=b}catch(e){}return null};
function bSet(k,json,u){const s=JSON.parse(json);HS.mem[k]={u,s};try{localStorage.setItem('pebble.base.'+k,JSON.stringify({u,s}))}catch(e){try{localStorage.removeItem('pebble.base.'+k)}catch(er){}}}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sameish=(a,b)=>{const f=(k,v)=>k==='open'||k==='act'||k==='fired'?undefined:v;return JSON.stringify(a,f)===JSON.stringify(b,f)};
const keyOf=x=>x&&typeof x==='object'?(x.id!=null?x.id:x.n!=null&&x.s?x.n:[x.d,x.s,x.t].join('|')):String(x);
function merge3(b,l,r,mine){if(same(l,r)||same(b,r))return l;if(same(b,l))return r;
 if(Array.isArray(l)&&Array.isArray(r)){const B=new Map(vArr(b).map(x=>[keyOf(x),x])),M=new Map(l.map(x=>[keyOf(x),x])),R=new Map(r.map(x=>[keyOf(x),x]));
  if(M.size<l.length||R.size<r.length)return mine?l:r;
  const out=[];l.forEach(x=>{const k=keyOf(x);if(R.has(k))out.push(merge3(B.get(k),x,R.get(k),mine));else if(!B.has(k)||!sameish(B.get(k),x))out.push(x)});
  r.forEach((x,i)=>{const k=keyOf(x);if(M.has(k)||(B.has(k)&&sameish(B.get(k),x)))return;let at=0;for(let p=i-1;p>=0;p--){const q=out.findIndex(o=>keyOf(o)===keyOf(r[p]));if(q>=0){at=q+1;break}}out.splice(at,0,x)});return out}
 if(l&&r&&typeof l==='object'&&typeof r==='object'&&!Array.isArray(l)&&!Array.isArray(r)){const o={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const v=merge3(b&&typeof b==='object'?b[k]:undefined,l[k],r[k],mine);if(v!==undefined)o[k]=v});return o}
 return mine?l:r}
// A task moved to another list on one device and edited on the other could end up twice. The first one stays.
function noTwins(s){const seen=new Set();const w=a=>a.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);x.kids=w(vArr(x.kids));return true});vArr(s.lists).forEach(l=>{l.items=w(vArr(l.items))});return s}
const wire=()=>JSON.stringify({...S,hist:{}});
function takeState(o,u){const lang=S.set.lang,hist=S.hist,act=S.active;S=norm(o);S.hist=hist||{};if(S.lists.some(l=>l.id===act))S.active=act;S.updated=u;UNDO=[];saveLocal();applySet();if(S.set.lang!==lang){loadTR();nav();route()}else refresh()}
async function hostedSend(){const k=skey(),json=wire(),u=S.updated,b=bGet(k);
 const{r,j}=await api('/api/sync',{method:'PUT',body:JSON.stringify({k,json,updated:u,base:b?b.u:0})});
 if(k!==skey())return r.ok;
 if(r.ok&&j.ok){const nu=j.updated||u;bSet(k,json,nu);if(S.updated===u&&nu!==u){S.updated=nu;saveLocal()}setSync(true,tr('Synced to your account'));return true}
 if(j&&j.newer){await hostedPull(true);return true}
 setSync(false,r.status===413?tr('Too big to sync. Saved on this device'):tr('Saved on this device'));return false}
function hostedPush(){if(!HOSTED||!AUTH.ok)return;clearTimeout(HS.t);HS.t=setTimeout(async()=>{HS.t=0;if(HS.busy){HS.again=true;return}HS.busy=true;
 try{await hostedSend()}catch(e){setSync(false,tr('Saved on this device'))}finally{HS.busy=false;if(HS.again){HS.again=false;hostedPush()}}},1200)}
// Sends waiting changes right away: before signing out, switching person, or leaving the page.
function hostedFlush(){if(!HOSTED||!AUTH.ok)return Promise.resolve(true);const b=bGet(skey());if(b&&b.u===S.updated&&!HS.t)return Promise.resolve(true);clearTimeout(HS.t);HS.t=0;return hostedSend().catch(()=>false)}
async function hostedPull(force){if(!HOSTED||!AUTH.ok)return;if(!force&&Date.now()-HS.pulled<20000)return;
 const ae=document.activeElement;if(ae&&ae.isContentEditable){clearTimeout(HS.w);HS.w=setTimeout(()=>hostedPull(true),2500);return}
 HS.pulled=Date.now();const k=skey();const{r,j}=await api('/api/sync?k='+encodeURIComponent(k));if(!r.ok){setSync(false,tr(navigator.onLine?'Saved on this device':'Offline. Saved on this device'));return}
 if(k!==skey())return;
 const b=bGet(k),ru=j.updated||0,mineNew=S.updated>0&&(!b||S.updated!==b.u);
 if(j.json){let o=null;try{o=JSON.parse(j.json)}catch(e){}
  if(o&&(!b||ru!==b.u)){
   if(!mineNew||(!b&&S.sample)){takeState(o,ru);bSet(k,j.json,ru)}
   else if(b||S.updated!==ru){const mine=S.updated>=ru,theirs=norm(o);if(!b&&S.lists.length===1&&theirs.lists.length&&S.lists[0].id!==theirs.lists[0].id&&!S.lists[0].items.length)S.lists=[];
    const m=noTwins(merge3(b?b.s:{},{...JSON.parse(JSON.stringify(S)),hist:{}},{...theirs,hist:{}},mine));bSet(k,j.json,ru);takeState(m,Math.max(Date.now(),ru+1));hostedPush()}
   else bSet(k,j.json,ru)}
  else if(mineNew)hostedPush()}
 else hostedPush();
 setSync(true,tr('Synced to your account'));
 if(PROF==='me'){const p=await api('/api/sync?k=profiles');if(p.r.ok&&p.j.json){try{const list=cleanProfs(JSON.parse(p.j.json));if(list.length){setProfs(list,false);profChip()}}catch(e){}}}}
/* ---------- one browser, more than one account: each person only ever sees their own lists ---------- */
function forget(){try{Object.keys(localStorage).filter(k=>k.startsWith('pebble.')&&!k.startsWith('pebble.i18n.')).forEach(k=>localStorage.removeItem(k))}catch(e){}try{sessionStorage.removeItem('pebble.ckskip')}catch(e){}
 clearTimeout(HS.t);HS.t=0;clearTimeout(REMT);HS.mem={};HS.pulled=0;PROF='me';UNDO=[];RPLAY=null;REDIT=null;CKOUT=null;PENDINGRESTORE=null;const lang=S.set.lang;S=defaults();S.set.lang=lang;profChip();applySet();route()}
function owned(id){let o='';try{o=localStorage.getItem('pebble.owner')||''}catch(e){}if(o&&o!==id)forget();try{localStorage.setItem('pebble.owner',id)}catch(e){}}
let LEAVE=0;
async function signOutAll(){if(!AUTH.clerk)return;const saved=!AUTH.ok||await hostedFlush();if(!saved&&Date.now()-LEAVE>15000){LEAVE=Date.now();toast(tr('Your latest changes aren’t saved to your account yet. Check your connection, or press Sign out again to leave without them.'));return}
 if(pushLocal())await pushOff(true).catch(()=>{});try{await AUTH.clerk.signOut()}catch(e){toast(tr('Couldn’t sign out. Check your connection and try again.'));return}
 AUTH.uid=null;AUTH.ok=false;AUTH.email='';AUTH.credits=null;forget();gate('signin');renderAcct()}
addEventListener('pagehide',()=>{if(HS.t&&HOSTED&&AUTH.ok)hostedFlush()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){hostedPull();checkReminders()}});
addEventListener('online',()=>{hostedPull(true);toast(tr('Back online.'))});
addEventListener('offline',()=>{setSync(false,tr('Offline. Saved on this device'));toast(tr('You’re offline. Lists, Focus, routines and habits still work.'))});
const save0=save;save=function(){save0();hostedPush();remSched()};

/* ---------- reminders that arrive when Pocketstone is closed ---------- */
const SWR=(HOSTED&&'serviceWorker' in navigator&&location.protocol==='https:')?navigator.serviceWorker.register('/sw.js').catch(()=>null):Promise.resolve(null);
const pushLocal=()=>{try{return localStorage.getItem('pebble.push')==='1'}catch(e){return false}};
function unb64(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function pushOn(){const reg=await SWR;
 if(!reg||!('PushManager' in window)||!('Notification' in window)){toast(isIOS&&!standalone()?tr('On iPhone and iPad, add Pocketstone to your Home Screen first (Share, then Add to Home Screen), open it from there, and turn this on.'):tr('This browser can’t show reminders when Pocketstone is closed. Reminders still work while it’s open.'));return false}
 const p=await Notification.requestPermission();if(p!=='granted'){toast(tr('Notifications were turned down. You can allow them in your browser’s site settings.'));return false}
 try{const{j:k}=await api('/api/push/key');let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64(k.key)});
  const{r,j}=await api('/api/push/sub',{method:'POST',body:JSON.stringify({sub:sub.toJSON(),test:true})});if(!r.ok)throw new Error(j.error);
  try{localStorage.setItem('pebble.push','1');localStorage.removeItem('pebble.remhash')}catch(e){}remSched(true);toast(j.sent?tr('Reminders are on. A test one is on its way.'):tr('Reminders are on.'));return true}
 catch(e){toast(tr('Couldn’t turn on reminders. Try again in a moment.'));return false}}
async function pushOff(quiet){const reg=await SWR;const sub=reg&&await reg.pushManager.getSubscription();if(sub){await api('/api/push/sub',{method:'DELETE',body:JSON.stringify({sub:sub.toJSON()})});await sub.unsubscribe().catch(()=>{})}try{localStorage.removeItem('pebble.push')}catch(e){}if(!quiet)toast(tr('Reminders on this device are off.'))}
let REMT=0;
function remSched(now){if(!HOSTED||!AUTH.ok)return;clearTimeout(REMT);REMT=setTimeout(async()=>{const items=[],t0=Date.now(),lim=t0+40*864e5;
 const at=(d,a)=>{const x=pd(d);const[h,m]=String(a).split(':').map(Number);x.setHours(h||0,m||0,0,0);return x.getTime()};
 allItems().forEach(({it,list})=>{if(it.done||!it.due||!it.at||!it.text)return;const ms=at(it.due,it.at);if(ms>t0-60000&&ms<lim)items.push({id:it.id,at:ms,title:(it.emo?it.emo+' ':'')+it.text,body:trf('Now · {l}',{l:list.name}),url:'/#today'})});
 for(let i=0;i<7;i++){const d=addDays(today(),i),wd=pd(d).getDay();
  S.routines.forEach(r=>{if(r.at&&(r.days||[]).includes(wd)){const ms=at(d,r.at);if(ms>t0)items.push({id:'r'+r.id,at:ms,title:trf('Time for {n}',{n:r.name}),body:tr('Tap to start it, one step at a time.'),url:'/#routines'})}});
  S.habits.forEach(h=>{if(h.at&&!(i===0&&h.log.includes(d))){const ms=at(d,h.at);if(ms>t0)items.push({id:'h'+h.id,at:ms,title:h.name,body:tr('A gentle nudge. Any time today counts.'),url:'/#habits'})}});
  if(S.set.morning&&S.set.ckAt&&!(i===0&&S.ck===d)){const ms=at(d,S.set.ckAt);if(ms>t0)items.push({id:'ck',at:ms,title:tr('Morning check-in'),body:tr('Ten seconds. Pocketstone picks what fits your energy today.'),url:'/#checkin'})}}
 if(AUTH.renewAt&&!AUTH.cancelled){const ms=AUTH.renewAt*1000-3*864e5;if(ms>t0)items.push({id:'renew',at:ms,title:tr('Your Pocketstone plan renews in 3 days'),body:trf('{p} on {d}. Want to change or cancel? Open Settings.',{p:AUTH.price?'$'+AUTH.price:tr('Your plan'),d:new Date(AUTH.renewAt*1000).toLocaleDateString(loc(),{month:'long',day:'numeric'})}),url:'/#settings'})}
 items.sort((a,b)=>a.at-b.at);const list=items.slice(0,300),h=skey()+JSON.stringify(list);let old='';try{old=localStorage.getItem('pebble.remhash')||''}catch(e){}
 if(h===old&&!now)return;const{r}=await api('/api/reminders',{method:'POST',body:JSON.stringify({k:skey(),items:list})});if(r.ok)try{localStorage.setItem('pebble.remhash',h)}catch(e){}},now?50:4000)}

/* ---------- install as an app ---------- */
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e});
async function install(){if(BIP){BIP.prompt();const c=await BIP.userChoice.catch(()=>({}));BIP=null;if(c.outcome==='accepted')toast(tr('Installed. Open Pocketstone from your home screen or apps.'));return}
 toast(isIOS?tr('On iPhone and iPad: tap Share, then Add to Home Screen.'):tr('Use your browser menu and choose Install app, or Add to Home Screen.'))}

/* ---------- renewal notice, one-tap cancel, offline opening ---------- */
function renewBanner(){if(!HOSTED||!AUTH.ok||!AUTH.renewAt||AUTH.cancelled)return;const d=(AUTH.renewAt*1000-Date.now())/864e5;if(d<0||d>3)return;const b=$('#aibar');if(!b||!b.hidden)return;
 b.hidden=false;b.innerHTML=`<div class="trialbar"><span>${esc(trf('Heads up: your plan renews on {d} for {p}.',{d:new Date(AUTH.renewAt*1000).toLocaleDateString(loc(),{month:'long',day:'numeric'}),p:AUTH.price?'$'+AUTH.price:tr('the usual price')}))}</span><span class="row"><a class="btn sm" href="${esc(AUTH.manage||'https://app.gumroad.com/library')}" target="_blank" rel="noopener">${esc(tr('Change or cancel'))}</a><button class="btn sm ghost" id="rnok" type="button">${esc(tr('Keep it'))}</button></span></div>`;$('#rnok').onclick=()=>{b.hidden=true}}
function offlineOpen(){let u=0;try{u=+localStorage.getItem('pebble.okUntil')||0}catch(e){}if(u>Date.now()){gate('open');setSync(false,tr('Offline. Saved on this device'));toast(tr('You’re offline. Lists, Focus, routines and habits still work. The AI helpers come back when you’re online.'));return true}return false}
const renderAcct0=renderAcct;
renderAcct=function(){renderAcct0();const el=$('#acct');if(!el||!AUTH.email)return;
 $$('a[href="https://app.gumroad.com/library"]',el).forEach(a=>{a.href=AUTH.manage||a.href;a.textContent=tr('Change or cancel in one tap')});
 if(AUTH.renewAt&&!AUTH.cancelled&&el.querySelector('.row')){el.querySelector('.row').insertAdjacentHTML('beforebegin',`<p class="hint">${esc(trf('Next renewal: {d}{p}. We’ll remind you 3 days before.',{d:new Date(AUTH.renewAt*1000).toLocaleDateString(loc(),{year:'numeric',month:'long',day:'numeric'}),p:AUTH.price?' · $'+AUTH.price:''}))} ${esc(tr('Your price stays the same for as long as you stay subscribed.'))}</p>`)}};
const refreshAuth0=refreshAuth;
refreshAuth=async function(f){const u=AUTH.clerk&&AUTH.clerk.user;if(u)owned(u.id);else{const h=location.hash;if(/^#[sc]-/.test(h))try{sessionStorage.setItem('pebble.shared',h)}catch(e){}}
 await refreshAuth0(f);if(AUTH.ok){let sh='';try{sh=sessionStorage.getItem('pebble.shared')||'';sessionStorage.removeItem('pebble.shared')}catch(e){}if(sh&&location.hash!==sh&&!($('#sharein')&&!$('#sharein').hidden))location.hash=sh;
 try{localStorage.setItem('pebble.okUntil',String(Date.now()+14*864e5))}catch(e){}hostedPull(true);remSched();renewBanner();ckBanner();profChip()}};

/* ---------- Settings: new cards ---------- */
const sHtml0=T_.settings.html,sBind0=T_.settings.bind;
T_.settings.html=()=>{let h=sHtml0();const extra=`
<div class="card col" id="sremind"><h3 aria-level="2">${esc(tr('Reminders when Pocketstone is closed'))}</h3><p class="hint">${esc(tr('Off until you turn them on, per device. You choose which things remind you: timed tasks, routines, habits and the morning check-in.'))}</p><div class="row" id="spush"></div>${isIOS&&!standalone()?`<p class="hint">${esc(tr('On iPhone and iPad this needs Pocketstone added to your Home Screen first: tap Share, then Add to Home Screen.'))}</p>`:''}
<div>${SW('chimes','Time warnings in Focus','A soft chime at 5 minutes and 1 minute left')}${SW('voice','Say it out loud','Speaks time warnings, routine steps and companion check-ins')}${SW('morning','Morning check-in','A gentle prompt each morning')}</div></div>
<div class="card col"><h3 aria-level="2">${esc(tr('Use it like an app'))}</h3><p class="hint">${esc(tr('Install Pocketstone on your phone or computer. It opens in its own window, works offline, and long-pressing the icon gives quick shortcuts to Today, My day, Focus and adding a task.'))}</p><div class="row"><button class="btn sm pri" id="sinst" type="button">${ico('phone')}${esc(tr(standalone()?'Installed':'Install Pocketstone'))}</button></div></div>
<div class="card col"><h3 aria-level="2">${esc(tr('Calendars'))}</h3><p class="hint">${esc(tr('See your dated tasks inside Apple, Google or Outlook Calendar. The link updates by itself as you change things.'))}</p><div class="row" id="sfeed"></div>
<div class="row"><label class="btn sm" style="cursor:pointer">${ico('down')}${esc(tr('Bring in events from a calendar file'))}<input type="file" id="sics" accept=".ics,text/calendar" hidden></label><button class="btn sm" id="sicsout" type="button">${ico('down')}${esc(tr('Download tasks as a calendar file'))}</button></div></div>
<div class="card col"><h3 aria-level="2">${esc(tr('People you plan for'))}</h3><p class="hint">${esc(tr('Keep separate lists for someone else, like a child or a partner you help. Each person gets their own lists, routines and habits.'))}</p><ul class="profs">${profs().map(p=>`<li data-pid="${esc(p.id)}"><span data-nt>${esc(p.name)}</span>${p.id===PROF?`<em class="hint">${esc(tr('current'))}</em>`:`<button class="btn sm" data-pf="use" type="button">${esc(tr('Switch'))}</button>`}${p.id!=='me'?`<button class="btn sm ghost" data-pf="del" type="button" aria-label="${esc(trf('Remove {n}',{n:p.name}))}">${ico('trash')}</button>`:''}</li>`).join('')}</ul><div class="addbar"><div class="ta"><input type="text" id="pfname" placeholder="${esc(tr('Their name'))}" autocomplete="off"></div><button class="btn" id="pfadd" type="button">${ico('plus')}${esc(tr('Add a person'))}</button></div></div>
<div class="card col"><h3 aria-level="2">${esc(tr('Take your lists elsewhere'))}</h3><div class="row"><button class="btn sm" id="stdo" type="button">${ico('down')}${esc(tr('Todoist file'))}</button><button class="btn sm" id="stxt" type="button">${ico('copy')}${esc(tr('Copy as plain text'))}</button></div><p class="hint">${esc(tr('In Todoist: open a project, choose Import from template, and pick this file.'))}</p></div>
${HOSTED?`<div class="card col"><h3 aria-level="2">${esc(tr('Delete my account and data'))}</h3><p class="hint">${esc(tr('Deletes your lists, reminders, calendar link and account from our servers straight away. Nothing is kept. Cancel any subscription in Gumroad too, so you aren’t charged again.'))}</p><div class="row"><button class="btn sm ghost" id="sdel" type="button">${ico('trash')}${esc(tr('Delete everything now'))}</button></div><p class="hint"><a href="/privacy">${esc(tr('How Pocketstone handles your data'))}</a></p></div>`:''}`;
 const i=h.lastIndexOf('<div class="card col" id="keys">');return i>0?h.slice(0,i)+extra+h.slice(i):h+extra};
T_.settings.bind=m=>{sBind0(m);
 const pp=$('#spush');const drawP=()=>{if(!pp)return;pp.innerHTML=!HOSTED?`<span class="hint">${esc(tr('Available on the Pocketstone website.'))}</span>`:pushLocal()?`<button class="btn sm" id="spoff" type="button">${esc(tr('Turn off on this device'))}</button><button class="btn sm ghost" id="stest" type="button">${esc(tr('Send a test'))}</button>`:`<button class="btn sm pri" id="spon" type="button">${ico('bell')}${esc(tr('Turn on reminders on this device'))}</button>`;
  const on=$('#spon'),off=$('#spoff'),ts=$('#stest');if(on)on.onclick=async()=>{on.disabled=true;await pushOn();drawP()};if(off)off.onclick=async()=>{await pushOff();drawP()};if(ts)ts.onclick=async()=>{const reg=await SWR;const sub=reg&&await reg.pushManager.getSubscription();if(!sub){localStorage.removeItem('pebble.push');drawP();return}const{j}=await api('/api/push/sub',{method:'POST',body:JSON.stringify({sub:sub.toJSON(),test:true})});toast(j.sent?tr('Test sent.'):tr('Couldn’t send a test. Try turning reminders off and on.'))}};drawP();
 $('#sinst').onclick=install;
 const fd=$('#sfeed');const drawF=async(create)=>{if(!fd)return;if(!HOSTED||!AUTH.ok){fd.innerHTML=`<span class="hint">${esc(tr('Sign in on the Pocketstone website to get a calendar link.'))}</span>`;return}
  const{j}=await api('/api/feed',{method:create?'POST':'GET'});if(!j.token){fd.innerHTML=`<button class="btn sm pri" id="sfon" type="button">${ico('today')}${esc(tr('Get my calendar link'))}</button>`;$('#sfon').onclick=()=>drawF(true);return}
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';const url=location.origin+'/api/feed?t='+j.token+(tz?'&tz='+encodeURIComponent(tz):'');CLIP.set('feed',url);
  fd.innerHTML=`<input type="text" readonly value="${esc(url)}" aria-label="${esc(tr('Your calendar link'))}" data-nt style="flex:1 1 20em"><button class="btn sm" data-clip="feed" type="button">${ico('copy')}${esc(tr('Copy'))}</button><a class="btn sm" href="${esc(url.replace(/^https:/,'webcal:'))}">${esc(tr('Open in Apple Calendar'))}</a><a class="btn sm" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(url.replace(/^https:/,'webcal:'))}" target="_blank" rel="noopener">${esc(tr('Add to Google Calendar'))}</a><button class="btn sm ghost" id="sfoff" type="button">${esc(tr('Turn off link'))}</button>`;
  $('#sfoff').onclick=async()=>{await api('/api/feed',{method:'DELETE'});drawF(false)}};drawF(false);
 $('#sics').onchange=e=>{const f=e.target.files[0];if(f)f.text().then(t=>{const n=importICS(t);toast(n?trf('Added {n} calendar events to My day.',{n}):tr('No upcoming events found in that file.'),'#day')});e.target.value=''};
 $('#sicsout').onclick=e=>saveFile('pocketstone-'+today()+'.ics',icsOf(),e.currentTarget);
 $('#stdo').onclick=e=>saveFile('pocketstone-todoist.csv',todoistCSV(),e.currentTarget);
 $('#stxt').onclick=e=>copy(plainText(),e.currentTarget);
 $('#pfadd').onclick=()=>{const v=$('#pfname').value.trim();if(!v)return need('#pfname',tr('Type their name first.'));const p=profs();if(p.length>=12)return toast(tr('Twelve people is the most you can plan for.'));p.push({id:uid(),name:v.slice(0,30)});setProfs(p);profChip();route()};
 m.addEventListener('click',e=>{const b=e.target.closest('[data-pf]');if(!b)return;const id=b.closest('[data-pid]').dataset.pid;if(b.dataset.pf==='use')switchProf(id);else confirm2(b,()=>{if(PROF===id)switchProf('me');setProfs(profs().filter(x=>x.id!==id));if(HOSTED&&AUTH.ok)api('/api/sync?k='+encodeURIComponent('p:'+id),{method:'DELETE'});try{localStorage.removeItem(KEY+'.p.'+id);localStorage.removeItem('pebble.base.p:'+id)}catch(er){}profChip();route()})});
 const del=$('#sdel');if(del)del.onclick=e=>confirm2(e.currentTarget,async()=>{del.disabled=true;del.textContent=tr('Deleting…');const{r}=await api('/api/account/delete',{method:'POST',body:'{}'});if(!r.ok){del.disabled=false;toast(tr('Couldn’t delete right now. Try again in a moment.'));return}
  try{Object.keys(localStorage).filter(k=>k.startsWith('pebble.')).forEach(k=>localStorage.removeItem(k))}catch(er){}await pushOff().catch(()=>{});try{await AUTH.clerk.signOut()}catch(er){}location.replace('/')})};

function giftLink(){const u=$('#price .xtrust');if(u&&CHECKOUT.gift&&!$('#price [data-g="gift"]'))u.insertAdjacentHTML('afterend',`<p><button class="xlink" data-g="gift" type="button">( ${esc(tr('Give a year of Pocketstone to someone'))} )</button></p>`)}
/* ---------- welcome page: try it without signing up, plus the promises ---------- */
const landInit0=landInit;
landInit=function(){landInit0();const g=$('#gate .land');if(!g||$('#xtry'))return;
 const hero=$('#top',g);if(hero)hero.insertAdjacentHTML('afterend',`<section class="xtry" id="xtry"><h2>${esc(tr('Try it on your own job.'))}</h2><p>${esc(tr('No sign-up. Type the thing you keep putting off.'))}</p><div class="addbar"><div class="ta"><input type="text" id="tryin" maxlength="160" placeholder="${esc(tr('Like “sort out my car insurance”'))}" autocomplete="off"></div><button class="btn pri" id="trygo" type="button">${ico('wand')}${esc(tr('Break it down'))}</button></div><div id="tryout" aria-live="polite"></div></section>`);
 const pr=$('#price',g);if(pr)pr.insertAdjacentHTML('beforeend',`<ul class="xtrust">${['Your price never goes up while you stay subscribed','7 days free on the 3-month and yearly plans. Cancel in one tap','Works on iPhone, Android, Mac and Windows, and installs like an app','Speak instead of typing','No streaks, no guilt, nothing turns red','Delete your account and data any time, straight away'].map(x=>`<li>${esc(tr(x))}</li>`).join('')}</ul>`);giftLink();
 const go=async()=>{const i=$('#tryin'),v=i.value.trim(),o=$('#tryout'),b=$('#trygo');if(!v){i.focus();return}b.disabled=true;o.innerHTML=LOADER();
  try{const r=await fetch('/api/try',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task:v})});const j=await r.json();
   if(!r.ok){o.innerHTML=`<p class="hint">${esc(j.error||tr('Something went wrong. Try again.'))}</p>${j.limit?`<button class="btn pri" data-g="up" type="button">${esc(tr('Start free for 7 days'))}</button>`:''}`;return}
   const tot=j.steps.reduce((a,s)=>a+s.min,0);o.innerHTML=`<ol class="bits hbits tryres">${j.steps.map((s,k)=>`<li style="--n:${k}"><button type="button" class="bit" data-trytick aria-pressed="false"><i class="st"></i><span data-nt>${esc(s.text)}</span><em>${esc(trf('{m} min',{m:s.min}))}</em></button></li>`).join('')}</ol><p class="hint">${esc(trf('About {m} minutes in all. Start with the first one.',{m:tot}))}</p><div class="row"><button class="btn pri" data-g="up" type="button">${esc(tr('Save this and get 7 days free'))}</button></div>`}
  catch(e){o.innerHTML=`<p class="hint">${esc(tr('Couldn’t reach Pocketstone. Check your connection and try again.'))}</p>`}finally{b.disabled=false}};
 $('#trygo').onclick=go;$('#tryin').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-trytick]');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');const g=e.target.closest('[data-g="gift"]');if(g&&CHECKOUT.gift)window.open(CHECKOUT.gift,'_blank','noopener')});
profChip();
/* ===== end v10 ===== */
