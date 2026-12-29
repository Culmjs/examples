// Offline: everything the app needs is kept on the first visit, and answered from there. A new build has a new name, so it replaces the old one.
const NAME = 'larder-__VERSION__'
const FILES = [/* FILES */]
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())))
addEventListener('activate', e =>
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('larder-') && k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())),
)
addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(host|mcp)/.test(url.pathname)) return
  e.respondWith(caches.open(NAME).then(c => c.match(e.request)).then(hit => hit ?? fetch(e.request)))
})
