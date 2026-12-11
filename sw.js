const VERSION='2026.12.11-1';
const C='maeilhanjang-'+VERSION;
const FILES=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','install.html','inapp.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;const u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin)return; // 검색 API, 표지 이미지는 네트워크로
  // 항상 서버에 새 버전이 있는지 확인(no-cache)하고, 오프라인일 때만 저장본 사용
  e.respondWith(fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp))}return r})
    .catch(()=>caches.match(req).then(m=>m||caches.match('index.html'))));
});
