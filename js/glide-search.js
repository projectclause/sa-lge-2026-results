// Floating bottom bar: a News / Business / Sports glider plus a round search that expands across the bar.
// The search looks through tracker stories, people and the election data pages (News), JSE Top 40 companies and
// their news (Business, i.e. Business Science) and MTN8 stories (Sports). Loaded on the home page; the active section comes from data-section on the script tag.
(() => {
  const me = document.currentScript;
  const ACTIVE = (me && me.dataset.section) || "news";
  const SPORTS_SOON = true, BIZ_SOON = true; // Business and Sports are not served yet: search covers News only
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
  .gb-beta{display:none;position:absolute;top:1px;right:3px;padding:2px 5px;border-radius:999px;background:#f2c94c;color:#0c1724;font:800 8px/1 "DM Sans",sans-serif;letter-spacing:.06em;text-transform:uppercase;font-style:normal;pointer-events:none}
  @media (max-width:720px){.gb-beta{display:block}}
  .gb-gl a:focus-visible{outline:2px solid #2f5fd0;outline-offset:-2px}
  .gb-th{position:absolute;top:4px;bottom:4px;border-radius:999px;background:#121212;box-shadow:0 4px 12px rgba(0,0,0,.25);transition:left .38s cubic-bezier(.2,.8,.2,1),width .38s cubic-bezier(.2,.8,.2,1)}
  .gb-s{position:relative;height:52px;width:52px;flex:none;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 15px;overflow:hidden;cursor:pointer;margin-left:auto;transition:width .4s cubic-bezier(.2,.8,.2,1),box-shadow .2s}
  .gb-s>svg{width:20px;height:20px;flex:none;color:#121212}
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
  .gb-ans{padding:6px 16px 14px;margin-bottom:4px;border-bottom:1px solid rgba(0,0,0,.08)}
  .gb-ans-h{display:flex;align-items:center;gap:7px;padding:4px 0 6px;font:600 10.5px "DM Sans",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#6b6b6b}
  .gb-ans-h i{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,#7aa2ff,#6ee0cf)}
  .gb-ans-tx{margin:0;font:400 15px/1.5 "DM Sans",sans-serif;color:#1c1c1c;min-height:1.5em}
  .gb-ans-tx b{font-weight:700}
  .gb-caret{display:inline-block;width:7px;height:1.05em;margin-left:2px;vertical-align:-.17em;border-radius:1px;background:currentColor;animation:gbblink 1s steps(1) infinite}
  .gb-dots i{display:inline-block;width:6px;height:6px;margin:0 4px 0 0;border-radius:50%;background:currentColor;opacity:.3;animation:gbdot 1s ease-in-out infinite}
  .gb-dots i:nth-child(2){animation-delay:.15s}.gb-dots i:nth-child(3){animation-delay:.3s}
  .gb-ans-go{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:7px 13px;border-radius:999px;background:#0c1724;color:#fff;font:600 13px "DM Sans",sans-serif;text-decoration:none;animation:gbin .3s ease-out}
  .gb-ans-src{display:block;margin-top:8px;font:400 11.5px/1.35 "DM Sans",sans-serif;color:#8a8a8a;animation:gbin .3s ease-out}
  @keyframes gbblink{50%{opacity:0}} @keyframes gbdot{30%{opacity:1;transform:translateY(-2px)}} @keyframes gbin{from{opacity:0;transform:translateY(3px)}}
  :is(html.dark,.gb-dk) .gb-ans{border-color:rgba(255,255,255,.1)} :is(html.dark,.gb-dk) .gb-ans-tx{color:#e8edf3} :is(html.dark,.gb-dk) .gb-ans-h{color:#aab4c2}
  :is(html.dark,.gb-dk) .gb-ans-go{background:#e8edf3;color:#0c1724} :is(html.dark,.gb-dk) .gb-ans-src{color:#8b97a6}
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
  /* animated gradient orb on the closed search button (CSS only) */
  .gb:not(.open) .gb-s>svg{opacity:0}
  .gb-orb{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;transition:opacity .2s}
  .gb.open .gb-orb{opacity:0}
  .gb-orb i{position:absolute;inset:0;border-radius:50%;background:linear-gradient(160deg,#7b9cf0 0%,#8fd3f3 50%,#f1f4a6 100%);box-shadow:inset 0 2px 4px rgba(255,255,255,.35),0 3px 10px rgba(123,156,240,.3);animation:orbB 3.3s ease-in-out infinite}
  .gb-orb i:nth-child(2){opacity:.6;mix-blend-mode:normal;background:linear-gradient(210deg,#a9bff6,#bfe6f8 50%,transparent 85%);animation:orbW 3.3s ease-in-out infinite}
  .gb-orb i:nth-child(3){inset:3px;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.55),rgba(255,255,255,0) 45%);box-shadow:none;animation:orbS 6.6s linear infinite}
  @keyframes orbB{0%{transform:scale(.1,.02)}12%{transform:scale(.8,.55) rotate(-8deg)}24%{transform:scale(1.02,.9) rotate(6deg)}38%,70%{transform:scale(1)}85%{transform:scale(.82)}100%{transform:scale(.1,.02)}}
  @keyframes orbW{0%,100%{transform:scale(.1,.02)}15%{transform:translate(3px,-1px) scale(.9,.6) rotate(25deg)}30%{transform:translate(-2px,1px) scale(1.05,.92) rotate(-20deg)}45%,70%{transform:scale(1) rotate(0)}85%{transform:scale(.8)}}
  @keyframes orbS{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.gb-orb i{animation:none}}
  .gb:not(.open) .gb-s.gb-glass{background:none;box-shadow:none;border-color:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}
  .gb:not(.open) .gb-orb{width:46px;height:46px;margin:-23px 0 0 -23px}
  .gb:not(.open) .gb-orb i:first-child{box-shadow:inset 0 2px 5px rgba(255,255,255,.4),0 6px 18px rgba(143,211,243,.45)}
  `;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  const bar = document.createElement("div");
  bar.className = "gb";
  bar.innerHTML = `<nav class="gb-gl gb-glass" aria-label="Preamble sections"><span class="gb-th" aria-hidden="true"></span>${SECTIONS.map((s) => `<a href="${s.url}" data-k="${s.k}"${s.k === ACTIVE ? ' aria-current="page"' : ""}>${s.name}${s.k === "biz" || s.k === "sport" ? '<i class="gb-beta" aria-label="(beta)">Beta</i>' : ""}</a>`).join("")}</nav>
    <div class="gb-s gb-glass" role="search"><span class="gb-orb" aria-hidden="true"><i></i><i></i><i></i></span>${SV}<input class="gb-in" type="search" placeholder="Search the news" aria-label="Search the news" tabindex="-1" autocomplete="off"><button type="button" class="gb-x" aria-label="Close search">×</button></div>`;
  const res = document.createElement("div");
  res.className = "gb-r gb-glass";
  res.setAttribute("role", "listbox");
  res.setAttribute("aria-label", "Search results");
  if (DARK) { const wrap = document.createElement("div"); wrap.className = "gb-dk"; wrap.append(res, bar); document.body.append(wrap); }
  else document.body.append(res, bar);

  const gl = bar.querySelector(".gb-gl"), th = bar.querySelector(".gb-th"), box = bar.querySelector(".gb-s"), input = bar.querySelector(".gb-in"), xb = bar.querySelector(".gb-x");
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
    const [home, top, news, sport, trk] = await Promise.all([
      (window.HomeData ? window.HomeData() : Promise.resolve(null)).catch(() => null),
      BIZ_SOON ? null : fetch("data/jse-top40.json").then((r) => r.json()).catch(() => null),
      BIZ_SOON ? null : fetch("data/jse-news.json").then((r) => r.json()).catch(() => null),
      SPORTS_SOON ? null : fetch("data/sports/mtn8-news.json").then((r) => r.json()).catch(() => null),
      BIZ_SOON ? null : fetch("data/jse-trackers.json").then((r) => r.json()).catch(() => null),
    ]);
    const out = [];
    if (home) {
      (home.stories || []).forEach((s) => out.push({ sec: "news", h: s.h, s: `${s.tracker ? s.tracker.name : ""}${s.n ? " · " + s.n + " reports" : ""}`, url: s.url, t: `${s.h} ${s.dek || ""} ${s.tracker ? s.tracker.name : ""}`, w: 3, img: s.img || "" }));
      (home.people || []).filter((p) => p.rs && p.rs.length).forEach((p) => out.push({ sec: "news", h: p.n, s: `${p.role || ""}${p.role ? " · " : ""}${p.rs.length} reports`, url: p.rs[0].tracker.url, t: `${p.n} ${p.role || ""}`, w: 4, img: p.img || "" }));
      (home.reports || []).slice(0, 400).forEach((r) => out.push({ sec: "news", h: r.h, s: `${r.src || ""}${r.tracker ? " · " + r.tracker.name : ""}`, url: r.url, ext: 1, t: `${r.h} ${r.src || ""}`, w: 1 }));
    }
    const cos = (top && top.companies) || [];
    cos.forEach((c) => out.push({ sec: "biz", h: c.short || c.name, s: `${c.sector} · ${c.ticker}`, url: `business-science.html#${c.ticker}`, t: `${c.name} ${c.short || ""} ${c.ticker} ${c.sector} results earnings financials webcast share price`, w: 5, logo: c.logo, bg: c.logo_bg }));
    const byT = Object.fromEntries(cos.map((c) => [c.ticker, c]));
    // the executives and board of each Top 40 company, so "Who is the CEO of MTN?" finds Ralph Mupita
    const ROLE = [[/\bceo\b|chief executive/i, "ceo chief executive boss head"], [/\bcfo\b|chief financial|finance director|financial director/i, "cfo chief financial officer finance director"], [/\bcoo\b|chief operating/i, "coo chief operating officer"], [/\bchair/i, "chair chairman chairperson chairwoman"], [/lead independent|senior independent/i, "lead independent director"], [/secretary/i, "company secretary"]];
    Object.entries((trk && trk.trackers) || {}).forEach(([tk, T]) => {
      if (T.draft) return;
      const c = byT[tk] || {}, co = c.short || T.company || tk;
      (T.people || []).forEach((p) => {
        const role = p.role || "", top = /^(CEO|CFO|Chair)$/i.test(p.short || "");
        const syn = ROLE.filter(([r]) => r.test(role) || r.test(p.short || "")).map(([, w]) => w).join(" ");
        out.push({ sec: "biz", h: p.name, s: `${role} · ${co}`, url: `business-science.html#${tk}`, t: `${p.name} ${role} ${p.short || ""} ${syn} ${co} ${c.name || T.company || ""} ${tk}`, w: top ? 4.5 : 2, img: p.img || "" });
      });
    });
    const nc = (news && news.companies) || {};
    Object.keys(nc).forEach((tk) => (nc[tk] || []).slice(0, 6).forEach((n) => { const c = byT[tk] || {}; out.push({ sec: "biz", h: n.h, s: `${n.src || ""}${c.short ? " · " + c.short : ""}`, url: n.url, ext: 1, t: `${n.h} ${c.name || ""} ${c.short || ""} ${tk}`, w: 2, logo: c.logo, bg: c.logo_bg }); }));
    DATA_PAGES.forEach((d) => out.push({ sec: "news", h: d.h, s: d.s, url: d.url, t: `${d.h} ${d.s} ${d.w}`, w: 2, doc: 1 }));
    if (!SPORTS_SOON) ((sport && sport.topics) || []).forEach((t) => out.push({ sec: "sport", h: t.h, s: `${sport.competition || "Sports"}${t.round ? " · " + t.round : ""}`, url: "samples/sports.html", t: `${t.h} ${t.dek || ""} ${t.round || ""} ${sport.competition || ""}`, w: t.lead ? 4 : 3 }));
    return (idx = out);
  };

  let filter = "all", hits = [], sel = 0;
  const ALIAS = { runs: "ceo", run: "ceo", running: "ceo", leads: "ceo", lead: "ceo", leader: "ceo", heads: "ceo", boss: "ceo", chairs: "chair", chaired: "chair", chairman: "chair", chairperson: "chair", chairwoman: "chair" };
  const STOP = new Set("who whos what whats which where when how is are was were the a an of for in on at to and or by with about me tell show find does do did has have of's company companies current currently now".split(" "));
  const NAMES = { news: "News", biz: "Business", sport: "Sports" }, DOTS = { news: "#1e40af", biz: "#15803d", sport: "#d97706" };
  const rx = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const word = (w) => new RegExp("(^|[^\\p{L}\\p{N}])" + rx(w), "iu"); // match at the start of a word, so "ANC" doesn't hit "finance"
  const mark = (s, ws) => { let o = esc(s); ws.forEach((w) => { if (w.length > 1) o = o.replace(new RegExp("(^|[^\\p{L}\\p{N}])(" + rx(w) + ")", "iu"), "$1<mark>$2</mark>"); }); return o; };
  const icon = (d) => d.logo ? `<span class="gb-ic lg" style="background:${esc(d.bg || "#f0f3fb")}"><img loading="lazy" decoding="async" src="${esc(d.logo)}" alt=""></span>` : d.img ? `<span class="gb-ic"><img loading="lazy" decoding="async" src="${esc((window.thumb || String)(d.img || ""))}" alt=""></span>` : `<span class="gb-ic" style="background:${d.doc ? "#eef2f7" : d.sec === "sport" ? "#fdf0dc" : "#e8eefb"}">${d.doc ? DOC.replace("#b45309", "#475569") : d.sec === "sport" ? BALL : NEWSI}</span>`;
  const render = async () => {
    const all = await load();
    // questions work too: "Who is the CEO of MTN?" searches for "ceo mtn"
    const q = input.value.trim().toLowerCase(), raw = q.replace(/[’']s\b/g, "").replace(/[^\p{L}\p{N}&\s-]/gu, " ").split(/\s+/).filter(Boolean);
    const kept = raw.filter((w) => !STOP.has(w)).map((w) => ALIAS[w] || w), ws = kept.length ? kept : raw;
    let pool = all.filter((d) => filter === "all" || d.sec === filter);
    if (ws.length) {
      let res_ = ws.map(word), m = pool.filter((d) => res_.every((r) => r.test(d.t)));
      // nothing for every word: leave out words found nowhere ("Who runs MTN?" still finds MTN)
      // no result has every word ("Sasol results"): show those with the most of them
      // (rarer words count for more, so "Sasol results" puts Sasol first)
      if (!m.length) { const df = res_.map((r) => pool.filter((d) => r.test(d.t)).length), sc = pool.map((d) => [d, res_.reduce((a, r, i) => a + (r.test(d.t) ? 1 / df[i] : 0), 0)]), best = Math.max(0, ...sc.map((x) => x[1])); if (best) m = sc.filter((x) => x[1] >= best * 0.999).map((x) => x[0]); }
      pool = m.sort((a, b) => b.w - a.w);
    }
    else pool = pool.filter((d) => d.w >= 3);
    const per = filter === "all" ? 3 : 8;
    hits = [];
    let html = `<div class="gb-ch" role="group" aria-label="Search in">${["all", "news", "biz", "sport"].filter((k) => !(SPORTS_SOON && k === "sport") && !(BIZ_SOON && k === "biz")).map((k) => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${k === "all" ? "All" : NAMES[k]}</button>`).join("")}</div>`;
    ["news", "biz", "sport"].forEach((sec) => {
      const g = pool.filter((d) => d.sec === sec).slice(0, per);
      if (!g.length) return;
      html += `<div class="gb-l"><i style="background:${DOTS[sec]}"></i>${ws.length ? NAMES[sec] : sec === "news" ? "Latest in News" : sec === "biz" ? "JSE Top 40" : "MTN8"}</div>`;
      g.forEach((d) => { hits.push(d); html += `<a class="gb-row" role="option" href="${esc(d.url)}"${d.ext ? ' target="_blank" rel="noopener"' : ""}>${icon(d)}<span class="gb-tx"><b>${mark(d.h, ws)}</b><small>${esc(d.s)}</small></span></a>`; });
    });
    const A = ws.length ? askAns(input.value) : null;
    if (!hits.length && !A) html += `<p class="gb-none">Nothing matches “${esc(input.value.trim())}”${filter === "all" ? "" : " in " + NAMES[filter]}.</p>`;
    res.innerHTML = html;
    placeAns(A);
    sel = 0; mark0();
  };
  // ---- Business: a written answer above the results (js/biz-answer.js), typed out like a chat reply
  const BIZ = ACTIVE === "biz" && !BIZ_SOON, RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ansEl = null, ansKey = "", ansA = null, ansTimer = 0, ansRaf = 0, ansState = 0; // 0 none, 1 thinking, 2 typing, 3 done
  const loadAns = () => {
    if (!BIZ || loadAns.on) return; loadAns.on = 1;
    const sc = document.createElement("script"); sc.src = new URL("biz-answer.js?v=20261216c", me.src).href;
    sc.onload = () => window.BizAnswer && BizAnswer.load().then(() => { if (input.value.trim()) update(); });
    document.head.append(sc);
  };
  const stopAns = () => { clearTimeout(ansTimer); cancelAnimationFrame(ansRaf); ansKey = ""; ansA = null; ansState = 0; };
  const askAns = (q) => (BIZ && window.BizAnswer && (filter === "all" || filter === "biz") ? BizAnswer.answer(q) : null);
  const placeAns = (A) => {
    if (!A) { stopAns(); return; }
    if (!ansEl) { ansEl = document.createElement("div"); ansEl.className = "gb-ans"; ansEl.setAttribute("aria-live", "polite"); }
    const ch = res.querySelector(".gb-ch"); ch ? ch.after(ansEl) : res.prepend(ansEl);
    if (A.key === ansKey) return; // the same answer: carry on where it was
    stopAns(); ansKey = A.key; ansA = A; ansState = 1;
    ansEl.innerHTML = `<div class="gb-ans-h"><i></i>Answer</div><p class="gb-ans-tx"><span class="gb-dots" aria-label="Thinking"><i></i><i></i><i></i></span></p>`;
    ansTimer = setTimeout(() => typeAns(A), 700); // wait for the reader to finish typing, like sending a message
  };
  const typeAns = (A, now) => {
    clearTimeout(ansTimer); if (A !== ansA) return;
    const p = ansEl.querySelector(".gb-ans-tx"), segs = A.segs.filter((x) => x[0]);
    const finish = () => {
      ansState = 3; const c = p.querySelector(".gb-caret"); if (c) c.remove();
      if (A.link) { const a = document.createElement("a"); a.className = "gb-ans-go"; a.href = A.link; a.textContent = A.cta + " →"; ansEl.append(a); }
      if (A.src) { const s2 = document.createElement("small"); s2.className = "gb-ans-src"; s2.textContent = "Source: " + A.src; ansEl.append(s2); }
    };
    p.innerHTML = "";
    if (RM || now) { segs.forEach(([t, b]) => { const n = b ? document.createElement("b") : document.createTextNode(""); n.textContent = t; p.append(n); }); finish(); return; }
    ansState = 2;
    const caret = document.createElement("i"); caret.className = "gb-caret"; p.append(caret);
    let si = 0, ci = 0, node = null;
    const step = () => {
      if (A !== ansA) return;
      if (ansState === 3) return;
      for (let n = 0; n < 3 && si < segs.length; n++) {
        if (!node) { node = segs[si][1] ? document.createElement("b") : document.createTextNode(""); p.insertBefore(node, caret); }
        node.textContent += segs[si][0][ci++];
        if (ci >= segs[si][0].length) { si++; ci = 0; node = null; }
      }
      if (si < segs.length && !typeAns.skip) ansRaf = requestAnimationFrame(step);
      else if (typeAns.skip) { typeAns.skip = 0; typeAns(A, 1); }
      else finish();
    };
    ansRaf = requestAnimationFrame(step);
  };
  const mark0 = () => res.querySelectorAll("a.gb-row").forEach((a, i) => a.classList.toggle("sel", i === sel && !!input.value.trim()));
  res.addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (a && BIZ && /business-science\.html#/.test(a.getAttribute("href"))) setTimeout(close, 0); });
  res.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { e.stopPropagation(); filter = b.dataset.f; render(); input.focus(); } });

  const open = () => {
    if (bar.classList.contains("open")) return;
    bar.classList.add("open"); input.tabIndex = 0;
    setTimeout(() => input.focus(), 60);
    load(); // warm the index; nothing shows until the reader types
    loadAns();
  };
  const update = () => { if (!input.value.trim()) { res.classList.remove("on"); return; } render().then(() => { if (input.value.trim()) res.classList.add("on"); }); };
  const close = () => { stopAns(); bar.classList.remove("open"); res.classList.remove("on"); input.value = ""; input.tabIndex = -1; filter = "all"; box.focus && box.blur(); };
  box.addEventListener("click", (e) => { if (e.target === xb) return; open(); });
  box.tabIndex = 0; box.setAttribute("aria-label", "Search");
  box.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === box) { e.preventDefault(); open(); } });
  xb.addEventListener("click", (e) => { e.stopPropagation(); close(); });
  let tmr; input.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(update, 90); });
  input.addEventListener("keydown", (e) => {
    const as = [...res.querySelectorAll("a.gb-row")];
    if (e.key === "Escape") { close(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); as.forEach((a, i) => a.classList.toggle("sel", i === sel)); as[sel] && as[sel].scrollIntoView({ block: "nearest" }); }
    // Business: Enter sends the question (the answer starts typing now), a second Enter shows it all, a third opens it
    if (e.key === "Enter" && BIZ && input.value.trim()) {
      e.preventDefault(); clearTimeout(tmr);
      const st = ansState, fresh = !ansA;
      (fresh ? render().then(() => res.classList.add("on")) : Promise.resolve()).then(() => {
        const rows = [...res.querySelectorAll("a.gb-row")];
        if (ansA && (fresh || st === 1)) return typeAns(ansA);
        if (ansA && st === 2) { typeAns.skip = 1; return; }
        const go = res.querySelector(".gb-ans-go"); if (ansA && go) return go.click();
        if (rows[sel]) rows[sel].click();
      });
      return;
    }
    if (e.key === "Enter" && as[sel]) { e.preventDefault(); as[sel].click(); }
  });
  document.addEventListener("click", (e) => { if (bar.classList.contains("open") && !bar.contains(e.target) && !res.contains(e.target)) close(); });
})();
