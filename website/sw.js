/* Kitiki service worker. Bump VERSION whenever you deploy so phones fetch the new files. */
const VERSION = 'kitiki-2026-12-03';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'firebase-config.js', 'manifest.webmanifest', '404.html',
  'fonts/baloo-tammudu-2-kitiki.woff', 'img/kitiki-hero.webp', 'img/kitiki-emblem.jpg', 'img/icon-192.png', 'img/icon-512.png',
  'img/brand/favicon.svg', 'img/brand/kitiki-logo-horizontal.svg', 'img/brand/kitiki-logo-horizontal-dark-transparent.svg', 'img/brand/kitiki-icon-dark.svg'];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // payments, Shopify, Firebase, WhatsApp: always network
  const isAsset = /\.(png|jpe?g|webp|svg|woff2?)$/.test(url.pathname);
  if (isAsset) {                                                                   // images & fonts: cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })));
  } else {                                                                         // pages, code, data: network first, offline fallback
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
  }
});
