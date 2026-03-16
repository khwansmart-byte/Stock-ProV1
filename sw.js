const CACHE_NAME = 'stock-pro-v18-2-logistics';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;600;800&display=swap'
];

// 1. ติดตั้ง Service Worker และเก็บ Cache ระบบ
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('StockPro v18.2: System assets cached');
      return cache.addAll(ASSETS);
    })
  );
});

// 2. จัดการการดึงข้อมูล (Fetch Strategy)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // ข้อมูลจาก Google Sheets (API): ห้ามแคชเพื่อให้ยอดสต็อกเป็น Real-time 100%
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // ไฟล์ระบบ: ใช้กลยุทธ์ Stale-while-revalidate (แสดงผลทันใจ แอบอัปเดตเบื้องหลัง)
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, networkResponse.clone());
          });
        }
        return networkResponse;
      });
      return cachedResponse || fetchPromise;
    })
  );
});

// 3. ล้างแคชเวอร์ชันเก่าทิ้งเมื่อเปิดใช้งานเวอร์ชันใหม่
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});