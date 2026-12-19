/* The Guild: logline swaps, shared projects and writing stats with fellow writers.
   No server: each person keeps one small JSON file per activity in their own Google Drive and shares it
   (read-only) with the other person. See WING-PROTOCOL.md. Every activity is between exactly two people.
   Landon's studio only works with the kids' studios (it never pairs with a grown-up's app). */
(function(){
const D=ES.drive,P=ES.prefs,G=ES.guild={};
G.STUDIO='Landon'.toLowerCase();          /* build.py turns this into 'landon' for Landon's copy */
G.KIDS=['ella','landon'];
G.kidOnly=G.STUDIO==='landon';
G.adult=!G.KIDS.includes(G.STUDIO);   /* a grown-up's copy (Travis's, like BRL) never works with Landon */
G.ME=null;
let SEEN=P.get('wing:seen')||{};
const FID=()=>P.get('wing:fid')||{};const setFid=(g,id)=>{const m=FID();m[g]=id;P.set('wing:fid',m)};
const now=()=>new Date().toISOString();
const clone=o=>JSON.parse(JSON.stringify(o));
G.ready=()=>D&&D.configured()&&D.wingOn()&&D.valid();
G.myName=()=>(ES.settings.name||'').trim()||(G.ME&&G.ME.name.split(' ')[0])||'Me';
G.mine=()=>{const o={};ES.cached('wing').forEach(d=>{const {id,_t,...doc}=d;o[id]=doc});return o};
G.saveMine=async(gid,fn)=>{const cur=G.mine()[gid];const doc=clone(cur);fn(doc);doc.updated=now();await ES.put('wing',gid,doc);return doc};

/* everything shared with me, grouped by game; only files whose Drive owner matches the player are trusted */
G.all=()=>{const A={};const add=(doc,own)=>{if(!doc||doc.type!=='writers-wing'||!doc.game||!doc.player)return;const g=A[doc.game.id]=A[doc.game.id]||{id:doc.game.id,def:null,docs:{}};
  const em=(doc.player.email||'').toLowerCase();const cur=g.docs[em];if(!own&&cur&&(cur._mine||(cur.updated||'')>=(doc.updated||'')))return;g.docs[em]=own?{...doc,_mine:true}:doc;if(!g.def||em===(doc.game.host||'').toLowerCase())g.def=doc.game};
 for(const v of Object.values(SEEN))if(v.doc&&v.owner&&v.owner===(v.doc.player&&v.doc.player.email||'').toLowerCase())add(v.doc,false);
 for(const d of Object.values(G.mine()))add(d,true);return Object.values(A)};
G.other=g=>{const ME=G.ME;const p=g.def.players.find(x=>x.email!==ME.email);return p?p.email:null};
/* the pairing rule */
/* Landon's studio remembers the first friend he joins (Ella) and from then on only works with that person */
G.pins=()=>ES.settings.guildPin||[];
G.pin=async em=>{if(!G.kidOnly||G.pins().includes(em))return;await ES.saveSettings({guildPin:[...G.pins(),em]})};
const kidOk=(em,d)=>!!d&&G.KIDS.includes(d.studio)&&(!G.pins().length||G.pins().includes(em));
G.allowed=g=>{const ME=G.ME;if(!ME||!g.def||!Array.isArray(g.def.players))return false;
 if(g.def.kind==='stats')return g.def.host!==ME.email&&!(G.adult&&(g.docs[g.def.host]||{}).studio==='landon')&&(!G.kidOnly||(kidOk(g.def.host,g.docs[g.def.host])&&G.pins().includes(g.def.host)));
 if(g.def.kind==='twice'&&g.def.players.length===1)return g.def.host===ME.email;   /* Same Story, Twice played alone */
 if(g.def.players.length!==2||!g.def.players.some(p=>p.email===ME.email))return false;
 const o=G.other(g),od=g.docs[o];if(G.adult)return !(od&&od.studio==='landon');if(!G.kidOnly)return true;
 return od?kidOk(o,od):g.def.host===ME.email};
G.games=kind=>G.ME?G.all().filter(g=>g.def&&(!kind||(g.def.kind||'logline-swap')===kind)&&G.allowed(g)).sort((a,b)=>(b.def.created||'').localeCompare(a.def.created||'')):[];
G.nameOf=(g,em)=>{const d=g.docs[em];if(d&&d.player&&d.player.name)return d.player.name;const p=(g.def.players||[]).find(x=>x.email===em);return (p&&p.name)||em.split('@')[0]};
/* people I already write with (in Landon's studio: only ones whose studio has been checked) */
G.partners=()=>{const out={};for(const g of G.games()){if(g.def.kind==='stats')continue;const o=G.other(g);if(!o)continue;const od=g.docs[o];if(G.kidOnly&&!(kidOk(o,od)&&G.pins().includes(o)))continue;out[o]=out[o]||G.nameOf(g,o)}return out};

/* fetch what's new from Drive; returns true if anything changed */
let busy=null;
G.refresh=force=>{if(!G.ready())return Promise.resolve(false);if(busy)return busy;busy=(async()=>{let ch=false;
 try{G.ME=await D.me();const L=await D.wing.list();const keep={};
  for(const f of L){const old=SEEN[f.id];if(old&&old.mod===f.mod&&!force){keep[f.id]=old;continue}
   try{const doc=await D.wing.read(f.id);keep[f.id]={owner:f.owner,mod:f.mod,doc};ch=true;const em=(doc.player&&doc.player.email||'').toLowerCase();
    if(em===G.ME.email&&doc.game){setFid(doc.game.id,f.id);const loc=G.mine()[doc.game.id];if(!loc||(doc.updated||'')>(loc.updated||''))await ES.put('wing',doc.game.id,doc)}}catch(e){if(e.message==='expired')throw e}}
  if(Object.keys(SEEN).some(k=>!keep[k]))ch=true;SEEN=keep;P.set('wing:seen',SEEN)}
 finally{busy=null}return ch})();return busy};

/* send my file for a game (creates and shares it the first time) */
const pushT={};G.pushSoon=(gid,ms=15000)=>{clearTimeout(pushT[gid]);pushT[gid]=setTimeout(()=>G.push(gid),ms)};
G.pushPending=()=>Object.keys(pushT).forEach(g=>G.push(g));
G.push=async(gid,extra)=>{clearTimeout(pushT[gid]);delete pushT[gid];const doc=G.mine()[gid];if(!doc)return false;
 if((doc.game.players||[]).length<2&&!(extra&&extra.length)){const s=P.get('wing:sent')||{};s[gid]=doc.updated;P.set('wing:sent',s);return true}   /* solo: stays in the studio (and its backup) */if(!G.ready()||!G.ME){G.lastErr='Google sign-in has run out.';return false}doc.studio=G.STUDIO;
 const others=[...new Set([...(doc.game.players||[]).map(p=>p.email),...(extra||[])])].filter(e=>e!==G.ME.email);
 try{let id=FID()[gid];if(id){await D.wing.save(id,doc);await D.wing.shareTo(id,others)}else{id=await D.wing.create(doc,others);setFid(gid,id)}const s=P.get('wing:sent')||{};s[gid]=doc.updated;P.set('wing:sent',s);G.lastErr=null;return true}catch(e){G.lastErr=(e&&e.message)||String(e);return false}};
G.sentAt=gid=>{const d=G.mine()[gid];const s=P.get('wing:sent')||{};return d&&s[gid]===d.updated?d.updated:null};
/* anything saved here that hasn't reached Drive yet (e.g. Google's sign-in had run out) goes now */
G.unsent=()=>{const s=P.get('wing:sent')||{};return Object.entries(G.mine()).filter(([g,d])=>d.updated&&s[g]!==d.updated&&!(d.game&&d.game.kind==='stats')).map(([g])=>g)};
G.pushUnsent=async()=>{let n=0;for(const g of G.unsent())if(await G.push(g))n++;return n};
G.newDoc=(game,more)=>({type:'writers-wing',v:1,studio:G.STUDIO,game,player:{email:G.ME.email,name:G.myName()},...more,updated:now()});

/* ---------- writing stats ---------- */
const dayKey=d=>ES.today(d);
G.myStats=()=>{const s=(ES.cached('stats').find(x=>x.id==='days'))||{};const d=s.d||{},m=s.m||{};const t=new Date();
 const mon=new Date(t);mon.setDate(t.getDate()-((t.getDay()+6)%7));let week=0,mins=0,days=0;
 for(let x=new Date(mon);dayKey(x)<=dayKey(t);x.setDate(x.getDate()+1)){const k=dayKey(x);week+=d[k]||0;mins+=m[k]||0;if(d[k]>0)days++}
 let streak=0;const c=new Date(t);if(!(d[dayKey(c)]>0))c.setDate(c.getDate()-1);while(d[dayKey(c)]>0){streak++;c.setDate(c.getDate()-1)}
 const P2=ES.cached('projects');return {today:d[dayKey(t)]||0,week,days,minutes:mins,streak,total:P2.reduce((a,p)=>a+(p.words||0),0),writing:P2.filter(p=>p.status!=='finished').length,finished:P2.filter(p=>p.status==='finished').length}};
G.statsOn=()=>P.get('guild:stats')!==false;
G.pushStats=async()=>{if(!G.ready()||!G.ME||!G.statsOn())return;const who=Object.keys(G.partners());if(!who.length)return;const gid='stats-'+G.ME.email;const st=G.myStats();const cur=G.mine()[gid];const BG=ES.badges;const tro=BG&&BG.on&&!G.adult&&BG.isPublic()?BG.summary():null;
 const sent=P.get('guild:statsTo')||[];const same=cur&&JSON.stringify(cur.stats)===JSON.stringify(st)&&JSON.stringify(cur.trophies||null)===JSON.stringify(tro)&&who.every(e=>sent.includes(e));if(same)return;
 await ES.put('wing',gid,G.newDoc({id:gid,kind:'stats',host:G.ME.email,players:[{email:G.ME.email,name:G.myName()}],created:(cur&&cur.game.created)||now()},{stats:st,trophies:tro}));if(await G.push(gid,who))P.set('guild:statsTo',[...new Set([...sent,...who])])};
G.friendsStats=()=>G.games('stats').map(g=>({name:G.nameOf(g,g.def.host),stats:(g.docs[g.def.host]||{}).stats,trophies:(g.docs[g.def.host]||{}).trophies,updated:(g.docs[g.def.host]||{}).updated})).filter(x=>x.stats);

/* ---------- shared projects ----------
   Each person keeps their own copy of the project. My file holds every chapter as I last saw it; on each sync
   my edits go out, and the other person's newer edits come in (what they replace goes into Earlier versions). */
G.projectFor=gid=>ES.cached('projects').find(p=>p.collab&&p.collab.id===gid)||null;
const projState=p=>({title:p.title,kind:p.kind,emoji:p.emoji,colour:p.colour,order:(p.chapters||[]).map(c=>({id:c.id,title:c.title||''}))});
const sameProj=(a,b)=>!!a&&!!b&&JSON.stringify({...a,at:0})===JSON.stringify({...b,at:0});
function snapshot(p,rows){const L=(((ES.cached('history').find(h=>h.id===p.id))||{}).list||[]).slice();
 const ch=(p.chapters||[]).map(c=>({id:c.id,title:c.title||'',html:(rows[c.id]&&rows[c.id].html)||''}));
 L.push({at:now(),words:ch.reduce((a,c)=>a+ES.words(ES.textOf(c.html)),0),ch});while(L.length>40)L.shift();return ES.putLocal('history',p.id,{list:L})}
/* merge one shared project. Returns {incoming, outgoing}. Only touches this device's storage; call G.push after. */
G.syncCollab=async gid=>{const g=G.games('collab').find(x=>x.id===gid);const res={incoming:false,outgoing:false};if(!g)return res;
 const me=G.mine()[gid];const p0=G.projectFor(gid);if(!me||!p0||me.left)return res;
 const od=g.docs[G.other(g)];const live=od&&!od.left?od:null;
 if(od&&od.player&&od.player.name&&p0.collab.with!==od.player.name){const {id,...b}=p0;b.collab={...b.collab,with:od.player.name};await ES.put('projects',id,b);p0.collab=b.collab}
 const p={...p0};const pid=p.id;const rows={};ES.cached('chapters').filter(r=>r.pid===pid).forEach(r=>rows[r.id.slice(pid.length+1)]=r);
 const doc=clone(me);doc.chapters=doc.chapters||{};doc.project=doc.project||{order:[],at:''};
 const t=now();let wrote=false,snap=false;const snapOnce=async()=>{if(!snap){snap=true;await snapshot(p0,rows)}};
 /* 1. chapter list, titles and the project's name */
 const loc=projState(p),base=doc.project,po=live&&live.project;
 const locCh=!sameProj(loc,{...base,at:0});const partCh=po&&(po.at||'')>(base.at||'')&&!sameProj(po,base);
 if(partCh&&(!locCh||(po.at||'')>(p.updated||''))){await snapOnce();const keepIds=new Set(po.order.map(c=>c.id));
  const extra=(p.chapters||[]).filter(c=>!keepIds.has(c.id)&&rows[c.id]&&(rows[c.id].updated||'')>(po.at||''));
  for(const c of p.chapters||[])if(!keepIds.has(c.id)&&!extra.includes(c)){await ES.del('chapters',pid+'_'+c.id);delete rows[c.id]}
  Object.assign(p,{title:po.title||p.title,emoji:po.emoji||p.emoji,colour:po.colour||p.colour,chapters:[...po.order.map(c=>({id:c.id,title:c.title})),...extra]});
  doc.project={...clone(po)};if(extra.length){doc.project=projState(p);doc.project.at=t;res.outgoing=true}res.incoming=true;wrote=true}
 else if(locCh){doc.project={...loc,at:t};res.outgoing=true}
 /* 2. chapter text */
 for(const c of p.chapters||[]){const r=rows[c.id],b=doc.chapters[c.id],pc=live&&live.chapters&&live.chapters[c.id];const lh=r?r.html||'':'',bh=b?b.html||'':'';
  const lc=lh!==bh&&(r||b);const pcCh=pc&&pc.html!==bh&&(!b||(pc.at||'')>(b.at||''));
  if(pcCh&&(!lc||(pc.at||'')>((r&&r.updated)||''))){if(lh.trim())await snapOnce();
   const rec={pid,html:ES.clean(pc.html||''),words:ES.words(ES.textOf(pc.html||'')),updated:t,day:ES.today(),by:pc.by};await ES.put('chapters',pid+'_'+c.id,rec);rows[c.id]=rec;
   doc.chapters[c.id]={...pc};res.incoming=true;wrote=true}
  else if(lc){doc.chapters[c.id]={html:lh,words:(r&&r.words)||0,at:(r&&r.updated)||t,by:G.ME.email};res.outgoing=true}}
 for(const k of Object.keys(doc.chapters))if(!(p.chapters||[]).some(c=>c.id===k)){delete doc.chapters[k];res.outgoing=true}
 if(wrote){const w=(p.chapters||[]).reduce((a,c)=>a+((rows[c.id]&&rows[c.id].words)||0),0);const body={...p,words:w,updated:t};delete body.id;await ES.put('projects',pid,body)}
 if(res.incoming||res.outgoing){doc.updated=t;await ES.put('wing',gid,doc)}
 return res};
G.syncAll=async()=>{let n=0;for(const g of G.games('collab')){if(!G.projectFor(g.id))continue;const r=await G.syncCollab(g.id);if(r.incoming)n++;if(r.incoming||r.outgoing)G.pushSoon(g.id,1000)}return n};
/* start sharing one of my projects with one person */
G.startCollab=async(pid,email,name)=>{const p=await ES.get('projects',pid);if(!p)throw new Error('That project couldn’t be found.');const gid='c_'+ES.id();
 const game={id:gid,kind:'collab',title:p.title,host:G.ME.email,players:[{email:G.ME.email,name:G.myName()},{email,name:name||''}],created:now()};
 await ES.put('wing',gid,G.newDoc(game,{project:{order:[],at:''},chapters:{}}));const {id,...body}=p;body.collab={id:gid,with:name||email.split('@')[0]};await ES.put('projects',pid,body);
 await G.syncCollab(gid);await G.push(gid);return gid};
/* accept an invitation: make my own copy of the project with the same chapter ids */
G.joinCollab=async gid=>{const g=G.games('collab').find(x=>x.id===gid);if(!g)throw new Error('This invitation isn’t here yet.');const hd=g.docs[g.def.host];if(!hd||!hd.project)throw new Error('The project hasn’t arrived yet. Try again in a minute.');
 await G.pin(g.def.host);const pid=ES.id(),t=now(),pr=hd.project;let words=0;
 for(const c of pr.order){const ch=(hd.chapters||{})[c.id]||{};const html=ES.clean(ch.html||'');const w=ES.words(ES.textOf(html));words+=w;await ES.put('chapters',pid+'_'+c.id,{pid,html,words:w,updated:t,day:ES.today()})}
 await ES.put('projects',pid,{title:pr.title||g.def.title||'A shared story',kind:pr.kind||'story',emoji:pr.emoji||'🪶',colour:pr.colour||'crimson',status:'writing',created:t,updated:t,age:ES.ageAt(t),chapters:pr.order.map(c=>({id:c.id,title:c.title})),words,lastLine:'',lastCh:0,collab:{id:gid,with:G.nameOf(g,g.def.host)}});
 await ES.put('wing',gid,G.newDoc(hd.game||g.def,{project:clone(pr),chapters:clone(hd.chapters||{})}));await G.push(gid);return pid};
G.leaveCollab=async gid=>{const p=G.projectFor(gid);if(p){const {id,...body}=p;delete body.collab;await ES.put('projects',id,body)}if(G.mine()[gid]){await G.saveMine(gid,d=>{d.left=true});await G.push(gid)}};
})();
/* ---------- challenges: "here's my logline and the story I wrote from it; write yours" ----------
   A challenge lives in my studio ('challenges' collection). Each person I invite gets their own
   two-person game (kind 'challenge'), so people invited to the same challenge never see each other. */
(function(){const G=ES.guild;const now=()=>new Date().toISOString();
G.challenges=()=>ES.cached('challenges').sort((a,b)=>(b.created||'').localeCompare(a.created||''));
G.storyOf=pid=>{const p=ES.cached('projects').find(x=>x.id===pid);if(!p)return null;const rows={};ES.cached('chapters').filter(r=>r.pid===pid).forEach(r=>rows[r.id.slice(pid.length+1)]=r);
 const chs=p.chapters||[];const html=chs.map((c,i)=>(chs.length>1&&c.title?'<p><b>'+ES.esc(c.title)+'</b></p>':(i?'<p class="brk">⁂</p>':''))+((rows[c.id]&&rows[c.id].html)||'')).join('');
 return {title:p.title,html:ES.clean(html),words:ES.words(ES.textOf(html))}};
G.newChallenge=async(pid,logline)=>{const id='k_'+ES.id();await ES.put('challenges',id,{pid,logline,created:now()});return id};
G.inviteChallenge=async(cid,email,name)=>{const c=G.challenges().find(x=>x.id===cid);if(!c)throw new Error('That challenge couldn’t be found.');const st=G.storyOf(c.pid);if(!st)throw new Error('The project for this challenge is gone.');
 const gid='g_'+ES.id(),t=now();const game={id:gid,kind:'challenge',challenge:cid,title:st.title,host:G.ME.email,players:[{email:G.ME.email,name:G.myName()},{email,name:name||''}],created:t};
 await ES.put('wing',gid,G.newDoc(game,{logline:{text:c.logline,at:t},stories:{[G.ME.email]:{...st,done:true,at:t}}}));await G.push(gid);return gid};
/* keep my story (and logline) in each challenge game up to date with the project */
G.syncChallenges=async()=>{if(!G.ME)return;for(const g of G.games('challenge')){if(g.def.host!==G.ME.email)continue;const doc=G.mine()[g.id];const c=G.challenges().find(x=>x.id===g.def.challenge);if(!doc||!c)continue;
 const st=G.storyOf(c.pid);const cur=(doc.stories||{})[G.ME.email]||{};if(!st)continue;
 if(st.html!==cur.html||st.title!==cur.title||c.logline!==(doc.logline&&doc.logline.text)){await G.saveMine(g.id,d=>{d.logline={text:c.logline,at:now()};d.stories=d.stories||{};d.stories[G.ME.email]={...st,done:true,at:now()}});G.pushSoon(g.id,1000)}}};
})();
