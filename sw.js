// Keep the tiny cover collection and no more than the pages the reader visits
// (including the neighbours the reader loads for a swipe).
// Paths are taken from where this file lives, so the calendar works at a domain root or in a folder.
const cacheId='summer-calendar-2027-v4';
const base=new URL('./',self.location.href).pathname;
const shell=['','paper.css?v=4','calendar.js','read.js?v=4','grain.svg','sun.svg',
 'manifest.webmanifest','icons/sun-180.png','icons/sun-192.png','icons/sun-512.png',
 'icons/sun-mask.png','covers/odyssey.jpg?v=4','covers/pool.jpg?v=4','covers/night.jpg?v=4','covers/chair.jpg?v=4'].map(p=>base+p);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheId);
 await c.addAll(shell);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith('summer-calendar-2027-')&&id!==cacheId)await caches.delete(id);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(base))return;
 const rel=url.pathname.slice(base.length);
 const entry=req.mode==='navigate'&&(rel===''||rel==='index.html');
 const daily=/^prints\/\d\d-\d\d\.png$/.test(rel);
 const key=entry?base:url.pathname+url.search;
 if(!entry&&!daily&&!shell.includes(key))return;
 event.respondWith((async()=>{
  const c=await caches.open(cacheId);
  const hit=await c.match(key);
  if(hit&&!entry)return hit;
  try{
   const response=await fetch(req);
   if(response.ok&&!response.redirected&&daily&&response.headers.get('Content-Type')?.startsWith('image/')){
    try{await c.put(key,response.clone())}catch{}
   }
   if(response.status>=500&&hit)return hit;
   return response
  }catch(error){if(hit)return hit;throw error}
 })())
});
