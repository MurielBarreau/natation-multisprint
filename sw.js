/* Service worker - CA1 Natation Multisprint
   Objectif : l'application est toujours à jour sans action de l'élève, et reste utilisable hors ligne.
   - Ouverture : on interroge le serveur (requête conditionnelle : quelques octets si rien n'a changé).
     Si le serveur répond en moins de 1,2 s, la page servie est directement la dernière version.
     Sinon (réseau lent ou absent), on sert la copie en cache, instantanément.
   - Si une nouvelle version arrive après coup, elle est mise en cache et l'application en est informée
     (rechargement automatique juste après l'ouverture, ou bandeau « Nouvelle version prête »).
   Rien à modifier à chaque mise à jour : il suffit de remplacer index.html sur l'hébergement.
   (Changer CACHE ci-dessous uniquement pour vider d'office tout le cache des appareils.) */
const CACHE='multisprint-cache-v4';
const WAIT=1200;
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
  /* ETag absent ou différent : on compare le contenu réel (évite les fausses alertes) */
  const [x,y]=await Promise.all([a.clone().text(),b.clone().text()]);
  return x===y;
}
/* Interroge le serveur ; met en cache si le contenu a changé. */
async function revalidate(req,key){
  try{
    const cache=await caches.open(CACHE);
    const fresh=await fetch(req,{cache:'no-cache'});
    if(!fresh)return null;
    if(!fresh.ok)return{fresh:fresh,ok:false};
    const old=await cache.match(key);
    const changed=!(await same(old,fresh));
    if(changed)await cache.put(key,fresh.clone());
    return{fresh:fresh,ok:true,changed:changed,hadOld:!!old};
  }catch(_){return null;}
}
const offline=()=>new Response('Hors ligne : ouvre l\'application une fois avec du réseau.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const nav=req.mode==='navigate'||url.href===SCOPE||url.href===INDEX;
  const key=nav?INDEX:req.url;
  const upd=revalidate(nav?INDEX:req,key);   /* démarre tout de suite, en parallèle */
  let servedOld=false;
  e.waitUntil(upd.then(r=>{if(nav&&servedOld&&r&&r.ok&&r.changed&&r.hadOld)return notify();}));
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(nav){
      const first=await Promise.race([upd,new Promise(r=>setTimeout(()=>r('timeout'),WAIT))]);
      if(first&&first!=='timeout'&&first.ok)return first.fresh;          /* serveur rapide : dernière version */
      const hit=(await cache.match(key))||(await cache.match(SCOPE));
      if(hit){servedOld=true;return hit;}                                /* sinon : copie en cache */
      const r=await upd;
      return r&&r.fresh?r.fresh:offline();
    }
    const hit=await cache.match(key);
    if(hit)return hit;
    const r=await upd;
    return r&&r.fresh?r.fresh:offline();
  })());
});

/* Vérification demandée par la page (retour dans l'application après une longue pause) */
self.addEventListener('message',e=>{
  if(e.data==='check')e.waitUntil(revalidate(INDEX,INDEX).then(r=>{if(r&&r.ok&&r.changed&&r.hadOld)return notify();}));
});
