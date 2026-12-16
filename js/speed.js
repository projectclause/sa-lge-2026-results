// Preamble speed layer: the first script on every page. It
//  1. serves DM Sans from this site (no trip to Google) and preloads the main file;
//  2. lets each data file download once per page: the cache-busting ?v= is dropped, the browser asks the server
//     whether its copy is still current (a tiny "not modified" reply when it is), and every script on the page
//     shares that one download for a minute;
//  3. gets the next page ready before the click: Chrome prerenders a link the reader is about to open, other
//     browsers fetch it into the cache on hover or touch;
//  4. cross-fades between pages where the browser can;
//  5. registers sw.js, which keeps photos, fonts and versioned scripts on the device for the next visit.
(function () {
  var d = document, h = d.head || d.documentElement;
  var st = d.createElement("style");
  st.textContent = "@font-face{font-family:'DM Sans';font-style:italic;font-weight:400;font-display:swap;src:url(/assets/fonts/dmsans-italic-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF}@font-face{font-family:'DM Sans';font-style:italic;font-weight:400;font-display:swap;src:url(/assets/fonts/dmsans-italic-latin.woff2) format('woff2');unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}@font-face{font-family:'DM Sans';font-style:normal;font-weight:400 800;font-display:swap;src:url(/assets/fonts/dmsans-normal-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF}@font-face{font-family:'DM Sans';font-style:normal;font-weight:400 800;font-display:swap;src:url(/assets/fonts/dmsans-normal-latin.woff2) format('woff2');unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}" +
    "@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.16s}}";
  h.appendChild(st);
  var pl = d.createElement("link"); pl.rel = "preload"; pl.as = "font"; pl.type = "font/woff2"; pl.crossOrigin = "anonymous";
  pl.href = "/assets/fonts/dmsans-normal-latin.woff2"; h.appendChild(pl);

  // 2. one download per data file per page
  var raw = window.fetch && window.fetch.bind(window), memo = {};
  if (raw) window.fetch = function (input, init) {
    try {
      if (typeof input === "string" && (!init || !init.method || init.method === "GET") && !(init && init.body)) {
        var u = new URL(input, d.baseURI || location.href);
        if (u.origin === location.origin && /\/data\/.+\.(json|geojson)$/.test(u.pathname)) {
          u.searchParams.delete("v");
          var key = u.pathname + u.search, hit = memo[key], now = Date.now();
          if (!hit || now - hit.at > 60000) {
            hit = memo[key] = { at: now, p: raw(key, { cache: init && init.cache === "no-store" ? "no-store" : "no-cache", credentials: "same-origin" }) };
            hit.p.catch(function () { if (memo[key] === hit) delete memo[key]; });
          }
          return hit.p.then(function (r) { return r.clone(); });
        }
      }
    } catch (e) {}
    return raw(input, init);
  };

  // small copies of people photos (assets/th, made by tools/thumbs.py) for the places that show them as circles;
  // a missing copy falls back to the full photo
  var TH = /^((?:\.\.\/|\/)?)assets\/((?:journalists|journalists-cream|mayors|issues|presidency|presidential-brief|gnu|sections|faces|mayors-tracker|madlanga|saffa-people|news-tracker-blue)\/[^?#]+\.(?:jpe?g|png|webp))(\?[^#]*)?$/i;
  window.thumb = function (u) { return typeof u === "string" && TH.test(u) ? u.replace(TH, "$1assets/th/$2.webp") : u; };
  d.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && /\/assets\/th\//.test(t.src) && !t.dataset.thFull) { t.dataset.thFull = 1; t.src = t.src.replace("/assets/th/", "/assets/").replace(/\.webp$/, ""); }
  }, true);

  // 3. the next page, ready before the click
  var same = function (a) { return a && a.href && a.origin === location.origin && !a.hasAttribute("download") && a.target !== "_blank" && !/\/(data|assets)\//.test(a.pathname) && !/\.(pdf|json|xml|jpe?g|png|webp|mp3|mp4)$/i.test(a.pathname) && a.href.split("#")[0] !== location.href.split("#")[0]; };
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var sr = d.createElement("script"); sr.type = "speculationrules";
    var where = { and: [{ href_matches: "/*" }, { not: { href_matches: "/(data|assets)/*" } }, { not: { selector_matches: "[download], [target=_blank]" } }] };
    sr.textContent = JSON.stringify({ prerender: [{ where: where, eagerness: "moderate" }], prefetch: [{ where: where, eagerness: "conservative" }] });
    h.appendChild(sr);
  } else {
    var done = {}, timer = 0;
    var warm = function (a) { var u = a.href.split("#")[0]; if (done[u]) return; done[u] = 1; try { raw(u, { credentials: "same-origin", priority: "low" }).catch(function () {}); } catch (e) {} };
    d.addEventListener("mouseover", function (e) { var a = e.target.closest && e.target.closest("a"); clearTimeout(timer); if (same(a)) timer = setTimeout(function () { warm(a); }, 70); }, { passive: true });
    d.addEventListener("touchstart", function (e) { var a = e.target.closest && e.target.closest("a"); if (same(a)) warm(a); }, { passive: true });
  }

  // 5. keep photos, fonts and versioned files on the device
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () { setTimeout(function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); }, 1500); });
  }
})();
