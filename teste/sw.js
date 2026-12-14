// App da Rabak (teste): a página sempre vem da internet primeiro (preços atualizados);
// fotos e fontes ficam guardadas no celular para abrir mais rápido e funcionar sem internet.
const V = 'rabak-teste-v1';
const BASE = ['./', '../logo.webp', '../icons/icon-192.png', '../icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('rabak-teste-') && k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  if (r.mode === 'navigate') {
    const chave = u.origin + u.pathname;
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(V).then(x => x.put(chave, c))); }
        return res;
      }).catch(() => caches.match(chave).then(m => m || caches.match('./')))
    );
    return;
  }

  const foto = u.origin === location.origin && /\.(jpe?g|png|webp|svg)$/i.test(u.pathname);
  const fonte = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!foto && !fonte) return;

  e.respondWith(caches.open(V).then(async c => {
    const m = await c.match(r);
    const rede = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; });
    if (m) { e.waitUntil(rede.catch(() => {})); return m; }
    return rede;
  }));
});
