/* Offline support: the app's own files and its fonts are kept on the device.
   When online, pages always load the newest version (so updates show up straight away);
   when offline, or if the network is very slow, the saved copy is used. */
const V='ts-v43';
const SHELL=['./','index.html','project.html','notebook.html','journal.html','settings.html','wing.html','trophy.html','guild.js','badges.js','studio.js','drive.js','config.js','manifest.webmanifest','theme.css','crest.png','quill.png','shelf-flip.jpg','stone.jpg','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ts-')&&k!==V&&k!=='ts-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){e.respondWith(caches.open('ts-fonts').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);c.put(e.request,r.clone());return r}));return}
 if(u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>{const key=new Request(u.origin+u.pathname);
  const net=fetch(key,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(key,r.clone());return r});
  const slow=new Promise(res=>setTimeout(res,4000));
  try{const r=await Promise.race([net,slow.then(()=>null)]);if(r)return r}catch(err){}
  const hit=await c.match(key,{ignoreSearch:true});if(hit)return hit;
  try{return await net}catch(err){return new Response('Offline',{status:503})}}))});
