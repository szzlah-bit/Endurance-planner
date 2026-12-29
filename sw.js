// Zorgt dat de app ook zonder bereik opent. Met verbinding komt altijd de nieuwste versie van de server.
const CACHE = 'endurance-coach-3';
const FILES = ['./', 'index.html', 'privacy.html', 'css/main.css', 'manifest.webmanifest', 'firebase-config.js', 'app-config.js',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-semi-condensed-latin-600-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2',
  'img/icon-180.png', 'img/icon-512.png', 'js/app.js', 'js/core/firebase.js', 'js/core/state.js', 'js/core/utils.js',
  ...['calendar', 'coach', 'dashboard', 'exercises', 'garmin', 'garmin-data', 'generator', 'goals', 'library', 'paces', 'planner', 'profile', 'review', 'sessions', 'storage', 'workouts'].map(n => `js/modules/${n}.js`)];
const LIBRARY = 'https://www.gstatic.com/firebasejs/'; // vaste versies, veranderen nooit

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('endurance-coach-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const {request} = e, own = new URL(request.url).origin === self.location.origin;
  if (request.method !== 'GET') return;
  const keep = reply => { if (reply.ok) { const copy = reply.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy))); } return reply; };
  if (request.url.startsWith(LIBRARY)) e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(keep)));
  else if (own) e.respondWith(fetch(request.url, {cache: 'no-cache'}).then(keep)
    .catch(async () => await caches.match(request, {ignoreSearch: true}) || (request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
