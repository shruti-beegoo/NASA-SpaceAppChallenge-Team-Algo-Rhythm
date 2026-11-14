const CACHE_NAME = "astrapulse-v4";
const APP_SHELL = [
  "/",
  "/dashboard",
  "/dashboard/skin",
  "/dashboard/exercise",
  "/dashboard/wellness",
  "/dashboard/environment",
  "/manifest.webmanifest",
  "/images/mars-horizon.jpg",
  "/images/floating-astronaut.png",
];
const APP_SHELL_PATHS = new Set(APP_SHELL);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Next.js build assets must always come from Next.js. Caching these files can
  // pair new server HTML with an old client bundle and cause hydration errors.
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/_next/") ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && APP_SHELL_PATHS.has(url.pathname)) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy)),
            );
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(url.pathname)) || (await caches.match("/"));
        }),
    );
    return;
  }

  if (!APP_SHELL_PATHS.has(url.pathname)) return;

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request)),
  );
});
