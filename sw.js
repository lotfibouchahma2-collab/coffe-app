// sw.js - Service Worker for Coffee Manager PWA
const CACHE_NAME = 'cafe-manager-cache-v2';
const ASSETS_TO_CACHE = [
    'index.html',
    'style.css',
    'app.js',
    'manifest.json',
    'icon.svg'
];

// تثبيت ملف الخدمات وكشّ الأصول
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('كشّ أصول التطبيق للعمل دون اتصال بالإنترنت...');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// تفعيل ملف الخدمات وحذف الكاش القديم
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        console.log('حذف ملفات الكاش القديمة المستهلكة:', key);
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// اعتراض الطلبات البرمجية لتشغيل التطبيق بدون إنترنت (Offline-First)
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                // استرجاع الكاش إذا كان موجوداً، أو جلب الملف من الشبكة
                return cachedResponse || fetch(event.request);
            })
    );
});
