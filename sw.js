// RideLoop service worker: keeps the app and the map tiles you have viewed, so ride mode works without signal.
const SHELL='rideloop-shell-v2',TILES='rideloop-tiles-v1',MAX_TILES=3000;
const SHELL_FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-180.png',
 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js','https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>Promise.all(SHELL_FILES.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('rideloop-shell')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
let trimming=false;
async function trim(c){if(trimming)return;trimming=true;try{const k=await c.keys();if(k.length>MAX_TILES)for(const x of k.slice(0,k.length-MAX_TILES))await c.delete(x)}finally{trimming=false}}
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
 if(u.hostname==='tile.openstreetmap.org'){ // show the saved tile at once, refresh it in the background
  e.respondWith(caches.open(TILES).then(async c=>{
   const hit=await c.match(req);
   const net=fetch(req).then(r=>{if(r.ok){c.put(req,r.clone());trim(c)}return r}).catch(()=>hit||Response.error());
   return hit||net;
  }));return;
 }
 if(u.origin===self.location.origin||u.hostname==='unpkg.com'){ // app files: network first so updates arrive, saved copy when offline
  e.respondWith(fetch(req).then(r=>{if(r.ok){const cl=r.clone();caches.open(SHELL).then(c=>c.put(req,cl))}return r}).catch(()=>caches.match(req).then(h=>h||caches.match('./index.html'))));
 }
});
