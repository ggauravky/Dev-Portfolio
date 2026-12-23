// ============================================================
// Gaurav Kumar Yadav Portfolio - Production Service Worker
// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// ============================================================

'use strict';

// v8: favicons and app icons became the portrait; a new name drops the old
// cache-first copies of /favicon.ico, /icon-*.png and /apple-touch-icon.png.
const CACHE_NAME = 'portfolio-offline-v8';

// Minimal critical assets required to show the offline page
// (favicon.svg is still the connectivity probe in offline.html).
const PRECACHE_URLS = [
  '/offline.html',
  '/favicon.svg',
  '/favicon-32.png',
];

// Patterns that MUST NOT be cached and must always go directly to network
const NETWORK_ONLY_PATTERNS = [
  /^\/@vite(?:\/|$)/,
  /^\/@react-refresh$/,
  /^\/node_modules\//,
  /^\/src\//,
  /^\/api\//,
  /^\/backend\//,
  /^\/llms(-full)?\.txt$/,
  /^\/openapi\.json$/,
  /^\/.well-known\//,
  /^\/robots\.txt$/,
  /^\/sitemap\.xml$/,
  /^\/umami\//,
  // Vercel BotID's challenge: a new script every time, never cached (D-200).
  /^\/149e9513-01fa-4fb0-aad4-566afd725d1b\//,
];

// ─────────────────────────────────────────────────────────────
// INSTALL: Precache offline page and activate immediately
// ─────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch((err) => {
        console.error('[SW] Install precache failed:', err);
      })
  );
});

// ─────────────────────────────────────────────────────────────
// ACTIVATE: Clean up stale caches and take immediate control
// ─────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            // Routine housekeeping: not logged (D-173).
            .map((staleName) => caches.delete(staleName))
        );
      })
      .then(() => self.clients.claim())
  );
});

// ─────────────────────────────────────────────────────────────
// FETCH: Route-specific handling
// ─────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Only handle GET requests
  if (request.method !== 'GET') return;

  // 2. Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // 3. Network-only: APIs, agent discovery, analytics
  if (NETWORK_ONLY_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
    return;
  }

  // 4. Navigation requests (HTML documents)
  // Network first -> on ANY network failure -> return cached /offline.html
  // Valid HTTP status codes (200, 404, 500) are returned directly AS-IS.
  const isNavigation =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    (request.headers.get('accept') && request.headers.get('accept').includes('text/html'));

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          return networkResponse;
        })
        // Offline is an expected state, not an error: the offline page says so (D-173).
        .catch(async () => {
          const cachedOffline = await caches.match('/offline.html');
          if (cachedOffline) {
            return cachedOffline;
          }
          return new Response(
            '<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>You\'re Offline</title></head><body style="background:#0E0D0B;color:#EDEAE3;font-family:Georgia,serif;padding:2rem;text-align:center"><h1>You\'re Offline</h1><p>Check your internet connection and <a href="/" style="color:#EDEAE3">try again</a>.</p></body></html>',
            {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          );
        })
    );
    return;
  }

  // 5. Static assets (JS chunks, CSS, images, fonts)
  // Cache-first with network fallback
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/manifest.json' ||
    /\.(js|css|png|jpg|jpeg|webp|avif|svg|woff2?|ttf|ico)$/.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache).catch(() => {});
              });
            }
            return networkResponse;
          })
          .catch(() => {
            return new Response('', { status: 503, statusText: 'Service Unavailable' });
          });
      })
    );
    return;
  }
});
