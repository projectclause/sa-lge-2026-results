// Business search answers: a short written reply to a question about the JSE Top 40, built only from Preamble's
// own data (the company trackers, latest results, results calendar, news and webcasts). Loaded by
// js/glide-search.js the first time the search opens on the Business page; it fills window.BizAnswer.
// answer(question) returns { key, segs: [[text, bold], ...], link, cta, src } or null when there is nothing to say.
(() => {
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  let D = null, ready = null;
  const COMMON = new Set(["bid", "pep", "sab", "harmony", "vitality", "checkers"]); // everyday words: only a capital makes them a company (findCoCap)
  const load = () => ready || (ready = Promise.all(["data/jse-top40.json", "data/jse-trackers.json", "data/jse-financials.json", "data/jse-news.json", "data/webcasts.json"].map(get)).then(([top, trk, fin, news, wc]) => {
    const cos = (top && top.companies) || [];
    const T = (trk && trk.trackers) || {};
    const F = {}; ((fin && fin.companies) || []).forEach((c) => { F[c.ticker] = c; });
    D = { cos, by: Object.fromEntries(cos.map((c) => [c.ticker, c])), T, F, N: (news && news.companies) || {}, W: (wc && wc.webcasts) || {} };
    // names a reader might use for each company, longest first so "Anglo American" beats "Anglo"
    const extra = { SBK: ["standard bank", "stanbic"], FSR: ["firstrand", "first rand", "fnb", "rmb"], BTI: ["british american tobacco", "bat"], ANH: ["ab inbev", "abinbev", "anheuser busch", "anheuser-busch", "sab"],
      BID: ["bidcorp", "bid corp", "bid corporation"], BVT: ["bidvest"], CFR: ["richemont", "cartier"], AGL: ["anglo american", "anglo"], ANG: ["anglogold", "anglogold ashanti", "anglo gold"], VAL: ["valterra", "amplats", "anglo american platinum"],
      IMP: ["implats", "impala platinum", "impala"], SSW: ["sibanye", "sibanye-stillwater", "sibanye stillwater"], NRP: ["nepi", "nepi rockcastle"], OMU: ["old mutual"], OUT: ["outsurance"], PPH: ["pepkor", "pep"], SHP: ["shoprite", "checkers"],
      MRP: ["mr price", "mrprice"], GFI: ["gold fields", "goldfields"], PAN: ["pan african", "pan african resources"], NPH: ["northam"], HAR: ["harmony", "harmony gold"], DSY: ["discovery", "vitality"], CPI: ["capitec"], INP: ["investec"] };
    D.alias = [];
    cos.forEach((c) => {
      const base = c.name.replace(/\(.*?\)/g, "").replace(/\b(limited|ltd|plc|p\.l\.c\.|group|holdings|corporation|n\.v\.|sa\/nv|s\.c\.a\.|sa|the|company|mining)\b/gi, " ").replace(/\s+/g, " ").trim().toLowerCase();
      new Set([c.short.toLowerCase(), base, ...(extra[c.ticker] || [])]).forEach((a) => a && a.length > 1 && !COMMON.has(a) && D.alias.push([a, c.ticker]));
    });
    D.alias.sort((a, b) => b[0].length - a[0].length);
    D.people = [];
    Object.entries(T).forEach(([tk, t]) => { if (t.draft) return; (t.people || []).forEach((p) => D.people.push({ ...p, tk })); });
    return D;
  }));

  const clean = (s) => " " + s.toLowerCase().replace(/[’']s\b/g, "").replace(/[^\p{L}\p{N}&\s-]/gu, " ").replace(/\s+/g, " ").trim() + " ";
  const has = (q, w) => q.includes(" " + w + " ");
  const any = (q, ws) => ws.some((w) => has(q, w));
  const co = (t) => D.by[t].short;
  const poss = (n) => (/s$/i.test(n) ? n + "’" : n + "’s");
  const day = (s) => { const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); };
  const short = (s) => { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" }); };
  const num = (v, dp) => { const [i, d] = Math.abs(Number(v)).toFixed(dp).split("."); return (v < 0 ? "-" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? "." + d : ""); };
  const dp = (v) => (Math.abs(v) >= 100 ? 0 : 1);

  // a value with its unit, in words a reader would say ("R58.8 billion", "1 517.9 cents")
  function money(v, unit) {
    if (v == null || isNaN(v)) return "";
    if (v < 0) return "minus " + money(-v, unit);
    const u = (unit || "").toLowerCase(), big = (sym, m) => (Math.abs(m) >= 1000 ? `${sym}${num(m / 1000, 1)} billion` : `${sym}${num(m, dp(m))} million`);
    if (u === "r million") return big("R", v);
    if (u === "r'000" || u === "r000") return big("R", v / 1000);
    if (u === "r billion") return `R${num(v, 1)} billion`;
    if (u === "us$ million") return big("US$", v);
    if (u === "us$ billion") return `US$${num(v, 1)} billion`;
    if (u === "£ million") return big("£", v);
    if (u === "eur million") return big("€", v);
    if (u === "cents" || u === "sa cents") return `${num(v, v % 1 ? 1 : 0)} cents`;
    if (u === "us cents") return `${num(v, v % 1 ? 1 : 0)} US cents`;
    if (u === "euro cents") return `${num(v, v % 1 ? 1 : 0)} euro cents`;
    if (u === "pence") return `${num(v, v % 1 ? 1 : 0)} pence`;
    if (u === "rand" || u === "rand per share") return `R${num(v, 2)}`;
    if (u === "eur" || u === "eur per share") return `€${num(v, 2)}`;
    if (u === "us$") return `US$${num(v, 2)}`;
    return `${num(v, dp(v))} ${unit}`;
  }
  function change(m) {
    if ((m.value != null && m.value < 0) || (m.prior != null && m.prior < 0)) return ""; // a loss: a percentage change would mislead
    let p = parseFloat(m.change_pct_reported);
    if (isNaN(p) && m.prior != null && m.prior !== 0 && m.value != null) p = ((m.value - m.prior) / Math.abs(m.prior)) * 100;
    if (isNaN(p)) return "";
    if (m.prior != null && m.value != null && m.value < m.prior && p > 0) p = -p; // reported as a plain number with the word "decreased"
    if (Math.abs(p) < 0.05) return "flat";
    return `${p > 0 ? "up" : "down"} ${num(Math.abs(p), 1)}%`;
  }

  const ROLES = [
    ["CEO", /\bceo\b|chief executive|group president/i, ["ceo", "chief executive", "boss", "runs", "run", "leads", "lead", "heads", "head", "managing director", "md"]],
    ["CFO", /\bcfo\b|chief financial|finance director|financial director|financial officer/i, ["cfo", "chief financial", "finance director", "financial director", "finance chief", "fd"]],
    ["COO", /\bcoo\b|chief operating/i, ["coo", "chief operating"]],
    ["Chair", /\bchair/i, ["chair", "chairs", "chairman", "chairperson", "chairwoman", "chaired"]],
    ["Lead independent", /lead independent|senior independent/i, ["lead independent", "senior independent"]],
    ["Company secretary", /secretary/i, ["secretary", "company secretary"]],
  ];
  const METRICS = [["revenue", ["revenue", "revenues", "income", "sales", "turnover", "top line"]], ["heps", ["heps", "headline earnings"]], ["eps", ["eps", "earnings per share", "earnings", "profit per share"]], ["ebitda", ["ebitda"]], ["ebit", ["ebit", "operating profit", "trading profit", "operating income"]]];

  function findCo(q) { for (const [a, t] of D.alias) if (has(q, a)) return t; return null; }
  function findCoCap(raw) {
    const m = { Harmony: "HAR", Vitality: "DSY", Checkers: "SHP", Pep: "PPH", PEP: "PPH", SAB: "ANH" };
    for (const [w, t] of Object.entries(m)) if (new RegExp("\\b" + w + "\\b").test(raw)) return t;
    return null;
  }
  function findCoTicker(raw) { const m = raw.match(/\b[A-Z]{3}\b/g) || []; for (const t of m) if (D.by[t]) return t; return null; }
  function findPeople(q) {
    const full = D.people.filter((p) => has(q, clean(p.name).trim()));
    if (full.length) return full;
    return D.people.filter((p) => { const s = clean(p.sur || p.name.split(" ").slice(-1)[0]).trim(); return s.length >= 4 && has(q, s); });
  }
  // the useful part of a person's note: dates and extra roles, not a repeat of their title
  const detail = (p) => {
    const parts = (p.detail || "").split(/\s*·\s*/).filter((x) => x && !/^(independent |non-independent |lead independent )?(non-)?executive director$|^(executive|independent|non-executive|founder)$|^chair of the board$|^director$/i.test(x.trim()) && x.trim().toLowerCase() !== (p.short || "").toLowerCase());
    return parts.length ? " " + parts.join("; ").replace(/^./, (c) => c.toUpperCase()) + "." : "";
  };
  const list = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
  const role = (p) => p.role.replace(/\s*\((CEO|CFO|COO|Chair)\)/, "").trim();
  const roleOf = (t, key) => {
    const ps = (D.T[t] && D.T[t].people) || [], R = ROLES.find((r) => r[0] === key);
    return ps.find((p) => (p.short || "").toLowerCase() === key.toLowerCase()) || ps.find((p) => R[1].test(p.role) && !/,|:|\bof\b|zone|africa|south africa|nigeria/i.test(p.role.replace(/\(.*?\)/g, ""))) || ps.find((p) => R[1].test(p.role));
  };
  const coLink = (t, tab) => `business-science.html#${t}${tab ? "/" + tab : ""}`;
  const ans = (key, segs, t, tab, cta, src) => ({ key, segs, link: t ? coLink(t, tab) : "", cta: cta || (t ? `Open ${co(t)}` : ""), src: src || "" });

  function personAns(ps) {
    const p = ps[0], others = ps.slice(1).filter((x) => x.name === p.name);
    const where = [p, ...others].map((x) => `${role(x).replace(/,.*$/, "")} of ${co(x.tk)}`);
    return ans("p:" + p.name, [[p.name, 1], [` is ${list(where)}.${others.length ? "" : detail(p)}`]], p.tk);
  }

  function finAns(t, want) {
    const f = D.F[t];
    if (!f || !f.metrics || !f.metrics.length) return ans("f0:" + t, [[`We don’t have ${poss(co(t))} latest results figures yet.`]], t, "documents", `See ${poss(co(t))} documents`);
    const pick = want ? f.metrics.filter((m) => m.key === want) : ["revenue", "heps", "eps", "ebitda", "ebit"].map((k) => f.metrics.find((m) => m.key === k)).filter(Boolean).slice(0, 2);
    if (want && !pick.length) {
      const lab = { revenue: "revenue", eps: "earnings per share", heps: "headline earnings per share", ebitda: "EBITDA", ebit: "EBIT" }[want];
      const alt = f.metrics[0];
      return ans("f1:" + t + want, [[`${co(t)} doesn’t give ${lab} in its ${f.period} results summary. `], [`Its ${alt.label.toLowerCase()} came to `], [money(alt.value, alt.unit), 1], [change(alt) ? `, ${change(alt)} on ${f.comparative}.` : "."]], t, "financials", `See ${poss(co(t))} financials`, f.source_title);
    }
    const segs = [[`In its ${f.period} results`], [f.period_end ? ` (to ${new Date(f.period_end + "T12:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })})` : ""], [`, ${co(t)} reported `]];
    pick.forEach((m, i) => {
      if (i) segs.push([i === pick.length - 1 ? " and " : ", "]);
      const ch = change(m);
      segs.push([`${m.label.toLowerCase()} of `], [money(/loss/i.test(m.label) && m.value < 0 ? -m.value : m.value, m.unit), 1], [ch ? ` (${ch}${f.comparative ? " on " + f.comparative : ""})` : ""]);
    });
    segs.push(["."]);
    return ans("f:" + t + (want || ""), segs, t, "financials", `See ${poss(co(t))} financials`, f.source_title);
  }

  function eventAns(t) {
    const today = new Date().toISOString().slice(0, 10), ev = (D.by[t].events || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const next = ev.find((e) => e.date >= today), last = ev.filter((e) => e.date < today).pop();
    if (next) return ans("e:" + t, [[`Next on ${poss(co(t))} calendar: `], [`${next.type}${next.period ? " (" + next.period + ")" : ""}`, 1], [`, on `], [day(next.date), 1], ["."]], t, "events", `See ${poss(co(t))} calendar`);
    if (last) return ans("e:" + t, [[`${co(t)} has nothing new on its calendar yet. Its most recent was `], [`${last.type}${last.period ? " (" + last.period + ")" : ""}`, 1], [` on ${day(last.date)}.`]], t, "events", `See ${poss(co(t))} calendar`);
    return ans("e:" + t, [[`${co(t)} hasn’t published dates for its next results yet.`]], t, "events");
  }

  function newsAns(t) {
    const it = (D.N[t] || []).slice().sort((a, b) => (b.t || "").localeCompare(a.t || "")).slice(0, 3);
    if (!it.length) return ans("n:" + t, [[`We haven’t picked up news on ${co(t)} in the past few days.`]], t, "mentions");
    const segs = [[`The latest on ${co(t)}: `]];
    it.forEach((n, i) => { segs.push([(i ? "; " : "") + "“"], [n.h, 1], [`” (${n.src || "news"}${n.t ? ", " + short(n.t) : ""})`]); });
    segs.push(["."]);
    return ans("n:" + t, segs, t, "mentions", `More on ${co(t)}`);
  }

  function castAns(t) {
    const w = D.W[t];
    if (!w || !w.audio) return ans("w:" + t, [[`We don’t have a recording of ${poss(co(t))} results call yet. Transcripts and calls are added as companies report.`]], t, "events");
    const m = Math.round((w.approx_dur || 0) / 60), len = m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
    return ans("w:" + t, [[`${poss(co(t))} `], [w.label, 1], [` call runs ${len}${w.paras ? ", with a full transcript that follows along as it plays" : ""}${w.qa ? ". The Q&A starts about " + Math.round(w.qa / 60) + " minutes in" : ""}.`]], t, "listen", "Listen now");
  }

  function overAns(t) {
    const c = D.by[t], ceo = roleOf(t, "CEO"), f = D.F[t], m = f && f.metrics && (f.metrics.find((x) => x.key === "revenue") || f.metrics[0]);
    const segs = [[c.name, 1], [` (JSE: ${c.ticker}) is in ${c.sector.toLowerCase()}`], [c.year_end ? `; its financial year ends in ${c.year_end}.` : "."]];
    if (ceo) segs.push([` The CEO is `], [ceo.name, 1], ["."]);
    if (m) { const ch = change(m); segs.push([` In ${f.period} its ${m.label.toLowerCase()} came to `], [money(m.value, m.unit), 1], [ch ? `, ${ch}.` : "."]); }
    return ans("o:" + t, segs, t);
  }

  function boardAns(t, execs) {
    const ps = ((D.T[t] && D.T[t].people) || []).filter((p) => (execs ? p.group === "exec" : p.group === "board"));
    if (!ps.length) return null;
    const show = ps.slice(0, 8), segs = [[`${poss(co(t))} ${execs ? "executive team" : "board"}: `]];
    show.forEach((p, i) => { segs.push([i ? ", " : ""], [p.name, 1], [p.short && !/^director$/i.test(p.short) ? ` (${p.short})` : ""]); });
    segs.push([ps.length > show.length ? `, and ${ps.length - show.length} more.` : "."]);
    return ans((execs ? "x:" : "b:") + t, segs, t);
  }

  function answer(raw) {
    if (!D || !raw || raw.trim().length < 2) return null;
    const q = clean(raw);
    const t = findCo(q) || findCoCap(raw) || findCoTicker(raw);
    if (any(q, ["price", "share price", "stock price", "trading at", "market cap", "market value", "worth"]) && t)
      return ans("s:" + t, [[`Live JSE share prices aren’t on Preamble yet. We’ll show ${poss(co(t))} price here once we have a licensed price feed.`]], t);
    const R = ROLES.find((r) => any(q, r[2]));
    if (R && t) {
      const p = roleOf(t, R[0]);
      if (!p) return ans("r0:" + t + R[0], [[`We don’t list a ${R[0] === "Chair" ? "chair" : R[0]} for ${co(t)}.`]], t);
      return ans("r:" + t + R[0], [[p.name, 1], [` is ${poss(co(t))} ${role(p)}.`], [detail(p)]], t);
    }
    if (t && any(q, ["board", "directors", "board members"])) return boardAns(t, false);
    if (t && any(q, ["executives", "management", "team", "leadership", "exco", "bosses"])) return boardAns(t, true);
    if (t && any(q, ["webcast", "call", "listen", "audio", "recording", "transcript", "podcast"])) return castAns(t);
    const M = METRICS.find(([, ws]) => any(q, ws));
    if (t && (M || any(q, ["results", "result", "financials", "figures", "numbers", "perform", "performance", "profit", "profits", "doing", "growth"])))
      return any(q, ["next", "when", "upcoming", "date"]) && !M ? eventAns(t) : finAns(t, M && M[0]);
    if (t && any(q, ["next", "when", "upcoming", "date", "dates", "calendar", "report", "reporting", "agm", "trading update"])) return eventAns(t);
    if (t && any(q, ["news", "latest", "headlines", "happening", "stories", "going on", "update"])) return newsAns(t);
    const ps = findPeople(q);
    if (ps.length && (!t || ps.some((p) => p.tk === t))) return personAns(t ? ps.filter((p) => p.tk === t) : ps);
    if (t) return overAns(t);
    return null;
  }

  window.BizAnswer = { load, answer };
})();
