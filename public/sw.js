// ==================== НАСТРОЙКИ КЭШИРОВАНИЯ ====================
const CACHE_NAME = 'fitness-ai-v19';
const AUDIO_CACHE_NAME = 'fitness-ai-audio-v1';

const STATIC_CACHE_URLS = [

    '/',
    '/index.html',
    '/style.css',
    '/responsive.css',
    '/manifest.json',
    '/favicon.ico',
    '/icon-512.png'
];

// ==================== УСТАНОВКА ====================
self.addEventListener('install', event => {
    console.log('✅ Service Worker установлен');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('📦 Кэшируем статические файлы');
                return cache.addAll(STATIC_CACHE_URLS);
            })
            .then(() => self.skipWaiting())
            .catch(err => console.error('❌ Ошибка при установке:', err))
    );
});

// ==================== АКТИВАЦИЯ ====================
self.addEventListener('activate', event => {
    console.log('🔥 Service Worker активирован');

    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName.startsWith('fitness-ai-') && cacheName !== CACHE_NAME && cacheName !== AUDIO_CACHE_NAME) {
                        console.log(`🗑️ Удаляем старый кэш: ${cacheName}`);
                        return caches.delete(cacheName);
                    }
                })

            );
        }).then(() => self.clients.claim())
    );
});

// ==================== ОБРАБОТКА ЗАПРОСОВ ====================
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    // Пропускаем API-запросы (они идут напрямую на сервер)
    if (url.pathname.startsWith('/api/')) {
        return;
    }

    // Пропускаем POST, PUT, DELETE запросы
    if (event.request.method !== 'GET') {
        return;
    }

    // Пропускаем запросы к chrome-extension
    if (url.protocol === 'chrome-extension:') {
        return;
    }

    // Для аудиофайлов (.mp3) — мгновенно из офлайн-кэша или с сохранением при первом прослушивании
    if (url.pathname.endsWith('.mp3')) {
        event.respondWith(handleAudioRequest(event));
        return;
    }

    // Для статических файлов — сначала сеть, при отсутствии интернета кэш
    if (STATIC_CACHE_URLS.some(staticUrl => url.pathname === staticUrl)) {
        event.respondWith(handleStaticRequest(event));
        return;
    }

    // Для остальных GET-запросов — сеть с fallback в кэш
    event.respondWith(handleOtherRequest(event));
});

async function handleAudioRequest(event) {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const cleanUrl = new URL(event.request.url).pathname;
    const cachedResponse = await cache.match(cleanUrl);
    if (cachedResponse) {
        return cachedResponse;
    }

    try {
        // Запрашиваем файл целиком (без Range), чтобы корректно сохранить его для офлайн-режима
        const fullResponse = await fetch(cleanUrl);
        if (fullResponse && fullResponse.status === 200) {
            await cache.put(cleanUrl, fullResponse.clone());
        }
        return fullResponse;
    } catch (error) {
        return new Response('', { status: 503 });
    }
}


async function handleStaticRequest(event) {
    const cache = await caches.open(CACHE_NAME);
    try {
        const freshReq = new Request(event.request.url, { cache: 'no-store' });
        const networkResponse = await fetch(freshReq);
        if (networkResponse && networkResponse.ok) {
            await cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
    } catch (error) {
        const cachedResponse = await cache.match(event.request);
        return cachedResponse || new Response('Оффлайн режим', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }
}

async function handleOtherRequest(event) {
    const url = new URL(event.request.url);
    const isCode = /\.(js|css|html)$/i.test(url.pathname);
    try {
        const req = isCode ? new Request(event.request.url, { cache: 'no-store' }) : event.request;
        const networkResponse = await fetch(req);
        return networkResponse;
    } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(event.request);
        return cachedResponse || new Response('Оффлайн режим', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }
}

async function handleOtherRequest(event) {
    try {
        const networkResponse = await fetch(event.request);
        return networkResponse;
    } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(event.request);
        return cachedResponse || new Response('Оффлайн режим', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }
}

// ==================== ФОНОВЫЕ PUSH-УВЕДОМЛЕНИЯ ====================
self.addEventListener('push', event => {
    let payload = {
        title: 'Баланс тела',
        body: 'Новый совет на день уже ждёт тебя!',
        url: '/'
    };
    try {
        if (event.data) {
            payload = Object.assign(payload, event.data.json());
        }
    } catch (e) {
        if (event.data) payload.body = event.data.text();
    }

    event.waitUntil(
        self.registration.showNotification(payload.title, {
            body: payload.body,
            icon: '/' + 'icon-512.png',
            badge: '/' + 'icon-512.png',
            tag: 'bt-mentor-msg-' + Date.now(),
            renotify: true,
            data: { url: payload.url || '/' }
        })
    );

});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    const requestedUrl = (event.notification.data && event.notification.data.url) || '/';
    let targetUrl = self.location.origin + '/';
    try {
        const parsedUrl = new URL(requestedUrl, self.location.origin);
        if (parsedUrl.origin === self.location.origin) targetUrl = parsedUrl.href;
    } catch (error) {}

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
            const appClient = clientList.find((client) => {
                try { return new URL(client.url).origin === self.location.origin; }
                catch (error) { return false; }
            });
            if (appClient) {
                try { appClient.postMessage({ type: 'OPEN_PUSH_URL', url: targetUrl }); } catch (e) {}
                const navigate = typeof appClient.navigate === 'function'
                    ? appClient.navigate(targetUrl)
                    : Promise.resolve();
                return Promise.resolve(navigate).then(() => appClient.focus());
            }

            if (clients.openWindow) return clients.openWindow(targetUrl);
        })
    );
});
