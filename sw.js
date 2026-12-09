// StepXP (Terminales) - © Muriel Barreau, CEDREPS, 2026 - CC BY-NC 4.0
// MISE À JOUR AUTOMATIQUE : à chaque ouverture, l'appli s'affiche tout de suite depuis le cache (rapide, même hors ligne),
// puis le service worker revérifie index.html sur GitHub. S'il a changé, il met le cache à jour et prévient la page,
// qui se recharge toute seule dès que le chrono est arrêté. Plus besoin de changer V pour publier une mise à jour.
// V ne sert qu'à vider d'anciens fichiers en cache (ex. changement de nom d'icône) : "stepxpt-v2", etc.
const V="stepxpt-v1",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
// On ne supprime que les caches de StepXP Terminales : le stockage de cache est partagé avec les autres applis du même compte GitHub.
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("stepxpt-")&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
async function notify(){const l=await self.clients.matchAll();l.forEach(c=>c.postMessage({t:"stepxpt-upd"}))}
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==location.origin||!u.pathname.startsWith(new URL("./",location).pathname))return;
 e.respondWith((async()=>{
  const c=await caches.open(V),hit=await c.match(r,{ignoreSearch:true});
  const page=r.mode==="navigate"||/(^|\/)(index\.html)?$/.test(u.pathname);
  const net=fetch(r,{cache:"no-cache"}).then(async x=>{
   if(x&&x.ok){
    if(hit&&page){const[a,b]=await Promise.all([x.clone().text(),hit.clone().text()]);if(a!==b){await c.put(r,x.clone());await notify()}}
    else await c.put(r,x.clone())}
   return x}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  return(await net)||new Response("Hors ligne : j'ouvre l'appli une première fois avec du réseau.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})})())});
