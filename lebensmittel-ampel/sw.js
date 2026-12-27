// Speichert die App in IndexedDB statt im Cache, weil das Schachbrett unter derselben Adresse beim Update fremde Caches löscht.
const VERSION='v17',NAME='lebensmittel-ampel-'+VERSION,DATEIEN=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const url=u=>new URL(u,self.registration.scope).href;
const db=()=>new Promise((ok,nein)=>{const r=indexedDB.open('lebensmittel-ampel-app',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>nein(r.error)});
const tu=async(art,f)=>{const d=await db();try{return await new Promise((ok,nein)=>{const t=d.transaction('d',art),q=f(t.objectStore('d'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>nein(t.error||new Error('Speicher'))})}finally{d.close()}};
async function hole(u){
  let f;for(const zusatz of['?'+VERSION,'']){try{const r=await fetch(url(u)+zusatz,{cache:zusatz?'default':'reload'});if(r.ok)return{typ:r.headers.get('content-type')||'',daten:await r.arrayBuffer()};f=new Error(u+' '+r.status)}catch(e){f=new Error(u+' '+e.message)}}throw f;
}
async function speichern(){
  const l=[];for(const u of DATEIEN)l.push([url(u),await hole(u)]);
  // Nur speichern, wenn wirklich die neue Fassung gekommen ist
  if(!new TextDecoder().decode(l[0][1].daten.slice(0,3000)).includes('content="'+VERSION+'"'))throw new Error('Der Server liefert noch die alte Version');
  try{await tu('readwrite',s=>{for(const[k,v]of l)s.put(v,VERSION+' '+k)})}
  catch(e){const c=await caches.open(NAME);for(const[k,v]of l)await c.put(k,new Response(v.daten,{headers:{'content-type':v.typ}}))}
}
const melde=async t=>{for(const c of await self.clients.matchAll({includeUncontrolled:true}))c.postMessage({ampel:t})};
self.addEventListener('install',e=>e.waitUntil(speichern().then(()=>self.skipWaiting(),async f=>{await melde(String(f&&f.message||f));throw f})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  try{const k=await tu('readonly',s=>s.getAllKeys());await tu('readwrite',s=>{k.filter(x=>!x.startsWith(VERSION+' ')).forEach(x=>s.delete(x))})}catch(f){}
  for(const n of await caches.keys())if(n.startsWith('lebensmittel-ampel-')&&n!==NAME)await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const k=e.request.mode==='navigate'?url('index.html'):u.origin+u.pathname;
  e.respondWith((async()=>{
    try{const v=await tu('readonly',s=>s.get(VERSION+' '+k));if(v)return new Response(v.daten,{headers:{'content-type':v.typ}})}catch(f){}
    const c=await caches.open(NAME).then(c=>c.match(k)).catch(()=>null);return c||fetch(e.request);
  })());
});
