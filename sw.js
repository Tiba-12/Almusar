/* الميسر — service worker: التطبيق يفتح ويعمل بدون إنترنت */
var VERSION = 'almusar-v1';
var CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    var c = await caches.open(VERSION);
    await Promise.all(CORE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return k === VERSION ? null : caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // صفحات: من الشبكة أولًا (عشان أي تحديث يبان فورًا)، ولو مفيش نت نفتح النسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        var res = await fetch(req);
        if (res && res.ok) {
          var c = await caches.open(VERSION);
          c.put('./index.html', res.clone());
        }
        return res;
      } catch (err) {
        var c2 = await caches.open(VERSION);
        var hit = await c2.match('./index.html');
        if (hit) return hit;
        hit = await c2.match('./');
        if (hit) return hit;
        return new Response(
          '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الميسر</title><body style="font-family:serif;background:#faf6ec;color:#2a2118;text-align:center;padding:60px 20px"><h1 style="color:#0c4331">الميسر في غريب القرآن الكريم</h1><p>الصفحة مش محفوظة على الجهاز لسه. افتح التطبيق مرة واحدة والنت شغال، وبعد كده هيشتغل بدون إنترنت.</p></body></html>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  // بقية الملفات: من الكاش الأول
  e.respondWith((async function () {
    var c = await caches.open(VERSION);
    var hit = await c.match(req);
    if (hit) return hit;
    try {
      var res = await fetch(req);
      if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
