/* Google Drive backup for Landon's Studio.
   Sign in once (Settings). While the app is open and Google's one-hour pass is valid, every change is
   backed up a minute or so later; when the pass has run out, the next tap on the crest or "Back up now" renews it.
   Only files this app creates are visible to it (drive.file scope). */
(function(){
const D=window.ES.drive={};
const CLIENT_ID=(window.ES_CONFIG&&ES_CONFIG.googleClientId)||'';
const SCOPE='https://www.googleapis.com/auth/drive.file',READ='https://www.googleapis.com/auth/drive.readonly';
const P=ES.prefs;let token=null,exp=0,tc=null,busy=false,timer=null;
try{const t=JSON.parse(localStorage.getItem('ls2:drivetok')||'null');if(t&&t.exp>Date.now()){token=t.token;exp=t.exp}}catch(e){}
const keepTok=()=>{try{localStorage.setItem('ls2:drivetok',JSON.stringify(token?{token,exp}:null))}catch(e){}};
D.configured=()=>!!CLIENT_ID;
D.connected=()=>!!P.get('drive:on');
D.status=()=>({on:D.connected(),last:P.get('drive:last'),err:P.get('drive:err'),valid:token&&Date.now()<exp-60000});
function loadGIS(){return new Promise((res,rej)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return res();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();s.onerror=()=>rej(new Error('Couldn’t reach Google. Are you online?'));document.head.appendChild(s)})}
/* In a Home Screen app the iPad can lose the sign-in window's answer, so never wait on it forever: give up 20 seconds
   after coming back to the app, or after 3 minutes. If Google answers later anyway, the sign-in still counts. */
function ask(prompt,wing){return new Promise(async(ok,no)=>{let done=false,late=false,t1=null,t2=null;const back=()=>{if(!document.hidden){clearTimeout(t2);t2=setTimeout(stop,20000)}};
 const end=()=>{done=true;clearTimeout(t1);clearTimeout(t2);document.removeEventListener('visibilitychange',back)};
 const stop=()=>{if(done)return;end();late=true;no(new Error('Google didn’t answer. Your writing is safe on this iPad.'))};
 const res=()=>{if(late){late=false;D.sync();return}if(!done){end();ok()}},rej=e=>{if(!done){end();no(e)}};
 t1=setTimeout(stop,180000);document.addEventListener('visibilitychange',back);
 try{await loadGIS()}catch(e){return rej(e)}
 const want=wing||P.get('drive:wing');
 tc=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:want?SCOPE+' '+READ:SCOPE,include_granted_scopes:true,...((P.get('drive:me')||{}).email?{login_hint:P.get('drive:me').email}:{}),callback:r=>{if(r.error)return rej(new Error(r.error_description||r.error));if(want&&r.scope&&!r.scope.includes('drive.readonly'))return rej(new Error('The Guild needs permission to see files your friends share with you. Please tap again and tick that box.'));if(want)P.set('drive:wing',true);token=r.access_token;exp=Date.now()+(r.expires_in||3600)*1000;keepTok();P.set('drive:on',true);P.set('drive:err',null);res()},error_callback:e=>rej(new Error(e&&e.type==='popup_closed'?'Sign-in was closed before it finished.':(e&&e.type==='popup_failed_to_open'?'The Google sign-in window was blocked. Tap the button again.':'Google sign-in didn’t finish.')))});
 tc.requestAccessToken({prompt})})}
/* must be called from a tap */
D.connect=async()=>{if(!CLIENT_ID)throw new Error('Google Drive isn’t set up yet.');await ask('consent');await D.backup(true)};
D.disconnect=()=>{try{token&&google.accounts.oauth2.revoke(token)}catch(e){}token=null;exp=0;keepTok();['drive:on','drive:wing','drive:folder','drive:files','drive:last','drive:err'].forEach(k=>P.set(k,null));D.onstatus&&D.onstatus()};
/* the sign-in window must open straight from a tap, so pages load Google's script ahead of time */
D.valid=()=>!!(token&&Date.now()<exp-60000);
D.preload=()=>{if(CLIENT_ID)loadGIS().catch(()=>{})};
D.signIn=()=>ask(D.connected()?'':'consent');
/* ---------- Writers' Wing: game files shared between players (see WING-PROTOCOL.md) ---------- */
D.wingOn=()=>!!P.get('drive:wing');
D.wingSignIn=()=>ask(D.wingOn()?'':'consent',true);
D.me=async()=>{let m=P.get('drive:me');if(m&&m.email)return m;const r=await api('/drive/v3/about?fields=user(emailAddress,displayName)');m={email:(r.user.emailAddress||'').toLowerCase(),name:r.user.displayName||''};P.set('drive:me',m);return m};
D.wing={
 list:async()=>{const out=[];let pt='';do{const r=await api('/drive/v3/files?pageSize=200&fields=nextPageToken,files(id,modifiedTime,owners(emailAddress))&q='+encodeURIComponent("properties has { key='writersWing' and value='1' } and trashed = false")+(pt?'&pageToken='+pt:''));out.push(...(r.files||[]));pt=r.nextPageToken||''}while(pt);return out.map(f=>({id:f.id,mod:f.modifiedTime,owner:((f.owners&&f.owners[0]&&f.owners[0].emailAddress)||'').toLowerCase()}))},
 read:async id=>{const r=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media',{headers:{Authorization:'Bearer '+token}});if(r.status===401){token=null;exp=0;keepTok();throw new Error('expired')}if(!r.ok)throw new Error('Drive said '+r.status);return r.json()},
 create:async(doc,others)=>{const dir=await folder();const b='ww'+Math.random().toString(36).slice(2);
  const meta={name:'Writers Wing · '+doc.game.id+' · '+doc.player.email+'.json',parents:[dir],mimeType:'application/json',properties:{writersWing:'1',wwGame:doc.game.id,wwPlayer:doc.player.email}};
  const body=new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,JSON.stringify(meta),`\r\n--${b}\r\nContent-Type: application/json\r\n\r\n`,JSON.stringify(doc),`\r\n--${b}--`]);
  const f=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});
  await D.wing.shareTo(f.id,others);return f.id},
 shareTo:async(id,others)=>{const have=new Set(((await api('/drive/v3/files/'+id+'/permissions?fields=permissions(emailAddress)')).permissions||[]).map(p=>(p.emailAddress||'').toLowerCase()));
  for(const e of others||[]){const em=(e||'').toLowerCase();if(!em||have.has(em))continue;await api('/drive/v3/files/'+id+'/permissions?sendNotificationEmail=false',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'user',role:'reader',emailAddress:em})})}},
 save:async(id,doc)=>api('https://www.googleapis.com/upload/drive/v3/files/'+id+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc)})
};
D.renew=async()=>{if(!D.connected()||!CLIENT_ID)return false;if(token&&Date.now()<exp-60000)return true;await ask('');return true};
async function api(path,opt={},retry=true){const r=await fetch(path.startsWith('http')?path:'https://www.googleapis.com'+path,{...opt,headers:{Authorization:'Bearer '+token,...(opt.headers||{})}});
 if(r.status===401){token=null;exp=0;keepTok();throw new Error('expired')}if(!r.ok){const t=await r.text();throw new Error('Drive said '+r.status+': '+t.slice(0,140))}return r.status===204?null:r.json()}
const q=x=>"'"+String(x).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'";
async function find(name,parent,folderOnly){const qs=['name = '+q(name),'trashed = false'];if(parent)qs.push(q(parent)+' in parents');if(folderOnly)qs.push("mimeType = 'application/vnd.google-apps.folder'");
 const r=await api('/drive/v3/files?fields=files(id,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5&q='+encodeURIComponent(qs.join(' and ')));return r.files&&r.files[0]?r.files[0].id:null}
async function folder(){let id=P.get('drive:folder');if(id){try{const f=await api('/drive/v3/files/'+id+'?fields=id,trashed');if(f&&!f.trashed)return id}catch(e){if(e.message==='expired')throw e}}
 id=await find('Landon’s Studio',null,true);if(id){P.set('drive:folder',id);P.set('drive:files',{});return id}
 const f=await api('/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Landon’s Studio',mimeType:'application/vnd.google-apps.folder'})});P.set('drive:folder',f.id);P.set('drive:files',{});return f.id}
async function upload(key,name,blob,parent){const files=P.get('drive:files')||{};let id=files[key];if(!id){id=await find(name,parent);if(id){files[key]=id;P.set('drive:files',files)}}const b='es'+Math.random().toString(36).slice(2);
 const meta=id?{name}:{name,parents:[parent]};const body=new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,JSON.stringify(meta),`\r\n--${b}\r\nContent-Type: ${blob.type||'application/octet-stream'}\r\n\r\n`,blob,`\r\n--${b}--`]);
 const url='https://www.googleapis.com/upload/drive/v3/files'+(id?'/'+id:'')+'?uploadType=multipart&fields=id';
 try{const f=await api(url,{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});files[key]=f.id;P.set('drive:files',files)}
 catch(e){if(id&&/ 404/.test(e.message)){delete files[key];P.set('drive:files',files);return upload(key,name,blob,parent)}throw e}}
const safe=t=>(t||'Untitled').replace(/[\\/:*?"<>|]+/g,'').trim().slice(0,90)||'Untitled';
function notesDoc(kind){const N=ES.cached('notes').filter(n=>n.kind===kind);
 if(kind==='journal'){N.sort((a,b)=>(a.date||'').localeCompare(b.date||''));return N.map(n=>({title:new Date(n.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(n.title?' · '+n.title:''),html:n.html||''}))}
 const P2={};ES.cached('projects').forEach(p=>P2[p.id]=p);N.sort((a,b)=>(a.created||'').localeCompare(b.created||''));return N.map(n=>({title:(n.title||'Untitled')+(n.tag&&P2[n.tag]?' (for '+P2[n.tag].title+')':''),html:n.html||''}))}
/* full=true backs up every project, not only changed ones */
/* bring in what other devices have backed up (newest copy of each item wins) */
async function pull(dir){const files=P.get('drive:files')||{};let id=files.all||await find('Landon’s Studio backup.json',dir);if(!id)return 0;
 let j;try{const r=await fetch('https://www.googleapis.com/drive/v3/files/'+id+'?alt=media',{headers:{Authorization:'Bearer '+token}});if(r.status===401){token=null;exp=0;keepTok();throw new Error('expired')}if(r.status===404){delete files.all;P.set('drive:files',files);return 0}if(!r.ok)throw new Error('Drive said '+r.status);j=await r.json()}
 catch(e){if(e.message==='expired')throw e;return 0}
 files.all=id;P.set('drive:files',files);const n=await ES.mergeRemote(j);if(n>0){P.set('drive:pulled',new Date().toISOString());ES.onsynced&&ES.onsynced(n)}return n}
D.backup=async(full,pullFirst)=>{if(busy||!D.connected()||!token||Date.now()>exp-60000)return false;busy=true;D.onstatus&&D.onstatus('busy');let pulled=false;
 try{const dir=await folder();if(pullFirst){await pull(dir);pulled=true}
  if(!full&&!ES.dirty().any){P.set('drive:last',new Date().toISOString());P.set('drive:err',null);return true}const dirty=ES.dirty();const done=[];
  const projects=ES.cached('projects');const chapters=ES.cached('chapters');
  for(const p of projects){const k='p:'+p.id;if(!full&&!dirty[k])continue;const C=(p.chapters||[]).map(c=>{const r=chapters.find(x=>x.id===p.id+'_'+c.id);return {title:c.title,html:r?r.html:''}});
   await upload('p:'+p.id,safe(p.title)+'.docx',ES.exportDocx(p.title,C,{noNumbers:p.kind==='short'&&C.length===1}),dir);done.push(k)}
  for(const k of ['notebook','journal']){if(!full&&!dirty[k])continue;const items=notesDoc(k==='journal'?'journal':'idea');await upload(k,(k==='journal'?'Journal':'Notebook')+'.docx',ES.exportDocx(k==='journal'?'Journal':'Notebook',items,{noNumbers:true}),dir);done.push(k)}
  if(!pulled)await pull(dir);
  await upload('all','Landon’s Studio backup.json',new Blob([JSON.stringify(ES.dumpAll())],{type:'application/json'}),dir);
  ES.clearDirty([...done,'any']);P.set('drive:last',new Date().toISOString());P.set('drive:err',null);return true}
 catch(e){if(e.message!=='expired')P.set('drive:err',e.message);return false}
 finally{busy=false;D.onstatus&&D.onstatus()}};
/* back up a little while after each change, when online and the pass is valid */
D.soon=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(navigator.onLine!==false)D.backup()},45000)};
ES.onchange=()=>{if(D.connected())D.soon()};
window.addEventListener('online',()=>{if(D.connected()&&ES.dirty().any)D.backup()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&D.connected()&&ES.dirty().any)D.backup()});
/* a tap that renews the pass when it has run out and there is something to back up */
D.tapBackup=async()=>{if(!D.connected()||!ES.dirty().any)return;try{await D.renew();await D.backup()}catch(e){}};

/* share a piece with family: keeps one Google Doc per project (same link every time), refreshed with the newest
   version, and shared with the people listed in Settings. Google emails them the first time. Must start from a tap. */
D.share=async(pid,title,blob,people,note)=>{if(!CLIENT_ID)throw new Error('Google Drive isn’t set up yet.');
 if(!D.valid())throw new Error('needs-sign-in');
 const dir=await folder();const files=P.get('drive:files')||{};const key='share:'+pid;let id=files[key];
 const name=safe(title);const b='es'+Math.random().toString(36).slice(2);
 const mk=meta=>new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,JSON.stringify(meta),`\r\n--${b}\r\nContent-Type: ${blob.type}\r\n\r\n`,blob,`\r\n--${b}--`]);
 const H={'Content-Type':'multipart/related; boundary='+b};let f=null;
 if(id){try{f=await api('https://www.googleapis.com/upload/drive/v3/files/'+id+'?uploadType=multipart&fields=id,webViewLink',{method:'PATCH',headers:H,body:mk({name})})}catch(e){if(e.message==='expired')throw e;if(!/ 404/.test(e.message))throw e;f=null}}
 if(!f){f=await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',{method:'POST',headers:H,body:mk({name,parents:[dir],mimeType:'application/vnd.google-apps.document'})});files[key]=f.id;P.set('drive:files',files)}
 id=f.id;const have=new Set(((await api('/drive/v3/files/'+id+'/permissions?fields=permissions(emailAddress,type)')).permissions||[]).map(p=>(p.emailAddress||'').toLowerCase()));
 const added=[];for(const em of people||[]){const e=em.trim().toLowerCase();if(!e||have.has(e))continue;
  await api('/drive/v3/files/'+id+'/permissions?sendNotificationEmail=true'+(note?'&emailMessage='+encodeURIComponent(note):''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'user',role:'reader',emailAddress:e})});added.push(e)}
 const sh=P.get('drive:shared')||{};sh[pid]=new Date().toISOString();P.set('drive:shared',sh);
 return {link:f.webViewLink||('https://docs.google.com/document/d/'+id+'/edit'),added}};
/* sync = pull other devices' changes, then back up this one's */
D.sync=()=>D.backup(false,true);
D.tapSync=async()=>{if(!D.connected())return;try{await D.renew();await D.sync()}catch(e){P.set('drive:err',e.message);D.onstatus&&D.onstatus()}};
/* catch up shortly after any page opens */
ES.ready.then(()=>{D.preload();if(!D.connected())return;if(D.syncOnOpen)setTimeout(()=>D.sync(),600);else if(ES.dirty().any)setTimeout(()=>D.backup(),4000)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D.syncOnOpen&&D.connected())D.sync()});
})();
