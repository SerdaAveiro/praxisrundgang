// Service Worker: hält die App-Dateien offline bereit. Medien liegen ohnehin in IndexedDB.
// Bei Änderungen an der App die Versionsnummer erhöhen.
const CACHE = 'praxisrundgang-v2';
const SHELL = [
  './', './index.html', './css/app.css', './manifest.webmanifest',
  './favicon.ico', './icons/icon.svg', './icons/icon-180.png', './icons/icon-512.png',
  './js/main.js', './js/util.js', './js/db.js', './js/zip.js', './js/store.js', './js/sample.js',
  './js/io.js', './js/sheet.js', './js/station.js', './js/pages.js', './js/editor.js', './js/teacher.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('rundgang.zip')) return; // große Datei nicht doppelt speichern
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(e.request, { ignoreSearch: true });
      const net = fetch(e.request)
        .then((r) => {
          if (r.ok) c.put(e.request, r.clone());
          return r;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});
