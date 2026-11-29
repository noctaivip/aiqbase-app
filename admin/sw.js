'use strict';
// Only static app shell; no API data, tokens or documents are cached.
const cache='aiq-invest-admin-shell-v24-payment-workflow',files=['index.html','admin.css?v=24','admin.js?v=24','manifest.webmanifest','icon-192.png','icon-512.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('aiq-invest-admin-shell-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&files.includes(e.request.url))e.respondWith(fetch(e.request).catch(()=>caches.open(cache).then(c=>c.match(e.request))))});
