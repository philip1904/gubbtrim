const cacheName = 'gubbtrim-shell-v14';
const shell = ['./', './index.html', './styles.css', './config.js', './data.js', './personal.js', './photos.js', './training.js', './melt.js', './app.js',
  './notifications.js',
  './manifest.webmanifest', './assets/brand.webp', './assets/icon-180.png',
  './assets/icon-192.png', './assets/icon-512.png'];
const shellUrls = new Set(shell.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('gubbtrim-shell-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  if (!shellUrls.has(url.href) && !/^assets\/melt\/[a-z0-9-]+\.webp$/.test(url.pathname.slice(scope.pathname.length))) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url.href, response.clone());
      return response;
    } catch {
      return (await cache.match(url.href)) ?? Response.error();
    }
  })());
});

const challengeIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  if (!challengeIdPattern.test(payload?.challenge_id ?? '')) return;
  event.waitUntil(self.registration.showNotification('Gubbtrim', {
    body: payload.test === true ? 'Testnotis. Chattnotiser är på.' : 'Nytt meddelande i chatten',
    icon: new URL('./assets/icon-192.png', self.registration.scope).href,
    tag: (payload.test === true ? 'gubbtrim-test-' : 'gubbtrim-chat-') + payload.challenge_id,
    renotify: true,
    data: { challengeId: payload.challenge_id },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const challengeId = event.notification.data?.challengeId;
  if (!challengeIdPattern.test(challengeId ?? '')) return;
  const url = new URL('./', self.registration.scope);
  url.searchParams.set('chat', challengeId);
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const chat = tabs.find(tab => tab.url === url.href);
    if (chat) await chat.focus();
    else await self.clients.openWindow(url.href);
  })());
});
