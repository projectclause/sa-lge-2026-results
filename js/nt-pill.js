// A fixed "News Tracker" pill on each tracker page, opening that tracker's own News Tracker
// (news-tracker.html?t=<key>). Phones and desktop: just above the search bar, at its right-hand end.
// Use: <script src="js/nt-pill.js" data-t="presidency" defer></script>
(function () {
  "use strict";
  const me = document.currentScript;
  const key = (me && me.dataset.t) || "coalitions";
  const go = () => {
    if (document.querySelector(".ntp")) return;
    const st = document.createElement("style");
    st.textContent = `
      .ntp { position: fixed; z-index: 61; display: inline-flex; align-items: center; gap: 8px; padding: 9px 15px 9px 11px; border-radius: 999px; background: #17203a; color: #fff; font: 700 13.5px/1 "DM Sans", system-ui, sans-serif; text-decoration: none; box-shadow: 0 6px 18px rgba(0,0,0,.22); white-space: nowrap; }
      .ntp img { width: 18px; height: 18px; filter: invert(1); }
      .ntp i { width: 7px; height: 7px; border-radius: 50%; background: #39ff14; box-shadow: 0 0 0 0 rgba(57,255,20,.6); animation: ntpBeep 2.4s infinite; }
      @keyframes ntpBeep { 0% { box-shadow: 0 0 0 0 rgba(57,255,20,.6); } 70% { box-shadow: 0 0 0 7px rgba(57,255,20,0); } 100% { box-shadow: 0 0 0 0 rgba(57,255,20,0); } }
      @media (prefers-reduced-motion: reduce) { .ntp i { animation: none; } }
      @media (hover: hover) { .ntp:hover { background: #222d4d; } }
      @media (min-width: 721px) { .ntp { padding: 10px 17px 10px 13px; font-size: 14px; } }
      .ntp { right: 16px; bottom: 84px; }
      @media print { .ntp { display: none; } }`;
    document.head.appendChild(st);
    const a = document.createElement("a");
    a.className = "ntp"; a.href = `news-tracker.html?t=${encodeURIComponent(key)}`;
    a.setAttribute("aria-label", "Open the News Tracker for this story");
    a.innerHTML = `<img loading="lazy" decoding="async" src="assets/news-tracker-icon.svg" alt="">Go To News Tracker<i aria-hidden="true"></i>`;
    document.body.appendChild(a);
    // phones and desktop: sit above the search bar, lined up with its right-hand end (and above the story card when one shows)
    const place = () => {
      const ask = document.querySelector(".ask");
      let top = window.innerHeight - 16, right = 16;
      if (ask && getComputedStyle(ask).display !== "none") {
        const ar = ask.getBoundingClientRect();
        if (ar.width) right = Math.max(8, Math.round(window.innerWidth - ar.right));
        [...ask.children].forEach((c) => { const r = c.getBoundingClientRect(); const cs = getComputedStyle(c); if (r.height && cs.visibility !== "hidden" && +cs.opacity > 0.05 && r.top < top) top = r.top; });
      }
      a.style.right = right + "px";
      a.style.bottom = Math.round(window.innerHeight - top + 10) + "px";
    };
    let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    place(); addEventListener("resize", soon); addEventListener("scroll", soon, { passive: true });
    setInterval(place, 700);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
})();
