// Service Worker: hält die App-Dateien offline bereit. Medien liegen ohnehin in IndexedDB.
// Strategie „Netz zuerst“: Online wird immer die aktuelle Fassung geladen (keine Mischung
// alter und neuer Dateien). Nur ohne Netz oder bei sehr langsamem WLAN kommt der Offline-Speicher.
// Bei Änderungen an der App die Versionsnummer erhöhen.
const CACHE = 'praxisrundgang-v6';
const SHELL = [
  './', './index.html', './css/app.css', './manifest.webmanifest',
  './favicon.ico', './icons/icon.svg', './icons/icon-180.png', './icons/icon-512.png',
  './js/main.js', './js/util.js', './js/db.js', './js/zip.js', './js/store.js', './js/sample.js',
  './js/io.js', './js/sheet.js', './js/station.js', './js/pages.js', './js/editor.js', './js/teacher.js',
];
const TIMEOUT_MS = 5000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function fromNetwork(request) {
  const url = new URL(request.url);
  url.search = '';
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
    fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
      clearTimeout(timer);
      if (r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(url.href, copy));
        resolve(r);
      } else reject(new Error(`HTTP ${r.status}`));
    }, (err) => { clearTimeout(timer); reject(err); });
  });
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('rundgang.zip')) return; // große Datei nicht doppelt speichern
  e.respondWith(
    fromNetwork(e.request).catch(async () => {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      return fetch(e.request); // letzter Versuch ohne Zeitlimit
    }),
  );
});
