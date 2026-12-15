const prefix='kago:'+self.registration.scope+':', version=prefix+'2'
self.addEventListener('install', e=>e.waitUntil(caches.open(version).then(c=>c.addAll(
 ['./','./index.html','./style.css','./app.js','./data.js','./search.js','./art.js','./manifest.webmanifest','./192.png','./512.png']
))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()) if(k.startsWith(prefix)&&k!==version) await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
