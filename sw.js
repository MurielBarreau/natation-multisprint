/* Service worker - CA1 Natation Multisprint
   Stratégie « cache d'abord, mise à jour en arrière-plan » :
   - l'application démarre instantanément depuis le cache, y compris hors ligne ;
   - à chaque ouverture, index.html est revalidé auprès du serveur (requête conditionnelle :
     quelques octets seulement si rien n'a changé) ;
   - si une nouvelle version existe, elle est mise en cache et l'application propose de recharger.
   Rien à modifier à chaque mise à jour : il suffit de remplacer index.html sur l'hébergement.
   (Changer CACHE ci-dessous uniquement pour vider d'office tout le cache des appareils.) */
const CACHE='multisprint-cache-v3';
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
const norm=h=>(h||'').replace(/^W\//,'');
async function same(a,b){
  if(!a||!b)return false;
  const ea=norm(a.headers.get('etag')),eb=norm(b.headers.get('etag'));
  if(ea&&eb&&ea===eb)return true;
  /* ETag absent ou différent : on compare le contenu réel (évite les fausses alertes de mise à jour) */
  const [x,y]=await Promise.all([a.clone().text(),b.clone().text()]);
  return x===y;
}
async function revalidate(req,key,warn){
  try{
    const cache=await caches.open(CACHE);
    const fresh=await fetch(req,{cache:'no-cache'});
    if(!fresh)return null;
    if(!fresh.ok)return fresh;   /* 404 etc. : on transmet tel quel, sans mettre en cache */
    const old=await cache.match(key);
    if(!(await same(old,fresh))){await cache.put(key,fresh.clone());if(old&&warn)await notify();}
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
  const upd=revalidate(nav?INDEX:req,key,nav);   /* démarre tout de suite, en parallèle */
  e.waitUntil(upd);
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=(await cache.match(key))||(nav?await cache.match(SCOPE):null);
    if(hit)return hit;
    const net=await upd;
    return net||new Response('Hors ligne : ouvre l\'application une fois avec du réseau.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  })());
});

/* Vérification demandée par la page (retour dans l'application après une longue pause) */
self.addEventListener('message',e=>{
  if(e.data==='check')e.waitUntil(revalidate(INDEX,INDEX,true));
});
