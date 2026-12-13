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
  const TOP = 8;
  // every tracker's stories (home page and Beta): the same card for each story, newest story first across all trackers
  const TRK = [
    ["Presidency", "presidency.html", "data/presidency.json"],
    ["GNU", "gnu.html", "data/gnu.json"],
    ["US–SA Relations", "us-sa-relations.html", "data/issues/us-sa.json"],
    ["Mayors Tracker", "mayors-tracker.html", "data/mayors-tracker.json"],
    ["Mbalula v Dlamini-Zuma", "mbalula-v-dlamini-zuma.html", "data/issues/mbalula-ndz.json"],
    ["SA at WEF", "sa-wef.html", "data/sa-wef.json"],
  ];
  function buildTracker([tn, page], X) {
    const P = {};
    ["president", "deputy", "minister"].forEach((k) => { if (X[k] && X[k].k) P[X[k].k] = X[k]; });
    ["people", "mayors", "team", "former"].forEach((k) => { if (Array.isArray(X[k])) X[k].forEach((p) => { if (p.k) P[p.k] = p; }); });
    if (X.team && Array.isArray(X.team.people)) X.team.people.forEach((p) => { if (p.k) P[p.k] = p; });
    const rep = {}; (X.reports || []).forEach((r) => { rep[r.id] = r; });
    return (X.stories || []).map((st) => {
      const rs = (st.r || []).map((id) => rep[id]).filter((r) => r && (r.d || r.t));
      if (!rs.length || !st.h) return null;
      const when = (r) => r.t || ((r.d || "") + "T12:00:00Z");
      rs.sort((a, b) => when(b).localeCompare(when(a)));
      const upd = (rs[0].d || rs[0].t).slice(0, 10);
      const that = rs.filter((r) => (r.d || r.t).slice(0, 10) === upd).length;
      // the face on the card: the person named most in the story's newest reports (with a photo)
      const n = {}; rs.slice(0, 6).forEach((r) => (r.who || []).forEach((k) => { if (P[k] && P[k].img) n[k] = (n[k] || 0) + 1; }));
      const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
      return { k: tn + ":" + st.id, tn, e: { cat: st.cat || tn, place: tn, h: st.h, dek: st.dek || "" }, upd, at: when(rs[0]), that, srcs: [...new Set(rs.map((r) => r.src).filter(Boolean))], p: top ? { img: P[top].img } : null, href: `${page}#${encodeURIComponent(st.id)}` };
    }).filter(Boolean);
  }
  function build(D) {
    if (D && D.co) {
      const all = buildCo(D.co, 99).concat(...D.tr.map(([t, X]) => buildTracker(t, X)));
      const at = (c) => c.at || c.upd + "T12:00:00Z";
      all.sort((a, b) => b.upd.localeCompare(a.upd) || at(b).localeCompare(at(a)) || b.that - a.that);
      // every tracker's newest story first (newest tracker first), then each tracker's next story, until the cards are full
      const seen = {}, first = [], rest = [];
      all.forEach((c) => { (seen[c.tn] ? rest : first).push(c); seen[c.tn] = 1; });
      return first.concat(rest).slice(0, TOP);
    }
    return buildCo(D, 6);
  }
  function buildCo(D, top) {
    const byId = new Map(D.items.map((i) => [i.id, i]));
    const cards = D.events.map((e) => {
      const its = (e.items || []).map((id) => byId.get(id)).filter(Boolean);
      const dates = its.map((i) => i.d).concat((e.coverage || []).map((c) => c.d)).filter(Boolean).sort();
      const upd = dates[dates.length - 1]; if (!upd || !e.h) return null;
      const that = dates.filter((d) => d === upd).length;
      // the face on the card: whoever wrote the story's newest piece (with a photo)
      const lead = its.filter((i) => D.journalists[i.j] && D.journalists[i.j].img).sort((a, b) => b.d.localeCompare(a.d))[0];
      const srcs = [...new Set(its.slice().sort((a, b) => (b.d || "").localeCompare(a.d || "")).map((i) => i.src).filter(Boolean))];
      return { k: e.id, tn: "Coalitions Tracker", e, upd, that, srcs, p: lead ? D.journalists[lead.j] : null, href: "coalitions.html#" + e.id };
    }).filter(Boolean);
    cards.sort((a, b) => b.upd.localeCompare(a.upd) || b.that - a.that);
    return cards.slice(0, top);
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
        ${c.p ? `<img loading="lazy" decoding="async" class="nt-ph" src="${(window.thumb || String)(c.p.img || "")}" alt="">` : `<img loading="lazy" decoding="async" class="nt-ph nt-ph-ic" src="assets/news-tracker-icon.svg" alt="">`}
        <span class="nt-t">
          <span class="nt-top"><b>${esc(c.e.cat || "Coalitions")}</b><span>${esc(c.e.place || "")}</span><time>${day(c.upd)}</time></span>
          <span class="nt-h">${esc(c.e.h)}</span>
          <span class="nt-s">${esc(c.e.dek || "")}</span>
          <span class="nt-more"><span class="nt-src">${esc((c.srcs || []).slice(0, 3).join(" · "))}</span><span class="nt-go">Open story →</span></span>
        </span>
      </a>
      <span class="nt-app">${esc(c.tn || "Coalitions Tracker")} · Latest Stories</span>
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
    const ND = (new URLSearchParams(location.search).get("nt") || window.NT_DESIGN || "g").toLowerCase();
    if (/^[abcg]$/.test(ND)) {
      box.classList.add("nt-d" + ND);
      if (ND === "g") box.classList.add("nt-da");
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
        /* liquid neon: green to sky blue, slowly flowing */
        @keyframes ntFlow { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        @keyframes ntBlob { 0% { transform: translate(0,0) scale(1); } 33% { transform: translate(18%,-12%) scale(1.15); } 66% { transform: translate(-12%,10%) scale(.9); } 100% { transform: translate(0,0) scale(1); } }
        .nt-open .nt-card { position: relative; overflow: hidden; isolation: isolate; }
        .nt-open .nt-card::before, .nt-open .nt-card::after { content: ""; position: absolute; z-index: -1; border-radius: 50%; filter: blur(28px); animation: ntBlob 9s ease-in-out infinite; pointer-events: none; }
        /* A: full liquid background, dark text */
        .nt-da.nt-open .nt-card { border: 0; color: #04140a; background: linear-gradient(120deg, #e3ffd6, #d9fff2, #e0faff, #e6f4ff, #d9fff2, #e3ffd6); background-size: 300% 300%; animation: ntFlow 8s ease-in-out infinite; box-shadow: none; }
        .nt-da.nt-open .nt-card::before { width: 65%; height: 95%; left: -10%; top: -20%; background: rgba(255,255,255,.8); }
        .nt-da.nt-open .nt-card::after { width: 55%; height: 80%; right: -10%; bottom: -25%; background: rgba(219,242,255,.85); animation-delay: -4s; }
        .nt-da.nt-open .nt-top, .nt-da.nt-open .nt-top b, .nt-da.nt-open .nt-s, .nt-da.nt-open .nt-src { color: #06251a; }
        .nt-da.nt-open .nt-h { color: #021008; }
        .nt-da .nt-go { background: #000; color: #fff; }
        /* G: Apple Liquid Glass: clear lens, bright specular rim, soft depth */
        .nt-dg.nt-open .nt-card { border: 0; border-radius: 28px; animation: none; background: linear-gradient(135deg, rgba(255,255,255,.5) 0%, rgba(255,255,255,.18) 45%, rgba(255,255,255,.32) 100%); -webkit-backdrop-filter: blur(14px) saturate(220%) brightness(1.06); backdrop-filter: blur(14px) saturate(220%) brightness(1.06); box-shadow: inset 0 1.5px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.5), inset 1px 0 1px rgba(255,255,255,.45), inset 0 -14px 28px rgba(255,255,255,.22), inset 0 18px 30px -18px rgba(255,255,255,.7), inset 0 0 0 .5px rgba(255,255,255,.6), inset 0 0 18px rgba(120,140,170,.10), 0 0 0 .5px rgba(0,0,0,.10), 0 18px 44px rgba(0,0,0,.16), 0 3px 8px rgba(0,0,0,.08); }
        .nt-dg.nt-open .nt-card::before { inset: 0; width: auto; height: auto; left: 0; top: 0; z-index: 0; border-radius: inherit; padding: 2px; filter: none; animation: none; background: linear-gradient(140deg, rgba(255,255,255,1) 0%, rgba(200,215,235,.5) 22%, rgba(150,165,190,.25) 50%, rgba(200,215,235,.45) 78%, rgba(255,255,255,1) 100%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
        .nt-dg.nt-open .nt-card::after { display: block; inset: 0; width: auto; height: auto; right: auto; bottom: auto; z-index: -1; border-radius: inherit; filter: none; animation: none; background: radial-gradient(120% 60% at 20% -10%, rgba(255,255,255,.6), rgba(255,255,255,0) 60%), radial-gradient(80% 50% at 100% 110%, rgba(180,220,255,.25), rgba(255,255,255,0) 70%); }
        .nt-dg.nt-open .nt-card > * { position: relative; z-index: 1; }
        .nt-dg.nt-open .nt-x { background: rgba(255,255,255,.35); -webkit-backdrop-filter: blur(10px) saturate(200%); backdrop-filter: blur(10px) saturate(200%); box-shadow: inset 0 1px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.4), 0 2px 8px rgba(0,0,0,.1); }
        .nt-dg.nt-open .nt-go { box-shadow: inset 0 1px 0 rgba(255,255,255,.28), 0 4px 12px rgba(0,0,0,.22); }
        .nt-da.nt-open .nt-app { background: #000; color: #fff; }
        .nt-da.nt-open .nt-x { background: rgba(255,255,255,.55); color: #021008; }
        /* B: dark glass over liquid neon */
        .nt-db.nt-open .nt-card { border: 1px solid rgba(255,255,255,.18); color: #fff; background: radial-gradient(120% 90% at 0% 0%, rgba(57,255,20,.85), transparent 55%), radial-gradient(110% 90% at 100% 100%, rgba(56,189,248,.9), transparent 55%), #06121a; box-shadow: 0 0 30px rgba(57,255,20,.35), 0 0 30px rgba(56,189,248,.35); }
        .nt-db.nt-open .nt-card::before { width: 70%; height: 100%; left: -15%; top: -30%; background: #39ff14; opacity: .55; }
        .nt-db.nt-open .nt-card::after { width: 70%; height: 100%; right: -15%; bottom: -35%; background: #38bdf8; opacity: .6; animation-delay: -4.5s; }
        .nt-db.nt-open .nt-t { background: rgba(4,14,20,.55); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); border-radius: 14px; padding: 10px 12px; }
        .nt-db.nt-open .nt-h { color: #fff; font-size: 18px; }
        .nt-db.nt-open .nt-s, .nt-db.nt-open .nt-top, .nt-db.nt-open .nt-src { color: #d6e2ea; }
        .nt-db.nt-open .nt-top b { color: #7CFF5B; }
        .nt-db.nt-open .nt-top time { color: #7dd3fc; }
        .nt-db .nt-go { background: linear-gradient(90deg, #39ff14, #38bdf8); color: #021008; }
        .nt-db.nt-open .nt-app { background: linear-gradient(90deg, #39ff14, #38bdf8); color: #021008; }
        .nt-db.nt-open .nt-x { background: rgba(255,255,255,.15); color: #fff; }
        /* C: white card inside a flowing neon liquid frame */
        .nt-dc.nt-open .nt-card { border: 3px solid transparent; background: linear-gradient(#fff, #fff) padding-box, linear-gradient(120deg, #39ff14, #00f5a0, #38bdf8, #00f5a0, #39ff14) border-box; background-size: 100% 100%, 300% 300%; animation: ntFlow 6s ease-in-out infinite; box-shadow: 0 0 22px rgba(57,255,20,.45), 0 0 34px rgba(56,189,248,.4); }
        .nt-dc.nt-open .nt-top b { background: linear-gradient(90deg, #16a34a, #0284c7); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .nt-dc.nt-open .nt-h { background: linear-gradient(90deg, #052e16, #0c4a6e); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .nt-dc .nt-go { background: linear-gradient(120deg, #39ff14, #38bdf8); background-size: 200% 200%; animation: ntFlow 4s ease-in-out infinite; color: #021008; }
        .nt-dc.nt-open .nt-app { background: linear-gradient(90deg, #39ff14, #38bdf8); color: #021008; }
        @media (prefers-reduced-motion: reduce) { .nt-open .nt-card, .nt-open .nt-card::before, .nt-open .nt-card::after, .nt-go { animation: none !important; } }
        .nt-dots { display: none; }
        .nt-dc.nt-open .nt-dots { display: flex; gap: 5px; padding: 10px 0 0; }
        .nt-dots i { width: 6px; height: 6px; border-radius: 50%; background: #cbd5e1; }
        .nt-dots i.on { background: linear-gradient(90deg, #39ff14, #38bdf8); width: 16px; border-radius: 3px; }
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
    // on the Coalitions page: "Open story" opens that story in place
    if (onCo) box.addEventListener("click", (e) => {
      const card = e.target.closest(".nt-card"); if (!card || !e.target.closest(".nt-go") || !box.classList.contains("nt-open")) return;
      e.preventDefault(); box.classList.remove("nt-open"); paused = false; location.hash = card.dataset.k; window.scrollTo({ top: 0 });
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
  const loadCo = () => window.PreambleFeed ? PreambleFeed.load() : fetch("data/coalition-feed.json", { cache: "no-cache" }).then((r) => r.json());
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json()).catch(() => null);
  // home page and Beta: the coalitions feed plus every other tracker; the Coalitions page: its own stories only
  const load = () => onCo ? loadCo() : Promise.all([loadCo(), ...TRK.map((t) => get(t[2]))]).then(([co, ...xs]) => ({ co, tr: TRK.map((t, i) => [t, xs[i]]).filter(([, x]) => x) }));
  // the tracker feed is large: fetch it only once the page itself has loaded and the browser is idle
  const idle = () => new Promise((r) => { const go = () => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : setTimeout(r, 1500)); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); });
  idle().then(() => Promise.all([wait(50), load()])).then(([ask, D]) => start(ask, D)).catch(() => {});
})();
