/*
 * MyDailyUtils service worker. It only keeps a copy of this site's own pages and files so that tools that run in
 * the browser still open with no connection. It never touches other sites (ads, analytics) and never caches
 * anything that is not a normal successful response.
 *  - Pages: network first, so a new deploy shows straight away; the saved copy is used only when offline.
 *  - Built files (/assets, OCR engine, pictures): saved the first time they are fetched; their names change on every deploy.
 */
const CACHE = 'mdu-runtime-v1';
const MAX_ENTRIES = 300;
const SKIP = /^\/(ac1|sitemap\.xml|robots\.txt|ads\.txt|sw\.js|manifest\.webmanifest)/;
const STATIC = /^\/(assets|ocr-assets|exercises)\/|\.(?:png|svg|webp|woff2?)$/;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('/')).catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try { for (const key of await caches.keys()) if (key.startsWith('mdu-') && key !== CACHE) await caches.delete(key); } catch { /* storage not available */ }
    await self.clients.claim();
  })());
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_ENTRIES; i += 1) await cache.delete(keys[i]);
}

const cacheable = (response) => response.ok && response.type === 'basic' && !response.redirected && !(response.headers.get('content-type') || '').includes('text/html');

/** Saving and reading copies is an extra: a full or broken browser storage must never stop a page or file from opening. */
async function save(request, copy) {
  try {
    const cache = await caches.open(CACHE);
    await cache.put(request, copy);
    await trim(cache);
  } catch { /* no copy this time */ }
}

async function findSaved(request) {
  try { return await (await caches.open(CACHE)).match(request); } catch { return undefined; }
}

async function pageRequest(event) {
  const { request } = event;
  let response;
  try {
    response = await fetch(request);
  } catch {
    return (await findSaved(request)) || (await findSaved('/')) || Response.error();
  }
  if (response.ok && response.type === 'basic' && !response.redirected) event.waitUntil(save(request, response.clone()));
  return response;
}

async function fileRequest(event) {
  const { request } = event;
  const saved = await findSaved(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (cacheable(response)) event.waitUntil(save(request, response.clone()));
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || SKIP.test(url.pathname)) return;
  if (request.mode === 'navigate') event.respondWith(pageRequest(event));
  else if (STATIC.test(url.pathname)) event.respondWith(fileRequest(event));
});
