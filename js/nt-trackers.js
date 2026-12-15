// One News Tracker per tracker: news-tracker.html?t=<key> runs the News Tracker on that tracker's own stories.
// With no ?t= (or ?t=coalitions) the page is the Coalitions Tracker's network, exactly as before.
// Each tracker's data (stories, reports, key players, voices) is turned into the shape the News Tracker reads:
// events (stories) with items (pieces tied to a person: a key player in the report, or the voice who wrote it)
// and coverage (outlet reports that name no one).
(function () {
  "use strict";
  const T = {
    coalitions: { name: "Coalitions Tracker", short: "Coalitions", noun: "coalitions story", page: "coalitions.html" },
    presidency: { name: "Presidency", short: "Presidency", noun: "Presidency story", page: "presidency.html", src: "data/presidency.json" },
    gnu: { name: "GNU", short: "GNU", noun: "GNU story", page: "gnu.html", src: "data/gnu.json" },
    "us-sa": { name: "US–SA Relations", short: "US–SA", noun: "US–SA story", page: "us-sa-relations.html", src: "data/issues/us-sa.json" },
    mayors: { name: "Mayors Tracker", short: "Mayors", noun: "mayors story", page: "mayors-tracker.html", src: "data/mayors-tracker.json" },
    "mbalula-ndz": { name: "Mbalula v Dlamini-Zuma", short: "Mbalula v NDZ", noun: "Mbalula v Dlamini-Zuma story", page: "mbalula-v-dlamini-zuma.html", src: "data/issues/mbalula-ndz.json" },
    "judge-motha": { name: "Judge Motha", short: "Motha", back: "the Judge Motha tracker", noun: "Judge Motha story", page: "judge-motha.html", src: "data/issues/judge-motha.json" },
    "concourt-consent": { name: "ConCourt consent ruling", short: "Consent", back: "the ConCourt consent ruling tracker", noun: "ConCourt consent ruling story", page: "concourt-consent.html", src: "data/issues/concourt-consent.json" },
    "concourt-asylum": { name: "ConCourt asylum costs", short: "ConCourt", back: "the ConCourt asylum costs tracker", noun: "ConCourt asylum costs story", page: "concourt-asylum.html", src: "data/issues/concourt-asylum.json" },
    "anti-illegal-immigration": { name: "Anti-illegal immigration", short: "Immigration", back: "the anti-illegal immigration tracker", noun: "anti-illegal immigration story", page: "anti-illegal-immigration.html", src: "data/issues/anti-illegal-immigration.json" },
    "uct-gaza": { name: "UCT Gaza ruling", short: "UCT Gaza", back: "the UCT Gaza ruling tracker", noun: "UCT Gaza ruling story", page: "uct-gaza.html", src: "data/issues/uct-gaza.json" },
    madlanga: { name: "Madlanga Commission", short: "Madlanga", noun: "Madlanga Commission story", page: "madlanga.html", src: "data/madlanga.json", auto: "data/madlanga-auto.json" },
  };
  const q = new URLSearchParams(location.search).get("t") || "coalitions";
  const key = T[q] ? q : "coalitions";
  const C = Object.assign({ key }, T[key]);
  C.link = (ev) => key === "coalitions" ? `coalitions.html#${encodeURIComponent(ev)}` : `${C.page}#${encodeURIComponent(ev)}`;
  C.storyPage = (ev) => key === "coalitions" ? `coalitions/${encodeURIComponent(ev)}.html` : C.link(ev);
  C.all = T;
  window.NT = C;
  if (key === "coalitions") return;

  const day = (s) => String(s || "").slice(0, 10);
  const words = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 3);
  const sast = (iso) => { const d = new Date(iso); return isNaN(d) || !/T/.test(iso) ? "" : new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hour12: false }).format(d); };
  // the story a stray headline belongs to: most shared words with the story's headline, summary and brief
  const matcher = (stories) => {
    const bags = stories.map((s) => new Set(words([s.h, s.dek, ...(s.brief || [])].join(" "))));
    return (h) => { const w = words(h); let best = 0, at = 0; bags.forEach((b, i) => { const n = w.filter((x) => b.has(x)).length; if (n > best) { best = n; at = i; } }); return stories[at].id; };
  };
  const finish = (events, items, J, reports, updated) => ({
    journalists: J, items, events: events.filter((e) => e.items.length || e.coverage.length),
    outlets_intl: [...new Set(reports.filter((r) => r.scope === "International").map((r) => r.src).filter(Boolean))],
    orgs: [], intl: { brief: [], voices: {}, pieces: [], stories: [] }, youtube_tv: { channels: {} },
    edition: { date: day(updated), time: sast(updated) },
  });

  function fromTracker(X) {
    const J = {};
    const people = [];
    ["president", "deputy", "minister"].forEach((k) => { if (X[k] && X[k].k) people.push(X[k]); });
    ["people", "mayors", "team", "former"].forEach((k) => { if (Array.isArray(X[k])) people.push(...X[k]); });
    if (X.team && Array.isArray(X.team.people)) people.push(...X.team.people);
    people.forEach((p) => { if (p.k && !J[p.k]) J[p.k] = { n: p.n, o: p.role || "", role: p.role || "", img: p.img || null, group: "player", org: p.party || "" }; });
    (X.voices || []).forEach((v) => { if (v.k && !J[v.k]) J[v.k] = { n: v.n, o: v.o || "", role: v.role || v.o || "", img: v.img || null, group: "voice", org: v.o || "" }; });
    const stories = X.stories || [], reports = X.reports || [];
    if (!stories.length) return finish([], [], J, reports, X.updated);
    const best = matcher(stories);
    const rep = {}; reports.forEach((r) => { rep[r.id] = r; });
    const storyOf = {}; // report id -> story id
    stories.forEach((s) => (s.r || []).forEach((id) => { if (rep[id] && !storyOf[id]) storyOf[id] = s.id; }));
    reports.forEach((r) => { if (!storyOf[r.id]) storyOf[r.id] = best(r.h); });
    const urlStory = {}; reports.forEach((r) => { urlStory[r.url] = storyOf[r.id]; });
    const items = [], ev = {};
    stories.forEach((s) => { ev[s.id] = { id: s.id, cat: s.cat || C.short, place: s.cat || "", h: s.h, dek: s.dek || "", brief: s.brief || [], sec: [], items: [], voices: {}, coverage: [] }; });
    // pieces by the voices (journalists, columnists): each in the story its link is filed under, or the closest one
    const artUrls = new Set();
    (X.voices || []).forEach((v) => (v.arts || []).forEach((a, i) => {
      if (!a.url || !a.h || !day(a.t || a.d)) return;
      artUrls.add(a.url);
      const id = `v-${v.k}-${i}`;
      items.push({ id, j: v.k, d: day(a.t || a.d), kind: "Article", place: "", h: a.h, s: "", src: a.src || v.o || "Other", url: a.url });
      ev[urlStory[a.url] || best(a.h)].items.push(id);
    }));
    // reports: tied to the first key player they name, otherwise plain coverage
    reports.forEach((r) => {
      if (!r.url || !r.h || artUrls.has(r.url)) return;
      const d = day(r.d || r.t); if (!d) return;
      const e = ev[storyOf[r.id]]; if (!e) return;
      const w = (r.who || []).find((k) => J[k] && J[k].group === "player");
      if (w) { const id = "r-" + r.id; items.push({ id, j: w, d, kind: "Reported", place: "", h: r.h, s: "", src: r.src || "Other", url: r.url }); e.items.push(id); }
      else e.coverage.push({ src: r.src || "Other", h: r.h, d, url: r.url });
    });
    return finish(Object.values(ev), items, J, reports, X.updated);
  }

  // Madlanga: the commission's running threads are the stories; reports are joined to the people they name
  function fromMadlanga(X, A) {
    const J = {}, match = [];
    (X.people || []).forEach((p) => {
      if (!p.k) return;
      J[p.k] = { n: p.n, o: p.role || "", role: p.role || "", img: p.img || null, group: "player", org: "" };
      const names = [p.n, ...(p.match || [])].map((n) => String(n).replace(/^(Justice|Lt Gen|Gen|Adv|Dr|Mr|Ms)\s+/i, "").trim()).filter((n) => n.length > 3);
      match.push([p.k, names.map((n) => n.toLowerCase())]);
    });
    const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const threads = (X.threads || []).map((t) => ({ id: slug(t[0]), h: t[0], who: t[1] || [] }));
    const general = { id: "commission", h: "The commission’s hearings: security, witnesses and the inquiry", who: [] };
    const all = [...threads, general];
    const ev = {}; all.forEach((t) => { ev[t.id] = { id: t.id, cat: "Madlanga", place: "Madlanga Commission", h: t.h, dek: "", brief: [], sec: [], items: [], voices: {}, coverage: [] }; });
    const reports = ((A && A.reports) || []).map((r, i) => Object.assign({ id: "m" + i, scope: "South Africa" }, r));
    const items = [];
    reports.forEach((r) => {
      const d = day(r.d); if (!d || !r.url || !r.h) return;
      const h = r.h.toLowerCase();
      const has = (w) => w.length > 3 && new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(h);
      const who = match.filter(([k, names]) => k !== "mbuyiseli-madlanga" && names.some((n) => has(n) || has(n.split(" ").pop()))).map(([k]) => k);
      let t = general, top = 0;
      threads.forEach((x) => { const n = x.who.filter((k) => who.includes(k)).length; if (n > top) { top = n; t = x; } });
      const w = who[0];
      if (w) { const id = "r-" + r.id; items.push({ id, j: w, d, kind: "Reported", place: "", h: r.h, s: "", src: r.src || "Other", url: r.url }); ev[t.id].items.push(id); }
      else ev[t.id].coverage.push({ src: r.src || "Other", h: r.h, d, url: r.url });
    });
    const upd = reports.map((r) => r.d).filter(Boolean).sort().pop() || X.updated;
    return finish(Object.values(ev), items, J, reports, upd);
  }

  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());
  const load = () => key === "madlanga"
    ? Promise.all([get(C.src), get(C.auto).catch(() => ({ reports: [] }))]).then(([X, A]) => fromMadlanga(X, A))
    : get(C.src).then(fromTracker);
  const install = () => { window.PreambleFeed = Object.assign({}, window.PreambleFeed || {}, { load }); };
  install();

  // the page's own words: name this tracker instead of the coalitions
  const words2 = () => {
    document.title = `${C.name} News Tracker: how the story spread | PREAMBLE`;
    const set = (sel, txt, attr) => document.querySelectorAll(sel).forEach((el) => { if (attr) el.setAttribute(attr, txt); else el.textContent = txt; });
    set("#greet", `Here’s how the ${C.noun} spread and went global today.`);
    set(".bx-h", `The ${C.name} story network`);
    set("#info-pop", `Every report, column and video about the ${C.name} story that Preamble follows, traced from the outlet that published it to the story it belongs to. Press play to watch the coverage build, day by day.`); // not the coalitions text
    set(".pnt-svg", `Network map of ${C.name} stories, the outlets that covered them, and the people in them`, "aria-label");
    set(".ed-source", `Source: Preamble ${C.name}, compiled from South African and international news outlets. Each dot is one published piece or report.`);
    const k = document.querySelector(".ed-kicker"); if (k && k.firstChild && k.firstChild.nodeType === 3) k.firstChild.textContent = `News Tracker · ${C.short} `; // PREAMBLE is in the bar above
    const inp = document.querySelector(".ed-ask-in"); if (inp) inp.placeholder = `Search the ${C.name} tracker`;
    const back = document.createElement("p"); back.className = "nt-back";
    back.innerHTML = `<a href="${C.page}">‹ Back to ${C.back || "the " + C.name}</a> · <a href="news-tracker.html">Coalitions network</a>`;
    const head = document.querySelector(".nt-band-in") || document.querySelector(".ed-head"); if (head) head.insertBefore(back, head.firstChild); // inside the dark band when the page has one
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", words2) : words2();
})();
