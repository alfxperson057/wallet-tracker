const CACHE = 'wallet-v2';
const FILES=['./','index.html','style.css','manifest.json','js/config.js','js/bahasa.js','js/home.js',
  'js/laporan.js','js/anggaran.js','js/pengaturan.js','js/script.js'];

self.addEventListener('install',e=>
  e.waitUntil(caches.open(CACHE).then(async c=>{
    await c.addAll(FILES);
   await c.add('image/logo%20wallet%20tracker.jpeg').catch(() => {});
  })));

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(location.origin))return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const salinan=r.clone();caches.open(CACHE).then(c=>c.put(e.request,salinan))}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
