/* Service worker - CA1 Natation Multisprint
   Stratégie « cache d'abord, mise à jour en arrière-plan » :
   - l'application démarre instantanément depuis le cache, y compris hors ligne ;
   - à chaque ouverture, index.html est revalidé auprès du serveur (requête conditionnelle :
     quelques octets seulement si rien n'a changé) ;
   - si une nouvelle version existe, elle est mise en cache et l'application propose de recharger.
   Rien à modifier à chaque mise à jour : il suffit de remplacer index.html sur l'hébergement.
   (Changer CACHE ci-dessous uniquement pour vider d'office tout le cache des appareils.) */
const CACHE='multisprint-cache-v2';
const SCOPE=self.registration.scope;
const INDEX=new URL('index.html',SCOPE).href;
const PRE=[SCOPE,INDEX,new URL('manifest.webmanifest',SCOPE).href];

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(PRE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});

async function notify(){
  const cs=await self.clients.matchAll({type:'window'});
  cs.forEach(c=>c.postMessage({type:'UPDATE_READY'}));
}
function same(a,b){
  if(!a||!b)return false;
  const ea=a.headers.get('etag'),eb=b.headers.get('etag');if(ea&&eb)return ea===eb;
  const la=a.headers.get('last-modified'),lb=b.headers.get('last-modified');if(la&&lb)return la===lb;
  return a.headers.get('content-length')===b.headers.get('content-length');
}
async function revalidate(req,key,warn){
  try{
    const cache=await caches.open(CACHE);
    const fresh=await fetch(req,{cache:'no-cache'});
    if(!fresh||!fresh.ok)return null;
    const old=await cache.match(key);
    if(!same(old,fresh)){await cache.put(key,fresh.clone());if(old&&warn)await notify();}
    return fresh;
  }catch(_){return null;}
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const nav=req.mode==='navigate'||url.href===SCOPE||url.href===INDEX;
  const key=nav?INDEX:req.url;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=(await cache.match(key))||(nav?await cache.match(SCOPE):null);
    const upd=revalidate(nav?INDEX:req,key,nav);
    e.waitUntil(upd);
    if(hit)return hit;
    const net=await upd;
    return net||new Response('Hors ligne : ouvre l\'application une fois avec du réseau.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  })());
});

/* Vérification demandée par la page (retour dans l'application après une longue pause) */
self.addEventListener('message',e=>{
  if(e.data==='check')e.waitUntil(revalidate(INDEX,INDEX,true));
});
