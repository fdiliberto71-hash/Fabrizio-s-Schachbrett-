// Fabrizio's Schachbrett v9 – Offline-Speicher. © F. Diliberto
const C = "fabrizio-schachbrett-v9";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).pathname.includes("/kassettendeck/")) return; // Kassettendeck nicht zwischenspeichern
  if (new URL(e.request.url).pathname.includes("/plapp/")) return; // Plapp nicht zwischenspeichern
  if (new URL(e.request.url).origin !== self.location.origin) return; // fremde Adressen (z. B. Firebase) nie zwischenspeichern
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res;
  }).catch(() => caches.match("./index.html"))));
});
