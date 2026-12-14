// Service de mise à jour et de fonctionnement hors connexion
// La version change à chaque publication : l'application propose alors la mise à jour.
const VERSION = '1.0.0-6d5ffc6d37';
const SHELL = `drli-shell-${VERSION}`;
const RUNTIME = 'drli-runtime-v1';
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./vendor/qrcode.js",
  "./vendor/three.module.min.js",
  "./vendor/addons/controls/OrbitControls.js",
  "./vendor/addons/lights/RectAreaLightUniformsLib.js",
  "./vendor/addons/lights/RectAreaLightTexturesLib.js",
  "./vendor/addons/environments/RoomEnvironment.js",
  "./vendor/addons/geometries/RoundedBoxGeometry.js",
  "./js/app.js",
  "./js/coach-data.js",
  "./js/coach.js",
  "./js/courses.js",
  "./js/data.js",
  "./js/engine.js",
  "./js/models.js",
  "./js/optics.js",
  "./js/planner.js",
  "./js/roadmap.js",
  "./js/scene-ui.js",
  "./js/setups.js",
  "./js/tutos-pro.js",
  "./js/tutos-son.js",
  "./js/ui.js",
  "./js/views-assistant.js",
  "./js/views-coach.js",
  "./js/views-craft.js",
  "./js/views-gear.js",
  "./js/views-install.js",
  "./js/views-learn.js",
  "./js/views-setups.js",
  "./js/vision.js",
  "./img/env-atelier.jpg",
  "./img/env-beauty.jpg",
  "./img/env-big-room.jpg",
  "./img/env-big-studio.jpg",
  "./img/env-boho.jpg",
  "./img/env-cafe.jpg",
  "./img/env-classroom.jpg",
  "./img/env-concrete-neon.jpg",
  "./img/env-day-city.jpg",
  "./img/env-empty.jpg",
  "./img/env-gallery-white.jpg",
  "./img/env-gaming.jpg",
  "./img/env-green-wall.jpg",
  "./img/env-hangar.jpg",
  "./img/env-jazz.jpg",
  "./img/env-kitchen.jpg",
  "./img/env-library.jpg",
  "./img/env-living.jpg",
  "./img/env-loft-indus.jpg",
  "./img/env-loft.jpg",
  "./img/env-minimal-white.jpg",
  "./img/env-news.jpg",
  "./img/env-night-city.jpg",
  "./img/env-office.jpg",
  "./img/env-outdoor.jpg",
  "./img/env-pastel.jpg",
  "./img/env-podcast-dark.jpg",
  "./img/env-radio.jpg",
  "./img/env-scandi.jpg",
  "./img/env-small-room.jpg",
  "./img/env-street.jpg",
  "./img/env-studio-podcast.jpg",
  "./img/env-studio-youtube.jpg",
  "./img/env-studio.jpg",
  "./img/env-sunset.jpg",
  "./img/env-talk-show.jpg",
  "./img/env-tech.jpg",
  "./img/env-terracotta.jpg",
  "./img/env-tv-set.jpg",
  "./img/env-zen.jpg",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png"
];
const CDN = [/cdn\.jsdelivr\.net/, /cdnjs\.cloudflare\.com/, /fonts\.googleapis\.com/, /fonts\.gstatic\.com/];

const FONT_CSS = ["https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..800&family=JetBrains+Mono:wght@400;500;600&display=swap"];
// Polices : copie locale au premier lancement (sinon l'application utilise les polices du système)
async function cacheFonts() {
  try {
    const c = await caches.open(RUNTIME);
    for (const u of FONT_CSS) {
      const r = await fetch(u); if (!r.ok) continue;
      await c.put(u, r.clone());
      const css = await r.text();
      const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
      await Promise.all(urls.map((f) => fetch(f).then((x) => x.ok && c.put(f, x)).catch(() => {})));
    }
  } catch (_) { /* hors connexion pendant l'installation : polices du système */ }
}
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))), cacheFonts()]));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('drli-shell-') && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  // les autres applis hébergées dans le même dépôt (ex. boussole/) gèrent elles-mêmes leur cache
  if (/\/boussole\//.test(new URL(e.request.url).pathname)) return;
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // bibliothèques (Three.js, polices, QR) : copie locale, rafraîchie en arrière-plan
  if (CDN.some((r) => r.test(url.hostname))) {
    e.respondWith(caches.open(RUNTIME).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // pages : réseau d'abord (nouvelle version), cache si hors connexion
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(req, copy)); return res; })));
});
