// Offline support. Pages and data: network first, so updates appear at once; the saved copy is used only when offline.
// Libraries from CDNs: saved copy first (their URLs are versioned), refreshed in the background.
const VERSION = 'ule-v1';
const CORE = ['./', 'index.html', 'learn/', 'dark-matter/', 'black-hole/', 'stuff/', 'solar/', 'medicine/', 'math/', 'history/', 'reflect/',
  'shared/physics.js', 'shared/equations.js', 'shared/kn.js', 'shared/kn.css', 'shared/shell.js', 'shared/i18n.js', 'shared/sims.js', 'shared/illustrations.js', 'shared/sky.js', 'shared/elements.js', 'shared/solar.js',
  'concepts/registry.json', 'concepts/sources.json', 'concepts/reflection.json'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//; // fonts are not intercepted: Safari blocks re-serving them; offline pages use system fonts
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(CORE.map(u => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname))
        .then(m => m || new Response('<!DOCTYPE html><meta charset="utf-8"><title>Offline</title><p style="font:16px system-ui;padding:20px">You are offline and this page has not been saved yet. Pages you have visited before will open without a connection.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }))));
  } else if (CDN.test(r.url)) {
    e.respondWith(caches.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); } return res; }).catch(() => m); return m || net; }));
  }
});
