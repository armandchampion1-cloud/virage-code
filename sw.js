/* Virage : cache des fichiers nécessaires au mode hors ligne. */
const CACHE = 'virage-static-v3';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './questions.js',
  './panneaux.js',
  './manifest.webmanifest',
  './icon.svg'
];

const urls = new Set(
  FILES.map(path => new URL(path, self.registration.scope).href)
);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(path => new Request(
      new URL(path, self.registration.scope),
      { cache: 'reload' }
    )));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('virage-static-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  if (!urls.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
