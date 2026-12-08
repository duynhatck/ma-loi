// Lưu sẵn app để mở được khi không có mạng.
// Sửa index.html hoặc config.js thì tăng VERSION (tml-v2, tml-v3…) để máy nhân viên nhận bản mới.
const VERSION = 'tml-v3';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // dữ liệu Google: app tự xử lý
  if (url.pathname.endsWith('/admin.html')) return;                          // trang quản trị: không lưu offline
  if (url.pathname.endsWith('/config.js')) {                                  // config: luôn lấy bản mới nhất khi có mạng
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put('config.js', cp)); } return r; })
      .catch(() => caches.match('config.js')));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = e.request.mode === 'navigate' ? 'index.html' : e.request;
    const hit = await cache.match(key);
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; }).catch(() => hit);
    return hit || net;      // trả bản đã lưu ngay, cập nhật ngầm
  }));
});
