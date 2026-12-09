const CACHE='orbitar-v1.5.3.1';
const ASSETS=['./','./index.html','./manual.html','./styles.css','./app.js','./calculator.js','./datacalc.js','./date-input.js','./manifest.json','./assets/icons/icon-192.png','./assets/icons/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:"reload"}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^orbitar-v[0-9]+\.[0-9]+\.[0-9]+(?:\.[0-9]+)?(?:-rc\.[0-9]+)?$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{const cache=await caches.open(CACHE);if(e.request.mode==='navigate'){return await cache.match(e.request,{ignoreSearch:true})||(url.pathname===new URL(self.registration.scope).pathname?await cache.match('./index.html'):null)||fetch(e.request)}return await cache.match(e.request)||fetch(e.request)})())});

self.addEventListener('message',e=>{if(e.data?.type==='ORBITAR_ACTIVATE')e.waitUntil(self.skipWaiting());if(e.data?.type==='ORBITAR_VERSION'&&e.ports?.[0])e.ports[0].postMessage({version:CACHE.slice('orbitar-v'.length)})});
