// Service worker mínimo: permite abrir la app sin conexión.
// Páginas: primero la red (para tener siempre la última versión); recursos: primero la caché.
const CACHE = 'materias-jvg-v3'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  const guardar = (res) => {
    if (res.ok) {
      const copia = res.clone()
      caches.open(CACHE).then((c) => c.put(req, copia))
    }
    return res
  }
  if (req.mode === 'navigate') {
    // no-cache: revalida con el servidor aunque el navegador tenga la página guardada
    const fresco = new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
    e.respondWith(fetch(fresco).then(guardar).catch(() => caches.match(req).then((r) => r || caches.match('./'))))
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then(guardar)))
  }
})
