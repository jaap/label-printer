// Eerst het netwerk, zodat een nieuwe versie meteen zichtbaar is; zonder internet de bewaarde kopie.
const CACHE='labels-v1';
const FILES=['/','/style.css','/app.js','/vendor/jspdf.umd.min.js','/manifest.webmanifest','/icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const k=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,k)))}
    return r;
  }).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||Response.error()));
});
