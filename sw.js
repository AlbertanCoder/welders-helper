// Welder's Helper offline helper (2cdebdd837): network first, cached copy when there's no signal.
const C='wh-2cdebdd837';
// pages: the network (skipping the browser's own cache) with a 4 s limit, then the saved copy; files from this site: the network (always checked
// with the server, so a new deploy shows up at once), then the saved copy; anything else (the 3D engine from its CDN): left to the browser
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
const keep=(req,r)=>{if(r.ok){const c=r.clone();return caches.open(C).then(x=>x.put(req,c)).then(()=>r,()=>r)}return r};
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
 if(q.mode==='navigate'){const net=fetch(q.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>keep(q,r));
  e.respondWith(Promise.race([net,new Promise(ok=>setTimeout(ok,4000))]).then(r=>r||caches.match(q,{ignoreSearch:true}).then(c=>c||net)).catch(()=>caches.match(q,{ignoreSearch:true})));return}
 e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>keep(q,r)).catch(()=>caches.match(q)))});
