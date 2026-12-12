// غيّر رقم النسخة كل ما ترفع تعديل، حتى يوصل التحديث لكل التلفونات
const VERSION = "imos-v9.6.0";
// الملفات الأساسية تنحفظ بالتلفون أول مرة، فالتطبيق يفتح فوراً وبدون نت
const CORE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'img/base.webp', 'img/imos.webp', 'img/iso.webp', 'img/org.webp', 'img/zf.webp', 'data/geo.js', 'fonts/cairo-500-1.woff2', 'fonts/cairo-700-1.woff2', 'fonts/cairo-900-1.woff2', 'fonts/mapsans-700-1.woff2'];
// الملفات الثقيلة (التضاريس، الموسيقى، قارئ الإكسل) ما تنزل إلا وقت الحاجة، وبعدها تنحفظ بالتلفون
const EXTRA = [];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(f => fetch(f, {cache: "reload"}).then(r => r.ok && c.put(f, r)).catch(() => {})))).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
// ما يتحدث إلا لما المستخدم يضغط «اضغط للتحديث»
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())
    .then(() => caches.open(VERSION).then(c => Promise.all(EXTRA.map(f => c.match(f).then(h => h || fetch(f).then(r => r.ok && c.put(f, r)).catch(() => {})))))));
});
// يفتح من النسخة المحفوظة فوراً، ويحدّثها من النت بالخلفية
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req, {cache: "no-store"}).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    return r || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
