// Plapp v7 – Meldungen aufs Handy. © F. Diliberto
'use strict';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function kv(k){return new Promise(res=>{let o;try{o=indexedDB.open('plapp-push',1);}catch(e){res(null);return;}
  o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>res(null);
  o.onsuccess=()=>{const d=o.result;try{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>{res(r.result===undefined?null:r.result);d.close();};r.onerror=()=>{res(null);d.close();};}catch(e){res(null);d.close();}};});}
function unb(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
async function decode(txt){const k=await kv('key');if(!k)return null;const a=unb(txt);
  const key=await crypto.subtle.importKey('raw',unb(k),'AES-GCM',false,['decrypt']);
  const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12));return JSON.parse(new TextDecoder().decode(p));}
function quiet(q){if(!q)return false;const d=new Date(),n=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return q[0]<=q[1]?(n>=q[0]&&n<q[1]):(n>=q[0]||n<q[1]);}
const BASE={icon:'icon-192.png',badge:'badge-96.png',lang:'de'};
async function onPush(e){
  let j=null,p=null;try{j=e.data.json();}catch(x){}
  if(j&&j.event==='subscription_expiring'){return self.registration.showNotification('Plapp',Object.assign({},BASE,{body:'Bitte Plapp einmal öffnen, damit Meldungen weiter ankommen.',tag:'exp',data:{}}));}
  try{p=await decode(j.message.message);}catch(x){}
  if(!p)return self.registration.showNotification('Plapp',Object.assign({},BASE,{body:'Neue Nachricht',tag:'neu',data:{}}));
  const apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&!/Chrome|Firefox/.test(navigator.userAgent);
  const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(p.k!=='test'&&!apple&&cs.some(c=>c.visibilityState==='visible'))return;
  const meta=(await kv('meta'))||{},name=p.g||(meta.names&&meta.names[p.c])||p.n||'Plapp',q=quiet(meta.quiet&&meta.quiet[p.c]);
  const o=Object.assign({},BASE,{data:{c:p.c||'',n:1},timestamp:p.t||Date.now()});
  if(p.k==='test'){o.body='Meldungen funktionieren.';o.tag='test';o.renotify=true;o.vibrate=[200,100,200];return self.registration.showNotification('Plapp',o);}
  if(p.k==='call'||p.k==='missed'){
    const late=p.k==='missed'||Date.now()-(p.t||0)>70000,w=p.v==='video'?'Videoanruf':'Sprachanruf';
    if(p.k==='missed'){const old=await self.registration.getNotifications({tag:'call_'+p.c});if(old.some(x=>x.data&&x.data.id&&x.data.id!==p.i))return;}
    o.tag='call_'+p.c;o.data.id=p.i;o.body=late?'Verpasster '+w:w+' – antippen zum Annehmen';o.requireInteraction=!late;
    if(q){o.silent=true;}else if(!late){o.renotify=true;o.vibrate=[500,250,500,250,500,250,500,250,500];}
    return self.registration.showNotification(name,o);
  }
  o.tag='msg_'+p.c;const old=await self.registration.getNotifications({tag:o.tag});if(old.length)o.data.n=((old[0].data&&old[0].data.n)||1)+1;
  o.body=(p.g?p.n+': ':'')+(p.b||'Neue Nachricht');
  if(q)o.silent=true;else{o.renotify=true;o.vibrate=[200,100,200];}
  return self.registration.showNotification(name+(o.data.n>1?' ('+o.data.n+' neue)':''),o);
}
self.addEventListener('push',e=>e.waitUntil(onPush(e)));
self.addEventListener('notificationclick',e=>{e.notification.close();const c=(e.notification.data&&e.notification.data.c)||'';
  e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const w=cs.find(x=>new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    if(w){try{await w.focus();w.postMessage({open:c});return;}catch(x){}}
    return self.clients.openWindow(self.registration.scope+(c?'?c='+encodeURIComponent(c):''));})());});
