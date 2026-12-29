// Offline: everything the app needs is kept on the first visit, and answered from there. A new build has a new name, so it replaces the old one.
const NAME = 'larder-0a5666912c14'
const FILES = ["/examples/larder-surface/","/examples/larder-surface/app.css","/examples/larder-surface/app.webmanifest","/examples/larder-surface/assets/app.js","/examples/larder-surface/assets/chunk-5FHFIKTP.js","/examples/larder-surface/assets/engine-T73KJF4X.js","/examples/larder-surface/fonts/caprasimo/400.woff2","/examples/larder-surface/fonts/hanken-grotesk/100-900.woff2","/examples/larder-surface/icon.svg","/examples/larder-surface/plates/beets.webp","/examples/larder-surface/plates/burrata.webp","/examples/larder-surface/plates/chickpeas.webp","/examples/larder-surface/plates/curry.webp","/examples/larder-surface/plates/greens.webp","/examples/larder-surface/plates/peas.webp","/examples/larder-surface/plates/spaghetti.webp","/examples/larder-surface/plates/squash.webp","/examples/larder-surface/plates/tian.webp"]
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())))
addEventListener('activate', e =>
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('larder-') && k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())),
)
addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || /\/(host|mcp)/.test(url.pathname)) return
  e.respondWith(caches.open(NAME).then(c => c.match(e.request)).then(hit => hit ?? fetch(e.request)))
})
