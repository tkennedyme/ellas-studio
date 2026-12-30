/* Travis's Studio shared code: storage (claude db with a local mirror), Word import/export, helpers. */
(function(){
const ES=window.ES={};
const H=ES.H={crimson:['#6a1814','#8c2119'],green:['#22432c','#305c3c'],navy:['#173158','#1f4378'],ochre:['#9c6d16','#c08a26'],plum:['#45265c','#5f3a7c'],teal:['#174a4c','#22666a']};
ES.EMG={
 'School & study':['🪶','✒️','🖋️','📜','📖','📚','📓','📔','📕','📗','📘','📙','📝','✏️','🖊️','🔖','📐','📏','🎓','🏫','🎒','🧮','🔬','🔭','🧪','⚗️','🗒️','📎','🖇️','✉️','📮','🗞️'],
 'Spies & secrets':['🕵️','🕶️','🔐','🔒','🔑','🗝️','🗄️','📁','📂','🗃️','💼','🎩','🧥','👁️','👀','🤫','📷','📸','🎞️','📡','📻','☎️','📞','💌','🗺️','🧭','🚁','🏍️','🛥️','🎯','🧷','💣'],
 'Mystery':['🔍','🔎','🕰️','⏳','⌛','🕯️','🪔','🚪','🪜','🧩','♟️','🃏','🎭','🎲','🩸','🦴','💀','👣','🐾','🧤','🗡️','🔦','🏚️','🪦','⚰️','🌫️','🌑','🦇','🕸️','🕷️','🐈‍⬛','🦉'],
 'Magic & myth':['🪄','🔮','✨','🌟','💫','⭐','🌙','☄️','🧙','🧙‍♀️','🧚','🧜‍♀️','🧝','🧛','🧞','🐉','🦄','🧌','🪬','🧿','📿','🧹','🍄','🌀','⚡','🔥','💎','👑','🏰','🗿','🪞','🧪'],
 'Creatures':['🦊','🐺','🦌','🐎','🦢','🐦‍⬛','🐝','🐇','🐿️','🦔','🦡','🐻','🐈','🐕','🐁','🦋','🐌','🐛','🐢','🐍','🦎','🐸','🐙','🦑','🐋','🦅','🦜','🕊️','🦚','🐓','🦨','🦦'],
 'Nature':['🌲','🌳','🍂','🍁','🌹','🌷','🌻','🌼','🌸','🪻','🥀','🌿','🍃','🌱','🪴','🌾','🪨','🪵','🍀','🌵','🍎','🍐','🍒','🫐','🌰','🐚','🪸','🌊','💧','❄️','🌋','🏔️'],
 'Sky & weather':['☀️','🌤️','⛅','🌥️','🌦️','🌧️','⛈️','🌩️','🌨️','🌪️','🌈','☁️','🌫️','🌬️','☔','⛄','🌕','🌖','🌗','🌘','🌒','🌓','🌔','🌚','🌛','🌜','🌌','🌠','🪐','☄️','🌅','🌄'],
 'Places':['🏰','🏯','⛪','🏛️','🕌','🏠','🏡','🏘️','🏚️','🗼','🗽','🌉','🌁','🏙️','🌃','🏞️','🏕️','🏝️','🏜️','⛰️','🗻','⛵','🚢','⚓','🚂','🚃','🚲','🛶','🎡','🎠','🎪','🗺️'],
 'Music & art':['🎻','🎹','🎵','🎶','🎼','🎸','🎺','🥁','🪕','🪈','🎤','🎧','🎨','🖌️','🖍️','🩰','🎬','🎟️','📯','🔔','🪗','🎷','📽️','🖼️','🧵','🪡','🧶','🪢','🎀','🎈','🎁','🕹️'],
 'Things':['⚔️','🛡️','🏹','💍','📿','☕','🫖','🍵','🍰','🧁','🍪','🥐','🍞','🧀','🍯','🕰️','⏰','🧸','🪆','🪁','🧳','👒','👢','🧣','🧤','💐','🕯️','🪑','🛏️','🛁','🔭','🗝️']};
ES.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
ES.id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
ES.words=t=>(String(t).match(/[A-Za-z0-9À-ɏ’'\-]+/g)||[]).length;
ES.today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
ES.textOf=html=>{const d=document.createElement('div');d.innerHTML=html||'';d.querySelectorAll('p,div,br').forEach(n=>n.after(' '));return d.textContent.replace(/\s+/g,' ').trim()};
/* only b/i/u/p/br survive: everything imported or pasted is cleaned. Safari writes some bold, italic and underline
   as a style (<span style="font-weight:bold">, or a bold style on an <i>), so those become tags instead of vanishing */
const styleTags=(c,t)=>{if(t==='p'||t==='div'||t==='br'||!c.getAttribute('style'))return [];const s=c.style,w=s.fontWeight,o=[];
 if(t!=='b'&&t!=='strong'&&(/^bold/.test(w)||+w>=600))o.push('b');if(t!=='i'&&t!=='em'&&/italic|oblique/.test(s.fontStyle))o.push('i');if(t!=='u'&&/underline/.test(s.textDecorationLine||s.textDecoration))o.push('u');return o};
ES.clean=html=>{const d=document.createElement('div');d.innerHTML=html||'';const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===1){walk(c);const t=c.tagName.toLowerCase();if(c.hasChildNodes())for(const x of styleTags(c,t)){const w=document.createElement(x);w.append(...c.childNodes);c.append(w)}const keep={b:1,i:1,u:1,p:1,br:1,strong:'b',em:'i'}[t];if(!keep){c.replaceWith(...c.childNodes)}else{if(keep!==1){const r=document.createElement(keep);r.append(...c.childNodes);c.replaceWith(r)}else{[...c.attributes].forEach(a=>{if(!(t==='p'&&a.name==='class'&&/^(brk|list)$/.test(a.value)))c.removeAttribute(a.name)})}}}else if(c.nodeType!==3)c.remove()})};walk(d);return d.innerHTML};

/* settings + age */
ES.ageAt=(iso,s)=>{s=s||ES.settings;if(!s||!s.birth)return null;const [by,bm,bd]=s.birth.split('-').map(Number);const d=iso?new Date(iso):new Date();let a=d.getFullYear()-by;const m=d.getMonth()+1,day=d.getDate();if(m<bm||(m===bm&&bd&&day<bd))a--;return a};
ES.settings={name:'Dad',birth:'',goalDays:4,goalWords:4000};

/* ---------- storage ----------
   Everything lives on this device in IndexedDB (kept in memory while the app is open).
   Google Drive backup (drive.js) copies it out. */
const MEM={};let idb=null;const DBN='traviss-studio',ST='docs';
const lsk='ts2:';const lget=k=>{try{return JSON.parse(localStorage.getItem(lsk+k)||'null')}catch(e){return null}};const lset=(k,v)=>{try{localStorage.setItem(lsk+k,JSON.stringify(v));return true}catch(e){return e}};
function openIDB(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('no idb'));const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
const tx=(mode,fn)=>new Promise((res,rej)=>{const t=idb.transaction(ST,mode);const s=t.objectStore(ST);const out=fn(s);t.oncomplete=()=>res(out&&out.result!==undefined?out.result:undefined);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('stopped'))});
ES.online=true;ES.loaded=false;
ES.ready=(async()=>{
 try{try{idb=await openIDB()}catch(e){await new Promise(r=>setTimeout(r,400));idb=await openIDB()}await new Promise((res,rej)=>{const t=idb.transaction(ST,'readonly');const r=t.objectStore(ST).openCursor();r.onsuccess=()=>{const c=r.result;if(c){const [col,...rest]=c.key.split('/');(MEM[col]=MEM[col]||{})[rest.join('/')]=c.value;c.continue()}else res()};r.onerror=()=>rej(r.error)})}
 catch(e){idb=null;const all=lget('all')||{};Object.assign(MEM,all)}
 await safeCopy();
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if(MEM.settings&&MEM.settings.main)ES.settings={...ES.settings,...MEM.settings.main};
 try{if(ES.settings.theme&&JSON.stringify(ES.settings.theme)!==JSON.stringify(ES.prefs.get('theme')))ES.applyTheme(ES.settings.theme)}catch(e){}
 ES.loaded=true;return true})();
/* A save the device refuses is never silent: it is kept in BAD, said in words where the page says "Saved",
   and tried again every 5 seconds with the newest copy until it goes through. Resolves to true or false. */
const BAD=new Map();let badT=null,badWhy='';
const write=(c,i,v)=>idb?tx('readwrite',s=>v===undefined?s.delete(c+'/'+i):s.put(v,c+'/'+i)):new Promise((res,rej)=>{const r=lset('all',MEM);r===true?res():rej(r)});
const persist=(c,i,v)=>write(c,i,v).then(()=>{BAD.delete(c+'/'+i);return true},e=>{BAD.set(c+'/'+i,[c,i]);badWhy=/quota/i.test((e&&e.name)+' '+(e&&e.message))?'Not saved: this iPad is out of space':'Not saved yet. Trying again…';showSaved();clearTimeout(badT);badT=setTimeout(retry,5000);return false});
async function retry(){const L=[...BAD.values()];
 if(idb)try{await tx('readonly',s=>s.count())}catch(e){try{idb=await openIDB()}catch(_){}} /* iPads sometimes drop the database connection: open it again */
 for(const [c,i] of L)if(!await persist(c,i,(MEM[c]||{})[i]))return;showSaved()}
ES.unsaved=()=>BAD.size>0;
/* what the page says after a save; "only" when Google Drive isn't on or isn't working, so this device has the only copy */
ES.savedText=()=>{if(BAD.size)return badWhy;const D=ES.drive;if(D&&D.configured()&&ES.dirty().any&&(!D.valid()||D.status().err))return 'Saved on this iPad only';return 'Saved'};
const showSaved=ES.showSaved=()=>{const el=document.getElementById('saved');if(!el)return;el.textContent=ES.savedText();el.classList.toggle('bad',BAD.size>0);el.classList.toggle('only',/only$/.test(el.textContent))};
/* one copy of everything on this device, set aside before the December 2026 changes to saving. Never changed after that. */
async function safeCopy(){if(!idb||lget('safecopy')||!(MEM.projects||MEM.notes))return;
 try{await Promise.race([new Promise((res,rej)=>{const r=indexedDB.open(DBN+'-safe',1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const d=r.result,t=d.transaction(ST,'readwrite'),s=t.objectStore(ST),g=s.get('2026-12');g.onsuccess=()=>{if(!g.result)s.put({at:new Date().toISOString(),data:MEM},'2026-12')};t.oncomplete=()=>{d.close();lset('safecopy',1);res()};t.onabort=()=>{d.close();rej(t.error)}}}),new Promise(r=>setTimeout(r,3000))])}catch(e){}}
const rows=c=>Object.entries(MEM[c]||{}).map(([id,v])=>({id,...v}));
ES.cached=c=>ES.loaded?rows(c):[];
ES.list=async c=>{await ES.ready;return rows(c)};
ES.where=async(c,f,v)=>{await ES.ready;return rows(c).filter(x=>x[f]===v)};
ES.get=async(c,i)=>{await ES.ready;const v=(MEM[c]||{})[i];return v?{id:i,...v}:null};
/* every local change is stamped (_t) so devices can tell which copy is newer when they sync through Drive */
ES.put=async(c,i,data)=>{await ES.ready;const body=JSON.parse(JSON.stringify(data));delete body.id;body._t=new Date().toISOString();(MEM[c]=MEM[c]||{})[i]=body;ES.markDirty(c,i,body);return persist(c,i,body)};
/* a deletion leaves a small marker in 'gone' so other devices delete it too instead of bringing it back */
ES.del=async(c,i)=>{await ES.ready;if(MEM[c])delete MEM[c][i];ES.markDirty(c,i,null);const at=new Date().toISOString();(MEM.gone=MEM.gone||{})[c+'/'+i]={at};persist('gone',c+'/'+i,{at});return persist(c,i,undefined)};
/* kept on this device only: not backed up or synced (used for earlier versions of chapters) */
/* earlier versions: each chapter's text is stored once and shared by every version it didn't change in.
   Lists from before this ('history') are read as they are and carried over at the next version. */
ES.versions=pid=>{const n=(MEM.versions||{})[pid];if(n)return n.list.map(v=>({...v,ch:v.ch.map(c=>({id:c.id,title:c.title,html:n.texts[c.k]}))}));return ((MEM.history||{})[pid]||{}).list||[]};
ES.putVersions=(pid,list)=>{const texts=[],at=new Map();const L=list.map(v=>({...v,ch:v.ch.map(({id,title,html})=>{html=html||'';if(!at.has(html)){at.set(html,texts.length);texts.push(html)}return {id,title,k:at.get(html)}})}));return ES.putLocal('versions',pid,{list:L,texts})};
ES.putLocal=async(c,i,data)=>{await ES.ready;(MEM[c]=MEM[c]||{})[i]=data;return persist(c,i,data)};
/* each setting carries its own change time (_ft), so syncing two devices keeps the newest value of every setting
   instead of one device's whole settings replacing the other's */
ES.saveSettings=s=>{const now=new Date().toISOString();const ft={...(ES.settings._ft||{})};for(const k of Object.keys(s))if(k!=='_ft'&&k!=='_t'&&JSON.stringify(s[k])!==JSON.stringify(ES.settings[k]))ft[k]=now;ES.settings={...ES.settings,...s,_ft:ft};return ES.put('settings','main',ES.settings)};
ES.logWords=async n=>{if(!(n>0))return;const s=(await ES.get('stats','days'))||{};delete s.id;const d=s.d||{};const t=ES.today();d[t]=(d[t]||0)+n;return ES.put('stats','days',{...s,d})};
/* minutes spent writing (counted on the project page while she's typing) */
ES.logMinutes=async n=>{if(!(n>0))return;const s=(await ES.get('stats','days'))||{};delete s.id;const m=s.m||{};const t=ES.today();m[t]=(m[t]||0)+n;return ES.put('stats','days',{...s,m})};
/* ---------- writing goals: each one can be switched on or off in Settings ---------- */
ES.goalDefaults=()=>({days:{on:true,n:ES.settings.goalDays||4},week:{on:true,n:ES.settings.goalWords||4000},day:{on:false,n:500},minutes:{on:false,n:120},month:{on:false,n:15000},streak:{on:false},projects:{on:true}});
ES.goals=()=>{const d=ES.goalDefaults(),g=ES.settings.goals||{};const out={};for(const k in d)out[k]={...d[k],...(g[k]||{})};return out};
/* ---------- house colours: a house hue and a metal ---------- */
ES.HOUSES=[['Burgundy',356,1],['Crimson',2,1.25],['Rust',16,1.1],['Amber',30,1.1],['Olive',62,.7],['Forest',135,.8],['Emerald',155,.9],['Teal',182,.9],['Ocean',202,1],['Midnight',220,1.1],['Indigo',242,.9],['Violet',265,.8],['Plum',285,.85],['Rose',332,.9],['Slate',215,.3],['Charcoal',30,.1]];
ES.METALS=[['Gold',39,1],['Bronze',26,.85],['Copper',16,1.05],['Rose gold',8,.55],['Silver',210,.12],['Pewter',200,.05]];
ES.themeOf=()=>({hw:215,sw:0.3,hg:210,sg:0.12,...(ES.settings.theme||{})});
ES.applyTheme=t=>{const r=document.documentElement.style;for(const k of ['hw','sw','hg','sg'])if(t&&t[k]!=null)r.setProperty('--'+k,+t[k]);ES.prefs.set('theme',t)};
ES.V='ts-v45'; /* same number as sw.js: how an open page knows a newer version is out */
ES.prefs={get:k=>lget('pref:'+k),set:(k,v)=>lset('pref:'+k,v)};
/* what changed since the last backup */
ES.markDirty=(c,i,body)=>{if(c==='settings'&&i==='main'&&body&&body._driveOnly)return;const d=lget('dirty')||{};if(c==='projects')d['p:'+i]=1;else if(c==='chapters'){const pid=(body&&body.pid)||i.split('_')[0];d['p:'+pid]=1}else if(c==='notes'){d[(body&&body.kind)==='journal'?'journal':'notebook']=1;if(!body){d.journal=1;d.notebook=1}}d.any=1;lset('dirty',d);ES.onchange&&ES.onchange()};
ES.dirty=()=>lget('dirty')||{};ES.clearDirty=keys=>{const d=lget('dirty')||{};(keys||Object.keys(d)).forEach(k=>delete d[k]);lset('dirty',d)};
/* whole-studio backup file (also used to carry work over from the Claude version) */
ES.dumpAll=()=>{const data=JSON.parse(JSON.stringify(MEM));delete data.history;delete data.versions;return {app:'traviss-studio',version:1,exported:new Date().toISOString(),data}};
ES.restoreAll=async(file,{replace=false}={})=>{const j=JSON.parse(typeof file==='string'?file:await file.text());if(!j||j.app!=='traviss-studio'||!j.data)throw new Error('That isn’t an Travis’s Studio backup file.');let n=0;
 for(const [c,docs] of Object.entries(j.data)){if(c==='settings')continue;for(const [i,v] of Object.entries(docs||{})){const cur=(MEM[c]||{})[i];if(!replace&&cur&&cur.updated&&v.updated&&cur.updated>v.updated)continue;await ES.put(c,i,v);n++}}
 if(j.data.settings&&j.data.settings.main){const {drive,driveFiles,driveFolder,...rest}=j.data.settings.main;await ES.saveSettings(rest)}return n};
/* sync: fold another device's backup into this one. Newest copy of each item wins; deletions travel too.
   Returns how many items changed here. */
const stamp=v=>(v&&(v._t||v.updated||v.created))||'';
ES.mergeRemote=async j=>{if(!j||j.app!=='traviss-studio'||!j.data)return 0;const R=j.data;let n=0;const quiet=(c,i,v)=>{(MEM[c]=MEM[c]||{})[i]=v;n++;return persist(c,i,v)};
 const gone={...(MEM.gone||{})};for(const [k,v] of Object.entries(R.gone||{})){if(!gone[k]||gone[k].at<v.at){gone[k]=v;await quiet('gone',k,v);n--}}
 for(const [c,docs] of Object.entries(R)){if(c==='gone'||c==='stats'||c==='settings'||c==='history'||c==='versions')continue;
  for(const [i,v] of Object.entries(docs||{})){const g=gone[c+'/'+i];if(g&&g.at>=stamp(v))continue;const cur=(MEM[c]||{})[i];if(cur&&stamp(cur)>=stamp(v))continue;await quiet(c,i,v)}}
 for(const [k,g] of Object.entries(gone)){const [c,...r]=k.split('/');const i=r.join('/');const cur=(MEM[c]||{})[i];if(c!=='gone'&&cur&&stamp(cur)<=g.at){delete MEM[c][i];await persist(c,i,undefined);n++}}
 const RS=R.stats&&R.stats.days;if(RS){const cur=((MEM.stats||{}).days||{});const nx={...cur};let ch=false;for(const f of ['d','m']){if(!RS[f])continue;const o={...(cur[f]||{})};for(const [k,v] of Object.entries(RS[f]))if(!(o[k]>=v)){o[k]=v;ch=true}nx[f]=o}if(ch)await quiet('stats','days',nx)}
 const rm=R.settings&&R.settings.main;const lm=(MEM.settings||{}).main||{};
 if(rm){const rf=rm._ft||{},lf=lm._ft||{};const out={...lm},ft={...lf};let ch=false;
  for(const k of Object.keys(rm)){if(k==='_ft'||k==='_t'||k==='id')continue;const rt=rf[k]||(rm._ft?'':stamp(rm)),lt=lf[k]||(lm._ft?'':stamp(lm));
   if(!(k in lm)||rt>lt){if(JSON.stringify(lm[k])!==JSON.stringify(rm[k])){out[k]=rm[k];ch=true}if(rt)ft[k]=rt}}
  if(ch){out._ft=ft;await quiet('settings','main',out);ES.settings={...ES.settings,...out};if(out.theme)ES.applyTheme(out.theme)}}
 return n};

/* ---------- zip (read + write) ---------- */
async function inflate(u8){const ds=new DecompressionStream('deflate-raw');const s=new Blob([u8]).stream().pipeThrough(ds);return new Uint8Array(await new Response(s).arrayBuffer())}
ES.unzip=async buf=>{const b=new Uint8Array(buf),v=new DataView(buf);let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-66000);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break}}if(e<0)throw new Error('not a zip');
 const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const files={};const td=new TextDecoder();
 for(let k=0;k<n;k++){const method=v.getUint16(p+10,true),csize=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);const name=td.decode(b.subarray(p+46,p+46+nl));
  files[name]={method,csize,off};p+=46+nl+xl+cl}
 return {names:Object.keys(files),read:async name=>{const f=files[name];if(!f)return null;const ln=v.getUint16(f.off+26,true),lx=v.getUint16(f.off+28,true);const data=b.subarray(f.off+30+ln+lx,f.off+30+ln+lx+f.csize);const out=f.method===0?data:await inflate(data);return td.decode(out)}}};
const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=crcT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
ES.zip=files=>{const te=new TextEncoder();const parts=[],cd=[];let off=0;
 for(const [name,str] of files){const d=te.encode(str),nm=te.encode(name),c=crc(d);const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
  parts.push(new Uint8Array(h.buffer),nm,d);const C=new DataView(new ArrayBuffer(46));C.setUint32(0,0x02014b50,true);C.setUint16(4,20,true);C.setUint16(6,20,true);C.setUint32(16,c,true);C.setUint32(20,d.length,true);C.setUint32(24,d.length,true);C.setUint16(28,nm.length,true);C.setUint32(42,off,true);cd.push(new Uint8Array(C.buffer),nm);off+=30+nm.length+d.length}
 const cdl=cd.reduce((a,x)=>a+x.length,0);const E=new DataView(new ArrayBuffer(22));E.setUint32(0,0x06054b50,true);E.setUint16(8,files.length,true);E.setUint16(10,files.length,true);E.setUint32(12,cdl,true);E.setUint32(16,off,true);
 return new Blob([...parts,...cd,new Uint8Array(E.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})};

/* ---------- import: .docx / .txt / .md / .html ----------
   returns {title, chapters:[{title, html}]}; a heading or a line like "Chapter 3" starts a new chapter */
const chapRe=/^\s*(chapter|ch\.|part|prologue|epilogue)\b[\s\w:.\-–—’']{0,60}$/i;
function toChapters(paras){const out=[];let cur=null;
 for(const p of paras){const plain=p.text.trim();if(!plain)continue;
  if(p.heading||(chapRe.test(plain)&&plain.length<70)){const t=plain.replace(/^\s*(chapter|ch\.)\s*([0-9]+|[a-z\-]+)\s*[:.\-–—]?\s*/i,'');cur={title:/^(chapter|ch\.)/i.test(plain)?t:plain,html:''};out.push(cur);continue}
  if(!cur){cur={title:'',html:''};out.push(cur)}
  cur.html+=p.brk?'<p class="brk">⁂</p>':`<p>${p.html}</p>`}
 return out.length?out:[{title:'',html:''}]}
ES.importFile=async file=>{const name=file.name.replace(/\.[^.]+$/,'');const ext=(file.name.split('.').pop()||'').toLowerCase();let paras=[];
 if(ext==='docx'){const z=await ES.unzip(await file.arrayBuffer());const x=await z.read('word/document.xml');if(!x)throw new Error('That Word file looks empty.');
  const doc=new DOMParser().parseFromString(x,'application/xml');const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const body=doc.getElementsByTagNameNS(W,'body')[0];
  for(const p of body.getElementsByTagNameNS(W,'p')){const st=p.getElementsByTagNameNS(W,'pStyle')[0];const sv=st?st.getAttributeNS(W,'val')||st.getAttribute('w:val')||'':'';
   let html='',text='';for(const r of p.getElementsByTagNameNS(W,'r')){let t='';for(const c of r.childNodes){if(c.localName==='t')t+=c.textContent;else if(c.localName==='tab')t+=' ';else if(c.localName==='br')t+='\n'}
    if(!t)continue;text+=t;let h=ES.esc(t).replace(/\n/g,'<br>');const rp=r.getElementsByTagNameNS(W,'rPr')[0];const on=tag=>{const e=rp&&rp.getElementsByTagNameNS(W,tag)[0];return e&&!/^(0|false|none)$/.test(e.getAttributeNS(W,'val')||e.getAttribute('w:val')||'')};
    if(on('i'))h='<i>'+h+'</i>';if(on('b'))h='<b>'+h+'</b>';if(on('u'))h='<u>'+h+'</u>';html+=h}
   const tt=text.trim();paras.push({text,html:html.trim(),heading:/^(Heading[12]|Title|heading [12])$/i.test(sv)&&tt.length<90,brk:/^(\*\s*){3}$|^#$|^⁂$|^~+$/.test(tt)})}
 }else if(ext==='doc'){throw new Error('Old .doc files can’t be read. Open it in Word or Pages and save as .docx first.')}
 else{let t=await file.text();if(ext==='html'||ext==='htm'){const d=new DOMParser().parseFromString(t,'text/html');t=[...d.body.querySelectorAll('p,h1,h2,h3,li,div')].filter(e=>!e.querySelector('p,div')).map(e=>(/^H[12]$/.test(e.tagName)?'# ':'')+e.textContent).join('\n\n')}
  const blocks=t.replace(/\r/g,'').split(/\n\s*\n|\n(?=\s{2,}|\t)/);const lines=blocks.length<3?t.split(/\n/):blocks;
  paras=lines.map(s=>{const h=/^#{1,2}\s/.test(s);const tx=s.replace(/^#{1,2}\s/,'').replace(/\s*\n\s*/g,' ').trim();return {text:tx,html:ES.esc(tx).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>'),heading:h,brk:/^(\*\s*){3}$|^#$|^⁂$/.test(tx)}})}
 return {title:name,chapters:toChapters(paras),modified:file.lastModified?new Date(file.lastModified):null}};

/* ---------- export: .docx, Georgia 12pt, 1.5 spacing, half-inch first-line indent, each chapter on a new page ---------- */
const xesc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function runs(html){const d=document.createElement('div');d.innerHTML=html;let out='';const walk=(n,f)=>{for(const c of n.childNodes){if(c.nodeType===3){if(c.textContent)out+=`<w:r>${f.b||f.i||f.u?`<w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}${f.u?'<w:u w:val="single"/>':''}</w:rPr>`:''}<w:t xml:space="preserve">${xesc(c.textContent)}</w:t></w:r>`}else if(c.nodeType===1){if(c.tagName==='BR'){out+='<w:r><w:br/></w:r>';continue}const t=c.tagName;walk(c,{b:f.b||t==='B'||t==='STRONG',i:f.i||t==='I'||t==='EM',u:f.u||t==='U'})}}};walk(d,{});return out}
ES.exportDocx=(title,chapters,opts={})=>{let body=`<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${runs(ES.esc(title))}</w:p>`;
 chapters.forEach((c,i)=>{const lab=opts.noNumbers?'':'Chapter '+(i+1);if(chapters.length>1||c.title){body+=`<w:p><w:pPr><w:pStyle w:val="Heading1"/>${i?'<w:pageBreakBefore/>':''}</w:pPr>${runs(ES.esc(lab))}</w:p>`;if(c.title)body+=`<w:p><w:pPr><w:pStyle w:val="Subtitle"/></w:pPr>${runs(ES.esc(c.title))}</w:p>`}
  const d=document.createElement('div');d.innerHTML=c.html||'';for(const p of d.children){if(p.classList.contains('brk')){body+='<w:p><w:pPr><w:jc w:val="center"/><w:ind w:firstLine="0"/></w:pPr><w:r><w:t>*  *  *</w:t></w:r></w:p>';continue}body+=`<w:p>${runs(p.innerHTML)}</w:p>`}});
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="360" w:lineRule="auto"/><w:ind w:firstLine="720"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:pPr><w:jc w:val="center"/><w:ind w:firstLine="0"/><w:spacing w:before="2400" w:after="480"/></w:pPr><w:rPr><w:sz w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:jc w:val="center"/><w:ind w:firstLine="0"/><w:spacing w:before="720" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:caps/><w:spacing w:val="40"/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:pPr><w:jc w:val="center"/><w:ind w:firstLine="0"/><w:spacing w:after="480"/></w:pPr><w:rPr><w:i/><w:sz w:val="32"/></w:rPr></w:style></w:styles>`;
 return ES.zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
  ['word/document.xml',doc],['word/styles.xml',styles]])};
ES.download=async(filename,blob)=>{const f=new File([blob],filename,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:filename});return}catch(e){if(e&&e.name==='AbortError')throw new Error('The download was cancelled.')}}
 const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};

/* ---------- projects ---------- */
ES.newProject=async({title,kind='story',emoji='🪶',colour='crimson',chapters=null,fromNote=null})=>{const pid=ES.id();const now=new Date().toISOString();
 const chs=(chapters&&chapters.length?chapters:[{title:'',html:''}]).map(c=>({id:ES.id(),title:c.title||'',html:ES.clean(c.html||'')}));
 let words=0;for(const c of chs){const w=ES.words(ES.textOf(c.html));words+=w;await ES.put('chapters',pid+'_'+c.id,{pid,html:c.html,words:w,updated:now,day:ES.today()})}
 const last=chs.length?ES.textOf(chs[chs.length-1].html):'';const m=last.match(/[^.!?”"]*[.!?][”"]?\s*$/);
 const p={title,kind,emoji,colour,status:'writing',created:now,updated:now,age:ES.ageAt(now),chapters:chs.map(c=>({id:c.id,title:c.title})),words,lastLine:(m?m[0]:last.slice(-140)).trim().slice(-200),lastCh:Math.max(0,chs.length-1),fromNote};
 await ES.put('projects',pid,p);return pid};
ES.go=(page,id)=>{location.href=page+(id?'#'+id:'')};
ES.hashId=()=>(location.hash||'').replace(/^#/,'')||null;
ES.when=iso=>{if(!iso)return'';const d=new Date(iso),n=new Date();const days=Math.round((new Date(ES.today(n))-new Date(ES.today(d)))/864e5);if(days<=0)return'Today';if(days===1)return'Yesterday';if(days<7)return d.toLocaleDateString(undefined,{weekday:'short'});return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})};
})();
