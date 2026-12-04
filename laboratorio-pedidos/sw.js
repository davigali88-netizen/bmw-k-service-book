const CACHE_NAME = 'adent-lab-orders-v12';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './logo-adent.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith('adent-lab-orders-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    )),
    self.clients.claim()
  ]));
});

self.addEventListener('push', event => {
  if (!event.data) return;
  let message;
  try {
    message = event.data.json();
  } catch (error) {
    console.error('A push notification contained invalid JSON.', error);
    return;
  }
  event.waitUntil(self.registration.showNotification(message.title || 'Adent', {
    body: message.body || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    data: { url: message.url || './' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destination = new URL(event.notification.data?.url || './', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
    const client = clients.find(item => new URL(item.url).origin === self.location.origin);
    if (client) {
      client.navigate(destination);
      return client.focus();
    }
    return self.clients.openWindow(destination);
  }));
});

self.addEventListener('fetch', event => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== 'GET' ||
      requestUrl.origin !== self.location.origin ||
      requestUrl.pathname.startsWith('/api/')) return;
  event.respondWith(caches.match(event.request).then(cached => {
    if (cached) return cached;
    return fetch(event.request).then(response => {
      if (response.status === 200) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy))
          .catch(error => console.error('No se pudo guardar un recurso sin conexión.', error));
      }
      return response;
    }).catch(error => {
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      throw error;
    });
  }));
});
