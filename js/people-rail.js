// Key people, shared by the Presidency, SA at WEF, Mayors Tracker and city pages: a swipeable row of faces (the red ring
// is each person's share of the reports, the bubble their count) and, under it, a panel for the person picked (the one with
// the latest story to start): photo, name, role, report count and their three latest reports, with the rest behind "Show more".
// PRail(list, o) returns the HTML. Each person: { k, n, img, bg, info, role, short, meta, rs, ini, former }.
// former: true draws a dotted grey circle instead of the coverage ring, for people from a previous administration.
// o: { title, note, list(rs) -> <ul> HTML, when(rs) -> "5 hours ago", unit, sel }
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ini = (n) => String(n || "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  // outlet name -> logo file in assets/logos-sm, for report lists that carry only the outlet name
  window.PRAIL_LOGOS = {"702": "702", "The Guardian": "guardian", "Guardian": "guardian", "Vanguard": "vanguard", "Berea Mail": "bereamail", "GroundUp": "groundup", "groundup.org.za": "groundup", "Associated Press": "ap", "Fox News": "foxnews", "TIME": "time", "PBS": "pbs", "PBS News": "pbs", "Quartz": "quartz", "Business Insider Africa": "businessinsiderafrica", "The Times of India": "timesofindia", "The Times of Israel": "timesofisrael", "Middle East Eye": "middleeasteye", "Dallas News": "dallasnews", "The Dallas Morning News": "dallasnews", "Council on Foreign Relations": "cfr", "ThePrint": "theprint", "SAPeople": "sapeople", "SA People": "sapeople", "SA People News": "sapeople", "JTA": "jta", "SA Jewish Report": "sajewishreport", "The Herald": "theherald", "newsday.co.za": "newsday", "Newsday": "newsday", "KAYA 959": "kaya", "Kaya 959": "kaya", "Kaya FM": "kaya", "BD": "businessday", "Business Day": "businessday", "Daily Maverick": "dailymaverick", "News24": "news24", "EWN": "ewn", "IOL": "iol", "The Common Sense": "thecommonsense", "The Citizen": "citizen", "Sunday World": "sundayworld", "Sowetan": "sowetan", "TimesLIVE": "timeslive", "Sunday Times": "sundaytimes", "Financial Mail": "financialmail", "Mail & Guardian": "mailguardian", "eNCA": "enca", "SABC News": "sabcnews", "CapeTalk": "capetalk", "BusinessTech": "businesstech", "BizNews": "biznews", "Bloomberg": "bloomberg", "Reuters": "reuters", "Financial Times": "financialtimes", "The Economist": "theeconomist", "Al Jazeera": "aljazeera", "BBC": "bbc", "The South African": "thesouthafrican", "Rapport": "rapport", "Netwerk24": "netwerk24", "Briefly News": "briefly", "Die Papier": "diepapier", "Mining.com.au": "miningcomau", "Newzroom Afrika": "newzroomafrika", "Daily Dispatch": "dailydispatch", "The Witness": "witness", "Cape Times": "capetimes", "The Mercury": "mercury", "Semafor": "semafor", "Newsweek": "newsweek", "AFP": "afp", "AP": "ap", "The Africa Report": "theafricareport", "Jacaranda FM": "jacarandafm", "Daily Sun": "dailysun", "Beeld": "beeld", "Power 98.7": "power987", "Frank Dialogue": "frankdialogue", "CNBC Africa": "cnbcafrica", "ST": "sundaytimes", "DM": "dailymaverick", "Bloomberg.com": "bloomberg", "Polity.org.za": "polity", "Polity": "polity", "newsnote": "newsnote", "Inside Politic": "insidepolitics", "Inside Politics": "insidepolitics", "themercury.co.za": "mercury", "The Mercury.co.za": "mercury", "Channel Africa": "channelafrica", "Wisevoter": "wisevoter", "DW": "dw", "France 24": "france24", "BBC News": "bbc", "AP News": "ap", "The New York Times": "thenewyorktimes-wordmark", "The Washington Post": "thewashingtonpost", "The National": "thenational"};
  // Preview picker for a person's reports, used everywhere a key player is previewed:
  // 1) never the same outlet twice, 2) reputable outlets first, 3) a South African outlet first, then an international one
  // (with no international report, another South African outlet). Only fairly recent reports compete: those within a month
  // of the person's newest report, widened to all of them when that leaves too few outlets. The rest stay newest first.
  const TOP = ["Reuters", "Associated Press", "AP", "AFP", "BBC", "BBC News", "Bloomberg", "Bloomberg.com", "Financial Times", "The New York Times", "The Economist", "The Washington Post", "Washington Post", "The Guardian", "The Wall Street Journal", "Wall Street Journal", "Al Jazeera", "CNN", "Semafor", "Politico", "PBS", "NPR", "TIME", "The Africa Report", "Council on Foreign Relations", "The Globe and Mail",
    "News24", "Daily Maverick", "Business Day", "BD", "Mail & Guardian", "TimesLIVE", "Sunday Times", "EWN", "SABC News", "eNCA", "Financial Mail", "Moneyweb", "The Citizen", "IOL", "City Press", "Sowetan", "Engineering News", "Polity", "Polity.org.za", "Explain", "Business Report", "Rapport", "Netwerk24"];
  const LOW = ["Briefly", "Briefly News", "The South African", "SAPeople", "SA People", "newsday.co.za", "Newsday", "YouTube", "Central News South Africa", "Howl.Link", "Wisevoter", "Fullview", "Newsbrief", "Scrolla.Africa", "African Insider", "Inside Politic", "Inside Politics", "Inside Metros", "Townpress", "Townpress Newspaper", "Businessfront", "ARTnews.com", "News-Times"];
  const INTL = ["Reuters", "Associated Press", "AP", "AFP", "BBC", "BBC News", "Bloomberg", "Bloomberg.com", "Financial Times", "The New York Times", "The Economist", "The Washington Post", "Washington Post", "The Guardian", "The Wall Street Journal", "Wall Street Journal", "Al Jazeera", "CNN", "Semafor", "Politico", "PBS", "NPR", "TIME", "The Africa Report", "Council on Foreign Relations", "The Globe and Mail", "Fox News", "Quartz", "Business Insider Africa", "The Times of India", "The Times of Israel", "Middle East Eye", "JTA", "Dallas News", "ThePrint", "Xinhua", "New African Magazine", "DD News", "3News", "Daily Excelsior"];
  const ALIAS = { "associated press": "ap", "bloomberg.com": "bloomberg", "bd": "business day", "polity.org.za": "polity", "heraldlive": "the herald", "johannesburg sunday world": "sunday world", "briefly news": "briefly", "inside politics": "inside politic", "themercury.co.za": "the mercury", "the mercury.co.za": "the mercury", "sa people": "sapeople", "sa people news": "sapeople", "newsday": "newsday.co.za", "townpress newspaper": "townpress", "bbc news": "bbc", "washington post": "the washington post", "wall street journal": "the wall street journal" };
  const low = (x) => String(x || "").trim().toLowerCase();
  const okey = (r) => { const k = low(r.src).replace(/^https?:\/\//, "").replace(/\/$/, ""); return ALIAS[k] || k; };
  const tier = (r) => (TOP.some((x) => low(x) === low(r.src)) ? 3 : LOW.some((x) => low(x) === low(r.src)) ? 1 : 2);
  const isIntl = (r) => r.scope === "International" || INTL.some((x) => low(x) === low(r.src));
  const when = (r) => Date.parse(String(r.t || r.d || "").slice(0, 10)) || 0;
  window.PRAIL_PICK = function (rs, n) {
    n = n || 3;
    const all = (rs || []).slice().sort((a, b) => when(b) - when(a));
    if (all.length <= 1) return all;
    const top = when(all[0]);
    let pool = all.filter((r) => top - when(r) <= 30 * 864e5);
    if (new Set(pool.map(okey)).size < Math.min(n, new Set(all.map(okey)).size)) pool = all;
    const score = (r) => tier(r) * 1e4 - (top - when(r)) / 864e5;
    const best = (f) => pool.filter((r) => !out.includes(r) && !out.some((o) => okey(o) === okey(r)) && f(r)).sort((a, b) => score(b) - score(a))[0];
    const out = [];
    const add = (r) => { if (r) out.push(r); return r; };
    // a slot that would go to a low-tier outlet takes a reputable one from the past two weeks instead, if there is one
    const wide = all.filter((r) => top - when(r) <= 14 * 864e5);
    const better = (f) => { const r = best(f); if (!r || tier(r) > 1) return r; const alt = wide.filter((x) => tier(x) > 1 && f(x) && !out.some((o) => okey(o) === okey(x))).sort((a, b) => when(b) - when(a))[0]; return alt || r; };
    add(better((r) => !isIntl(r)) || better(() => true));
    if (out.length < n) add(better(isIntl) || better((r) => !isIntl(r)) || better(() => true));
    while (out.length < n && add(better(() => true)));
    return out;
  };
  let uid = 0;
  window.PRail = function (list, o) {
    if (!list || !list.length) return "";
    o = o || {};
    const id = "prr" + ++uid, unit = o.unit || "report";
    const ps = list.map((x) => ({ x, rs: (x.rs || []).slice().sort((a, b) => String(b.t || b.d).localeCompare(String(a.t || a.d))) }));
    // whoever has the latest story comes first; people with none keep their order at the end
    const latest = (p) => (p.rs.length ? String(p.rs[0].t || p.rs[0].d) : "");
    ps.sort((a, b) => latest(b).localeCompare(latest(a)));
    const max = Math.max(1, ...ps.map((p) => p.rs.length));
    const sel = (o.sel && ps.find((p) => p.x.k === o.sel)) || ps[0];
    const bg = (x) => (x.bg ? ` style="background:${esc(x.bg)}"` : "");
    const pic = (x) => (x.img ? `<img src="${esc((window.thumb || String)(x.img || ""))}" alt=""${bg(x)} loading="lazy">` : `<i class="pr-rini"${bg(x)} aria-hidden="true">${esc(x.ini || ini(x.n))}</i>`);
    const info = (x) => (x.info ? `<span class="pl-infow pr-pinfo"><button type="button" class="pl-info" aria-expanded="false" aria-controls="${id}-i-${esc(x.k)}" aria-label="Who is ${esc(x.n)}?">i</button><span class="pl-infopop" id="${id}-i-${esc(x.k)}" role="note" hidden>${esc(x.info)}</span></span>` : "");
    const short = (x) => esc(x.short || String(x.role || "").split(" of ")[0]);
    const sur = (x) => esc(x.surname || (/^to be named$/i.test(x.n) ? "To be named" : String(x.n).split(" ").slice(-1)[0]));
    const reps = (rs) => { const top = window.PRAIL_PICK(rs, 3), rest = rs.filter((r) => !top.includes(r)); return rest.length ? `${o.list(top, true)}<details class="pr-more"><summary><span class="pr-more-o">Show ${rest.length} more ${unit}${rest.length === 1 ? "" : "s"}</span><span class="pr-more-c">Show fewer</span></summary>${o.list(rest)}</details>` : o.list(top, true); };
    const line = (x, rs) => (rs.length ? `${rs.length} ${unit}${rs.length === 1 ? "" : "s"}, latest ${esc(o.when(rs[0]))}` : x.none || `no ${unit}s yet`);
    return `<div class="pr-rbox">${o.title ? `<h3 class="pl-sh pr-keyh">${o.title} <span class="pr-rnote">ring = share of coverage${ps.some((p) => p.x.former) ? " · dotted = previous administration" : ""}</span></h3>` : ""}${o.sub || ""}
      <div class="pr-rail" role="tablist" aria-label="${esc(o.label || "Key people")}">${ps.map(({ x, rs }) => `<button type="button" role="tab" class="pr-ra${x.former ? " pr-former" : ""}" data-k="${esc(x.k)}" aria-selected="${x === sel.x}"><span class="pr-ring" style="--p:${Math.round(rs.length / max * 100)}%">${pic(x)}</span><span class="pr-rc">${rs.length}</span><b>${sur(x)}${x.flag ? `<img loading="lazy" decoding="async" class="pr-flag" src="assets/flags/${esc(x.flag[0])}.png" alt="${esc(x.flag[1])}" title="${esc(x.flag[1])}">` : ""}</b><small>${short(x)}</small></button>`).join("")}</div>
      ${ps.map(({ x, rs }) => `<div class="pr-pan" role="tabpanel" data-k="${esc(x.k)}"${x === sel.x ? "" : " hidden"}>${pic(x)}<div class="pr-panb"><h4>${esc(x.n)}${info(x)}</h4><p>${x.meta || ""}${esc(x.role || "")} · ${line(x, rs)}</p>${rs.length ? reps(rs) : ""}</div></div>`).join("")}</div>`;
  };
  document.addEventListener("click", (e) => {
    const ra = e.target.closest(".pr-ra"); if (!ra) return;
    const box = ra.closest(".pr-rbox"); if (!box) return;
    box.querySelectorAll(".pr-ra").forEach((x) => x.setAttribute("aria-selected", String(x === ra)));
    box.querySelectorAll(".pr-pan").forEach((p) => { p.hidden = p.dataset.k !== ra.dataset.k; });
  });
})();
