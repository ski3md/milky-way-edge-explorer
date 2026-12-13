// Offline support for this site only (cache names start with "ule-"; other sites on the same github.io address are never touched).
// Pages and data: network first (4 s limit), so updates appear at once; the saved copy is used when offline or very slow.
// Versioned libraries from CDNs: pre-saved at install, then served from the saved copy.
// Fonts from Google are not intercepted (Safari blocks re-serving them); offline pages use system fonts.
const PREFIX = 'ule-', VERSION = PREFIX + 'v7';
const CORE = ['./', 'index.html', 'learn/', 'dark-matter/', 'black-hole/', 'stuff/', 'solar/', 'medicine/', 'math/', 'history/', 'reflect/', 'pale-blue-dot/',
  'shared/physics.js', 'shared/equations.js', 'shared/kn.js', 'shared/kn.css', 'shared/shell.js', 'shared/i18n.js', 'shared/sims.js', 'shared/illustrations.js', 'shared/sky.js', 'shared/elements.js', 'shared/solar.js', 'shared/pagei18n.js', 'shared/pages/common.js', 'shared/pages/milkyway.js', 'shared/pages/solar.js', 'shared/pages/medicine.js', 'shared/pages/math.js', 'shared/pages/history.js', 'shared/pages/reflect.js', 'shared/pages/stuff.js', 'shared/pages/blackhole.js', 'shared/pages/palebluedot.js', 'shared/selftest.js', 'shared/ladder.js', 'shared/ladderdata.js', 'shared/quizzes.js',
  'assets/pale-blue-dot/pia00452-aligned.jpg', 'assets/pale-blue-dot/pia23645-aligned.jpg', 'assets/pale-blue-dot/pia00451.jpg', 'assets/pale-blue-dot/pia21734.jpg',
  'concepts/registry.json', 'concepts/sources.json', 'concepts/reflection.json', 'concepts/backlinks.json'];
const T = 'https://cdn.jsdelivr.net/npm/three@0.160.0/', MJ = 'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/';
const LIBS = [T + 'build/three.module.js', ...['controls/OrbitControls', 'postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/ShaderPass', 'postprocessing/UnrealBloomPass', 'postprocessing/OutputPass',
  'postprocessing/Pass', 'postprocessing/MaskPass', 'shaders/LuminosityHighPassShader', 'shaders/CopyShader', 'shaders/OutputShader'].map(f => T + 'examples/jsm/' + f + '.js'),
  MJ + 'tex-mml-chtml.js', ...['Zero', 'Main-Regular', 'Math-Italic', 'Main-Bold', 'Size1-Regular', 'Size2-Regular'].map(f => MJ + 'output/chtml/fonts/woff-v2/MathJax_' + f + '.woff')];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled([
  ...CORE.map(u => c.add(new Request(u, { cache: 'reload' }))),
  ...LIBS.map(u => fetch(u, { mode: 'cors' }).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); }))
]).then(rs => rs.forEach(r => r.status === 'rejected' && console.warn('offline: not saved', r.reason)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const key = (r, url) => r.mode === 'navigate' ? new Request(url.origin + url.pathname.replace(/index\.html$/, '')) : r; // one saved copy per page, whatever the query
const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms))]);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === location.origin) {
    const k = key(r, url), net = fetch(r);
    e.waitUntil(net.then(res => res.ok ? caches.open(VERSION).then(c => c.put(k, res.clone())) : null).catch(() => {}));
    e.respondWith(timed(net.then(res => res.clone()), 4000).catch(() => caches.match(k, { ignoreSearch: true })
      .then(m => m || caches.match(url.pathname.replace(/index\.html$/, '')))
      .then(m => m || net.then(res => res.clone()))
      .catch(() => new Response('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui;padding:20px;background:#05060f;color:#ecebff"><p>You are offline and this page has not been saved on this device yet.</p><p><a style="color:#4ff0d2" href="' + self.registration.scope + '">Go to the Milky Way page</a> or <a style="color:#4ff0d2" href="' + self.registration.scope + 'learn/">the concept hub</a>.</p></body></html>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }))));
  } else if (CDN.test(r.url)) {
    e.respondWith(caches.match(r.url).then(m => m || fetch(r).then(res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(r.url, copy))); } return res; })));
  }
});
