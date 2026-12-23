/**
 * Grand Group — service worker.
 *
 * What it does, by request type:
 *
 * - Build assets (`/_next/static/…`) — cache first. Their names are content
 *   hashes, so a cached copy can never be stale.
 * - Images and fonts — stale-while-revalidate: shown instantly from the cache,
 *   refreshed in the background. Capped, so the cache cannot grow unbounded.
 * - Page navigations — network first. A public storefront page that loads is
 *   kept, so it opens again offline; if the network fails and nothing is
 *   cached, the visitor gets `/offline.html` instead of the browser's error.
 *
 * What it deliberately leaves alone: anything that is not a GET (forms, server
 * actions), the RSC payloads Next fetches during client navigation (they
 * depend on the session and on the build), route handlers under `/api/`, and
 * every account, admin, cart and auth page — those are never written to the
 * cache, so nothing private is stored on the device.
 *
 * Bump VERSION to retire every cache on the next visit.
 */
const VERSION = "grand-v1";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const IMAGE_CACHE = `${VERSION}-images`;

const OFFLINE_URL = "/offline.html";

const PRECACHE = [
  OFFLINE_URL,
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/hero-backdrop.svg",
];

/** Locale-stripped prefixes whose pages are never cached. */
const PRIVATE_PREFIXES = [
  "/admin",
  "/account",
  "/cart",
  "/checkout",
  "/orders",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

const MAX_PAGES = 40;
const MAX_IMAGES = 160;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      // The first install takes over straight away; later updates wait for
      // the page to ask (see the "SKIP_WAITING" message below), so a visitor
      // is never switched to a new version mid-session without being told.
      .then(() => (self.registration.active ? undefined : self.skipWaiting())),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => !name.startsWith(VERSION)).map((name) => caches.delete(name)),
      );
      // Lets the network request for a navigation start while the worker is
      // still booting, instead of after.
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable();
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Client-side navigations in the App Router fetch an RSC payload, marked by
  // a header and a `_rsc` query. Those are the network's business.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;
  if (sameOrigin && url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    if (!sameOrigin) return;
    event.respondWith(handleNavigation(event));
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Cross-origin requests (the object store's presigned URLs) go straight to
  // the network: their signatures change, so a cached copy would never match.
  if (!sameOrigin) return;

  if (
    request.destination === "image" ||
    request.destination === "font" ||
    url.pathname.startsWith("/_next/image")
  ) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGES));
    return;
  }

  if (PRECACHE.includes(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
});

async function handleNavigation(event) {
  const { request } = event;
  const url = new URL(request.url);

  try {
    const preloaded = await event.preloadResponse;
    const response = preloaded || (await fetch(request));

    if (response.ok && !response.redirected && isPublicPage(url)) {
      const copy = response.clone();
      event.waitUntil(
        caches.open(PAGE_CACHE).then(async (cache) => {
          await cache.put(request, copy);
          await trim(cache, MAX_PAGES);
        }),
      );
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreVary: true });
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    return offline || Response.error();
  }
}

function isPublicPage(url) {
  if (url.origin !== self.location.origin) return false;
  // `/ar/shop` → `/shop`
  const route = url.pathname.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
  return !PRIVATE_PREFIXES.some((prefix) => route === prefix || route.startsWith(`${prefix}/`));
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then(async (response) => {
      // Only readable responses. Opaque cross-origin ones are skipped: the
      // browser pads each to megabytes of quota, and a presigned URL changes
      // with every signature anyway. Product photos reach the cache through
      // `/_next/image`, which is same-origin.
      if (response.ok) {
        await cache.put(request, response.clone());
        await trim(cache, limit);
      }
      return response;
    })
    .catch(() => cached || Response.error());

  return cached || network;
}

/** Drops the oldest entries until the cache is within its limit. */
async function trim(cache, limit) {
  const keys = await cache.keys();
  if (keys.length <= limit) return;
  await Promise.all(keys.slice(0, keys.length - limit).map((key) => cache.delete(key)));
}
