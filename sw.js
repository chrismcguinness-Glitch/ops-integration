/* Foodhub KPI dashboard service worker v5.8
   - index.html: network first (always the latest version online), cached copy offline
   - icons, manifest and the Supabase library: served from cache, refreshed in the background
   - Supabase data, sign-in and email calls are never cached */
const CACHE = "foodhub-kpi-v6.0e";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon-32.png"];
const CDN = ["cdn.jsdelivr.net"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("foodhub-kpi-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !CDN.includes(url.hostname)) return; // Supabase and everything else: straight to the network
  if (same && /\/zoho\.html$/.test(url.pathname)) return; // Zoho sign-in return page: always from the network, never cached
  const isPage = req.mode === "navigate" || (same && /\/(index\.html)?$/.test(url.pathname));
  if (isPage) {
    // v5.8: ask GitHub for the newest copy every time (skips the browser's 10-minute cache)
    e.respondWith(fetch(url.pathname.endsWith("/") || url.pathname.endsWith("index.html") ? new Request(req.url, { cache: "no-cache", credentials: "same-origin" }) : req).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); }
      return r;
    }).catch(() => caches.match("./index.html").then(r => r || caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => {
      if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
