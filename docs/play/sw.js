const version='reverie-web-1.1.0-r1';
const shell=['./','./app.webmanifest','./player.js','./library.js','./export.js','./timing.js','./media.js','./effects.js','./studio.css','./player.css','../grain.svg','../mark.png',...Array.from({length:7},(_,i)=>'../orbit'+i+'.png')];
const urls=new Set(shell.map(path=>new URL(path,self.location).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('reverie-web-')&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!urls.has(event.request.url))return;
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(event.request))||fetch(event.request)));
});
