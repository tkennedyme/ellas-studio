/* Offline support: the app's own files and its fonts are kept on the device.
   Pages open from the device first, and any update is fetched in the background for next time. */
const V='es-v1';
const SHELL=['./','index.html','project.html','notebook.html','journal.html','settings.html','studio.js','drive.js','config.js','manifest.webmanifest','crest.png','quill.png','shelf-flip.jpg','stone.jpg','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='es-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){e.respondWith(caches.open('es-fonts').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);c.put(e.request,r.clone());return r}));return}
 if(u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>{const key=u.pathname.endsWith('/')?new Request(u.origin+u.pathname):new Request(u.origin+u.pathname);const hit=await c.match(key,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(()=>null);
  return hit||net.then(r=>r||new Response('Offline',{status:503}))}))});
