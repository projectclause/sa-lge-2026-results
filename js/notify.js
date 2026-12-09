// A phone-style notification above the ask bar, rotating every 5 seconds: the six most recently updated
// Coalitions Tracker stories, newest first (home page; Coalitions page on phones only).
// The cards are rebuilt every hour (and whenever the tracker refreshes its data), so a page left open shows new pieces.
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const onCo = !!document.querySelector(".pl"); // the Coalitions page
  const phone = window.matchMedia("(max-width: 720px)").matches;
  if (onCo && !phone) return;
  let closed = false; try { closed = sessionStorage.getItem("nt-closed") === "1"; } catch (e) {}
  if (closed) return;

  // one card per story: the six most recently updated Coalitions Tracker stories, newest first. A story's date is its
  // newest report or piece; on the same day, the story with more reports that day goes first. Rebuilt whenever the
  // data refreshes, so the cards always follow the latest stories.
  const TOP = 6;
  function build(D) {
    const byId = new Map(D.items.map((i) => [i.id, i]));
    const cards = D.events.map((e) => {
      const its = (e.items || []).map((id) => byId.get(id)).filter(Boolean);
      const dates = its.map((i) => i.d).concat((e.coverage || []).map((c) => c.d)).filter(Boolean).sort();
      const upd = dates[dates.length - 1]; if (!upd || !e.h) return null;
      const that = dates.filter((d) => d === upd).length;
      // the face on the card: whoever wrote the story's newest piece (with a photo)
      const lead = its.filter((i) => D.journalists[i.j] && D.journalists[i.j].img).sort((a, b) => b.d.localeCompare(a.d))[0];
      const srcs = [...new Set(its.slice().sort((a, b) => (b.d || "").localeCompare(a.d || "")).map((i) => i.src).filter(Boolean))];
      return { k: e.id, e, upd, that, srcs, p: lead ? D.journalists[lead.j] : null, href: "coalitions.html#" + e.id };
    }).filter(Boolean);
    cards.sort((a, b) => b.upd.localeCompare(a.upd) || b.that - a.that);
    return cards.slice(0, TOP);
  }

  function start(ask, D) {
    const cards = build(D);
    if (!cards.length) return;
    const box = document.createElement("div");
    box.className = "nt"; box.setAttribute("aria-live", "polite");
    ask.insertBefore(box, ask.firstChild);
    let i = 0, timer = null, paused = false;
    const html = (c) => `
      <a class="nt-card" href="${c.href}" data-k="${c.k}">
        ${c.p ? `<img class="nt-ph" src="${c.p.img}" alt="">` : `<img class="nt-ph nt-ph-ic" src="assets/news-tracker-icon.svg" alt="">`}
        <span class="nt-t">
          <span class="nt-top"><b>${esc(c.e.cat || "Coalitions")}</b><span>${esc(c.e.place || "")}</span><time>${day(c.upd)}</time></span>
          <span class="nt-h">${esc(c.e.h)}</span>
          <span class="nt-s">${esc(c.e.dek || "")}</span>
          <span class="nt-more"><span class="nt-src">${esc((c.srcs || []).slice(0, 3).join(" · "))}</span><span class="nt-go">Open story →</span></span>
        </span>
      </a>
      <span class="nt-app">Coalitions Tracker · Latest Stories</span>
      <button type="button" class="nt-x" aria-label="Hide these updates">×</button>`;
    const show = () => {
      const old = box.querySelector(".nt-in");
      const el = document.createElement("div"); el.className = "nt-in"; el.innerHTML = html(cards[i]);
      box.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
      if (old) { old.classList.remove("on"); old.classList.add("out"); setTimeout(() => old.remove(), 450); }
      el.querySelector(".nt-x").onclick = (e) => { e.preventDefault(); box.remove(); clearInterval(timer); try { sessionStorage.setItem("nt-closed", "1"); } catch (er) {} };
      i = (i + 1) % cards.length;
    };
    show();
    // design samples (?nt=a|b|c): the first tap reveals the whole headline in place; "Open story" then follows the link
    const ND = (new URLSearchParams(location.search).get("nt") || window.NT_DESIGN || "").toLowerCase();
    if (/^[abc]$/.test(ND) && !onCo) {
      box.classList.add("nt-d" + ND);
      const st = document.createElement("style");
      st.textContent = `
        .nt .nt-more { display: none; }
        .nt.nt-open { height: auto !important; }
        .nt.nt-open .nt-in { position: relative !important; inset: auto !important; transform: none !important; opacity: 1 !important; }
        .nt.nt-open .nt-in.out { display: none; }
        .nt.nt-open .nt-card { height: auto; align-items: flex-start; }
        .nt.nt-open .nt-h { white-space: normal; overflow: visible; font-size: 17px; line-height: 1.28; }
        .nt.nt-open .nt-s { -webkit-line-clamp: 3; margin-top: 4px; }
        .nt.nt-open .nt-more { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 8px; font-size: 11.5px; }
        .nt-src { color: var(--muted, #666); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .nt-go { flex: none; font-weight: 800; padding: 6px 12px; border-radius: 999px; }
        /* A: expand in place, neon edge, sky-blue button */
        .nt-da.nt-open .nt-card { border: 1px solid #39ff14; box-shadow: inset 4px 0 0 #39ff14, 0 10px 30px rgba(0,0,0,.12); }
        .nt-da.nt-open .nt-top b { color: #0a8f00; }
        .nt-da .nt-go { background: #38bdf8; color: #04263a; }
        /* B: dark spotlight with neon glow */
        .nt-db.nt-open .nt-card { background: #0b0f14; color: #fff; border: 1.5px solid #39ff14; box-shadow: 0 0 0 3px rgba(57,255,20,.18), 0 0 24px rgba(57,255,20,.45); }
        .nt-db.nt-open .nt-h { color: #fff; font-size: 19px; }
        .nt-db.nt-open .nt-s, .nt-db.nt-open .nt-top, .nt-db.nt-open .nt-src { color: #c9d3dd; }
        .nt-db.nt-open .nt-top b { color: #39ff14; }
        .nt-db.nt-open .nt-top time { color: #7dd3fc; }
        .nt-db .nt-go { background: transparent; color: #7dd3fc; box-shadow: inset 0 0 0 1.5px #38bdf8; }
        .nt-db.nt-open .nt-app { background: #39ff14; color: #000; }
        .nt-db.nt-open .nt-x { background: #1c242d; color: #fff; }
        /* C: sky-blue header strip, neon time, story dots */
        .nt-dc.nt-open .nt-card { padding-top: 34px; border: 1px solid #bae6fd; background: linear-gradient(#38bdf8 0 26px, #fff 26px); }
        .nt-dc.nt-open .nt-app { top: 6px; left: 14px; background: transparent; color: #04263a; font-size: 11px; padding: 0; }
        .nt-dc.nt-open .nt-x { top: 2px; background: rgba(255,255,255,.6); color: #04263a; }
        .nt-dc.nt-open .nt-top time { background: #39ff14; color: #000; font-weight: 800; padding: 0 6px; border-radius: 6px; }
        .nt-dc .nt-go { background: #0b0f14; color: #39ff14; }
        .nt-dots { display: none; }
        .nt-dc.nt-open .nt-dots { display: flex; gap: 5px; padding: 10px 0 0; }
        .nt-dots i { width: 6px; height: 6px; border-radius: 50%; background: #cbd5e1; }
        .nt-dots i.on { background: #38bdf8; width: 16px; border-radius: 3px; }
      `;
      document.head.appendChild(st);
      box.addEventListener("click", (e) => {
        const card = e.target.closest(".nt-card"); if (!card) return;
        if (e.target.closest(".nt-go") && box.classList.contains("nt-open")) return; // follow the link
        if (!box.classList.contains("nt-open")) {
          e.preventDefault(); box.classList.add("nt-open"); paused = true;
          if (ND === "c") { const at = cards.findIndex((c) => c.k === card.dataset.k); const d = document.createElement("div"); d.className = "nt-dots"; d.innerHTML = cards.map((_, j) => `<i class="${j === at ? "on" : ""}"></i>`).join(""); card.querySelector(".nt-t").appendChild(d); }
        } else if (!e.target.closest(".nt-go")) { e.preventDefault(); box.classList.remove("nt-open"); paused = false; box.querySelectorAll(".nt-dots").forEach((d) => d.remove()); }
      }, true);
    }
    // on the Coalitions page: a tap opens that story in place
    if (onCo) box.addEventListener("click", (e) => {
      const card = e.target.closest(".nt-card"); if (!card) return;
      e.preventDefault(); location.hash = card.dataset.k; window.scrollTo({ top: 0 });
    });
    // phones: tuck the card away while scrolling down, bring it back on scroll up or near the top
    let lastY = window.scrollY;
    addEventListener("scroll", () => { const y = window.scrollY; if (window.innerWidth <= 720) box.classList.toggle("nt-hide", y > lastY + 4 && y > 200 ? true : y < lastY - 4 || y < 200 ? false : box.classList.contains("nt-hide")); lastY = y; }, { passive: true });
    timer = setInterval(() => { if (!paused && !document.hidden) show(); }, 5000);
    // new data: swap in the new cards and start again from the newest piece
    const swap = (d) => { const next = build(d); if (!next.length || !box.isConnected) return; const was = JSON.stringify(cards.map((c) => c.k + c.upd)); cards.splice(0, cards.length, ...next); if (JSON.stringify(next.map((c) => c.k + c.upd)) !== was) { i = 0; show(); } };
    document.addEventListener("pl-data", (e) => swap(e.detail)); // the Coalitions page refreshed
    if (!onCo) setInterval(() => { if (!document.hidden) load().then(swap).catch(() => {}); }, 36e5); // elsewhere: check hourly
    box.addEventListener("mouseenter", () => paused = true);
    box.addEventListener("mouseleave", () => paused = false);
    box.addEventListener("focusin", () => paused = true);
    box.addEventListener("focusout", () => paused = false);
  }

  const wait = (n) => { const ask = document.querySelector(".ask"); if (ask) return Promise.resolve(ask); return n > 0 ? new Promise((r) => setTimeout(r, 100)).then(() => wait(n - 1)) : Promise.reject(); };
  const load = () => window.PreambleFeed ? PreambleFeed.load() : fetch("data/coalition-feed.json", { cache: "no-cache" }).then((r) => r.json());
  // the tracker feed is large: fetch it only once the page itself has loaded and the browser is idle
  const idle = () => new Promise((r) => { const go = () => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : setTimeout(r, 1500)); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); });
  idle().then(() => Promise.all([wait(50), load()])).then(([ask, D]) => start(ask, D)).catch(() => {});
})();
