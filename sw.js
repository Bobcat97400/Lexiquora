/* Lexiquora : mode hors ligne (mode avion).
   Garde le site, les textes de départ, les images et les polices sur l'appareil.
   Change VERSION à chaque mise à jour du site pour forcer le rafraîchissement. */
const VERSION = "lexiquora-v3";
const CORE = ["./", "index.html", "data.js", "manifest.webmanifest",
  "bg-fr.jpg", "bg-en.jpg", "bg-ar.jpg",
  "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon-32.png"];
const SHARED = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                       // le serveur Lexora (POST) n'est jamais mis en cache
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !SHARED.includes(url.hostname)) return;
  if (req.mode === "navigate" || (same && /\/(index\.html)?$/.test(url.pathname))) {
    // page : d'abord internet (pour les mises à jour), sinon la copie gardée
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match("index.html"))));
    return;
  }
  // le reste : copie gardée tout de suite, mise à jour en arrière-plan
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
