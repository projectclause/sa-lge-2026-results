// GNU page: a floating News Tracker button just above the ask bar, opening the GNU News Tracker (gnu-news-tracker.html).
(function () {
  "use strict";
  const add = () => {
    const ask = document.querySelector(".ask"); if (!ask) return false;
    if (ask.querySelector(".gnt-fab")) return true;
    const a = document.createElement("a");
    a.className = "gnt-fab"; a.href = "news-tracker.html?t=gnu";
    a.setAttribute("aria-label", "Open the GNU News Tracker"); a.title = "GNU News Tracker";
    a.innerHTML = '<img loading="lazy" decoding="async" src="assets/news-tracker-icon.svg" alt="" width="22" height="22"><span>GNU News Tracker</span>';
    ask.insertBefore(a, ask.querySelector(".ask-thread") || ask.firstChild);
    // stays put above the search bar for the whole page (no hiding on scroll)
    return true;
  };
  if (!add()) { const mo = new MutationObserver(() => { if (add()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
