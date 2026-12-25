// 圏外でも開けるように、一度読んだファイルを端末に保存する。
// 通信できるときは常に最新版を取りにいき、4秒待っても届かなければ保存分を使う。
const CACHE = 'point-shopping-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('point-shopping-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const net = fetch(e.request).then(async r => {
    if (r.ok || r.type === 'opaque') {
      const copy = r.clone();
      await caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
    }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(e.request) ||
      (e.request.mode === 'navigate' ? await caches.match('./') : undefined);
    if (!saved) return net;
    const late = new Promise(ok => setTimeout(() => ok(saved), 4000));
    return Promise.race([net.catch(() => saved), late]);
  })());
});
