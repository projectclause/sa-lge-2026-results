// Business Science: JSE Top 40 (business-science.html).
// Reads data/jse-top40.json (the companies, their investor-relations pages and the results dates we have sourced)
// and data/jse-news.json (the latest news about each company, refreshed hourly by tools/jse-news.rb).
// Followed companies are kept in this browser only (localStorage "bs-follow").
(function () {
  const root = document.getElementById("bs");
  if (!root) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date()); // YYYY-MM-DD in SAST
  const dnum = (d) => Math.round((Date.parse(d + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 864e5);
  const dayName = (d) => { const n = dnum(d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : MON[+d.slice(5, 7) - 1]; };
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const longDay = (d) => `${DOW[new Date(d + "T12:00:00Z").getUTCDay()]} ${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
  const whenTxt = (d) => { const n = dnum(d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : longDay(d); };
  const fmtShort = (d) => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - Date.parse(t)) / 6e4)); return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`; };

  let follow = []; try { follow = JSON.parse(localStorage.getItem("bs-follow") || "[]"); } catch (e) { /* private mode */ }
  const saveFollow = () => { try { localStorage.setItem("bs-follow", JSON.stringify(follow)); } catch (e) { /* ignore */ } };
  // signed-in readers: a company they follow here also shows in My Preamble (js/auth.js, window.PreMe)
  const syncFollow = (t, name, on) => { const M = window.PreMe; if (!M || !M.user || !M.user()) return; const n = new Date().toISOString(); M.set({ follows: { [`business-science.html#${t}`]: on ? { n: name, at: n, seen: n } : null } }).catch(() => {}); };
  const isF = (t) => follow.includes(t);

  // a steady colour per company for its monogram
  const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const mono = (c) => (c.mono || c.short.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || c.ticker).toUpperCase();
  // the company's own logo (assets/business-science/logos), else its site icon over a monogram
  const logo = (c) => c.logo ? `<span class="bs-logo own" style="--lb:${esc(c.logo_bg || "#fff")}"><img class="ok" alt="" loading="lazy" src="${esc(c.logo)}"></span>`
    : `<span class="bs-logo" style="--lc:hsl(${hue(c.ticker)} 55% 38%)">${esc(mono(c))}${c.domain ? `<img alt="" loading="lazy" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(c.domain)}&sz=128" onload="if(this.naturalWidth>=64)this.classList.add('ok')">` : ""}</span>`;
  const ICON = { News: '<path d="M5 4h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2zM18 9h1.5a1.5 1.5 0 0 1 1.5 1.5V17a2 2 0 0 1-2 2M8 8h7M8 12h7M8 16h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    Results: '<path d="M5 20V10M12 20V4M19 20v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    Event: '<rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' };
  const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.News}</svg>`;

  Promise.all([fetch("data/jse-top40.json?v=" + Date.now()).then((r) => r.json()), fetch("data/jse-news.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ companies: {} })), fetch("data/jse-docs.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ companies: {} })), fetch("data/jse-financials.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ companies: [] })), Promise.resolve({ companies: [] }), fetch("data/jse-ceos.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ ceos: [] })), fetch("data/jse-prices.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ prices: {} })), fetch("data/jse-trackers.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ trackers: {} })), Promise.resolve(null), fetch("data/webcasts.json?v=" + Date.now()).then((r) => r.json()).catch(() => ({ webcasts: {} }))])
    .then(([top, news, docs, fin, hist, ceos, prices, trk, trkNews, wc]) => render(top, news, docs, fin, hist, ceos, prices, trk, trkNews, wc))
    .catch((e) => { console.error(e); root.innerHTML = '<p class="bs-note">The JSE Top 40 could not be loaded. Please refresh the page.</p>'; });

  function render(top, news, docs, fin, hist, ceos, prices, trk, trkNews, wc) {
    const HIST = Object.fromEntries((hist.companies || []).map((x) => [x.ticker, x]));
    const fst = { kind: "annual" };
    const DOCS = docs.companies || {};
    const FIN = Object.fromEntries((fin.companies || []).map((x) => [x.ticker, x]));
    const C = top.companies;
    const BY = Object.fromEntries(C.map((c) => [c.ticker, c]));
    const events = C.flatMap((c) => (c.events || []).map((e) => ({ ...e, c }))).sort((a, b) => a.date.localeCompare(b.date));
    const items = C.flatMap((c) => ((news.companies || {})[c.ticker] || []).map((n) => ({ ...n, c })).concat(((DOCS[c.ticker] || {}).sens || []).filter((x) => x.date && x.url).map((x) => ({ h: x.title, url: x.url, src: "SENS", t: x.date + "T08:00:00+02:00", k: "SENS", c })))).sort((a, b) => String(b.t).localeCompare(String(a.t)));
    const st = { scope: "all", kind: "All", all: false, day: null, q: "" };

    root.innerHTML = `
      <nav class="bs-strip" id="bs-strip" aria-label="Reporting next"></nav>
      <nav class="bs-cr" id="bs-cr" aria-label="Share price and CEO reports"></nav>
      <section class="bs-trk" id="bs-trk" aria-label="Company tracker"></section>
      <div class="bs-pad bs-top"><div><p class="bs-kicker">Business Science <span class="bs-beta" title="Business Science is new and still being built">Beta</span></p><h1>Companies</h1>
        <p class="bs-sub">JSE Top 40 · results, calls and filings</p></div>
        <button class="bs-bell" type="button" aria-label="Followed companies reporting in the next 7 days"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button></div>
      <h2 class="bs-h bs-pad" id="bs-now-h"></h2><p class="bs-hs bs-pad" id="bs-now-s"></p><div class="bs-row" id="bs-now"></div>
      <div id="bs-listen"></div>
      <div class="bs-hrow bs-pad"><div><h2 class="bs-h" id="bs-cal-h">Calendar</h2><p class="bs-hs" id="bs-cal-s"></p></div></div>
      <div class="bs-chips" id="bs-scope"><button class="bs-chip" data-s="all">All Top 40</button><button class="bs-chip" data-s="follow">Following</button></div>
      <div class="bs-cal" id="bs-cal" style="margin-top:10px"></div><div class="bs-evlist" id="bs-evlist" hidden></div>
      <div class="bs-hrow bs-pad"><div><h2 class="bs-h">Latest activities</h2><p class="bs-hs" id="bs-act-s"></p></div><button class="bs-more" type="button" id="bs-all">See all ›</button></div>
      <div class="bs-chips" id="bs-kinds"></div><div class="bs-list" id="bs-act"></div>
      <h2 class="bs-h bs-pad" id="explore">Explore</h2><p class="bs-hs bs-pad">Every company in the index. Tap one for its results dates, news and investor-relations page; follow it to see it first.</p>
      <label class="bs-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" id="bs-q" placeholder="Search company, ticker or sector" aria-label="Search the JSE Top 40"></label>
      <div class="bs-grid" id="bs-grid"></div>
      <p class="bs-note">Index: ${esc(top.review || "FTSE/JSE Top 40")}${top.review_source ? ` (<a href="${esc(top.review_source)}" target="_blank" rel="noopener">source</a>)` : ""}. Dates come from each company's own financial calendar or announcements and can move; check the company's investor-relations page before relying on one. News is gathered from Google News every hour${news.updated ? `, last at ${esc(new Date(news.updated).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}` : ""}. Not investment advice.</p>
      <div class="bs-sheet" id="bs-sheet" hidden><div role="dialog" aria-modal="true" aria-labelledby="bs-sh-n"></div></div>`;

    const $ = (s) => root.querySelector(s);
    const scoped = (list) => (st.scope === "follow" ? list.filter((x) => isF(x.c.ticker)) : list);

    // "Share price & CEO reports" cards (the design Goodman chose): company logo, JSE code and share price with the day's move,
    // then the chief executive's photo, surname and the number of news stories naming them in the last 30 days.
    // Prices come from data/jse-prices.json when a licensed price feed fills it; until then the price is blurred, marked "soon".
    const CEO = Object.fromEntries(((ceos && ceos.ceos) || []).filter((x) => x.name).map((x) => [x.ticker, x]));
    const PX = (prices && prices.prices) || {};
    function drawCR() {
      const cnt = news.counts || {};
      const face = (x) => x && x.img ? `<img class="bscr-face" alt="" loading="lazy" src="${esc(x.img)}">`
        : `<i class="bscr-face ini" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.6 4.3-7 8.5-7s7.7 2.4 8.5 7z"/></svg></i>`;
      const price = (t) => { const p = PX[t];
        if (!p || p.price == null) return `<em class="bscr-px soon" title="Share prices coming soon"><span>R000.00</span><small>soon</small></em>`;
        const up = (p.change_pct || 0) >= 0;
        return `<em class="bscr-px"><span>R${Number(p.price).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span><small class="${up ? "up" : "dn"}">${up ? "▲" : "▼"} ${Math.abs(p.change_pct || 0).toFixed(1)}%</small></em>`; };
      const rows = C.map((c) => ({ c, n: cnt[c.ticker] || {}, x: CEO[c.ticker] }))
        .sort((a, b) => ((b.n.ceo || 0) + (b.n.co || 0)) - ((a.n.ceo || 0) + (a.n.co || 0)));
      // eight cards, as on the home page's Office & Mayor Reports row; on desktop a › after them opens the full list
      $("#bs-cr").innerHTML = rows.slice(0, 8).map(({ c, n, x }) => `<button class="bscr" data-t="${esc(c.ticker)}" title="${esc(c.name)}${x ? ` · ${esc(x.name)}, ${esc(x.title || "CEO")}: ${n.ceo || 0} news reports in the last 30 days` : ""}"><span class="bscr-top">Share price &amp; CEO reports</span>
        <span class="bscr-row">${logo(c)}<b>${esc(c.ticker)}</b>${price(c.ticker)}</span>
        <span class="bscr-row">${face(x)}<b>${esc(x ? x.surname.replace(/^./, (m) => m.toUpperCase()) : "CEO")}</b><em class="bscr-n">${x && n.ceo != null ? n.ceo : "–"}</em></span></button>`).join("") + `<a class="bscr-more" href="#explore" aria-label="All 40 companies">›</a>`;
    }

    // Company tracker (Shoprite first): the company and each of its directors, like the Mayors Tracker. Tabs for the company and
    // every board member; each shows the stories of the last 30 days naming them with the company, refreshed hourly.
    // a tracker marked draft (e.g. still waiting for photos) is kept off the page
    const TRK = Object.fromEntries(Object.entries((trk && trk.trackers) || {}).filter(([, v]) => !v.draft));
    let TRKN = (trkNews && trkNews.trackers) || {};
    // speed: the two big files (tracker news ~660 KB, price history ~420 KB) are not needed for the first screen,
    // so the page is drawn first and they are filled in when they arrive
    let trknReady = !!trkNews;
    fetch("data/jse-tracker-news.json?v=" + Date.now()).then((r) => r.json()).then((d) => { TRKN = d.trackers || {}; }).catch(() => {}).finally(() => { trknReady = true; drawTrk(); loadHist(); });
    // price history is only shown when a company is opened, so it loads last (or straight away on the first open)
    let histP = null;
    const loadHist = () => histP || (histP = fetch("data/jse-history.json?v=" + Date.now()).then((r) => r.json()).then((h) => { (h.companies || []).forEach((x) => { HIST[x.ticker] = x; }); if (typeof window.__bsHistReady === "function") window.__bsHistReady(); }).catch(() => {}));
    // the LIVE line, as on the home page: "Last updated" is the last check, and every 60 seconds the tracker's news file is
    // checked again; if it has changed, the new stories are loaded and the card redrawn in place (the picked person stays)
    const live = { at: new Date(), n: 60, sig: null };
    const sastT = (d) => d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg", hour12: false }) + " SAST";
    const liveSig = () => fetch("data/jse-tracker-news.json", { method: "HEAD", cache: "no-store" }).then((r) => r.ok ? [r.headers.get("etag"), r.headers.get("last-modified"), r.headers.get("content-length")].join("~") : "").catch(() => "");
    liveSig().then((x) => { live.sig = x; });
    setInterval(async () => {
      live.n -= 1; const nEl = document.querySelector("#bs-trk .live-n");
      if (live.n > 0) { if (nEl) nEl.textContent = live.n; return; }
      const x = await liveSig();
      if (x && live.sig && x !== live.sig) { try { const d = await fetch("data/jse-tracker-news.json?v=" + Date.now()).then((r) => r.json()); TRKN = d.trackers || TRKN; } catch (e) {} }
      if (x) live.sig = x; live.at = new Date(); live.n = 60; drawTrk();
    }, 1000);
    const nextDate = (tk) => { const c = BY[tk]; const e = c && (c.events || []).map((x) => x.date).filter((d) => dnum(d) >= 0).sort()[0]; return e || "9999"; };
    const TRK_ORDER = Object.keys(TRK).filter((tk) => BY[tk]).sort((a, b) => nextDate(a).localeCompare(nextDate(b)));
    const tst = { tk: TRK_ORDER[0], sel: 0, all: false };
    const ago = (t) => { const d = Math.round((Date.now() - Date.parse(t)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : fmtShort(t.slice(0, 10)); };
    // the company tracker, drawn like the home page's story card: "Important people at Shoprite" rings, then the picked one
    // a compact label for long titles the SHORT map doesn't know
    const shortRole = (r) => { const x = String(r || "");
      if (/^(group )?(chief executive( officer)?|ceo)$/i.test(x)) return "CEO";
      if (/^(group )?(chief financial officer|financial director|finance director|cfo)$/i.test(x)) return "CFO";
      if (/^(independent )?(non-executive )?chair(man|person|woman)?( of the board)?$/i.test(x)) return "Chair";
      if (/lead independent/i.test(x)) return "Lead independent";
      if (/non-executive/i.test(x)) return "Non-executive";
      return x.length > 24 ? x.replace(/^(Group|Chief Executive(,| of|:)?)\s+/i, "").replace(/^(Executive|Managing Director)[:,]?\s+/i, "").slice(0, 24).trim() : x; };
    const SHORT = { "Chief Executive Officer": "CEO", "Chief Financial Officer": "CFO", "Independent Chairman": "Chairman", "Non-executive Director": "Non-executive", "Alternate Non-executive Director": "Alternate", "Independent Non-executive Director": "Independent", "Group Chief Executive Officer": "CEO", "Chief Finance Officer": "CFO", "Chairman": "Chairman", "Non-executive Co-Deputy Chairman": "Deputy chair", "Lead Independent Director": "Lead independent", "Group Company Secretary & Director of Corporate Affairs": "Company Secretary", "Executive Director, President and Chief Executive Officer": "CEO", "Executive Director and Chief Financial Officer": "CFO", "Executive Director and Executive Vice President: Commercial and Legal": "Legal & Commercial", "Executive Vice President: Southern Africa Operations and Transformation": "Operations", "Executive Vice President: International Chemicals": "Intl Chemicals", "Executive Vice President: Marketing and Sales, Energy and Chemicals Southern Africa": "Marketing & Sales", "Executive Vice President: Business Building, Strategy and Technology": "Strategy & Tech", "Executive Vice President: People, Risk, SHE and Corporate Affairs": "People & Risk", "Executive Vice President: Mining": "Mining", "Chief Enterprise Performance Officer": "Performance", "Chief Legal, Governance and External Affairs Officer": "Legal & Affairs", "President North America and Acting President South America": "Americas", "Chief Development Officer": "Development", "President Australia": "Australia", "Chief Commercial Officer": "Commercial", "Chief Technical Officer": "Technical", "Chief People Officer": "People", "Senior Independent Director": "Senior independent", "Group Company Secretary": "Company Secretary", "Independent Non-executive Director": "Independent", "Chair": "Chair", "Chief executive officer": "CEO", "Chief financial officer": "CFO", "Group executive: Clicks Retailers": "Clicks Retailers", "Managing executive: UPD": "UPD", "Managing executive: Retail business development": "Retail development", "Chief people officer": "People", "Chief information officer": "Information", "CEO, Kumba Iron Ore": "CEO Kumba", "CEO, Brazil": "CEO Brazil", "CEO, Peru": "CEO Peru", "Interim CEO, Chile": "Interim CEO Chile", "Chief Operating Officer": "COO", "Chief Legal & Corporate Affairs Officer": "Legal & Affairs", "Chief People & Organisation Officer": "People", "Chief Projects & Development Officer": "Projects", "Chief Strategy & Sustainability Officer": "Strategy", "CEO, De Beers Group": "CEO De Beers", "CEO, Marketing": "CEO Marketing", "Chief Executive": "CEO", "Chief Corporate Officer": "Corporate", "Director, Digital and Information": "Digital", "Chief Marketing Officer": "Marketing", "Director, Legal and General Counsel": "Legal", "Director, Research and Science": "Research & Science", "Director, Operations": "Operations", "Director, Business Development": "Business Dev", "Regional Director, Americas and Europe": "Americas & Europe", "Regional Director, Asia-Pacific, Middle East and Africa": "APMEA", "President and CEO, Reynolds American": "CEO Reynolds", "Independent Non-executive Director and Chairman": "Chairman" };
    const sinceTxt = (t) => { const m = Math.max(1, Math.round((Date.now() - Date.parse(t)) / 6e4)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : m < 2880 ? "Yesterday" : `${Math.round(m / 1440)} days ago`; };
    function drawTrk() {
      const el = $("#bs-trk"); const T = TRK[tst.tk]; const c = BY[tst.tk];
      if (!T || !c) { el.hidden = true; return; }
      const N = TRKN[tst.tk] || { company: {}, people: {} };
      const co = T.company || c.short;
      const ppl = [{ co: true, name: c.name, sur: co, role: "Company", n: (N.company || {}).n || 0, items: (N.company || {}).items || [] }]
        .concat((T.people || []).map((p) => { const x = (N.people || {})[p.name] || {}; return { ...p, sur: p.sur || p.name.split(" ").slice(1).join(" "), short: p.short || SHORT[p.role] || shortRole(p.role), n: x.n || 0, items: x.items || [] }; }));
      // two people with one surname (Christo and Jacob Wiese): add the first initial
      ppl.filter((q) => !q.co && ppl.filter((r) => !r.co && r.sur === q.sur).length > 1).forEach((q) => { q.sur = q.name[0] + ". " + q.sur; });
      const max = Math.max(1, ...ppl.map((p) => p.n));
      const i = Math.min(tst.sel || 0, ppl.length - 1), p = ppl[i];
      const ring = (q, cnt) => `<span class="trk-ring${q.co ? " co" : ""}" style="--p:${Math.round(q.n / max * 100)}%">${q.co ? logo(c) : q.img ? `<img alt="" loading="lazy" src="${esc(q.img)}">` : `<i class="trk-ini">${esc(q.name.split(" ").map((w) => w[0]).join("").slice(0, 2))}</i>`}${cnt ? `<span class="n">${q.n}</span>` : ""}</span>`;
      const newest = ppl.flatMap((q) => q.items).map((x) => x.t).filter(Boolean).sort().pop();
      const its = p.items, shown = tst.all ? its : its.slice(0, 2);
      const list = its.length ? shown.map((x) => `<a class="trk-r" href="${esc(x.url)}" target="_blank" rel="noopener"><span>${esc(x.src)} · ${esc(ago(x.t))}</span>${esc(x.h)}</a>`).join("")
        : !trknReady ? `<p class="trk-empty">Loading the latest stories…</p>` : `<p class="trk-empty">No stories in the last 30 days name ${esc(p.co ? co : p.name)}${p.co ? "" : " with " + esc(co)}.</p>`;
      const more = its.length > 2 ? `<button class="trk-all" type="button"><span class="sar">${tst.all ? "Show fewer" : `See all ${its.length} reports`} <i aria-hidden="true">${tst.all ? "↑" : "→"}</i></span></button>` : "";
      const today = new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" });
      const nxt = (BY[tst.tk].events || []).filter((x) => dnum(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0];
      const sw = TRK_ORDER.length > 1 ? `<div class="trk-sw" role="tablist" aria-label="Company trackers">${TRK_ORDER.map((tk) => `<button type="button" role="tab" data-tk="${esc(tk)}" aria-selected="${tk === tst.tk}">${logo(BY[tk])}<span>${esc(TRK[tk].company || BY[tk].short)}</span></button>`).join("")}</div>` : "";
      el.innerHTML = `<div class="trk-top"><p class="trk-date">${esc(today)}</p>${sw}</div><article class="trk-card">
        <p class="live trk-live"><span class="live-b">LIVE</span><span class="live-t">Last updated <time datetime="${live.at.toISOString()}">${esc(sastT(live.at))}</time></span><span class="live-c" aria-live="off"><i class="live-dot">· </i>Refreshing in <b class="live-n">${live.n}</b>s</span></p>
        <div class="trk-chead"><b>${esc(co)} tracker</b>${nxt ? `<em class="trk-next">${esc(nxt.type)} · ${esc(whenTxt(nxt.date))}</em>` : ""}${newest ? `<span class="${Date.now() - Date.parse(newest) < 864e5 ? "fresh" : ""}">${esc(sinceTxt(newest))}</span>` : ""}</div>
        <div class="trk-pad"><p class="trk-lbl">Important people at ${esc(co)}</p>
          <div class="trk-players">${ppl.map((q, k) => `<button class="trk-pl" type="button" data-p="${k}" aria-pressed="${k === i}">${ring(q, true)}<b>${esc(q.sur)}</b><small>${esc(q.co ? "JSE: " + c.ticker : q.short)}</small></button>`).join("")}</div>
          <div class="trk-pick"><div class="trk-who">${ring(p)}<div><b>${esc(p.co ? c.name : p.name)}</b><small>${esc(p.co ? (c.sector || "") : p.role)} · ${p.n} report${p.n === 1 ? "" : "s"}</small></div></div>${list}${more}</div></div>
        <p class="trk-foot">People from <a href="${esc(T.source)}" target="_blank" rel="noopener">${esc(host(T.source))} ↗</a> · 30 days of Google News · <button class="trk-co" type="button" data-t="${esc(c.ticker)}">${esc(c.short)} company page ›</button></p></article>`;
    }
    $("#bs-trk").addEventListener("click", (e) => { const sb = e.target.closest(".trk-sw button"); if (sb) { e.stopPropagation(); tst.tk = sb.dataset.tk; tst.sel = 0; tst.all = false; drawTrk(); return; }
      if (e.target.closest(".trk-all")) { e.stopPropagation(); tst.all = !tst.all; drawTrk(); return; }
      const b = e.target.closest(".trk-pl"); if (!b) return; e.stopPropagation(); tst.sel = +b.dataset.p; tst.all = false; drawTrk(); });

    function drawNow() {
      const up = scoped(events).filter((e) => dnum(e.date) >= 0);
      const past = scoped(events).filter((e) => dnum(e.date) < 0 && dnum(e.date) > -15).reverse();
      const live = up.some((e) => dnum(e.date) === 0);
      const list = (up.length ? up : past).filter((e, i, a) => a.findIndex((x) => x.c.ticker === e.c.ticker) === i).slice(0, 14);
      const week = up.some((e) => dnum(e.date) < 7);
      $("#bs-now-h").textContent = week ? "Reporting this week" : up.length ? "Reporting next" : "Reported recently";
      $("#bs-now-s").textContent = st.scope === "follow" ? "Followed companies" : "";
      $("#bs-now").innerHTML = list.length ? list.map((e) => { const n = dnum(e.date);
        return `<button class="bs-st ${n === 0 ? "live" : n > 0 && n < 7 ? "soon" : ""}" data-t="${esc(e.c.ticker)}" title="${esc(e.c.name + ": " + e.type)}"><span class="ring"><span>${logo(e.c)}</span></span><b>${esc(e.c.short)}</b><small>${esc(whenTxt(e.date))}</small></button>`; }).join("")
        : `<p class="bs-empty bs-pad">${st.scope === "follow" ? "Follow companies below to see their dates here." : "No dates in the next few weeks."}</p>`;
      // phones: the same seven-circle strip as the home page, pinned under the menu
      const all = (up.length ? up : past).filter((e, i, a) => a.findIndex((x) => x.c.ticker === e.c.ticker) === i);
      $("#bs-strip").innerHTML = all.map((e) => { const n = dnum(e.date);
        return `<button class="bs-sc ${n === 0 ? "live" : n > 0 && n < 7 ? "soon" : ""}" data-t="${esc(e.c.ticker)}" aria-label="${esc(e.c.name + ", " + e.type + ", " + whenTxt(e.date))}"><span class="c">${logo(e.c)}</span><span class="l">${esc(e.c.short)}</span><span class="d">${esc(n === 0 ? "Today" : n === 1 ? "Tomorrow" : fmtShort(e.date))}</span></button>`; }).join("");
    }

    function drawCal() {
      const up = scoped(events).filter((e) => dnum(e.date) >= 0);
      const days = [...new Set([today, ...up.map((e) => e.date)])].slice(0, 30);
      $("#bs-cal-s").textContent = st.scope === "follow" ? "Followed companies" : "All JSE Top 40 companies · follow some to filter";
      $("#bs-cal").innerHTML = days.map((d) => { const ev = up.filter((e) => e.date === d); const cos = [...new Map(ev.map((e) => [e.c.ticker, e.c])).values()];
        return `<button class="bs-day${d === today ? " today" : ""}" data-d="${d}" aria-pressed="${st.day === d}"><span class="d"><b>${+d.slice(8)}</b><span>${esc(dayName(d))}</span></span>
          <span class="ev${cos.length ? "" : " none"}">${cos.length ? cos.slice(0, 3).map(logo).join("") + (cos.length === 1 ? `<em>${esc(cos[0].short)}</em>` : `<em>${cos.length > 3 ? "+" + (cos.length - 3) : ""}</em>`) : "No events"}</span></button>`; }).join("");
      const box = $("#bs-evlist");
      const ev = st.day ? up.filter((e) => e.date === st.day) : [];
      box.hidden = !ev.length;
      box.innerHTML = ev.map((e) => evRow(e)).join("");
    }
    // in the company sheet (own = true) the row leads with the event, not the company's name again
    const evRow = (e, own) => `<div class="bs-it"><span class="ic">${logo(e.c)}<i>${ic("Event")}</i></span><a class="tx" href="${esc(e.webcast_url || e.source || e.c.ir_url || "#")}" target="_blank" rel="noopener"><b>${esc(own ? e.type : e.c.short)}<small>${esc(whenTxt(e.date))}</small></b><p>${own ? "" : `<span class="k">${esc(e.type)}</span>`}${[own ? "" : " ", e.period, e.webcast_url ? "Webcast" : "", e.note].filter((x) => x && x.trim()).map(esc).join(" • ").replace(/^/, own ? "" : " • ")}</p></a></div>`;

    const KINDS = ["All", "SENS", "Results", "Trading statement", "Dividend", "Deal", "Leadership", "Regulation"];
    $("#bs-kinds").innerHTML = KINDS.map((k) => `<button class="bs-chip" data-k="${k}">${k}</button>`).join("");
    const newsRow = (n) => `<div class="bs-it"><span class="ic">${logo(n.c)}<i>${ic(n.k === "Results" ? "Results" : "News")}</i></span><a class="tx" href="${esc(n.url)}" target="_blank" rel="noopener"><b>${esc(n.c.short)}<small class="${Date.now() - Date.parse(n.t) < 12 * 36e5 ? "new" : ""}">${ago(n.t)}</small></b><p><span class="k">${esc(n.k === "News" ? n.src : n.k)}</span> • ${esc(n.h)}${n.k === "News" || n.k === "SENS" ? "" : ` <span>(${esc(n.src)})</span>`}</p></a></div>`;
    function drawAct() {
      let list = scoped(items);
      if (st.kind !== "All") list = list.filter((n) => n.k === st.kind);
      $("#bs-act-s").textContent = st.scope === "follow" ? "Followed companies" : "All Top 40 companies";
      $("#bs-act").innerHTML = list.length ? list.slice(0, st.all ? 120 : 10).map(newsRow).join("") : `<p class="bs-empty">${st.scope === "follow" && !follow.length ? "Follow companies below to see their news here." : "Nothing in the last two weeks."}</p>`;
      $("#bs-all").hidden = list.length <= 10;
      $("#bs-all").textContent = st.all ? "Show less ‹" : "See all ›";
      root.querySelectorAll("#bs-kinds .bs-chip").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === st.kind));
    }

    // companies we hold no recording for stay blurred, marked Coming soon
    function soonCasts(have) {
      const rest = C.filter((c) => !have.includes(c.ticker)).sort((a, b) => a.short.localeCompare(b.short));
      if (!rest.length) return "";
      return `<div class="bs-soon bs-soon-casts"><div class="bs-soon-in" aria-hidden="true" inert><div class="bs-list bs-casts">${rest.slice(0, 2).map((c) => `<div class="bs-cast">${logo(c)}<span class="tx"><b>${esc(c.short)}</b><small>Results webcast</small></span></div>`).join("")}</div></div>
        <div class="bs-soon-tag"><b>Coming soon</b><span>${rest.length} more ${rest.length === 1 ? "company" : "companies"}: ${esc(rest.slice(0, 3).map((c) => c.short).join(", "))}${rest.length > 3 ? " and others" : ""}</span></div></div>`;
    }
    const SOONP = () => `<span class="bs-soonp" aria-label="Listening coming soon"><span class="bs-cplay" aria-hidden="true">${playI}</span><b>Soon</b></span>`;
    function drawListen() {
      const last = cast.last();
      const list = Object.keys(WC).filter((t) => BY[t] && WC[t].audio && (AB || WC[t].paras)).sort((a, b) => ((last && b === last.t) - (last && a === last.t)) || (WC[b].approx_dur > 300) - (WC[a].approx_dur > 300) || BY[a].short.localeCompare(BY[b].short));
      $("#bs-listen").innerHTML = list.length ? `<h2 class="bs-h bs-pad">${last && WC[last.t] ? "Continue listening" : "Results webcasts"}</h2><p class="bs-hs bs-pad">${AB ? "Listen to results calls right here, with live transcripts" : "Read the transcripts now · listening coming soon"}</p>
        <div class="bs-list bs-casts">${list.slice(0, st.allCasts ? 99 : 4).map((t) => { const w = WC[t], pos = last && last.t === t ? last.at : 0; return `<button class="bs-cast" data-cast="${esc(t)}">${logo(BY[t])}<span class="tx"><b>${esc(BY[t].short)}</b><small><i>T</i> ${esc(shortLabel(w.label))} · ${fmtT(w.approx_dur)}</small>${pos ? `<span class="bs-cprog"><i style="width:${Math.min(100, pos / w.approx_dur * 100).toFixed(1)}%"></i></span>` : ""}</span>${AB ? `<span class="bs-cplay">${playI}</span>` : SOONP()}</button>`; }).join("")}</div>
        ${list.length > 4 ? `<button class="bs-more bs-pad${st.allCasts ? " op" : ""}" id="bs-allcasts" aria-expanded="${st.allCasts ? "true" : "false"}">${st.allCasts ? "Show fewer" : `All ${list.length} webcasts`}</button>` : ""}${soonCasts(list)}` : "";
    }

    function drawGrid() {
      const q = st.q.trim().toLowerCase();
      const list = C.filter((c) => !q || [c.name, c.short, c.ticker, c.sector].join(" ").toLowerCase().includes(q))
        .sort((a, b) => (isF(b.ticker) - isF(a.ticker)) || a.short.localeCompare(b.short));
      $("#bs-grid").innerHTML = list.map((c) => `<button class="bs-co" data-t="${esc(c.ticker)}">${logo(c)}<span><b>${esc(c.short)}</b><small>${isF(c.ticker) ? '<span class="star">★</span> ' : ""}${esc(c.ticker)} · ${esc(c.sector || "")}</small></span></button>`).join("") || '<p class="bs-empty">No company matches.</p>';
    }

    function drawBell() {
      const n = events.filter((e) => isF(e.c.ticker) && dnum(e.date) >= 0 && dnum(e.date) < 7).length;
      const b = $(".bs-bell"); if (n) b.dataset.n = n; else delete b.dataset.n;
    }

    // a company page: Overview (dates, news), Results (each period's documents), Filings (SENS), Reports
    const DOCICON = { "Results announcement": "📄", Presentation: "📊", Webcast: "🎧", Transcript: "📝", "Annual financial statements": "📘", "Data pack / supplementary": "🧮", Video: "🎬" };
    const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
    const fmtDay = (d) => d ? `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : "";
    const docRow = (x) => `<a class="bs-doc" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="di" aria-hidden="true">${DOCICON[x.kind] || "📄"}</span><span class="dt"><b>${esc(x.kind)}</b><small>${x.source === "republisher" ? `Copy on ${esc(host(x.url))} · ` : ""}${esc(x.title && x.title !== x.kind ? x.title : host(x.url))}</small></span><span class="dx" aria-hidden="true">↗</span></a>`;
    // ---- company page and event page (full screen, in the style of the Quartr app) ----
    const periodsOf = (t) => ((DOCS[t] || {}).periods || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const has = (p, k) => (p.docs || []).find((d) => d.kind === k);
    const marks = (p) => `<span class="bs-marks">${has(p, "Transcript") ? "<i title=\"Transcript\">T</i>" : ""}${has(p, "Presentation") ? "<i title=\"Slides\">▭</i>" : ""}${has(p, "Results announcement") ? "<i title=\"Report\">▮</i>" : ""}</span>`;
    const back = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const chev = '<svg class="cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const playI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l9 5-9 5z" fill="currentColor"/></svg>';
    const followBtn = (t, cls) => `<button class="bs-pill ${cls || ""}${isF(t) ? " on" : ""}" data-f="${esc(t)}">${isF(t) ? "Following" : "Follow"}</button>`;
    const evLine = (t, p, i) => `<button class="bs-evl" data-ev="${esc(t)}" data-i="${i}">${logo(BY[t])}<span class="tx"><b>${esc(p.period)}</b><small>${marks(p)}${esc(p.date ? fmtDay(p.date) : p.type || "")}</small></span>${has(p, "Webcast") ? `<span class="bs-play">${playI}</span>` : chev}</button>`;
    const TABS = [["overview", "Overview"], ["events", "Events"], ["documents", "Documents"], ["financials", "Financials"], ["press", "Press releases"], ["mentions", "Mentions"]];
    // reported figures from the latest results announcement: this period, the same period a year earlier, and the change
    const ORDER = ["revenue", "ebitda", "ebit", "eps", "heps"];
    const NAME = { revenue: "Revenue", ebitda: "EBITDA", ebit: "EBIT", eps: "EPS", heps: "HEPS" };
    // a reported figure in the unit the company used, shown short: R58.8bn, US$405m, 1 517.9c, 146.1p, €4.27
    const num = (v, u) => { if (v == null || v === "") return "–"; const n = +v; if (isNaN(n)) return esc(v); u = u || "";
      const sym = /US\$|USD|US cents|US c/i.test(u) ? "US$" : /EUR|€|euro/i.test(u) ? "€" : /GBP|£|pence/i.test(u) ? "£" : /CHF/i.test(u) ? "CHF " : /^\$/.test(u) ? "US$" : "R";
      const f = (x, d, min) => x.toLocaleString("en-GB", { maximumFractionDigits: d, minimumFractionDigits: min || 0 });
      if (/cent/i.test(u)) return f(n, 2) + (/US/i.test(u) ? " US c" : /euro|EUR/i.test(u) ? " € c" : "c");
      if (/pence|GBp/.test(u) || /pence/i.test(u)) return f(n, 2) + "p";
      let m = null; // the figure in millions
      if (/['’]000|R000|thousand/i.test(u)) m = n / 1000; else if (/billion|bn/i.test(u)) m = n * 1000; else if (/million|m\b/i.test(u)) m = n;
      if (m == null) return (n < 0 ? "-" : "") + sym + f(Math.abs(n), 2, 2); // per-share amounts in rand, euro or dollars
      const a = Math.abs(m), s0 = m < 0 ? "-" : "";
      return s0 + sym + (a >= 1000 ? f(a / 1000, 1) + "bn" : f(a, a < 10 ? 1 : 0) + "m"); };
    const cur = (u) => /US\$|USD|US cents/i.test(u) ? "US$" : /EUR|€/i.test(u) ? "€" : /GBP|£|pence/i.test(u) ? "£" : /CHF/i.test(u) ? "CHF" : "R";
    function finTable(t, full) {
      const F = FIN[t]; if (!F || !(F.metrics || []).length) return full ? '<p class="bs-empty">No reported figures collected yet.</p>' : "";
      const ms = F.metrics.slice().sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
      const ch = (m) => { if (m.value == null || m.prior == null || +m.prior === 0 || isNaN(+m.value) || isNaN(+m.prior)) return ""; const p = (+m.value - +m.prior) / Math.abs(+m.prior) * 100;
        return `<span class="bs-chg ${p < 0 ? "dn" : "up"}">${p > 0 ? "+" : ""}${p.toFixed(1)}%</span>`; };
      const units = [...new Set(ms.map((m) => m.unit).filter(Boolean))];
      return `<div class="bs-fin"><div class="bs-fin-h"><span>Reported</span><span>${esc(F.period)}</span><span title="${esc(F.comparative || "")}">${esc(String(F.comparative || "Prior").replace(/\s*\(.*$/, ""))}</span><span>Change</span></div>
        ${ms.map((m) => `<div class="bs-fin-r" title="${esc(m.quote || "")}"><span><b>${esc(NAME[m.key] || m.key)}</b>${m.label && m.label.toLowerCase() !== (NAME[m.key] || "").toLowerCase() ? `<small>${esc(m.label)}</small>` : ""}</span><span class="v">${num(m.value, m.unit)}</span><span class="p">${num(m.prior, m.unit)}</span><span>${ch(m)}</span></div>`).join("")}
        <p class="bs-fin-s">Reported by the company${F.source_url ? ` · <a href="${esc(F.source_url)}" target="_blank" rel="noopener">${esc(F.source_title || "results announcement")} ↗</a>` : ""}${units.length ? " · " + units.map(esc).join(", ") : ""}. Change worked out from the two reported figures.</p></div>`;
    }

    // five years of reported figures: one bar chart per measure (annual or interim), then the table with sources
    const baseV = (v, u) => { u = u || ""; v = +v;
      if (/cent|pence|\bp\b|GBp/i.test(u)) return { v, k: "ps" };
      if (/per share|\/share|^rand$|^R$|^€$|^US\$$|^\$$|^EUR$|^USD$/i.test(u.trim())) return { v: v * 100, k: "ps" };
      if (/['’]000|R000|thousand/i.test(u)) return { v: v / 1000, k: "m" };
      if (/billion|bn/i.test(u)) return { v: v * 1000, k: "m" };
      return { v, k: "m" }; };
    function histView(t) {
      const H = HIST[t]; if (!H || !(H.periods || []).length) return FIN[t] ? "" : '<p class="bs-empty">No reported figures collected yet.</p>';
      const isQ = (p) => /quarter/i.test(p.type || "") || /^Q[1-4]/.test(p.period || ""), isAnn = (p) => !isQ(p) && /annual|full|FY|year/i.test(p.type || "") && !/interim|half|H1/i.test(p.type || "");
      const hasQ = H.periods.some(isQ);
      const ps = H.periods.filter((p) => (fst.kind === "annual" ? isAnn(p) : fst.kind === "quarterly" ? isQ(p) : !isAnn(p) && !isQ(p))).sort((a, b) => String(a.period_end || a.published || "").localeCompare(String(b.period_end || b.published || "")));
      const charts = ORDER.map((k) => {
        const pts = ps.map((p) => ({ p, m: (p.metrics || {})[k] })).filter((x) => x.m && x.m.value != null && !isNaN(+x.m.value)).map((x) => ({ ...x, b: baseV(x.m.value, x.m.unit).v }));
        const labels = [...new Set(pts.map((x) => x.m.label).filter(Boolean))];
        if (pts.length < 2) return "";
        const units = [...new Set(pts.map((x) => x.m.unit))];
        const max = Math.max(...pts.map((x) => x.b), 0), min = Math.min(...pts.map((x) => x.b), 0), span = (max - min) || 1;
        const W = 320, Hh = 120, bw = Math.min(34, (W - (pts.length - 1) * 6) / pts.length), gap = (W - bw * pts.length) / Math.max(1, pts.length - 1);
        const y0 = Hh * (max / span);
        const bars = pts.map((x, i) => { const v = x.b, h = Math.max(2, Math.abs(v) / span * Hh), y = v >= 0 ? y0 - h : y0, last = i === pts.length - 1;
          return `<g class="bar${last ? " last" : ""}" tabindex="0" data-tip="${esc(x.p.period)}: ${esc(num(x.m.value, x.m.unit))}${x.m.label ? " · " + esc(x.m.label) : ""}${x.p.restated ? " · restated" : ""}"><rect x="${(i * (bw + gap)).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4"/><rect class="hit" x="${(i * (bw + gap) - gap / 2).toFixed(1)}" y="0" width="${(bw + gap).toFixed(1)}" height="${Hh}"/></g>`; }).join("");
        const lastV = pts[pts.length - 1];
        return `<figure class="bs-hc"><figcaption><b>${esc(NAME[k])}</b><span>${esc(units.join(", "))}${labels.length > 1 ? " · line names vary between periods, hover a bar" : ""}${(H.chart_notes || {})[k] ? " · " + esc(H.chart_notes[k]) : ""}</span><em>${esc(num(lastV.m.value, lastV.m.unit))} <small>${esc(lastV.p.period)}</small></em></figcaption>
          <svg viewBox="-2 -4 ${W + 4} ${Hh + 26}" role="img" aria-label="${esc(NAME[k])} by period">${bars}<line x1="-2" x2="${W + 2}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}" class="base"/>${pts.map((x, i) => (i === 0 || i === pts.length - 1) ? `<text x="${(i * (bw + gap) + bw / 2).toFixed(1)}" y="${Hh + 18}" text-anchor="middle">${esc(x.p.period)}</text>` : "").join("")}</svg></figure>`;
      }).join("");
      const rows = H.periods.slice().sort((a, b) => String(b.period_end || b.published || "").localeCompare(String(a.period_end || a.published || "")));
      const cell = (m) => m && m.value != null ? `${esc(num(m.value, m.unit))}` : "–";
      return `<h3>Five-year history</h3><div class="bs-chips bs-fk"><button class="bs-chip" data-fk="annual" aria-pressed="${fst.kind === "annual"}">Annual</button><button class="bs-chip" data-fk="interim" aria-pressed="${fst.kind === "interim"}">Interim</button>${hasQ ? `<button class="bs-chip" data-fk="quarterly" aria-pressed="${fst.kind === "quarterly"}">Quarterly</button>` : ""}</div>
        ${charts || '<p class="bs-empty">Not enough periods for a chart.</p>'}<div class="bs-tip" hidden></div>
        <h3>All reported periods</h3><div class="bs-htab"><table><thead><tr><th>Period</th>${ORDER.map((k) => `<th>${NAME[k]}</th>`).join("")}<th></th></tr></thead><tbody>${rows.map((p) => `<tr><th${p.note ? ` title="${esc(p.note)}"` : ""}>${esc(p.period)}<small>${esc(p.type || "")}${p.restated ? " · restated" : ""}${p.note ? " · note" : ""}</small></th>${ORDER.map((k) => `<td title="${esc(((p.metrics || {})[k] || {}).label || "")} ${esc(((p.metrics || {})[k] || {}).unit || "")}">${cell((p.metrics || {})[k])}</td>`).join("")}<td>${p.source_url ? `<a href="${esc(p.source_url)}" target="_blank" rel="noopener" aria-label="Source for ${esc(p.period)}">↗</a>` : ""}</td></tr>`).join("")}</tbody></table></div>
        <p class="bs-fin-s">Figures as each company reported them, with the unit it used (hover a cell for the company's own label). Money in millions unless marked; EPS and HEPS in cents (c) or the company's currency cents. ↗ opens the document each period came from.</p>`;
    }

    function coBody(t, tab) {
      const c = BY[t], D = DOCS[t] || {}, ps = periodsOf(t);
      const nw = ((news.companies || {})[t] || []).map((n) => ({ ...n, c }));
      const next = (c.events || []).filter((e) => dnum(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
      if (tab === "events") {
        return (next.length ? `<h3>Upcoming</h3><div class="bs-list">${next.map((e) => evRow({ ...e, c }, true)).join("")}</div>` : "")
          + `<h3>Past events</h3>${ps.length ? ps.map((p, i) => evLine(t, p, i)).join("") : '<p class="bs-empty">No past events collected yet.</p>'}`;
      }
      if (tab === "documents") {
        return (ps.length ? ps.map((p) => `<section class="bs-per"><header><b>${esc(p.period)}</b><span>${esc(p.type || "")}${p.date ? " · " + esc(fmtDay(p.date)) : ""}</span></header>${(p.docs || []).map(docRow).join("")}</section>`).join("") : "")
          + ((D.reports || []).length ? `<section class="bs-per"><header><b>Annual reports</b><span></span></header>${D.reports.map((r) => docRow({ kind: r.kind + (r.year ? " " + r.year : ""), title: r.title, url: r.url, source: r.source })).join("")}</section>` : "")
          + (D.results_url ? `<p class="bs-more-l"><a href="${esc(D.results_url)}" target="_blank" rel="noopener">Every past result on ${esc(host(D.results_url))} ↗</a></p>` : "")
          || '<p class="bs-empty">No documents collected yet.</p>';
      }
      if (tab === "press") {
        const ss = (D.sens || []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
        return ss.length ? `<div class="bs-list">${ss.map((x) => `<div class="bs-it"><span class="ic">${logo(c)}<i>${ic("News")}</i></span><a class="tx" href="${esc(x.url)}" target="_blank" rel="noopener"><b>SENS<small>${esc(fmtDay(x.date))}</small></b><p>${esc(x.title)} <span>(${esc(host(x.url))})</span></p></a></div>`).join("")}</div>
          <p class="bs-more-l">SENS is the JSE's company announcement service. Links open the copy on the company's site or a news service that republishes SENS.</p>` : '<p class="bs-empty">No announcements collected yet.</p>';
      }
      if (tab === "financials") return `${FIN[t] ? `<h3>${esc(FIN[t].period)} results</h3>${finTable(t, true)}` : ""}${histView(t)}`;
      if (tab === "mentions") return `<div class="bs-list">${nw.length ? nw.map(newsRow).join("") : '<p class="bs-empty">Nothing in the news in the last two weeks.</p>'}</div>`;
      const rel = C.filter((x) => x.ticker !== t && x.sector && x.sector === c.sector);
      const slides = ps.map((p) => ({ p, d: has(p, "Presentation") })).filter((x) => x.d).slice(0, 4);
      return `${ps.length ? `<h3>Latest event</h3>${evLine(t, ps[0], 0)}` : ""}
        ${finTable(t)}
        ${ps.length > 1 ? `<button class="bs-rowlink" data-tab="events" data-co="${esc(t)}">All ${ps.length - 1} earlier event${ps.length > 2 ? "s" : ""}${chev}</button>` : ""}
        ${next.length ? `<h3>Next event</h3><a class="bs-evl" href="${esc(next[0].source || c.ir_url || "#")}" target="_blank" rel="noopener">${logo(c)}<span class="tx"><b>${esc(next[0].type)}${next[0].period ? " · " + esc(next[0].period) : ""}</b><small>${esc(fmtDay(next[0].date))}${next[0].note ? " · " + esc(next[0].note) : ""}</small></span>${chev}</a>` : ""}
        ${slides.length ? `<h3>Slides</h3><div class="bs-slides">${slides.map((x) => `<a class="bs-slide" href="${esc(x.d.url)}" target="_blank" rel="noopener" style="--lb:${esc(c.logo_bg || "#26272b")}">${logo(c)}<b>${esc(x.p.period)}</b><span>Results presentation</span><em>▭ Slides</em></a>`).join("")}</div>` : ""}
        <h3>About</h3><div class="bs-facts">${c.sector ? `<div><small>Sector</small><b>${esc(c.sector)}</b></div>` : ""}${c.year_end ? `<div><small>Financial year ends</small><b>${esc(c.year_end)}</b></div>` : ""}<div><small>JSE code</small><b>${esc(c.ticker)}</b></div>${c.domain ? `<div><small>Website</small><b><a href="https://${esc(c.domain)}" target="_blank" rel="noopener">${esc(c.domain)}</a></b></div>` : ""}</div>
        ${c.ir_url ? `<p class="bs-more-l"><a href="${esc(c.ir_url)}" target="_blank" rel="noopener">Investor relations on ${esc(host(c.ir_url))} ↗</a></p>` : ""}
        ${rel.length ? `<h3>Related companies</h3><div class="bs-rel">${rel.map((x) => `<button data-t="${esc(x.ticker)}">${logo(x)}<b>${esc(x.short)}</b></button>`).join("")}</div>` : ""}`;
    }

    function show(html, tint) {
      const sh = $("#bs-sheet");
      sh.firstElementChild.innerHTML = html;
      sh.style.setProperty("--tint", tint || "transparent");
      sh.classList.toggle("tinted", !!tint);
      sh.hidden = false; document.documentElement.style.overflow = "hidden";
      sh.scrollTop = 0; sh.firstElementChild.scrollTop = 0;
      const b = sh.querySelector(".bs-back"); if (b && !sh.contains(document.activeElement)) b.focus();
    }
    // TradingView's free Symbol Overview widget: JSE prices delayed 15 minutes, with TradingView's credit line kept, as its terms require
    function mountTV() {
      const box = document.querySelector("#bs-sheet .bs-tv");
      if (!box || box.dataset.done) return;
      box.dataset.done = "1";
      const sym = box.dataset.sym, name = box.dataset.name, slug = sym.replace(":", "-");
      box.innerHTML = `<div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div>
        <div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/symbols/${esc(slug)}/" rel="noopener nofollow" target="_blank">${esc(name)} share price</a> by TradingView · delayed 15 min</div></div>`;
      const sc = document.createElement("script");
      sc.src = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
      sc.async = true;
      sc.textContent = JSON.stringify({
        symbols: [[name, sym + "|1D"]],
        chartOnly: false, width: "100%", height: "100%", autosize: true, locale: "en",
        colorTheme: "dark", isTransparent: true, backgroundColor: "rgba(0,0,0,0)",
        fontFamily: "DM Sans, system-ui, sans-serif", fontSize: "10", headerFontSize: "medium",
        fontColor: "#aab4c2", widgetFontColor: "#e8edf3", gridLineColor: "rgba(170,180,194,0.08)",
        lineWidth: 2, lineType: 0, chartType: "area", lineColor: "#4ea3ff", topColor: "rgba(78,163,255,0.28)", bottomColor: "rgba(78,163,255,0)",
        upColor: "#22ab94", downColor: "#f7525f", borderUpColor: "#22ab94", borderDownColor: "#f7525f", wickUpColor: "#22ab94", wickDownColor: "#f7525f",
        volumeUpColor: "rgba(34,171,148,0.5)", volumeDownColor: "rgba(247,82,95,0.5)",
        scalePosition: "right", scaleMode: "Normal", valuesTracking: "1", changeMode: "price-and-percent",
        dateRanges: ["1d|1", "1m|30", "3m|60", "12m|1D", "60m|1W", "all|1M"],
        noTimeScale: false, hideDateRanges: false, hideMarketStatus: false, hideSymbolLogo: true,
      });
      box.querySelector(".tradingview-widget-container").appendChild(sc);
    }
    function openCo(t, tab) {
      const c = BY[t]; if (!c) return;
      loadHist();
      tab = TABS.some(([k]) => k === tab) ? tab : "overview";
      show(`<div class="bs-pg-top"><button class="bs-round bs-back" data-close="1" aria-label="Back">${back}</button><span class="bs-pg-t">${esc(c.short)}</span>${followBtn(t)}</div>
        <div class="bs-hero">${logo(c)}<div><h2 id="bs-sh-n">${esc(c.short)}</h2><p><span class="flag" aria-label="South Africa">🇿🇦</span> ${esc(c.ticker)}</p></div></div>
        <nav class="bs-tabs3" role="tablist">${TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" data-co="${esc(t)}" aria-selected="${k === tab}">${l}</button>`).join("")}</nav>
        <div class="bs-tabp">${coBody(t, tab)}</div>`);
      const cur = $("#bs-sheet").querySelector('.bs-tabs3 [aria-selected="true"]'); if (cur) cur.scrollIntoView({ block: "nearest", inline: "center" });
      history.replaceState(null, "", "#" + t + (tab === "overview" ? "" : "/" + tab));
      mountTV();
    }
    // price history arrived after the page was drawn: refresh an open Financials tab so its figures appear
    window.__bsHistReady = () => { const sh = $("#bs-sheet"); const on = sh && !sh.hidden && sh.querySelector('.bs-tabs3 [data-tab="financials"][aria-selected="true"]'); if (on) { const p = sh.querySelector(".bs-tabp"); if (p) p.innerHTML = coBody(on.dataset.co, "financials"); } };
    function openEv(t, i) {
      const c = BY[t], p = periodsOf(t)[i]; if (!c || !p) return openCo(t);
      const web = has(p, "Webcast"), tr = has(p, "Transcript"), sl = has(p, "Presentation"), rep = has(p, "Results announcement");
      const rest = (p.docs || []).filter((d) => ![web, tr, sl, rep].includes(d));
      show(`<div class="bs-pg-top"><button class="bs-round bs-back" data-co-back="${esc(t)}" aria-label="Back to ${esc(c.short)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="bs-pg-t"></span>${followBtn(t, "glass")}</div>
        <div class="bs-art">${logo(c)}</div>
        <div class="bs-evh"><div><h2 id="bs-sh-n">${esc(p.period)}</h2><p>${esc(c.short)} · ${esc(p.type || "Results")}</p></div></div>
        ${castPi(t) === i ? `<button class="bs-castcard" data-cast="${esc(t)}">${AB ? `<span class="bs-cplay">${playI}</span>` : SOONP()}<span><b>${AB ? "Listen to the webcast" : "Read the webcast transcript"}</b><small>${fmtT(WC[t].approx_dur)} · with a live transcript</small></span></button>` : `<div class="bs-soon bs-soon-pl"><div class="bs-soon-in bs-player" aria-hidden="true" inert>
          <div class="bar"><i style="width:34%"></i></div><div class="tm"><span>–:–</span><span>–:–</span></div>
          <div class="ctl"><span class="sk">15</span><span class="pb">${playI}</span><span class="sk">15</span></div></div>
          <div class="bs-soon-tag"><b>Coming soon</b><span>Listen to the webcast in Preamble, with a live transcript</span></div></div>`}
        ${web ? `<p class="bs-ext"><a href="${esc(web.url)}" target="_blank" rel="noopener">Meanwhile, listen on ${esc(host(web.url))} ↗</a></p>` : ""}
        ${tr ? `<a class="bs-card" href="${esc(tr.url)}" target="_blank" rel="noopener"><p>${esc(tr.title && tr.title !== "Transcript" ? tr.title : "Everything management said on the call, word for word.")}</p><span class="bs-chipb">T&nbsp; Transcript</span></a>` : ""}
        ${sl ? `<a class="bs-card bs-slidecard" href="${esc(sl.url)}" target="_blank" rel="noopener" style="--lb:${esc(c.logo_bg || "#26272b")}">${logo(c)}<small>Investor presentation</small><b>${esc(p.period)} results</b>${p.date ? `<small>${esc(fmtDay(p.date))}</small>` : ""}<span class="bs-chipb">▭&nbsp; Slides</span></a>` : ""}
        ${rep ? `<a class="bs-rowcard" href="${esc(rep.url)}" target="_blank" rel="noopener"><span class="ri">▮</span><b>Report</b><small>${rep.source === "republisher" ? "Copy on " + esc(host(rep.url)) : esc(host(rep.url))}</small>${chev}</a>` : ""}
        ${rest.length ? `<div class="bs-per">${rest.map(docRow).join("")}</div>` : ""}
        <h3>Company</h3><div class="bs-corow"><button class="bs-co2" data-t="${esc(t)}">${logo(c)}<span><b>${esc(c.short)}</b><small>🇿🇦 ${esc(c.ticker)}</small></span></button>${followBtn(t, "dark")}</div>
        ${p.date ? `<p class="bs-pub">Published · ${esc(fmtDay(p.date))}</p>` : ""}`, c.logo_bg || "#3a1414");
      history.replaceState(null, "", `#${t}/e/${i}`);
    }
    // ---- webcasts: audio player with a live transcript (the Quartr-style player page) ----
    const WC = (wc && wc.webcasts) || {}, AB = new URLSearchParams(location.search).get("audio") || (wc && wc.audio_base) || "";
    const nrm = (x) => String(x || "").toUpperCase().replace(/\s+/g, "").replace(/FY(\d\d)(?!\d)/g, "FY20$1");
    const shortLabel = (l) => String(l || "").replace(/\s*(interim|annual|half-year|full-year)?\s*results$/i, "").trim() || l;
    const fmtT = (x) => { x = Math.max(0, Math.round(x || 0)); const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), q = String(x % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${q}` : `${m}:${q}`; };
    const castPi = (t) => WC[t] && WC[t].audio && (AB || WC[t].paras) ? periodsOf(t).findIndex((p) => nrm(WC[t].label).startsWith(nrm(p.period))) : -1;
    const au = new Audio(); au.preload = "metadata";
    const cast = { t: null, paras: [], cur: -1, q: "", hit: 0, follow: true, userScroll: 0, speeds: [1, 1.25, 1.5, 2, 0.75],
      last() { try { return JSON.parse(localStorage.getItem("bs-cast") || "null"); } catch (e) { return null; } },
      save() { if (this.t) try { localStorage.setItem("bs-cast", JSON.stringify({ t: this.t, at: Math.round(au.currentTime || 0) })); } catch (e) { /* private mode */ } } };
    const pauseI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h3v12H8zM13 6h3v12h-3z" fill="currentColor"/></svg>';
    const skipI = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d < 0 ? "M9 9a10 10 0 1 1-3 8" : "M23 9a10 10 0 1 0 3 8"}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="${d < 0 ? "M9 3v6h6" : "M23 3v6h-6"}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><text x="16" y="21" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">15</text></svg>`;
    const BMK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    function toggleCo(t) { follow = isF(t) ? follow.filter((x) => x !== t) : [...follow, t]; saveFollow(); syncFollow(t, (BY[t] || {}).short || t, isF(t)); drawAll(); }
    const flSv = (t, fol) => { const c = BY[t], w = WC[t] || {}; return `${fol ? followBtn(t, "bs-fp-fol") : ""}<button type="button" class="sv-g bs-sv" data-id="wc-${esc(t)}" data-h="${esc(c.short)} · ${esc(w.label || "Results webcast")}" data-cat="Webcast" data-href="business-science.html#${esc(t)}/listen" aria-label="Save">${BMK}</button>`; };
    async function openCast(t, at) {
      const c = BY[t], w = WC[t]; if (!c || !w) return openCo(t);
      if (cast.t !== t) {
        cast.t = t; cast.paras = []; cast.cur = -1; cast.q = ""; cast.hit = 0;
        if (AB) { au.src = AB + t + ".mp3"; const l = cast.last(); const start = at != null ? at : (l && l.t === t ? l.at : 0); au.addEventListener("loadedmetadata", () => { if (start) au.currentTime = start; }, { once: true }); }
        else au.removeAttribute("src");
      }
      const pi = castPi(t), p = pi >= 0 ? periodsOf(t)[pi] : null;
      const sl = p && has(p, "Presentation"), rep = p && has(p, "Results announcement");
      const tabA = (u, l) => u ? `<a href="${esc(u.url)}" target="_blank" rel="noopener">${l}</a>` : `<span class="off" title="Not available for this event">${l}</span>`;
      show(`<div class="bs-ch"><button class="bs-round bs-back" data-close="1" aria-label="Close transcript">${back}</button>${logo(c)}
          <div class="bs-ch-t"><b><button class="bs-linkbtn" data-t="${esc(t)}">${esc(c.short)}</button></b><span><i>›</i> ${esc(shortLabel(w.label))}${p && p.date ? ` · ${esc(fmtDay(p.date))}` : ""}</span></div>
          <div class="bs-ch-a">${flSv(t)}<button class="bs-round" data-pc="share" aria-label="Copy link to this transcript"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>${followBtn(t, "dark")}</div></div>
        <nav class="bs-ctabs" aria-label="Event">${pi >= 0 ? `<button data-ev="${esc(t)}" data-i="${pi}">Overview</button>` : ""}<button class="on" aria-current="page" id="bs-sh-n">Transcript</button>${tabA(sl, "Slides")}${tabA(rep, "Report")}
          <span class="sep" aria-hidden="true"></span>${AB ? `<button class="bs-playaud" data-pc="play" ${AB ? "" : "disabled"}><span class="bs-cplay">${playI}</span><b>${AB ? "Play audio" : "Audio coming soon"}</b><small>${fmtT(w.approx_dur)}</small></button>` : `<span class="bs-soonaud" aria-label="Listening coming soon"><span class="bs-soonaud-in" aria-hidden="true"><span class="bs-cplay">${playI}</span><i></i></span><b>Soon</b></span>`}${w.qa != null ? `<button class="bs-qa" data-pc="qa" aria-label="Jump to the Q&A, at ${fmtT(w.qa)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Q&amp;A</b></button>` : ""}</nav>
        <div class="bs-txbar bs-txsoon" inert aria-hidden="true"><button class="bs-pc" data-pc="copy" aria-label="Copy transcript" title="Copy transcript"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><button class="bs-pc" data-pc="dl" aria-label="Download transcript" title="Download transcript"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="bs-pc" data-pc="follow" aria-pressed="${cast.follow}" aria-label="Follow along with the audio" title="Follow along with the audio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          ${w.qa != null ? `<button class="bs-qa bs-qa-tb" data-pc="qa" aria-label="Jump to the Q&A, at ${fmtT(w.qa)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Q&amp;A</b></button>` : ""}<label class="bs-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="bs-find" type="search" placeholder="Find" aria-label="Find in transcript" value="${esc(cast.q)}"><span id="bs-findn"></span><button class="bs-pc" data-pc="up" aria-label="Previous match">⌃</button><button class="bs-pc" data-pc="down" aria-label="Next match">⌄</button></label></div>
        <div class="bs-txl" id="bs-txl"><p class="bs-dim">Loading transcript…</p></div>
        <p class="bs-pub">Automatic transcript of ${esc(c.short)}'s ${esc(w.label)} webcast. Names and figures can be misheard; check the results documents.</p>`, c.logo_bg || "#3a1414");
      $("#bs-sheet").classList.add("bs-castsheet");
      history.replaceState(null, "", `#${t}/listen`);
      if (!cast.paras.length && w.paras) { try { const d = await fetch(`data/webcasts/${t}.json`).then((r) => r.json()); if (cast.t === t) { cast.paras = d.paras || []; cast.speakers = d.speakers || []; } } catch (e) { cast.paras = []; } }
      renderTx(); drawDock();
      if (au.currentTime > 0) { cast.cur = -1; paintCast(true); }
    }
    const hl = (x, q) => { if (!q) return esc(x); const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"); let o = "", k = 0, m; while ((m = re.exec(x))) { o += esc(x.slice(k, m.index)) + `<mark>${esc(m[0])}</mark>`; k = m.index + m[0].length; if (!m[0].length) break; } return o + esc(x.slice(k)); };
    // a speaker header only where the transcript says who is talking; otherwise just the time
    const cardHead = (k) => {
      const p = cast.paras[k], sp = p[2] != null ? (cast.speakers || [])[p[2]] : null;
      const ts = `<button class="bs-ts" data-seek="${p[0]}" aria-label="Play from ${fmtT(p[0])}">${fmtT(p[0])}</button>`;
      if (!sp) return `<header class="bare">${ts}</header>`;
      const av = sp.img ? `<img class="bs-av" src="${esc(sp.img)}" alt="" loading="lazy">` : `<i class="bs-av">${esc(sp.name.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</i>`;
      return `<header>${av}<span><b>${esc(sp.name)}</b>${sp.role ? `<small>${esc(sp.role)}</small>` : ""}</span>${ts}</header>`;
    };
    function cardBody(k) {
      const P = cast.paras, x = au.currentTime || 0, q = cast.q;
      if (k !== cast.cur || !(x > 0)) return hl(P[k][1], q);
      const end = P[k + 1] ? P[k + 1][0] : P[k][0] + 30, w = P[k][1].split(" ");
      const n = Math.max(0, Math.min(w.length, Math.round((x - P[k][0]) / Math.max(1, end - P[k][0]) * w.length)));
      return `<span class="sp">${hl(w.slice(0, n).join(" "), q)}</span> <span class="up">${hl(w.slice(n).join(" "), q)}</span>`;
    }
    function renderTx() {
      const box = $("#bs-txl"); if (!box) return;
      if (!cast.paras.length) { box.innerHTML = (WC[cast.t] || {}).paras === 0 ? '<p class="bs-dim">Transcript coming soon. You can listen to the call now.</p>' : '<p class="bs-dim">The transcript could not be loaded.</p>'; return; }
      cast.cur = au.currentTime > 0 ? paraAt(au.currentTime) : -1;
      const qk = qaPara(); box.innerHTML = cast.paras.map((p, k) => `${k === qk ? '<div class="bs-qamark" id="bs-qamark">Q&amp;A begins</div>' : ""}<article class="bs-txc${k === cast.cur ? " on" : ""}" data-k="${k}">${cardHead(k)}<p>${cardBody(k)}</p></article>`).join("");
      findCount();
    }
    function findCount() {
      const n = $("#bs-findn"); if (!n) return; const ms = [...document.querySelectorAll("#bs-txl mark")];
      ms.forEach((m, i) => m.classList.toggle("on", i === cast.hit));
      n.textContent = cast.q ? (ms.length ? `${Math.min(cast.hit + 1, ms.length)} of ${ms.length}` : "0 of 0") : "";
      return ms;
    }
    function qaPara() { const q = (WC[cast.t] || {}).qa; return q == null ? -1 : cast.paras.findIndex((p) => p[0] >= q - 0.05); }
    function paraAt(x) { let i = 0; for (let k = 0; k < cast.paras.length; k++) { if (cast.paras[k][0] <= x + 0.3) i = k; else break; } return i; }
    function paintCast(force) {
      drawDock();
      const box = $("#bs-txl"); if (!box || $("#bs-sheet").hidden || !cast.paras.length) return;
      const pa = $("#bs-sheet .bs-playaud"); if (pa && AB) { pa.querySelector(".bs-cplay").innerHTML = au.paused ? playI : pauseI; pa.querySelector("b").textContent = au.paused ? (au.currentTime > 0 ? "Resume audio" : "Play audio") : "Pause audio"; pa.querySelector("small").textContent = au.currentTime > 0 ? fmtT(au.currentTime) : fmtT((WC[cast.t] || {}).approx_dur); }
      const i = paraAt(au.currentTime || 0), moved = i !== cast.cur;
      if (moved) { const old = box.querySelector(`.bs-txc[data-k="${cast.cur}"]`); if (old) { old.classList.remove("on"); old.querySelector("p").innerHTML = hl(cast.paras[cast.cur][1], cast.q); } cast.cur = i; }
      const card = box.querySelector(`.bs-txc[data-k="${i}"]`); if (!card) return;
      card.classList.add("on"); card.querySelector("p").innerHTML = cardBody(i);
      if ((moved || force) && cast.follow && !au.paused && Date.now() - cast.userScroll > 6000) card.scrollIntoView({ block: "center", behavior: force ? "auto" : "smooth" });
    }
    function drawDock() {
      let m = document.getElementById("bs-dock"); const on = cast.t && AB && (au.currentTime > 0 || !au.paused);
      if (!on) { if (m) m.hidden = true; document.body.classList.remove("bs-docked"); return; }
      const c = BY[cast.t], w = WC[cast.t], d = isFinite(au.duration) ? au.duration : w.approx_dur, x = au.currentTime || 0;
      if (!m) {
        m = document.createElement("div"); m.id = "bs-dock"; m.className = "bs-dock"; document.body.appendChild(m);
        m.addEventListener("click", (ev) => { const b = ev.target.closest("[data-pc],[data-cast],[data-fp]"); if (!b) return; if (b.dataset.fp) return openFull(); if (b.dataset.cast) return openCast(b.dataset.cast); castCtl(b); });
        m.addEventListener("input", (ev) => { if (ev.target.matches(".bs-seek")) au.currentTime = +ev.target.value; });
        m.innerHTML = `<button class="bs-dock-o" data-fp="1" aria-label="Open player"></button><button class="bs-mini-pp" data-pc="play"><svg class="r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="v" cx="24" cy="24" r="21" pathLength="100"/></svg><span></span></button><div class="bs-dock-bar"><input class="bs-seek" type="range" min="0" step="1" aria-label="Position in the webcast"><span class="bs-dock-tm"></span></div>
          <div class="bs-dock-c"><button class="bs-pc" data-pc="-15" aria-label="Back 15 seconds">${skipI(-1)}</button><button class="bs-pc bs-dock-pp" data-pc="play"></button><button class="bs-pc" data-pc="15" aria-label="Forward 15 seconds">${skipI(1)}</button><button class="bs-pc bs-spd" data-pc="speed" aria-label="Playback speed"></button><button class="bs-qa bs-dock-qa" data-pc="qa" aria-label="Jump to the Q&A"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Q&amp;A</b></button><button class="bs-pc bs-dock-tx" data-cast="" aria-label="Open transcript" title="Transcript"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M12 6v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button class="bs-pc" data-pc="stop" aria-label="Close player">✕</button></div>`;
      }
      m.hidden = false; document.body.classList.add("bs-docked");
      m.querySelectorAll("[data-cast]").forEach((b) => { b.dataset.cast = cast.t; });
      const o = m.querySelector(".bs-dock-o"); if (o.dataset.k !== cast.t) { o.dataset.k = cast.t; o.innerHTML = `${logo(c)}<span><b><i class="bs-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></i>${esc(c.short)}</b><small>${esc(shortLabel(w.label))}</small></span>`; }
      m.classList.toggle("playing", !au.paused); const mp = m.querySelector(".bs-mini-pp"); mp.querySelector("span").innerHTML = au.paused ? playI : pauseI; mp.setAttribute("aria-label", au.paused ? "Play" : "Pause"); mp.querySelector(".v").style.strokeDashoffset = 100 - (d ? Math.min(1, x / d) * 100 : 0);
      const sk = m.querySelector(".bs-seek"); if (!sk.matches(":active")) { sk.max = Math.round(d); sk.value = Math.round(x); sk.style.setProperty("--p", (d ? x / d * 100 : 0) + "%"); }
      const qa = w.qa; m.querySelector(".bs-dock-qa").hidden = qa == null; m.querySelector(".bs-seek").style.setProperty("--qa", qa != null && d ? (qa / d * 100) + "%" : "-10%"); m.classList.toggle("has-qa", qa != null);
      m.querySelector(".bs-dock-tm").textContent = `${fmtT(x)} / ${fmtT(d)}`;
      const pp = m.querySelector(".bs-dock-pp"); pp.innerHTML = au.paused ? playI : pauseI; pp.setAttribute("aria-label", au.paused ? "Play" : "Pause");
      m.querySelector(".bs-spd").textContent = au.playbackRate + "×";
      drawFull();
    }

    /* ---- full-screen player: opens from the docked player ---- */
    const fp = { el: null, chOpen: false };
    function chapters() {
      const w = WC[cast.t] || {}, P = cast.paras || [], d = isFinite(au.duration) ? au.duration : +w.approx_dur || 0, qa = w.qa != null ? +w.qa : null, out = [];
      const cut = (a, b, n, name) => { const ps = P.filter((p) => p[0] >= a && p[0] < b); if (!ps.length) { if (b > a) for (let i = 0; i < n; i++) out.push({ t: a + (b - a) * i / n, name: n > 1 ? `${name} ${i + 1}` : name }); return; } n = Math.min(n, ps.length); for (let i = 0; i < n; i++) out.push({ t: i ? ps[Math.floor(i * ps.length / n)][0] : a, name: n > 1 ? `${name} ${i + 1}` : name }); };
      if (qa != null && qa > 0) { cut(0, qa, 5, "Presentation"); cut(qa, Math.max(d, qa + 1), 6, "Q&A"); } else cut(0, Math.max(d, 1), 8, "Part");
      return { list: out, d };
    }
    const chAt = (L, x) => { let i = 0; L.forEach((c, k) => { if (c.t <= x + 0.3) i = k; }); return i; };
    function openFull() {
      if (!cast.t) return;
      if (!fp.el) {
        fp.el = document.createElement("section"); fp.el.className = "bs-fp"; fp.el.setAttribute("role", "dialog"); fp.el.setAttribute("aria-modal", "true"); fp.el.setAttribute("aria-label", "Webcast player"); document.body.appendChild(fp.el);
        fp.el.addEventListener("click", (ev) => {
          const b = ev.target.closest("button,[data-seekbar]"); if (!b) return;
          const L = chapters().list, x = au.currentTime || 0, c = chAt(L, x);
          if (b.dataset.seekbar != null) { const r = b.getBoundingClientRect(), d = chapters().d; if (d) au.currentTime = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * d; }
          else if (b.dataset.f === "down") closeFull();
          else if (b.dataset.f === "tx") { closeFull(); openCast(cast.t); }
          else if (b.dataset.f === "prev") au.currentTime = x - L[c].t > 3 || !c ? L[c].t : L[c - 1].t;
          else if (b.dataset.f === "next") { if (L[c + 1]) au.currentTime = L[c + 1].t; }
          else if (b.dataset.f === "chs") { fp.chOpen = !fp.chOpen; drawFull(true); }
          else if (b.dataset.ch != null) au.currentTime = +b.dataset.ch;
          else if (b.dataset.pc) castCtl(b);
          else if (b.classList.contains("bs-fp-fol")) { const t = b.dataset.f; toggleCo(t); b.classList.toggle("on", isF(t)); b.textContent = isF(t) ? "Following" : "Follow"; }
          drawFull(true);
        });
        document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && fp.el && fp.el.classList.contains("open")) closeFull(); });
      }
      const c = BY[cast.t], w = WC[cast.t];
      fp.el.style.setProperty("--tint", c.logo_bg || "#1a2b3d");
      fp.el.innerHTML = `<div class="bs-fp-in"><div class="bs-fp-bar"><button class="bs-fp-r" data-f="down" aria-label="Close player"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <span class="bs-fp-act">${flSv(cast.t, 1)}</span><button class="bs-fp-r bs-fp-sh" data-pc="share" aria-label="Share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
        <div class="bs-fp-art">${logo(c)}</div>
        <div class="bs-fp-meta"><div><h2>${esc(shortLabel(w.label))}</h2><p>${esc(c.short)}</p></div>${w.qa != null ? `<button class="bs-fp-qa" data-pc="qa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Q&amp;A</button>` : ""}</div>
        <div class="bs-fp-prog"><div class="bs-fp-segs" data-seekbar="1" role="slider" aria-label="Position in the webcast" tabindex="0"></div><div class="bs-fp-tl"><span class="bs-fp-now"></span><em class="bs-fp-dur"></em></div></div>
        <div class="bs-fp-ctl"><button data-f="prev" aria-label="Previous section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor"/></svg></button><button class="sk" data-pc="-15" aria-label="Back 15 seconds">${skipI(-1)}<b>15</b></button><button class="bs-fp-pp" data-pc="play"></button><button class="sk" data-pc="15" aria-label="Forward 15 seconds">${skipI(1)}<b>15</b></button><button data-f="next" aria-label="Next section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor"/></svg></button></div>
        <div class="bs-fp-row"><button class="bs-fp-spd" data-pc="speed" aria-label="Playback speed"></button><button data-f="chs" aria-label="Sections"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12M4 12h8M4 18h8M15 14v6l5-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
        <div class="bs-fp-chs" hidden></div>
        <div class="bs-fp-live"><p class="bs-fp-lh"></p><p class="bs-fp-lp"></p><button class="bs-fp-tx" data-f="tx"><b>T</b> Transcript</button></div></div>`;
      fp.chOpen = false; fp.el.classList.add("open"); document.documentElement.style.overflow = "hidden";
      const need = !cast.paras.length && w.paras ? fetch(`data/webcasts/${cast.t}.json`).then((r) => r.json()).then((dd) => { if (!cast.paras.length) { cast.paras = dd.paras || []; cast.speakers = dd.speakers || []; } }).catch(() => {}) : Promise.resolve();
      need.then(() => drawFull(true));
    }
    function closeFull() { if (!fp.el) return; fp.el.classList.remove("open"); if ($("#bs-sheet").hidden) document.documentElement.style.overflow = ""; }
    function drawFull(force) {
      if (!fp.el || !fp.el.classList.contains("open") || !cast.t) return;
      const { list: L, d } = chapters(), x = au.currentTime || 0, c = chAt(L, x), el = fp.el;
      const sg = el.querySelector(".bs-fp-segs");
      if (force || sg.childElementCount !== L.length + 1) sg.innerHTML = L.map((h, i) => `<i style="flex:${Math.max(1, (L[i + 1] ? L[i + 1].t : d) - h.t)}"><b></b></i>`).join("") + '<span class="k"></span>';
      sg.querySelectorAll("i").forEach((e, i) => { const a = L[i].t, b = L[i + 1] ? L[i + 1].t : d; e.firstChild.style.width = Math.max(0, Math.min(1, (x - a) / Math.max(1, b - a))) * 100 + "%"; });
      sg.querySelector(".k").style.left = (d ? Math.min(1, x / d) * 100 : 0) + "%"; sg.setAttribute("aria-valuetext", `${fmtT(x)} of ${fmtT(d)}`);
      el.querySelector(".bs-fp-now").textContent = `${fmtT(x)} · ${L[c] ? L[c].name : ""}`; el.querySelector(".bs-fp-dur").textContent = fmtT(d);
      const pp = el.querySelector(".bs-fp-pp"); pp.innerHTML = au.paused ? playI : pauseI; pp.setAttribute("aria-label", au.paused ? "Play" : "Pause");
      el.querySelector("[data-f=prev]").classList.toggle("dim", x < 3); el.querySelector("[data-f=next]").classList.toggle("dim", c >= L.length - 1);
      el.querySelector(".bs-fp-spd").textContent = au.playbackRate + "x";
      const ch = el.querySelector(".bs-fp-chs"); ch.hidden = !fp.chOpen;
      if (fp.chOpen) ch.innerHTML = L.map((h, i) => `<button data-ch="${h.t}"${i === c ? ' class="on" aria-current="true"' : ""}><span>${fmtT(h.t)}</span>${esc(h.name)}</button>`).join("");
      const P = cast.paras, lp = el.querySelector(".bs-fp-lp"), lh = el.querySelector(".bs-fp-lh");
      if (!P.length) { lh.textContent = ""; lp.textContent = (WC[cast.t] || {}).paras ? "Loading transcript…" : "Transcript coming soon."; return; }
      const k = paraAt(x), q = (WC[cast.t] || {}).qa; lh.textContent = `${q != null && P[k][0] >= q ? "Question & answer" : "Presentation"} · ${fmtT(P[k][0])}`;
      const end = P[k + 1] ? P[k + 1][0] : P[k][0] + 30, wd = P[k][1].split(" "), n = Math.max(0, Math.min(wd.length, Math.round((x - P[k][0]) / Math.max(1, end - P[k][0]) * wd.length)));
      lp.innerHTML = `${esc(wd.slice(0, n).join(" "))} <span class="up">${esc(wd.slice(n).join(" "))}</span>`;
      if (n > 40) lp.scrollTop = lp.scrollHeight * (n - 30) / wd.length; else lp.scrollTop = 0;
    }
    let lastSave = 0;
    au.addEventListener("timeupdate", () => { paintCast(); if (Date.now() - lastSave > 5000) { lastSave = Date.now(); cast.save(); } });
    ["play", "pause", "ratechange", "loadedmetadata", "ended", "seeked"].forEach((e) => au.addEventListener(e, () => { cast.save(); paintCast(e === "seeked" || e === "play"); }));
    function castCtl(el) {
      const k = el.dataset.pc, P = cast.paras;
      if (k === "play") { if (au.paused) au.play().catch(() => {}); else au.pause(); }
      else if (k === "speed") { const s = cast.speeds; au.playbackRate = s[(s.indexOf(au.playbackRate) + 1) % s.length]; drawDock(); }
      else if (k === "stop") { au.pause(); cast.save(); au.currentTime = 0; drawDock(); drawListen(); }
      else if (k === "qa") {
        const q = (WC[cast.t] || {}).qa; if (q == null) return;
        if (AB) { au.currentTime = q; if (au.paused) au.play().catch(() => {}); }
        const go = () => { const mk = document.getElementById("bs-qamark"); if (mk) { cast.userScroll = 0; mk.scrollIntoView({ block: "start", behavior: "smooth" }); } };
        if (document.getElementById("bs-qamark") && !$("#bs-sheet").hidden) go(); else openCast(cast.t).then(() => setTimeout(go, 60));
      }
      else if (k === "follow") { cast.follow = !cast.follow; el.setAttribute("aria-pressed", cast.follow); if (cast.follow) { cast.userScroll = 0; paintCast(true); } }
      else if (k === "copy" || k === "dl") {
        const c = BY[cast.t], txt = `${c.short} · ${WC[cast.t].label} (automatic transcript)\n\n` + P.map((p) => `[${fmtT(p[0])}] ${p[1]}`).join("\n\n");
        if (k === "copy") { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { el.classList.add("done"); setTimeout(() => el.classList.remove("done"), 1200); }).catch(() => {}); }
        else { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = `${cast.t} ${WC[cast.t].label}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
      }
      else if (k === "share") { const u = location.href; (navigator.share ? navigator.share({ url: u, title: document.title }) : navigator.clipboard.writeText(u)).catch(() => {}); }
      else if (k === "up" || k === "down") { const ms = findCount(); if (!ms.length) return; cast.hit = (cast.hit + (k === "up" ? -1 : 1) + ms.length) % ms.length; findCount()[cast.hit].scrollIntoView({ block: "center", behavior: "smooth" }); cast.userScroll = Date.now(); }
      else au.currentTime = Math.max(0, Math.min((au.duration || 1e9) - 1, au.currentTime + +k));
    }
    function closeCo() { $("#bs-sheet").hidden = true; document.documentElement.style.overflow = ""; history.replaceState(null, "", location.pathname + location.search); $("#bs-sheet").classList.remove("bs-castsheet"); drawDock(); drawListen(); }

    function drawAll() {
      root.querySelectorAll("#bs-scope .bs-chip").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === st.scope));
      drawTrk(); drawNow(); drawCR(); drawListen(); drawCal(); drawAct(); drawGrid(); drawBell();
    }

    root.addEventListener("click", (ev) => {
      const cast = ev.target.closest(".bs-cast[data-lt]");
      if (cast) { try { localStorage.setItem("bs-listen", JSON.stringify({ t: cast.dataset.lt, d: cast.dataset.ld })); } catch (e) { /* ignore */ } if (+cast.dataset.pi >= 0) { ev.preventDefault(); openEv(cast.dataset.lt, +cast.dataset.pi); } setTimeout(drawListen, 300); return; }
      const sk = ev.target.closest("[data-seek]");
      if (sk && $("#bs-sheet").contains(sk)) { if (AB) { au.currentTime = +sk.dataset.seek; if (au.paused) au.play().catch(() => {}); } return; }
      const el = ev.target.closest("button, .bs-sheet, a.bs-evl[data-ev]");
      if (!el) return;
      if (el.dataset.pc) return castCtl(el);
      if (el.dataset.cast) return openCast(el.dataset.cast);
      if (el.id === "bs-allcasts") { st.allCasts = !st.allCasts; return drawListen(); }
      if (el.id === "bs-sheet") { if (ev.target === el) closeCo(); return; }
      if (el.dataset.close) return closeCo();
      if (el.dataset.coBack) return openCo(el.dataset.coBack);
      if (el.dataset.ev) return openEv(el.dataset.ev, +el.dataset.i);
      if (el.dataset.tab) return openCo(el.dataset.co, el.dataset.tab);
      if (el.dataset.fk) { fst.kind = el.dataset.fk; const t = (location.hash.slice(1).split("/")[0] || "").toUpperCase(); return openCo(t, "financials"); }
      if (el.dataset.f) { const t = el.dataset.f; toggleCo(t); $("#bs-sheet").querySelectorAll(`[data-f="${t}"]`).forEach((b) => { b.classList.toggle("on", isF(t)); b.textContent = isF(t) ? "Following" : "Follow"; }); return; }
      if (el.dataset.t) return openCo(el.dataset.t);
      if (el.dataset.s) { st.scope = el.dataset.s; st.day = null; return drawAll(); }
      if (el.dataset.k) { st.kind = el.dataset.k; return drawAct(); }
      if (el.dataset.d) { st.day = st.day === el.dataset.d ? null : el.dataset.d; return drawCal(); }
      if (el.id === "bs-all") { st.all = !st.all; return drawAct(); }
      if (el.classList.contains("bs-bell")) { st.scope = follow.length ? "follow" : "all"; drawAll(); $("#bs-cal-h").scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    const tipAt = (g) => { const tip = $("#bs-sheet .bs-tip"); if (!tip) return; if (!g) { tip.hidden = true; return; } const r = g.getBoundingClientRect(); tip.textContent = g.dataset.tip; tip.hidden = false; tip.style.left = Math.min(innerWidth - 220, Math.max(8, r.left + r.width / 2 - 100)) + "px"; tip.style.top = (r.top - 44) + "px"; };
    root.addEventListener("pointerover", (e) => tipAt(e.target.closest("#bs-sheet g.bar")));
    root.addEventListener("focusin", (e) => tipAt(e.target.closest("#bs-sheet g.bar")));
    root.addEventListener("pointerout", (e) => { if (e.target.closest("#bs-sheet g.bar")) tipAt(null); });
    $("#bs-q").addEventListener("input", (e) => { st.q = e.target.value; drawGrid(); });
    root.addEventListener("input", (e) => { if (e.target.id === "bs-find") { cast.q = e.target.value.trim(); cast.hit = 0; renderTx(); const m = document.querySelector("#bs-txl mark"); if (m) { m.scrollIntoView({ block: "center" }); cast.userScroll = Date.now(); } } });
    root.addEventListener("keydown", (e) => { if (e.target.id === "bs-find" && e.key === "Enter") { e.preventDefault(); castCtl({ dataset: { pc: e.shiftKey ? "up" : "down" } }); } });
    ["wheel", "touchmove"].forEach((k) => $("#bs-sheet").addEventListener(k, () => { cast.userScroll = Date.now(); }, { passive: true }));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#bs-sheet").hidden) closeCo(); });

    drawAll();
    const route = () => { const [h, ht, hi] = decodeURIComponent(location.hash.slice(1)).split("/");
      if (BY[(h || "").toUpperCase()]) { if (ht === "e") openEv(h.toUpperCase(), +hi || 0); else if (ht === "listen") openCast(h.toUpperCase()); else openCo(h.toUpperCase(), ht); } };
    route();
    addEventListener("hashchange", route); // links to a company from search, on this same page
  }
})();
