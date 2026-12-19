/* The Trophy Case: badges earned for writing habits, milestones and Guild games.
   Badges are worked out from what the studio already records (daily words, projects, Guild files) and kept in the
   'badges' collection, so they are backed up and synced with everything else. Nothing is ever taken away. */
(function(){
const B=ES.badges={};
B.on=false;   /* build.py switches this off for grown-ups' copies: only the kids' studios earn badges */
const TIERS={common:{name:'Common',metal:['#b87333','#7a4a22']},uncommon:{name:'Uncommon',metal:['#d9dde2','#8b929b']},rare:{name:'Rare',metal:['#e8c25a','#9a7420']},legendary:{name:'Legendary',metal:['#f4f6f8','#7d8794']}};
B.TIERS=TIERS;
/* type: [family, tier, name, how to earn it, glyph] */
B.TYPES={
 week1k:['Weekly words','common','Thousand-Word Week','Write 1,000 words in one week','✒️'],
 week2k5:['Weekly words','uncommon','Ink-Stained Week','Write 2,500 words in one week','🖋️'],
 week5k:['Weekly words','rare','The Long Week','Write 5,000 words in one week','📜'],
 month:['Weekly words','legendary','Full Moon','Write 1,000 words every week of a month','🌕'],
 days3:['Showing up','common','Three-Day Week','Write on 3 days in one week','🕯️'],
 days5:['Showing up','uncommon','Five-Day Week','Write on 5 days in one week','🔥'],
 streak14:['Showing up','rare','Fortnight Unbroken','Write 14 days in a row','⏳'],
 streak30:['Showing up','legendary','Thirty Days Unbroken','Write 30 days in a row','🏰'],
 proj1k:['Milestones','common','First Thousand','Reach 1,000 words in a project','📖'],
 life10k:['Milestones','uncommon','Ten Thousand Words','Write 10,000 words in all','📚'],
 finished:['Milestones','rare','Finished Work','Mark a project as finished','❦'],
 life50k:['Milestones','legendary','Fifty Thousand Words','Write 50,000 words in all','👑'],
 swap:['Guild','common','Logline Swapper','Finish a logline swap','🔄'],
 challenge:['Guild','uncommon','Challenge Met','Finish a logline challenge','⚔️'],
 coauthor:['Guild','rare','Co-Author','Finish a shared project with a friend','🤝'],
 twice:['Guild','legendary','Twice-Told Seal','Finish Same Story, Twice','🪶']};
B.FAMILIES=['Weekly words','Showing up','Milestones','Guild'];
/* real artwork: badges/<type>.webp (transparent, 512px). List the types that have art here. */
B.ART=['week1k','week2k5','week5k','month','days3','days5','streak14','streak30','proj1k','life10k','finished','life50k','swap','challenge','coauthor','twice'];
const day=d=>ES.today(d);
const monday=d=>{const m=new Date(d);m.setHours(12,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));return m};
const weekSum=(D,mon)=>{let w=0,n=0;for(let i=0;i<7;i++){const x=new Date(mon);x.setDate(mon.getDate()+i);const v=D[day(x)]||0;w+=v;if(v>0)n++}return {w,n}};
B.earned=()=>ES.cached('badges');
B.count=type=>B.earned().filter(b=>b.type===type).length;
/* everything she has earned so far, worked out fresh (each badge has a stable id, so re-checking never duplicates) */
function compute(){const S=(ES.cached('stats').find(x=>x.id==='days'))||{};const D=S.d||{};const out=[];const add=(type,key,at,extra)=>out.push({id:type+':'+key,type,at,...(extra||{})});
 const today=new Date();const days=Object.keys(D).filter(k=>D[k]>0).sort();
 if(days.length){const first=monday(new Date(days[0]+'T12:00:00'));const W={};
  for(let m=new Date(first);m<=today;m.setDate(m.getDate()+7)){const k=day(m);const s=weekSum(D,m);W[k]=s;const end=new Date(m);end.setDate(m.getDate()+6);const at=day(end<today?end:today);
   if(s.w>=1000)add('week1k',k,at);if(s.w>=2500)add('week2k5',k,at);if(s.w>=5000)add('week5k',k,at);if(s.n>=3)add('days3',k,at);if(s.n>=5)add('days5',k,at)}
  /* a month counts when every week ending in it (Sunday in that month) had 1,000+ words, and the month is over */
  const months={};for(const [k,s] of Object.entries(W)){const sun=new Date(k+'T12:00:00');sun.setDate(sun.getDate()+6);if(sun>today)continue;const mk=day(sun).slice(0,7);(months[mk]=months[mk]||[]).push(s.w)}
  for(const [mk,ws] of Object.entries(months)){const [y,mo]=mk.split('-').map(Number);const last=new Date(y,mo,0,12);if(last<today&&ws.length>=4&&ws.every(w=>w>=1000))add('month',mk,day(last))}
  /* streaks: one badge per run of 14 (and 30) days in a row */
  let run=0,prev=null,start=null;const runs=[];for(const k of days){const t=new Date(k+'T12:00:00');if(prev&&Math.round((t-prev)/864e5)===1)run++;else{if(run)runs.push([start,run]);run=1;start=k}prev=t}if(run)runs.push([start,run]);
  for(const [st,n] of runs){const at=x=>{const t=new Date(st+'T12:00:00');t.setDate(t.getDate()+x-1);return day(t)};if(n>=14)add('streak14',st,at(14));if(n>=30)add('streak30',st,at(30))}
  const life=Object.values(D).reduce((a,v)=>a+v,0);let acc=0;for(const k of days){acc+=D[k];if(acc>=10000&&!out.some(b=>b.type==='life10k'))add('life10k','1',k);if(acc>=50000&&!out.some(b=>b.type==='life50k'))add('life50k','1',k)}void life}
 for(const p of ES.cached('projects')){if((p.words||0)>=1000)add('proj1k',p.id,day(new Date(p.updated||Date.now())),{of:p.title});
  if(p.status==='finished'){add('finished',p.id,day(new Date(p.finished||p.updated||Date.now())),{of:p.title});if(p.collab)add('coauthor',p.id,day(new Date(p.finished||p.updated||Date.now())),{of:p.title,with:p.collab.with})}}
 const G=ES.guild;if(G&&G.ME){for(const g of G.games()){const k=g.def.kind||'logline-swap';const me=g.docs[G.ME.email];if(!me||!g.def.players)continue;const o=G.other(g);
  const done=d=>!!d&&Object.values(d.stories||{}).some(s=>s.done);const at=day(new Date(me.updated||Date.now()));
  if(k==='logline-swap'&&g.def.players.every(p=>{const d=g.docs[p.email];if(!d||!d.logline)return false;const st=Object.values(d.stories||{}).filter(s=>s.done).length;const R=Object.values(g.docs).map(x=>x.stopAfter).filter(Boolean);const need=R.length?Math.min(...R):(g.def.rounds==='one'?1:g.def.players.length);return st>=need}))add('swap',g.id,at,{with:G.nameOf(g,o),of:g.def.title});
  if(k==='challenge'&&done(me)&&done(g.docs[o]))add('challenge',g.id,at,{with:G.nameOf(g,o),of:g.def.title});
  if(k==='twice'&&me.short&&me.short.done&&me.long&&me.long.done)add('twice',g.id,at,{of:g.def.title,with:o?G.nameOf(g,o):''})}}
 return out}
/* save any newly earned badges; returns the new ones */
B.check=async()=>{if(!B.on)return [];await ES.ready;const have=new Set(B.earned().map(b=>b.id));const fresh=compute().filter(b=>!have.has(b.id));
 for(const b of fresh){const {id,...rest}=b;await ES.put('badges',id,{...rest,seen:false})}return fresh};
B.markSeen=async()=>{for(const b of B.earned().filter(x=>x.seen===false)){const {id,...r}=b;r.seen=true;await ES.put('badges',id,r)}};
/* progress toward the badges she's closest to (for "Next up") */
B.next=()=>{const S=(ES.cached('stats').find(x=>x.id==='days'))||{};const D=S.d||{};const s=weekSum(D,monday(new Date()));const life=Object.values(D).reduce((a,v)=>a+v,0);const out=[];
 const nk=s.w<1000?['week1k',s.w,1000]:s.w<2500?['week2k5',s.w,2500]:s.w<5000?['week5k',s.w,5000]:null;if(nk)out.push({type:nk[0],have:nk[1],want:nk[2],unit:'words this week'});
 if(s.n<5)out.push({type:s.n<3?'days3':'days5',have:s.n,want:s.n<3?3:5,unit:'days this week'});
 let run=0;const x=new Date();if(!(D[day(x)]>0))x.setDate(x.getDate()-1);while(D[day(x)]>0){run++;x.setDate(x.getDate()-1)}if(run>=3&&run<30)out.push({type:run<14?'streak14':'streak30',have:run,want:run<14?14:30,unit:'days in a row'});
 if(life<50000)out.push({type:life<10000?'life10k':'life50k',have:life,want:life<10000?10000:50000,unit:'words in all'});
 return out.sort((a,b)=>b.have/b.want-a.have/a.want).slice(0,3)};
/* drawn badge: the tier sets the shape (pin, medal, ribbon medal, wax seal) and metal; the glyph says what it's for */
let n=0;B.svg=(type,size=96,locked=false)=>{const t=B.TYPES[type];if(!t)return'';const tier=t[1],[hi,lo]=TIERS[tier].metal;const id='bg'+(n++);const g=ES.esc(t[4]);
 if(B.ART.includes(type))return `<img src="badges/${type}.webp" alt="" width="${size}" height="${size}" style="${locked?'filter:grayscale(1) brightness(.45);opacity:.55':''}">`;
 const grad=`<defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>`;
 let body='';
 if(tier==='common')body=`<circle cx="50" cy="50" r="30" fill="url(#${id})" stroke="${lo}" stroke-width="2"/><circle cx="50" cy="50" r="24" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
 else if(tier==='uncommon')body=`<circle cx="50" cy="50" r="38" fill="url(#${id})" stroke="${lo}" stroke-width="2"/>${Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return `<line x1="${50+34*Math.cos(a)}" y1="${50+34*Math.sin(a)}" x2="${50+38*Math.cos(a)}" y2="${50+38*Math.sin(a)}" stroke="${lo}" stroke-width="1.2"/>`}).join('')}<circle cx="50" cy="50" r="29" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1"/>`;
 else if(tier==='rare')body=`<path d="M34 4h12l6 30h-12zM66 4H54l-6 30h12z" fill="#2f4a5a" stroke="#1b2b35" stroke-width="1"/><path d="M40 4h4l6 30h-4zM60 4h-4l-6 30h4z" fill="#e8c25a" opacity=".7"/><circle cx="50" cy="60" r="34" fill="url(#${id})" stroke="${lo}" stroke-width="2"/><circle cx="50" cy="60" r="27" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>`;
 else body=`<path d="${Array.from({length:18},(_,i)=>{const a=i*20*Math.PI/180,r=i%2?40:44;return (i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}).join('')}Z" fill="url(#${id})" stroke="${lo}" stroke-width="1.5"/><circle cx="50" cy="50" r="30" fill="none" stroke="#6f8fa6" stroke-width="2"/><circle cx="50" cy="50" r="25" fill="none" stroke="#a48fc0" stroke-width=".8" opacity=".7"/>`;
 const cy=tier==='rare'?60:50,fs=tier==='common'?24:30;
 return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="${locked?'filter:grayscale(1) brightness(.5);opacity:.5':''}">${grad}${body}<text x="50" y="${cy+fs*.36}" text-anchor="middle" font-size="${fs}">${g}</text></svg>`};
/* a moment for a new badge: shown over the page, tap to close */
B.celebrate=list=>{if(!list||!list.length)return;const best=list.slice().sort((a,b)=>Object.keys(TIERS).indexOf(B.TYPES[b.type][1])-Object.keys(TIERS).indexOf(B.TYPES[a.type][1]))[0];const t=B.TYPES[best.type];
 const el=document.createElement('div');el.setAttribute('role','dialog');el.style.cssText='position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:rgba(8,4,5,.72);cursor:pointer;animation:bfade .3s';
 el.innerHTML=`<style>@keyframes bfade{from{opacity:0}}@keyframes bpop{0%{transform:scale(.4) rotate(-12deg);opacity:0}70%{transform:scale(1.08)}100%{transform:none}}</style><div style="text-align:center;color:var(--text,#f3ead8);padding:30px 36px;max-width:420px"><div style="animation:bpop .6s ease-out">${B.svg(best.type,170)}</div><div style="font:14px 'IM Fell English SC',serif;letter-spacing:.14em;color:var(--brass,#c9a45c);margin-top:12px">${list.length>1?'New badges!':'A new badge!'} · ${TIERS[t[1]].name}</div><div style="font:400 34px 'IM Fell English',serif;margin:4px 0 6px">${ES.esc(t[2])}</div><div style="font:18px 'EB Garamond',serif;opacity:.8">${ES.esc(t[3])}${best.with?' · with '+ES.esc(best.with):''}</div>${list.length>1?`<div style="font:16px 'EB Garamond',serif;opacity:.7;margin-top:10px">and ${list.length-1} more in your Trophy Case</div>`:''}<a href="trophy.html" style="display:inline-block;margin-top:18px;color:var(--brass,#c9a45c);font:17px 'EB Garamond',serif">Open the Trophy Case</a></div>`;
 el.onclick=e=>{if(e.target.closest('a'))return;el.remove()};document.body.appendChild(el);B.markSeen()};
/* run a check and celebrate anything new (used by Home, the Guild and the project page) */
B.checkAndShow=async()=>{try{const f=await B.check();if(f.length)B.celebrate(f)}catch(e){}};
/* what friends see when she shares her Trophy Case: counts by type only */
B.summary=()=>{const o={};for(const b of B.earned())o[b.type]=(o[b.type]||0)+1;return o};
B.isPublic=()=>!!ES.settings.trophyPublic;
})();
