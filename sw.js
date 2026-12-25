// Service worker de ANAVRIN DRIVE: permite instalar la app y abrirla sin conexión.
// La página y version.json siempre se piden primero a la red, así el aviso de nueva versión
// y el logo publicado se actualizan solos. Los archivos estáticos se guardan para abrir rápido.
const CACHE = 'anavrin-v1';
const CORE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icons/logo.png', 'icons/icon-192.png', 'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js', 'vendor/anv-backend.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // mapas, Firebase y demás: directo a la red
  if (/version\.json$|\.pdf$/.test(url.pathname)) return; // siempre fresco
  const fresh = req.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.includes('/icons/');
  if (fresh) {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
// Al tocar el aviso de un mensaje del chat, vuelve a la app abierta.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./'))));
});
