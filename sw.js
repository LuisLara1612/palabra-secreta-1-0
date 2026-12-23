const CACHE = 'palabra-v28';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const HOME = new URL('./', self.location).pathname;
// cache: 'reload' evita guardar una copia vieja del navegador al instalar
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
// solo borra las copias de este juego: otros juegos comparten el mismo dominio
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('palabra-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === self.location.origin && url.pathname === HOME + 'sw.js') return; // siempre directo de internet
  const isHome = url.origin === self.location.origin && (url.pathname === HOME || url.pathname === HOME + 'index.html');
  if (isHome){
    // la página: primero internet (versión más nueva); sin conexión o con error, la copia guardada
    const saved = () => caches.open(CACHE).then(c => c.match('index.html'));
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
      if (!res.ok) return saved().then(r => r || res);
      const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('index.html', copy))); return res;
    }).catch(() => saved().then(r => r || Response.error())));
    return;
  }
  if (req.mode === 'navigate') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque'){ const copy = res.clone(); e.waitUntil(c.put(req, copy)); } return res;
  }))));
});
