const prefix='marriage-nepal-app-',cacheName=prefix+'10.23-2';
const base=self.registration.scope;
const url=name=>new URL(name,base).href;
const files=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','Marriage-Nepal-10.23-Offline.html'].map(url);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 await c.addAll(files);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 const page=req.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html');
 if(!page&&!files.includes(req.url))return;
 e.respondWith((async()=>{
 const cache=await caches.open(cacheName),key=page?files[0]:req.url;
 try{const res=await fetch(req);if(res.ok&&!res.redirected){try{await cache.put(key,res.clone())}catch{}return res}
 return (await cache.match(key))||res}catch{return (await cache.match(key))||Response.error()}
 })());
});
