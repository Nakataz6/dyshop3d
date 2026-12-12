// Само за известия: показва ги и при натискане отваря сайта.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.split('#')[0] === url.split('#')[0]);
    return w ? w.focus().then(c => c && c.navigate ? c.navigate(url) : c) : self.clients.openWindow(url);
  }));
});
