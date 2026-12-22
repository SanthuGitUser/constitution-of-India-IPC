// Offline support. Hashed build assets are cached on first use; the page and the law data
// are fetched fresh when online and served from the cache when offline.
const CACHE = "indian-law-v1";
const SHELL = ["./", "index.html", "favicon.svg", "manifest.webmanifest", "data/manifest.json", "data/search-index.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);

  if (url.pathname.includes("/assets/")) {
    // content-hashed: cache first
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  // page and data: network first, cache as fallback
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req.mode === "navigate" ? "index.html" : req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req.mode === "navigate" ? "index.html" : req, { ignoreSearch: req.mode === "navigate" }),
      ),
  );
});
