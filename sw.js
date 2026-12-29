// Offline-Betrieb: liefert nur den leeren Programmcode aus. Zählungen kommen hier nie vor.
// Bei jeder Änderung an der App die Fassung hochzählen (auch in app.js: FASSUNG).
const CACHE = 'inventur-1.0.0';
const BILDER = 'aftertan american american15 codebronze codebronze15 codeint codeint15 goldglow promqueen promqueen15 purecharm purecharm15 shine stardust stardust15 sunshot tandelight tandelight15 tanthrill tanthrill15';
const DATEIEN = ['./', './index.html', './app.css', './inventur.css', './app.js', './speicher.js', './produkte.js',
  './logo.svg', './welle.svg', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-android-512.png', ...BILDER.split(' ').map(b => `./p/${b}.jpg`)];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('inventur-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'uebernehmen') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const suche = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(suche, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
