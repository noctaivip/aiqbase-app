// AIQ School Intelligence 14: only public, explicitly listed resources are cached.
const CACHE='aiq-school328-v22.3-menu2-'+self.registration.scope;
const paths=['./','./index.html','./app/index.html','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/school-concept.svg','./assets/school-data.json','./assets/i18n.json','./assets/evidence.js','./assets/evidence.json','./assets/school-intelligence.js','./assets/publication.js','./assets/school-concierge-core.js','./assets/concierge-ui.js','./assets/platform-v20.css','./assets/platform-v20.css?v=22.3.2'];
const urls=new Set(paths.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...urls])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('aiq-school328-')&&k.endsWith(self.registration.scope)&&k!==CACHE || k==='school328-v10'&&self.registration.scope===self.location.origin+'/').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!urls.has(r.url))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const fresh=await fetch(r);if(fresh.ok){await c.put(r,fresh.clone());return fresh;}if(fresh.status>=500){const old=await c.match(r);if(old)return old;}return fresh;}catch(err){const old=await c.match(r);if(old)return old;throw err;}})());});
