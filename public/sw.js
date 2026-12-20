/*
 * Pages hold private data, so they are never cached: without a network the
 * worker only shows the offline page. Change the version of SHELL_CACHE when
 * a file in SHELL_FILES changes.
 */
const SHELL_CACHE = 'delox-shell-v1';
const ASSET_CACHE = 'delox-assets-v1';
const OFFLINE_URL = '/offline.html';
const SHELL_FILES = [OFFLINE_URL, '/icons/icon.svg'];
const MAX_ASSETS = 120;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(SHELL_CACHE)
            .then((cache) =>
                cache.addAll(
                    SHELL_FILES.map(
                        (url) => new Request(url, { cache: 'reload' }),
                    ),
                ),
            )
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) =>
                Promise.all(
                    names
                        .filter(
                            (name) =>
                                name.startsWith('delox-') &&
                                name !== SHELL_CACHE &&
                                name !== ASSET_CACHE,
                        )
                        .map((name) => caches.delete(name)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

/** Build files carry a content hash in their name, so a cached copy never goes stale. */
async function assetResponse(request) {
    const cache = await caches.open(ASSET_CACHE);
    const cached = await cache.match(request);

    if (cached) {
        return cached;
    }

    const response = await fetch(request);

    if (response.ok) {
        await cache.put(request, response.clone());

        const keys = await cache.keys();
        await Promise.all(
            keys
                .slice(0, Math.max(0, keys.length - MAX_ASSETS))
                .map((key) => cache.delete(key)),
        );
    }

    return response;
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() => caches.match(OFFLINE_URL)),
        );
    } else if (url.pathname.startsWith('/build/assets/')) {
        event.respondWith(assetResponse(request));
    } else if (SHELL_FILES.includes(url.pathname)) {
        event.respondWith(
            fetch(request).catch(() => caches.match(url.pathname)),
        );
    }
});

/** Safari withdraws the permission when a push stays hidden; other browsers let an open app skip it. */
const mustAlwaysNotify =
    navigator.userAgent.includes('AppleWebKit') &&
    !/Chrome|Chromium/.test(navigator.userAgent);

const openWindows = () =>
    self.clients.matchAll({ type: 'window', includeUncontrolled: true });

self.addEventListener('push', (event) => {
    if (!event.data) {
        return;
    }

    const { title, ...options } = event.data.json();

    event.waitUntil(
        openWindows().then((windows) => {
            const appInUse = windows.some(
                (client) =>
                    client.focused && client.visibilityState === 'visible',
            );

            return appInUse && !mustAlwaysNotify
                ? undefined
                : self.registration.showNotification(title, options);
        }),
    );
});

self.addEventListener('notificationclick', (event) => {
    const url = new URL(
        event.notification.data?.url ?? '/',
        self.location.origin,
    ).href;

    event.notification.close();
    event.waitUntil(
        openWindows().then(async (windows) => {
            for (const client of windows) {
                try {
                    await client.focus();
                    await client.navigate(url);

                    return;
                } catch {
                    // This window cannot be reused, so the next one is tried.
                }
            }

            await self.clients.openWindow(url);
        }),
    );
});
