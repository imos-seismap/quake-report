// غيّر رقم النسخة كل ما ترفع تعديل، حتى يوصل التحديث لكل التلفونات
const VERSION = "imos-v12.2";
// الملفات الأساسية تنحفظ بالتلفون أول مرة، فالتطبيق يفتح فوراً وبدون نت
const CORE = ['./', 'index.html', 'config.js', 'push-config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'img/base.webp', 'img/imos.webp', 'img/iso.webp', 'img/org.webp', 'img/zf.webp', 'data/geo.js', 'fonts/cairo-500-1.woff2', 'fonts/cairo-700-1.woff2', 'fonts/cairo-900-1.woff2', 'fonts/mapsans-700-1.woff2'];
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

// إشعارات التحديث: تطلع حتى لو التطبيق مسكّر، ومن تنضغط تفتح التطبيق وتفحص التحديث
self.addEventListener("push", e => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (_) { try { j = { data: { body: e.data.text() } }; } catch (__) {} }
  const d = j.data || {}, n = j.notification || {};
  const title = d.title || n.title || "Quake Report";
  const body = d.body || n.body || "يوجد تحديث لتطبيق Quake Report، يرجى التحديث";
  const link = d.link || (j.fcmOptions && j.fcmOptions.link) || "./?upd=1";
  const rep = d.type === "report";
  e.waitUntil(self.registration.showNotification(title, { body, icon: "icon-192.png", badge: "icon-192.png", tag: rep ? "rep-" + (d.id || Date.now()) : (d.type || "imos"), renotify: true, dir: "rtl", lang: "ar",
    vibrate: rep ? [700, 120, 160, 80, 160, 80, 160] : [200, 100, 200], data: { link, rep: rep ? (d.id || "") : "" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.link) || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    const rep = e.notification.data && e.notification.data.rep;
    const adm = /[?&]a=1/.test(url), rl = /^req(ok|no)$/.test(e.notification.tag || "");
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.postMessage(rep ? { rep } : adm ? { adm: 1 } : rl ? { role: 1 } : "check-update"); return c.focus(); }
    return clients.openWindow(url);
  }));
});
