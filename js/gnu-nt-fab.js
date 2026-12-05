// GNU page: a floating News Tracker button just above the ask bar, opening the GNU News Tracker (gnu-news-tracker.html).
(function () {
  "use strict";
  const add = () => {
    const ask = document.querySelector(".ask"); if (!ask) return false;
    if (ask.querySelector(".gnt-fab")) return true;
    const a = document.createElement("a");
    a.className = "gnt-fab"; a.href = "gnu-news-tracker.html";
    a.setAttribute("aria-label", "Open the GNU News Tracker"); a.title = "GNU News Tracker";
    a.innerHTML = '<img src="assets/news-tracker-icon.svg" alt="" width="22" height="22"><span>GNU News Tracker</span>';
    ask.insertBefore(a, ask.querySelector(".ask-thread") || ask.firstChild);
    // phones: tuck it away while scrolling down, as the notification card does
    let lastY = scrollY;
    addEventListener("scroll", () => { const y = scrollY; if (innerWidth <= 720) a.classList.toggle("gnt-hide", y > lastY + 4 && y > 200 ? true : y < lastY - 4 || y < 200 ? false : a.classList.contains("gnt-hide")); lastY = y; }, { passive: true });
    return true;
  };
  if (!add()) { const mo = new MutationObserver(() => { if (add()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
