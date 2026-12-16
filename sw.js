// Preamble service worker: keeps the slow-changing parts of the site on the reader's device.
//  - Photos, logos and fonts: shown from the device at once, refreshed in the background for the next visit.
//  - Scripts and stylesheets with a ?v= version: kept until the version changes (a new version is a new file).
//  - Pages: always asked from the network first, so a published change shows straight away; the device copy is
//    used only when the network is down or takes more than 4 seconds.
//  - Data files (data/*.json) are never touched here: they always come fresh from the server.
const V = "pre-2"; // bump to clear every device copy
const STATIC = V + "-static", PAGES = V + "-pages";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(V + "-")).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const trim = async (name, max) => {
  const c = await caches.open(name), ks = await c.keys();
  for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]);
};

const fresh = async (req) => { // stale-while-revalidate
  const c = await caches.open(STATIC), hit = await c.match(req);
  const net = fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()).then(() => trim(STATIC, 900)); return r; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
};
const kept = async (req) => { // cache first
  const c = await caches.open(STATIC), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
};
const page = async (req) => { // network first, device copy as a fallback
  const c = await caches.open(PAGES);
  const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then((r) => { if (r.ok) c.put(req, r.clone()).then(() => trim(PAGES, 60)); return r; }); // always check the server, never a stale browser copy
  try {
    return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4000))]);
  } catch (e) {
    const hit = await c.match(req, { ignoreSearch: false });
    if (hit) return hit;
    return net;
  }
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (u.pathname.startsWith("/data/")) return;
    if (req.mode === "navigate") return e.respondWith(page(req));
    if (/\.(woff2?)$/.test(u.pathname)) return e.respondWith(kept(req));
    if (/\.(js|css)$/.test(u.pathname)) return e.respondWith(u.searchParams.has("v") ? kept(req) : fresh(req));
    if (u.pathname.startsWith("/assets/") && /\.(jpe?g|png|webp|svg|gif|avif)$/i.test(u.pathname)) return e.respondWith(fresh(req));
    return;
  }
  if (u.hostname === "fonts.gstatic.com") return e.respondWith(kept(req));
});
