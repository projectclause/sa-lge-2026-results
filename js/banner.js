// Site-wide notice bar, shown above everything on every page until the full launch.
// It is added the moment <body> exists, so it is there on the first paint and nothing jumps.
(function () {
  if (window.__preBanner) return; window.__preBanner = 1;
  var css = ".pre-banner{position:relative;z-index:2147483000;display:block;margin:0;padding:8px 14px;" +
    "background:#c0272d;color:#fff;text-align:center;font:600 13px/1.35 'DM Sans',system-ui,-apple-system,sans-serif;" +
    "letter-spacing:.01em}.pre-banner b{font-weight:800;white-space:nowrap}" +
    "@media (max-width:600px){.pre-banner{font-size:12px;padding:7px 10px}}" +
    "@media print{.pre-banner{display:none}}";
  var s = document.createElement("style"); s.textContent = css;
  (document.head || document.documentElement).appendChild(s);
  function add() {
    if (!document.body || document.querySelector(".pre-banner")) return !!document.body;
    var d = document.createElement("div");
    d.className = "pre-banner"; d.setAttribute("role", "status");
    d.innerHTML = "Business and Sports section under construction &middot; <b>Full launch January 01, 2027</b>";
    document.body.insertBefore(d, document.body.firstChild);
    return true;
  }
  if (!add()) {
    var mo = new MutationObserver(function () { if (add()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true });
    document.addEventListener("DOMContentLoaded", add);
  }
})();
