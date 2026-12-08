/* Offline support for the Trainingsplan app.
   Every file is served from the phone's cache first, so the app opens instantly and works without signal.
   In the background each file is fetched again; a new version is used from the next start on.
   Change CACHE when the file list changes. */
var CACHE = 'trainingsplan-v1';
var FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './fonts/barlow-latin-400-normal.woff2',
  './fonts/barlow-latin-500-normal.woff2',
  './fonts/barlow-latin-600-normal.woff2',
  './fonts/barlow-latin-700-normal.woff2',
  './fonts/barlow-condensed-latin-500-normal.woff2',
  './fonts/barlow-condensed-latin-600-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var cacheP = caches.open(CACHE);
  var netP = fetch(req).then(function (res) {
    if (!res || !res.ok || res.type !== 'basic') return res;
    var copy = res.clone();
    return cacheP.then(function (c) { return c.put(req, copy); }).catch(function () {}).then(function () { return res; });
  });
  e.waitUntil(netP.catch(function () {}));
  e.respondWith(cacheP.then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return netP.catch(function () {
        return (req.mode === 'navigate' ? c.match('./index.html') : Promise.resolve(undefined)).then(function (f) { return f || Response.error(); });
      });
    });
  }));
});
