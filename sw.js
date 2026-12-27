const C='bakecost-v4';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./icon.svg','./manifest.json','./fonts/poppins-400-latin.woff2','./fonts/poppins-400-latin-ext.woff2','./fonts/poppins-500-latin.woff2','./fonts/poppins-500-latin-ext.woff2','./fonts/poppins-600-latin.woff2','./fonts/poppins-600-latin-ext.woff2'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
