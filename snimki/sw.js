// DY Снимки – приема „Сподели“ от галерията и подава файловете на страницата
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/snimki/share')) {
    e.respondWith((async () => {
      const fd = await e.request.formData(), c = await caches.open('dy-share');
      let i = 0;
      for (const f of fd.getAll('f')) if (f && f.size) await c.put('shared/' + Date.now() + '-' + (i++), new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name), 'X-Mod': String(f.lastModified || 0) } }));
      return Response.redirect('./?share=1', 303);
    })());
  }
});
