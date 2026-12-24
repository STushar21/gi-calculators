/* Offline support. Always tries the internet first, so updates show up straight away. */
const CACHE = "gi-calculators";
const FILES = ["./", "index.html", "accessibility.html", "css/styles.css", "js/polyp-logic.js", "js/polyp-page.js", "js/elder-logic.js", "js/elder-page.js", "js/report-logic.js", "js/ibd-logic.js", "js/dysphagia-logic.js", "js/ida-logic.js", "js/tools-page.js", "js/ibd-page.js", "js/dysphagia-page.js", "js/ida-page.js", "js/report-page.js", "js/app.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
