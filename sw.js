// Keeps the files of the app, so it works offline. Online everything comes fresh from the network. Other apps may live on the same address, so this only touches its own caches (gbcb-*).
// Raise the version with every change to the files.
const CACHE = 'gbcb-v1';
const ASSETS = [
  './color.html', './studio.html', './style.css', './slotboard.ttf', './logo.svg', './manifest.webmanifest', './icons/icon.svg', './icons/tab.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './pictures/pictures.json', './src/app.js', './src/engine.js', './src/generators.js', './src/i18n.js', './src/install.js', './src/levels.js', './src/painter.js', './src/scenes.js', './src/storage.js', './src/studio.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    const list = await (await cache.match('./pictures/pictures.json')).json();
    await cache.addAll(list.map((p) => './pictures/' + p.file));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gbcb-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const page = req.mode === 'navigate' && ['color.html', 'studio.html'].find((p) => url.pathname.endsWith('/' + p));
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req, req.mode === 'navigate' ? undefined : { cache: 'no-cache' });
      if (res.ok && !res.redirected && res.type === 'basic' && (page || req.mode !== 'navigate')) cache.put(page ? './' + page : req, res.clone());
      return res;
    } catch (err) {
      const kept = await cache.match(req.mode === 'navigate' ? './' + (page || 'color.html') : req, { ignoreSearch: true });
      if (kept) return kept;
      throw err;
    }
  })());
});
