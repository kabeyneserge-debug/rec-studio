/* Boussole Business : service hors connexion.
   Ne touche qu'à ses propres fichiers (dossier boussole/) et à ses propres caches,
   pour cohabiter avec REC STUDIO sur le même site. Réseau d'abord : les mises à jour arrivent tout de suite. */
const PREFIX = 'boussole-';
const C = PREFIX + 'v3';
const SCOPE = new URL('./', self.location).pathname;
const SHELL = ['./', 'index.html', 'installer.html', 'manifest.webmanifest', 'logo.png', 'icon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'qr-installation.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(SCOPE)) return;
  e.respondWith(fetch(r).then((res) => {
    if (res && res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(r).then((m) => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
