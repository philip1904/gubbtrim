const cacheName = 'gubbtrim-shell-v25';
const scope = new URL(self.registration.scope);
const homeUrl = new URL('./', scope).href;
const indexUrl = new URL('./index.html', scope).href;
const sourceFiles = ['./styles.css', './config.js', './data.js', './personal.js', './photos.js', './training.js', './bonus.js', './melt.js',
  './notifications.js', './app.js'];
const assets = ['./manifest.webmanifest', './assets/brand.webp', './assets/pushup-bonus.webp',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png'];
const shellUrls = new Set([homeUrl, indexUrl, ...[...sourceFiles, ...assets].map(path => new URL(path, scope).href)]);

async function usableResponse(response) {
  return response?.ok && (await response.clone().arrayBuffer()).byteLength > 0;
}

async function fetchFile(request, options) {
  const response = await fetch(request, options);
  if (!await usableResponse(response)) throw new Error('Empty or unavailable Gubbtrim file');
  return response;
}

async function installShell() {
  const cache = await caches.open(cacheName);
  const index = await fetchFile(indexUrl, { cache: 'reload' }).catch(() => fetchFile(homeUrl, { cache: 'reload' }));
  const bundled = (await index.clone().text()).includes('<meta name="gubbtrim-bundled" content="yes">');
  await Promise.all([cache.put(homeUrl, index.clone()), cache.put(indexUrl, index)]);
  const save = async path => {
    const url = new URL(path, scope).href;
    await cache.put(url, await fetchFile(url, { cache: 'reload' }));
  };
  if (!bundled) await Promise.all(sourceFiles.map(save));
  await Promise.allSettled(assets.map(save));
  await self.skipWaiting();
}

self.addEventListener('install', event => {
  event.waitUntil(installShell());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('gubbtrim-shell-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  if (!shellUrls.has(url.href) && !/^assets\/melt\/[a-z0-9-]+\.webp$/.test(url.pathname.slice(scope.pathname.length))) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    let response;
    try {
      response = await fetchFile(event.request);
    } catch {
      const cached = await cache.match(url.href);
      if (await usableResponse(cached)) return cached;
      try {
        response = await fetchFile(url.href === homeUrl ? indexUrl : event.request, { cache: 'reload' });
      } catch {
        if (event.request.mode !== 'navigate') return Response.error();
        return new Response('<!doctype html><html lang="sv"><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Gubbtrim</title>' +
          '<p>Gubbtrim kunde inte öppnas.</p><a href="./oppna.html">Öppna Gubbtrim igen</a></html>', {
          status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      }
    }
    await cache.put(url.href, response.clone()).catch(() => {});
    return response;
  })());
});

const challengeIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

self.addEventListener('push', event => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  if (!challengeIdPattern.test(payload?.challenge_id ?? '')) return;
  const bonus = payload.bonus === 'january_pushups';
  event.waitUntil(self.registration.showNotification(bonus ? 'Gubbtrim 💪 Januaribonus' : 'Gubbtrim', {
    body: bonus ? '1 000 armhävningar i januari! Börja med 10 idag. Anmälan är öppen idag.' :
      payload.test === true ? 'Testnotis. Chattnotiser är på.' : 'Nytt meddelande i chatten',
    icon: new URL('./assets/icon-192.png', self.registration.scope).href,
    tag: (bonus ? 'gubbtrim-bonus-' : payload.test === true ? 'gubbtrim-test-' : 'gubbtrim-chat-') + payload.challenge_id,
    renotify: !bonus,
    data: { challengeId: payload.challenge_id, bonus },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const challengeId = event.notification.data?.challengeId;
  if (!challengeIdPattern.test(challengeId ?? '')) return;
  const url = new URL('./', self.registration.scope);
  url.searchParams.set(event.notification.data.bonus ? 'bonus' : 'chat', challengeId);
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const chat = tabs.find(tab => tab.url === url.href);
    if (chat) await chat.focus();
    else await self.clients.openWindow(url.href);
  })());
});
