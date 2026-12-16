// Floating bottom bar: a News / Business / Sports glider plus a round search that expands across the bar.
// The search looks through tracker stories, people and the election data pages (News), JSE Top 40 companies and
// their news (Business, i.e. Business Science) and MTN8 stories (Sports). Loaded on the home page; the active section comes from data-section on the script tag.
(() => {
  const me = document.currentScript;
  const ACTIVE = (me && me.dataset.section) || "news";
  const SPORTS_SOON = true; // the sports page is "Coming soon": leave its stories out of search until it opens
  const DARK = !!(me && me.dataset.theme === "dark"); // pages with their own dark design (Business Science) get the navy glass
  const SECTIONS = [
    { k: "news", name: "News", url: "index.html" },
    { k: "biz", name: "Business", url: "business-science.html" },
    { k: "sport", name: "Sports", url: "samples/sports.html" },
  ];
  const DATA_PAGES = [
    { h: "2026 LGE Results", s: "Every ward and metro", url: "elections.html", w: "results election lge 2026 wards metros seats anc da eff mk" },
    { h: "Build Your Coalition", s: "Pick parties and see who can govern", url: "build-your-coalition.html", w: "coalition build govern parties seats" },
    { h: "Detailed Map", s: "Results ward by ward", url: "map.html", w: "map wards results" },
    { h: "Polling", s: "The latest polls, tracked", url: "polling.html", w: "polls polling survey" },
    { h: "Party Intelligence", s: "How each party is doing", url: "party-intelligence.html", w: "party parties anc da eff mk ifp intelligence" },
    { h: "Mayors Tracker", s: "Every metro mayor and their reports", url: "mayors-tracker.html", w: "mayors metros johannesburg cape town tshwane ethekwini" },
  ];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
  const DOC = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#b45309" stroke-width="2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/></svg>';
  const BALL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#b45309" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m12 7.5 3.5 2.5-1.3 4h-4.4l-1.3-4z"/><path d="M12 3.5v4M15.5 10l4-1.5M14.2 14l2.5 3.5M9.8 14l-2.5 3.5M8.5 10l-4-1.5"/></svg>';
  const NEWSI = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#1e40af" stroke-width="2" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/></svg>';

  const css = `
  .gb{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:10px;z-index:95;width:min(380px,calc(100vw - 28px))}
  .gb-glass{background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(255,255,255,.66));backdrop-filter:blur(22px) saturate(180%);-webkit-backdrop-filter:blur(22px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(0,0,0,.04),0 12px 32px rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.55)}
  .gb-gl{position:relative;flex:1;display:flex;height:52px;padding:4px;border-radius:999px;transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1)}
  .gb-gl a{position:relative;z-index:1;flex:1;display:grid;place-items:center;font:600 13px "DM Sans",sans-serif;color:#2b2b2b;text-decoration:none;white-space:nowrap;border-radius:999px;transition:color .25s}
  
  .gb-gl a[aria-current="page"]{color:#fff}
  .gb-gl a:focus-visible{outline:2px solid #2f5fd0;outline-offset:-2px}
  .gb-th{position:absolute;top:4px;bottom:4px;border-radius:999px;background:#121212;box-shadow:0 4px 12px rgba(0,0,0,.25);transition:left .38s cubic-bezier(.2,.8,.2,1),width .38s cubic-bezier(.2,.8,.2,1)}
  .gb-s{position:relative;height:52px;width:52px;flex:none;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 15px;overflow:hidden;cursor:pointer;margin-left:auto;transition:width .4s cubic-bezier(.2,.8,.2,1),box-shadow .2s}
  .gb-s>svg{width:20px;height:20px;flex:none;color:#121212}
  .gb-orb{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;pointer-events:none;transition:opacity .2s}
  .gb:not(.open) .gb-s{background:#000;border-color:transparent;box-shadow:0 8px 22px rgba(0,0,0,.3)}
  .gb:not(.open) .gb-s>svg{opacity:0}
  .gb.open .gb-orb{opacity:0}
  .gb-in{flex:1;min-width:0;border:0;background:transparent;font:500 16px "DM Sans",sans-serif;color:#121212;outline:0;opacity:0;pointer-events:none;transition:opacity .2s .15s}
  .gb-in::placeholder{color:#8a8a8a}
  .gb-in::-webkit-search-cancel-button,.gb-in::-webkit-search-decoration{-webkit-appearance:none;appearance:none;display:none}
  .gb-x{display:none;flex:none;width:28px;height:28px;border:0;border-radius:50%;background:rgba(0,0,0,.07);color:#333;font:600 16px/1 "DM Sans";cursor:pointer}
  .gb.open .gb-gl{opacity:0;transform:scale(.92);pointer-events:none;position:absolute;left:0;right:62px}
  .gb.open .gb-s{width:100%;cursor:text;box-shadow:0 0 0 2px #2f5fd0,0 12px 32px rgba(0,0,0,.18)}
  .gb.open .gb-in{opacity:1;pointer-events:auto}
  .gb.open .gb-x{display:block}
  .gb-r{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(82px + env(safe-area-inset-bottom));width:min(380px,calc(100vw - 28px));max-height:min(62vh,520px);overflow-y:auto;border-radius:22px;padding:8px 0;z-index:94;opacity:0;translate:0 10px;pointer-events:none;transition:opacity .25s,translate .3s}
  .gb-r.on{opacity:1;translate:0 0;pointer-events:auto}
  .gb-r.gb-glass{background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(255,255,255,.90))}
  html.dark .gb-r.gb-glass,.gb-dk .gb-r.gb-glass{background:linear-gradient(180deg,rgba(18,32,47,.97),rgba(12,23,36,.94))}
  .gb-ch{display:flex;gap:6px;padding:6px 12px;flex-wrap:wrap}
  .gb-ch button{font:600 12.5px "DM Sans",sans-serif;padding:7px 12px;border-radius:999px;border:1px solid rgba(0,0,0,.12);background:transparent;color:#333;white-space:nowrap;cursor:pointer}
  .gb-ch button[aria-pressed="true"]{background:#121212;border-color:#121212;color:#fff}
  .gb-l{font:600 10.5px "DM Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#6b6b6b;padding:10px 16px 4px;display:flex;align-items:center;gap:7px}
  .gb-l i{width:8px;height:8px;border-radius:50%}
  .gb-r a.gb-row{display:flex;align-items:center;gap:11px;padding:8px 16px;text-decoration:none;color:inherit}
  .gb-r a.gb-row:hover,.gb-r a.gb-row.sel{background:rgba(0,0,0,.05)}
  .gb-ic{width:30px;height:30px;border-radius:8px;flex:none;overflow:hidden;display:grid;place-items:center;background:#eee}
  .gb-ic img{width:100%;height:100%;object-fit:cover}.gb-ic.lg img{object-fit:contain;padding:5px}
  .gb-tx{min-width:0;flex:1}
  .gb-tx b{display:block;font:600 14px/1.25 "DM Sans",sans-serif;color:#121212;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gb-tx small{display:block;font:400 12px "DM Sans",sans-serif;color:#666;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gb-r mark{background:#fbd56b;color:inherit;border-radius:2px;padding:0 1px}
  .gb-none{padding:14px 16px;font:400 14px "DM Sans",sans-serif;color:#666}
  @media (min-width:701px){.gb,.gb-r{display:none!important}}
  @media (prefers-reduced-motion:reduce){.gb-th,.gb-s,.gb-gl,.gb-r,.gb-in{transition:none}}
  .gb-dk.gb-glass,.gb-dk .gb-glass,html.dark .gb-glass{background:linear-gradient(180deg,rgba(18,32,47,.86),rgba(12,23,36,.74));border-color:rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.10),0 12px 32px rgba(0,0,0,.5)}
  :is(html.dark,.gb-dk) .gb-gl a{color:#d6dde6}
  :is(html.dark,.gb-dk) .gb-th{background:#e8edf3}
  :is(html.dark,.gb-dk) .gb-gl a[aria-current="page"]{color:#0c1724}
  :is(html.dark,.gb-dk) .gb-s>svg,:is(html.dark,.gb-dk) .gb-in{color:#e8edf3}
  :is(html.dark,.gb-dk) .gb-x{background:rgba(255,255,255,.12);color:#e8edf3}
  :is(html.dark,.gb-dk) .gb-r .gb-tx b{color:#fff} :is(html.dark,.gb-dk) .gb-r .gb-tx small,:is(html.dark,.gb-dk) .gb-l,:is(html.dark,.gb-dk) .gb-none{color:#aab4c2}
  :is(html.dark,.gb-dk) .gb-ch button{color:#d6dde6;border-color:rgba(255,255,255,.18)}
  :is(html.dark,.gb-dk) .gb-ch button[aria-pressed="true"]{background:#e8edf3;color:#0c1724;border-color:#e8edf3}
  :is(html.dark,.gb-dk) .gb-r a.gb-row:hover,:is(html.dark,.gb-dk) .gb-r a.gb-row.sel{background:rgba(255,255,255,.07)}
  `;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  const bar = document.createElement("div");
  bar.className = "gb";
  bar.innerHTML = `<nav class="gb-gl gb-glass" aria-label="Preamble sections"><span class="gb-th" aria-hidden="true"></span>${SECTIONS.map((s) => `<a href="${s.url}" data-k="${s.k}"${s.k === ACTIVE ? ' aria-current="page"' : ""}>${s.name}</a>`).join("")}</nav>
    <div class="gb-s gb-glass" role="search">${SV}<input class="gb-in" type="search" placeholder="Search news, business, sports" aria-label="Search news, business and sports" tabindex="-1" autocomplete="off"><button type="button" class="gb-x" aria-label="Close search">×</button></div>`;
  const res = document.createElement("div");
  res.className = "gb-r gb-glass";
  res.setAttribute("role", "listbox");
  res.setAttribute("aria-label", "Search results");
  if (DARK) { const wrap = document.createElement("div"); wrap.className = "gb-dk"; wrap.append(res, bar); document.body.append(wrap); }
  else document.body.append(res, bar);

  const gl = bar.querySelector(".gb-gl"), th = bar.querySelector(".gb-th"), box = bar.querySelector(".gb-s"), input = bar.querySelector(".gb-in"), xb = bar.querySelector(".gb-x");

  // The closed search button is a glass sphere: light streaks split into colour, drawn on a small canvas and gently moving.
  // It starts only after the page has loaded, runs at 30 frames a second, pauses when off screen or in a hidden tab, and holds still
  // for readers who ask for reduced motion. Opening the search hides it and shows the normal search field.
  // the light is drawn once into three layers (streaks, glare, rim); each frame only moves and fades those layers
  const sphereLayers = (W) => {
    const R = W / 2 * 0.985, c = W / 2, u = R / 100, D = Math.PI / 180;
    const mk = () => { const k = document.createElement("canvas"); k.width = k.height = W; const x = k.getContext("2d"); x.globalCompositeOperation = "lighter"; return [k, x]; };
    const streak = (ctx, ox, oy, rx, ry, a0, a1, width, blur, bands, alpha) => {
      ctx.save(); ctx.filter = `blur(${blur * u}px)`; ctx.lineCap = "round";
      bands.forEach(([col, off, w]) => { ctx.beginPath(); ctx.ellipse(c + ox * u, c + oy * u, (rx + off) * u, (ry + off) * u, 0, a0, a1); ctx.strokeStyle = col; ctx.globalAlpha = alpha; ctx.lineWidth = (w || width) * u; ctx.stroke(); });
      ctx.restore();
    };
    const [A, a] = mk(), [G, g] = mk(), [M, m] = mk();
    streak(a, 6, 118, 236, 204, 222 * D, 282 * D, 5, 3, [["#8fb6ff", 3], ["#ffffff", 0], ["#bcd3ff", -2.5]], 0.55);
    streak(a, -6, 150, 262, 206, 203 * D, 334 * D, 2.4, 0.8, [["#ff2a1a", 3.4, 1.6], ["#ff7a00", 2.5, 1.6], ["#ffd400", 1.7, 1.5], ["#3ee05a", 0.8, 1.5], ["#15a8ff", 0, 1.5], ["#2a4dff", -0.9, 1.6], ["#3b1cff", -1.8, 1.8]], 0.8);
    streak(a, -6, 150, 262, 206, 206 * D, 330 * D, 7, 6, [["#1626a8", -9]], 0.5);
    a.save(); a.filter = `blur(${10 * u}px)`; a.globalAlpha = 0.22; a.fillStyle = "#d8dce6"; a.beginPath(); a.ellipse(c + 60 * u, c - 16 * u, 34 * u, 11 * u, -0.18, 0, Math.PI * 2); a.fill(); a.restore();
    streak(a, 10, 300, 280, 226, 215 * D, 335 * D, 8, 6, [["#ffffff", 0], ["#ffae40", -4]], 0.18);
    streak(g, -6, 262, 300, 216, 206 * D, 334 * D, 8, 3.6, [["#1a2fd0", 12, 8], ["#5aa8ff", 7, 5], ["#eaf6ff", 2.5, 6], ["#ffffff", 0, 7]], 0.9);
    streak(g, -40, 262, 300, 216, 206 * D, 262 * D, 12, 5, [["#ffffff", 1]], 0.55);
    streak(g, -6, 262, 300, 216, 212 * D, 330 * D, 2.8, 1.3, [["#ffe14d", -5.2], ["#ffa31a", -7.0], ["#ff5d14", -8.6]], 0.95);
    const rim = m.createRadialGradient(c, c, R * 0.86, c, c, R); rim.addColorStop(0, "rgba(0,0,0,0)"); rim.addColorStop(0.8, "rgba(120,140,190,.05)"); rim.addColorStop(1, "rgba(200,215,255,.26)");
    m.fillStyle = rim; m.beginPath(); m.arc(c, c, R, 0, Math.PI * 2); m.fill();
    m.filter = `blur(${9 * u}px)`; m.globalAlpha = 0.35; m.fillStyle = "#fff"; m.beginPath(); m.ellipse(c - 84 * u, c + 40 * u, 12 * u, 20 * u, 0.4, 0, Math.PI * 2); m.fill();
    m.globalAlpha = 0.25; m.fillStyle = "#ffb347"; m.beginPath(); m.ellipse(c - 40 * u, c + 78 * u, 26 * u, 7 * u, 0.2, 0, Math.PI * 2); m.fill();
    return { A, G, M, R, c, u };
  };
  let L = null;
  const sphere = (cv, t) => {
    const W = cv.width; if (!L || L.A.width !== W) L = sphereLayers(W);
    const ctx = cv.getContext("2d"), { R, c, u } = L;
    const sway = Math.sin(t * 1.0) * 0.07, lift = Math.sin(t * 0.75) * 2.2 * u, pulse = 0.82 + 0.18 * Math.sin(t * 1.9);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, W);
    ctx.save(); ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, W);
    ctx.globalCompositeOperation = "lighter";
    ctx.save(); ctx.translate(c, c); ctx.rotate(sway); ctx.translate(-c, -c + lift); ctx.drawImage(L.A, 0, 0); ctx.globalAlpha = pulse; ctx.drawImage(L.G, 0, 0); ctx.restore();
    ctx.globalAlpha = 0.65 + 0.35 * pulse; ctx.drawImage(L.M, 0, 0); ctx.restore();
  };
  (() => {
    const cv = document.createElement("canvas"); cv.className = "gb-orb"; cv.setAttribute("aria-hidden", "true");
    const px = Math.round(52 * Math.min(devicePixelRatio || 1, 3)); cv.width = cv.height = px; box.prepend(cv);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let on = true, raf = 0, last = 0; const t0 = performance.now();
    const frame = (n) => { raf = 0; if (!on || document.hidden || bar.classList.contains("open")) return; if (n - last >= 33) { last = n; sphere(cv, (n - t0) / 1000); } raf = requestAnimationFrame(frame); };
    const go = () => { if (!raf && !still) raf = requestAnimationFrame(frame); };
    const start = () => { sphere(cv, 1.2); if (still) return; new IntersectionObserver((e) => { on = e[0].isIntersecting; if (on) go(); }).observe(box); document.addEventListener("visibilitychange", go); new MutationObserver(go).observe(bar, { attributes: true, attributeFilter: ["class"] }); go(); };
    if (document.readyState === "complete") setTimeout(start, 200); else addEventListener("load", () => setTimeout(start, 200), { once: true });
  })();
  const links = [...gl.querySelectorAll("a")];
  const place = (a) => { th.style.left = a.offsetLeft + "px"; th.style.width = a.offsetWidth + "px"; };
  const current = () => links.find((a) => a.getAttribute("aria-current")) || links[0];
  requestAnimationFrame(() => place(current()));
  addEventListener("resize", () => place(current()));
  links.forEach((a) => a.addEventListener("click", (e) => {
    if (a.getAttribute("aria-current")) { e.preventDefault(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    links.forEach((x) => x.removeAttribute("aria-current")); a.setAttribute("aria-current", "page"); place(a);
    setTimeout(() => { location.href = a.href; }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320);
  }));

  // ---- search index, loaded the first time the search opens
  let idx = null;
  const load = async () => {
    if (idx) return idx;
    const [home, top, news, sport] = await Promise.all([
      (window.HomeData ? window.HomeData() : Promise.resolve(null)).catch(() => null),
      fetch("data/jse-top40.json").then((r) => r.json()).catch(() => null),
      fetch("data/jse-news.json").then((r) => r.json()).catch(() => null),
      fetch("data/sports/mtn8-news.json").then((r) => r.json()).catch(() => null),
    ]);
    const out = [];
    if (home) {
      (home.stories || []).forEach((s) => out.push({ sec: "news", h: s.h, s: `${s.tracker ? s.tracker.name : ""}${s.n ? " · " + s.n + " reports" : ""}`, url: s.url, t: `${s.h} ${s.dek || ""} ${s.tracker ? s.tracker.name : ""}`, w: 3, img: s.img || "" }));
      (home.people || []).filter((p) => p.rs && p.rs.length).forEach((p) => out.push({ sec: "news", h: p.n, s: `${p.role || ""}${p.role ? " · " : ""}${p.rs.length} reports`, url: p.rs[0].tracker.url, t: `${p.n} ${p.role || ""}`, w: 4, img: p.img || "" }));
      (home.reports || []).slice(0, 400).forEach((r) => out.push({ sec: "news", h: r.h, s: `${r.src || ""}${r.tracker ? " · " + r.tracker.name : ""}`, url: r.url, ext: 1, t: `${r.h} ${r.src || ""}`, w: 1 }));
    }
    const cos = (top && top.companies) || [];
    cos.forEach((c) => out.push({ sec: "biz", h: c.short || c.name, s: `${c.sector} · ${c.ticker}`, url: `business-science.html#${c.ticker}`, t: `${c.name} ${c.short || ""} ${c.ticker} ${c.sector}`, w: 5, logo: c.logo, bg: c.logo_bg }));
    const byT = Object.fromEntries(cos.map((c) => [c.ticker, c]));
    const nc = (news && news.companies) || {};
    Object.keys(nc).forEach((tk) => (nc[tk] || []).slice(0, 6).forEach((n) => { const c = byT[tk] || {}; out.push({ sec: "biz", h: n.h, s: `${n.src || ""}${c.short ? " · " + c.short : ""}`, url: n.url, ext: 1, t: `${n.h} ${c.name || ""} ${c.short || ""} ${tk}`, w: 2, logo: c.logo, bg: c.logo_bg }); }));
    DATA_PAGES.forEach((d) => out.push({ sec: "news", h: d.h, s: d.s, url: d.url, t: `${d.h} ${d.s} ${d.w}`, w: 2, doc: 1 }));
    if (!SPORTS_SOON) ((sport && sport.topics) || []).forEach((t) => out.push({ sec: "sport", h: t.h, s: `${sport.competition || "Sports"}${t.round ? " · " + t.round : ""}`, url: "samples/sports.html", t: `${t.h} ${t.dek || ""} ${t.round || ""} ${sport.competition || ""}`, w: t.lead ? 4 : 3 }));
    return (idx = out);
  };

  let filter = "all", hits = [], sel = 0;
  const NAMES = { news: "News", biz: "Business", sport: "Sports" }, DOTS = { news: "#1e40af", biz: "#15803d", sport: "#d97706" };
  const rx = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const word = (w) => new RegExp("(^|[^\\p{L}\\p{N}])" + rx(w), "iu"); // match at the start of a word, so "ANC" doesn't hit "finance"
  const mark = (s, ws) => { let o = esc(s); ws.forEach((w) => { if (w.length > 1) o = o.replace(new RegExp("(^|[^\\p{L}\\p{N}])(" + rx(w) + ")", "iu"), "$1<mark>$2</mark>"); }); return o; };
  const icon = (d) => d.logo ? `<span class="gb-ic lg" style="background:${esc(d.bg || "#f0f3fb")}"><img loading="lazy" decoding="async" src="${esc(d.logo)}" alt=""></span>` : d.img ? `<span class="gb-ic"><img loading="lazy" decoding="async" src="${esc((window.thumb || String)(d.img || ""))}" alt=""></span>` : `<span class="gb-ic" style="background:${d.doc ? "#eef2f7" : d.sec === "sport" ? "#fdf0dc" : "#e8eefb"}">${d.doc ? DOC.replace("#b45309", "#475569") : d.sec === "sport" ? BALL : NEWSI}</span>`;
  const render = async () => {
    const all = await load();
    const q = input.value.trim().toLowerCase(), ws = q.split(/\s+/).filter(Boolean);
    let pool = all.filter((d) => filter === "all" || d.sec === filter);
    if (ws.length) { const res_ = ws.map(word); pool = pool.filter((d) => res_.every((r) => r.test(d.t))).sort((a, b) => b.w - a.w); }
    else pool = pool.filter((d) => d.w >= 3);
    const per = filter === "all" ? 3 : 8;
    hits = [];
    let html = `<div class="gb-ch" role="group" aria-label="Search in">${["all", "news", "biz", "sport"].filter((k) => !(SPORTS_SOON && k === "sport")).map((k) => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${k === "all" ? "All" : NAMES[k]}</button>`).join("")}</div>`;
    ["news", "biz", "sport"].forEach((sec) => {
      const g = pool.filter((d) => d.sec === sec).slice(0, per);
      if (!g.length) return;
      html += `<div class="gb-l"><i style="background:${DOTS[sec]}"></i>${ws.length ? NAMES[sec] : sec === "news" ? "Latest in News" : sec === "biz" ? "JSE Top 40" : "MTN8"}</div>`;
      g.forEach((d) => { hits.push(d); html += `<a class="gb-row" role="option" href="${esc(d.url)}"${d.ext ? ' target="_blank" rel="noopener"' : ""}>${icon(d)}<span class="gb-tx"><b>${mark(d.h, ws)}</b><small>${esc(d.s)}</small></span></a>`; });
    });
    if (!hits.length) html += `<p class="gb-none">Nothing matches “${esc(input.value.trim())}”${filter === "all" ? "" : " in " + NAMES[filter]}.</p>`;
    res.innerHTML = html;
    sel = 0; mark0();
  };
  const mark0 = () => res.querySelectorAll("a.gb-row").forEach((a, i) => a.classList.toggle("sel", i === sel && !!input.value.trim()));
  res.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { e.stopPropagation(); filter = b.dataset.f; render(); input.focus(); } });

  const open = () => {
    if (bar.classList.contains("open")) return;
    bar.classList.add("open"); input.tabIndex = 0;
    setTimeout(() => input.focus(), 60);
    load(); // warm the index; nothing shows until the reader types
  };
  const update = () => { if (!input.value.trim()) { res.classList.remove("on"); return; } render().then(() => { if (input.value.trim()) res.classList.add("on"); }); };
  const close = () => { bar.classList.remove("open"); res.classList.remove("on"); input.value = ""; input.tabIndex = -1; filter = "all"; box.focus && box.blur(); };
  box.addEventListener("click", (e) => { if (e.target === xb) return; open(); });
  box.tabIndex = 0; box.setAttribute("aria-label", "Search");
  box.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === box) { e.preventDefault(); open(); } });
  xb.addEventListener("click", (e) => { e.stopPropagation(); close(); });
  let tmr; input.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(update, 90); });
  input.addEventListener("keydown", (e) => {
    const as = [...res.querySelectorAll("a.gb-row")];
    if (e.key === "Escape") { close(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); as.forEach((a, i) => a.classList.toggle("sel", i === sel)); as[sel] && as[sel].scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter" && as[sel]) { e.preventDefault(); as[sel].click(); }
  });
  document.addEventListener("click", (e) => { if (bar.classList.contains("open") && !bar.contains(e.target) && !res.contains(e.target)) close(); });
})();
