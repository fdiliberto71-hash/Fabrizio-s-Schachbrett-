// Speichert die App in IndexedDB statt im Cache, weil das Schachbrett unter derselben Adresse beim Update fremde Caches löscht.
const VERSION='v5b',DATEIEN=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const db=()=>new Promise((ok,nein)=>{const r=indexedDB.open('lebensmittel-ampel-app',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>nein(r.error)});
const tu=async(art,f)=>{const d=await db();try{return await new Promise((ok,nein)=>{const t=d.transaction('d',art),q=f(t.objectStore('d'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>nein(t.error)})}finally{d.close()}};
const url=u=>new URL(u,self.registration.scope).href;
async function laden(){
  const l=await Promise.all(DATEIEN.map(async u=>{const r=await fetch(url(u)+'?'+VERSION,{cache:'reload'});if(!r.ok)throw new Error(u);return[url(u),{typ:r.headers.get('content-type')||'',blob:await r.blob()}]}));
  return l;
}
self.addEventListener('install',e=>e.waitUntil(laden().then(l=>tu('readwrite',s=>{for(const[k,v]of l)s.put(v,VERSION+' '+k)})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(tu('readonly',s=>s.getAllKeys()).then(k=>tu('readwrite',s=>{k.filter(x=>!x.startsWith(VERSION+' ')).forEach(x=>s.delete(x))})).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const k=VERSION+' '+(e.request.mode==='navigate'?url('index.html'):u.origin+u.pathname);
  e.respondWith(tu('readonly',s=>s.get(k)).catch(()=>null).then(v=>v?new Response(v.blob,{headers:{'content-type':v.typ}}):fetch(e.request)));
});
