// sw.js — service worker: bewaart de app-bestanden zodat hij offline werkt.
// Verander VERSION als je bestanden aanpast, dan haalt de telefoon de nieuwe versie op.
const VERSION = 'gym-v10';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/storage.js',
  './js/exercises.js',
  './js/exercise-tips.js',
  './js/util.js',
  './js/log.js',
  './js/settings.js',
  './js/dashboard.js',
  './js/nutrition.js',
  './js/foods-db.js',
  './js/food-search.js',
  './js/scanner.js',
  './js/ui.js',
  './js/onboarding.js',
  './vendor/zxing.min.js',
  './vendor/chart.umd.min.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Lettertype (Google Fonts): na de eerste keer bewaren, zodat het ook offline werkt
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.open(VERSION + '-fonts').then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
        return res;
      })
    );
    return;
  }

  // Eigen bestanden: eerst uit de cache, anders van het netwerk
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
