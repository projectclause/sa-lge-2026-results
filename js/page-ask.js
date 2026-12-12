/* Page search: on a tracker or story page, the ask bar answers from THIS page's own data first —
   its stories, reports, key players, voices, outlets and dates — and its button takes you to the answer on the page.
   <script src="js/page-ask.js" [data-src="data/x.json"] [data-t="tracker-key"] [data-ex="Q1|Q2"]></script> — load before search.js */
(function () {
  "use strict";
  const me = document.currentScript; if (!me) return;
  const key = me.dataset.t || "";
  const ex0 = (me.dataset.ex || "").split("|").map((s) => s.trim()).filter(Boolean);
  if (ex0.length) window.ASK_EXAMPLES = ex0.slice();
  window.ASK_BASE = me.dataset.base || "Ask about this page…";
  window.ASK_HEAD = "Ask about this page";
  document.documentElement.classList.add("ask-glass"); // liquid glass ask bar (css/style.css)

  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => { if (!d) return ""; const [, m, dd] = String(d).slice(0, 10).split("-").map(Number); return m ? dd + " " + MON[m - 1] : ""; };
  const when = (r) => String(r.t || r.d || "");
  const low = (s) => String(s || "").toLowerCase().replace(/[’']/g, "");
  const STOPW = new Set("the a an and of in on to for with about what whats is are was were be been did does do how why who whom when where s it its or at by from this that these those tell me please any has have had can could will would should there their they them he she his her i you your our we us".split(" "));
  const words = (t) => low(t).replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOPW.has(w));
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); });

  /* ---------- which data this page shows ---------- */
  function source() {
    const root = document.querySelector(".pr-root");
    const path = location.pathname.split("/").pop() || "";
    if (me.dataset.src) return { kind: "stories", urls: [me.dataset.src] };
    if (root && root.dataset.src) return { kind: "stories", urls: [root.dataset.src] };
    if (root && root.dataset.city) return { kind: "city", city: root.dataset.city, urls: ["data/mayors-tracker.json", "data/mayco.json"] };
    if (/presidency/.test(path)) return { kind: "stories", urls: ["data/presidency.json"] };
    if (/mayors-tracker/.test(path)) return { kind: "stories", urls: ["data/mayors-tracker.json"] };
    if (/madlanga/.test(path)) return { kind: "madlanga", urls: ["data/madlanga.json", "data/madlanga-auto.json"] };
    return null;
  }

  let P = null, loading = null;
  function load() {
    if (P || loading) return loading || Promise.resolve(P);
    const src = source(); if (!src) return Promise.resolve(null);
    loading = Promise.all(src.urls.map((u) => get(u).catch(() => null))).then((js) => { P = shape(src, js); examples(); return P; }).catch(() => null);
    return loading;
  }

  // every page's data in one shape: stories, reports, people, voices, terms, dates
  function shape(src, js) {
    const out = { stories: [], reports: [], people: [], voices: [], terms: [], dates: [] };
    const addPeople = (x, role) => {
      if (!x) return;
      if (Array.isArray(x)) x.forEach((p) => addPeople(p, role));
      else if (x.n) out.people.push({ k: x.k || low(x.n), n: x.n, role: x.role || x.short || role || "", short: x.short || "" });
      else if (typeof x === "object") Object.values(x).forEach((p) => p && typeof p === "object" && addPeople(p, role));
    };
    const addVoices = (vs) => (vs || []).forEach((v) => v && v.n && out.voices.push({ n: v.n, o: v.o || "", role: v.role || "", scope: v.scope || "", arts: (v.arts || v.items || []).map((a) => ({ h: a.h, src: a.src || v.o || "", t: a.t || a.d || "", url: a.url || "" })) }));
    if (src.kind === "stories" || src.kind === "city") {
      const D = js[0] || {};
      let reps = (D.reports || []).slice(), stories = (D.stories || []).slice();
      if (src.kind === "city") {
        const K = src.city, C = ((js[1] || {}).cities || {})[K] || {};
        stories = stories.filter((s) => s.id === K);
        const ids = new Set(stories.flatMap((s) => s.r || []));
        reps = reps.filter((r) => ids.has(r.id) || (r.who || []).includes(K)).concat((C.reports || []).map((r, i) => ({ ...r, id: "c" + i })));
        addPeople((D.mayors || []).filter((m) => m.k === K));
        (C.members || []).forEach((m) => m.n && out.people.push({ k: m.k || low(m.n), n: m.n, role: [m.port, m.party].filter(Boolean).join(" · "), short: m.port || "" }));
      } else {
        addPeople(D.president); addPeople(D.deputy); addPeople(D.minister); addPeople(D.team); addPeople(D.former, "Former"); addPeople(D.people); addPeople(D.mayors);
      }
      addVoices(D.voices);
      const byId = new Map(reps.map((r) => [r.id, r]));
      out.reports = reps.filter((r) => r.h);
      out.stories = stories.map((s) => ({ id: s.id, h: s.h || "", dek: s.dek || "", cat: s.cat || "", brief: s.brief || [], reps: (s.r || []).map((id) => byId.get(id)).filter(Boolean) }));
      (D.watch || D.dates || []).forEach && (D.watch || D.dates || []).forEach((w) => w && (w.d || w[0]) && out.dates.push({ d: w.d || w[0], h: w.h || w.t || w[1] || "" }));
    } else if (src.kind === "madlanga") {
      const D = js[0] || {}, A = js[1] || {};
      addPeople(D.people); addVoices(D.voices);
      out.reports = (A.reports || []).map((r, i) => ({ ...r, id: "m" + i }));
      out.terms = (D.glossary || []).map((g) => ({ t: g[0] || g.t, d: g[1] || g.d }));
      (D.timeline || []).forEach((t) => out.dates.push({ d: t[0], h: t[1] }));
      (D.threads || []).forEach((t, i) => t && (t.h || t.t) && out.stories.push({ id: "th" + i, h: t.h || t.t, dek: t.dek || t.s || "", cat: "", brief: t.brief || [], reps: [] }));
      (D.explainer || []).forEach((e, i) => e && (e.h || e.q) && out.stories.push({ id: "ex" + i, h: e.h || e.q, dek: e.dek || e.a || e.p || "", cat: "Explainer", brief: [], reps: [] }));
    }
    out.reports.sort((a, b) => when(b).localeCompare(when(a)));
    out.stories.forEach((s) => s.reps.sort((a, b) => when(b).localeCompare(when(a))));
    out.outlets = [...new Set(out.reports.map((r) => r.src).filter(Boolean))];
    return out;
  }

  /* ---------- taking the reader to the answer on this page ---------- */
  function flash(el) {
    const d = el.closest("details"); if (d) d.open = true;
    if (el.tagName === "DETAILS") el.open = true;
    const box = el.closest("[data-st], details, article, li, .pr-pres, .pr-voice, .pr-ra") || el;
    scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + scrollY - 90), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    box.style.transition = "box-shadow .4s, background-color .4s"; box.style.boxShadow = "0 0 0 3px #8cc4e4"; box.style.backgroundColor = "rgba(140,196,228,.12)";
    setTimeout(() => { box.style.boxShadow = ""; box.style.backgroundColor = ""; }, 2400);
    const thread = document.querySelector(".ask-thread"); if (thread) thread.hidden = true; // get out of the way of the answer
  }
  // the smallest element on the page whose text holds this phrase
  function findText(phrase) {
    const p = low(phrase).slice(0, 48); if (p.length < 3) return null;
    const scope = document.querySelector(".pr-root, main") || document.body;
    let best = null;
    scope.querySelectorAll("a, b, h1, h2, h3, h4, summary, p, span, li, strong").forEach((el) => {
      if (el.closest(".ask")) return;
      if (low(el.textContent).includes(p) && (!best || el.textContent.length < best.textContent.length)) best = el;
    });
    return best;
  }
  const goStory = (s) => () => {
    const el = document.querySelector(`[data-st="${CSS.escape(s.id)}"]`) || findText(s.h);
    if (el) flash(el); else if (key) location.href = "news-tracker.html?t=" + encodeURIComponent(key);
  };
  const goReport = (r) => () => {
    const a = r.url && [...document.querySelectorAll("a[href]")].find((x) => x.getAttribute("href") === r.url && !x.closest(".ask"));
    const el = a || findText(r.h);
    if (el) flash(el); else if (r.url) open(r.url, "_blank", "noopener");
  };
  const goName = (n, fallback) => () => { const el = findText(n); if (el) flash(el); else if (fallback) fallback(); };

  /* ---------- answering ---------- */
  const SAYS = /\b(say|said|says|think|view|position|stance|react|respond|comment|written|wrote|write|report|reported|cover|covered|covering)\w*/;
  const LATEST = /\b(latest|newest|recent|today|update|updates|new|now|lately|current)\b/;
  const GENERIC = /\b(cape|johannesburg|joburg|south|african|africa|news|daily|times|sunday|mail|business|the|world|city|star|post|herald|voice|online|radio|tv|live)\b/g;
  const WHOCOV = /\b(who(\s+is|\s+are|\s+has|\s+have)?\s+(covering|reporting|writing)|journalists?|reporters?|voices?|writers?)\b/;
  const surOf = (n) => { const parts = low(n).split(/\s+/).filter((w) => w.length > 2); const last = parts[parts.length - 1] || ""; return last.length > 3 ? last.replace(/[^a-z0-9-]/g, "") : ""; };
  const hasWord = (txt, w) => !!w && new RegExp("(^|[^a-z0-9])" + w + "([^a-z0-9]|$)").test(low(txt));
  const hasName = (raw, n) => raw.includes(low(n)) || hasWord(raw, surOf(n));
  const repLine = (r) => `“${r.h}” (${r.src || "report"}${day(when(r)) ? ", " + day(when(r)) : ""})`;
  const storyOf = (r) => P.stories.find((s) => s.reps.includes(r));

  // who / what / when / where / why / which questions about the page's key players and voices
  const QW = /\b(who|what|when|where|why|which|how many)\b/;
  const qword = (raw) => { const m = raw.match(/\b(how many|which|when|where|why|who|what)\b/); return m ? m[1] : ""; };
  const mentionsOf = (p) => { const sur = surOf(p.n); return P.reports.filter((r) => (r.who || []).includes(p.k) || hasWord(r.h, sur) || low(r.h).includes(low(p.n))); };
  const storiesOf = (reps) => { const m = new Map(); reps.forEach((r) => { const st = storyOf(r); if (st) m.set(st, (m.get(st) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  const outletsOf = (reps) => { const m = new Map(); reps.forEach((r) => r.src && m.set(r.src, (m.get(r.src) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
  const artReport = (a) => P.reports.find((r) => (a.url && r.url === a.url) || (a.h && r.h === a.h));
  const list = (xs) => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
  const plural = (n, w) => n + " " + (n === 1 ? w : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + "ies" : w + "s");
  const first = (n) => n.split(" ").pop();
  function personQ(p, raw) {
    const w = qword(raw), mine = mentionsOf(p), sts = storiesOf(mine), outs = outletsOf(mine), nm = first(p.n);
    const go = sts[0] ? goStory(sts[0][0]) : mine[0] ? goReport(mine[0]) : goName(p.n);
    const act = ["Show " + nm + " in the story", go];
    if (!mine.length && w !== "who" && w !== "where") return { text: `${p.n}${p.role ? ", " + p.role : ""}. There are no reports naming them on this page yet.`, act: ["Show " + nm + " on this page", goName(p.n)] };
    if (w === "who") return { text: `${p.n} is ${p.role ? (/^(the|a|an) /i.test(p.role) || /[’']s\b/.test(p.role.split(" ").slice(0, 3).join(" ")) ? "" : "the ") + p.role : "one of the key players on this page"}. ${mine.length ? `${nm} is named in ${plural(mine.length, "report")}${sts.length ? ", mostly in “" + sts[0][0].h + "”" : ""}.` : "No reports on this page name them yet."}`, act };
    if (w === "when") {
      const lo = mine[mine.length - 1], hi = mine[0];
      if (mine.length === 1) return { text: `${nm} is named once on this page, on ${day(when(hi))}: ${repLine(hi)}.`, act };
      return { text: `${nm} was first named on this page on ${day(when(lo))}, in ${repLine(lo)}. The latest mention is from ${day(when(hi))}: ${repLine(hi)}.`, act };
    }
    if (w === "where") return { text: `${p.n}${p.role ? " (" + p.role + ")" : ""} appears in ${plural(sts.length, "story")} on this page: ${list(sts.slice(0, 3).map(([st, n]) => `“${st.h}” (${n})`))}.`, act };
    if (w === "why") { const st = sts[0] && sts[0][0]; return { text: st ? `${nm} is in the news because of “${st.h}”. ${st.dek || ""}`.trim() : `${nm} is named in ${repLine(mine[0])}.`, act }; }
    if (w === "which" || w === "how many") {
      if (/\b(outlets?|papers?|media|publications?|sites?)\b/.test(raw)) return { text: `${plural(outs.length, "outlet")} on this page have reported on ${nm}. Most: ${list(outs.slice(0, 5).map(([o, n]) => `${o} (${n})`))}.`, act };
      return { text: `${nm} appears in ${plural(sts.length, "story")} on this page: ${list(sts.slice(0, 4).map(([st, n]) => `“${st.h}” (${plural(n, "report")})`))}.`, act };
    }
    return null; // "what": the usual latest-reports answer below
  }
  function voiceQ(v, raw) {
    const w = qword(raw), arts = v.arts.slice().sort((a, b) => String(b.t).localeCompare(String(a.t))), nm = first(v.n);
    const sts = storiesOf(arts.map(artReport).filter(Boolean));
    const act = ["Show " + nm + " on this page", goName(v.n, arts[0] && arts[0].url ? () => open(arts[0].url, "_blank", "noopener") : null)];
    const desc = [v.role, v.role && v.role.includes(v.o) ? "" : v.o].filter(Boolean).join(", ");
    if (w === "who") return { text: `${v.n}: ${desc ? desc : "journalist"}${v.scope === "intl" ? ", reporting for an international outlet" : ""}. ${v.n.split(" ")[0]} has ${plural(arts.length, "piece")} on this page${arts[0] ? ", most recently " + repLine(arts[0]) : ""}.`, act };
    if (w === "where") return { text: `${v.n} writes for ${v.o || "an outlet not named here"}${v.role && !v.role.includes(v.o || "@") ? " (" + v.role + ")" : ""}.${sts.length ? " On this page, " + nm + " covers " + list(sts.slice(0, 3).map(([st]) => "“" + st.h + "”")) + "." : ""}`, act };
    if (!arts.length) return { text: `${v.n}${desc ? " (" + desc + ")" : ""} has no pieces on this page yet.`, act };
    if (w === "when") { const lo = arts[arts.length - 1]; if (arts.length === 1) return { text: `${nm} has one piece on this page, from ${day(lo.t)}: ${repLine(lo)}.`, act }; return { text: `${nm}'s first piece on this page was on ${day(lo.t)}: ${repLine(lo)}. The latest was on ${day(arts[0].t)}: ${repLine(arts[0])}.`, act }; }
    if (w === "why") return { text: `${nm} is tracked here for ${plural(arts.length, "piece")} on ${sts.length ? list(sts.slice(0, 2).map(([st]) => "“" + st.h + "”")) : "this page's stories"}.`, act };
    if (w === "which" || w === "how many") return { text: sts.length ? `${nm} has written about ${plural(sts.length, "story")} on this page: ${list(sts.slice(0, 4).map(([st, n]) => `“${st.h}” (${plural(n, "piece")})`))}.` : `${nm} has ${plural(arts.length, "piece")} on this page: ${list(arts.slice(0, 3).map(repLine))}.`, act };
    return null;
  }
  // question words with no name: about the page's key players and voices in general
  function crowdQ(raw) {
    const w = qword(raw);
    const ranked = P.people.map((p) => [mentionsOf(p).length, p]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]);
    const vs = P.voices.slice().sort((a, b) => b.arts.length - a.arts.length);
    if (w === "who" && /\b(key|main|important|players?|people|involved|most|mentioned|named|figures?|behind)\b/.test(raw) && ranked.length) {
      return { text: `The key players named most on this page: ${list(ranked.slice(0, 5).map(([n, p]) => `${p.n}${p.short || p.role ? ", " + (p.short || p.role) : ""} (${plural(n, "report")})`))}.`, act: ["Show " + first(ranked[0][1].n), goName(ranked[0][1].n)] };
    }
    if ((w === "which" || w === "who" || w === "how many") && /\b(outlets?|papers?|media|publications?|newsrooms?)\b/.test(raw)) {
      const outs = outletsOf(P.reports);
      return { text: `${plural(outs.length, "outlet")} have reports on this page. Most: ${list(outs.slice(0, 5).map(([o, n]) => `${o} (${n})`))}.`, act: ["Show the latest " + outs[0][0] + " report", goReport(P.reports.find((r) => r.src === outs[0][0]))] };
    }
    if ((w === "which" || w === "who" || w === "how many") && /\b(journalists?|reporters?|voices?|writers?|wrote|written|writing)\b/.test(raw) && vs.length) {
      return { text: `${plural(vs.length, "journalist")} and voices are tracked on this page. Most active: ${list(vs.slice(0, 4).map((v) => `${v.n} (${v.o || v.role}, ${v.arts.length})`))}.`, act: ["Show " + first(vs[0].n), goName(vs[0].n)] };
    }
    if (w === "when" && /\b(start|begin|began|first|break|broke)\b/.test(raw) && P.reports.length) {
      const lo = P.reports[P.reports.length - 1], st = storyOf(lo);
      return { text: `The earliest report on this page is from ${day(when(lo))}: ${repLine(lo)}${st ? ", part of “" + st.h + "”" : ""}.`, act: ["Show it", st ? goStory(st) : goReport(lo)] };
    }
    if (w === "why" && /\b(matter|important|news|happening|this)\b/.test(raw) && P.stories[0]) { const r = P.reports[0], st = (r && storyOf(r)) || P.stories[0]; return storyAnswer(st, "Why it matters now: "); }
    return null;
  }
  function storyAnswer(s, lead) {
    const n = s.reps.length, last = s.reps[0];
    const brief = s.brief.slice(0, 2).map((b) => String(b).replace(/\.$/, "")).join("; ");
    return { text: `${lead || ""}${s.h}${/[.?!]$/.test(s.h) ? "" : "."} ${s.dek}${brief ? " In brief: " + brief + "." : ""}${n ? ` ${n} report${n > 1 ? "s" : ""} on this page${last ? ", latest " + repLine(last) : ""}.` : ""}`.replace(/\s+/g, " ").trim(), act: ["Show this story", goStory(s)] };
  }

  function rank(q) {
    const qw = words(q); if (!qw.length) return [];
    const docs = P.stories.map((s) => [s, new Set(words(s.h + " " + s.cat)), new Set(words(s.dek + " " + s.brief.join(" "))), new Set(words(s.reps.map((r) => r.h).join(" ")))]);
    const N = docs.length || 1;
    const idf = (w) => Math.log(1 + N / (1 + docs.filter(([, a, b, c]) => a.has(w) || b.has(w) || c.has(w)).length));
    const tot = qw.reduce((a, w) => a + 2 * idf(w), 0) || 1;
    const pre = (set, w) => w.length > 3 && [...set].some((x) => x.startsWith(w) || (x.length > 3 && w.startsWith(x)));
    return docs.map(([s, h, b, r]) => [qw.reduce((a, w) => a + idf(w) * (h.has(w) ? 2 : b.has(w) ? 1.2 : r.has(w) ? 0.8 : pre(h, w) || pre(b, w) ? 0.6 : pre(r, w) ? 0.4 : 0), 0) / tot, s]).sort((a, b) => b[0] - a[0]);
  }
  function bestReport(q) {
    const qw = words(q); if (!qw.length) return null;
    let best = null, bs = 0;
    P.reports.forEach((r, i) => { const hw = new Set(words(r.h)); const sc = qw.filter((w) => hw.has(w) || [...hw].some((x) => w.length > 3 && x.startsWith(w))).length / qw.length - i * 1e-4; if (sc > bs) { bs = sc; best = r; } });
    return bs >= 0.5 ? best : null;
  }

  function answer(text) {
    if (!P) return null;
    const raw = low(text);
    const qw = words(text);
    if (!qw.length && !raw.trim()) return null;

    // a glossary term (Madlanga)
    const term = P.terms.find((t) => t.t && raw.includes(low(t.t)));
    if (term && /\b(what|mean|meaning|define|is)\b/.test(raw)) return { text: `${term.t}: ${term.d}`, act: ["Show on this page", goName(term.t)] };

    // a journalist or voice on this page
    const voice = P.voices.find((v) => hasName(raw, v.n));
    // a key player on this page
    const person = P.people.find((p) => hasName(raw, p.n));
    if (QW.test(raw)) {
      const viaVoice = voice && (!person || low(text).includes(low(voice.n)));
      const q = viaVoice ? voiceQ(voice, raw) : person ? personQ(person, raw) : crowdQ(raw);
      if (q) return q;
    }
    if (voice && (!person || low(text).includes(low(voice.n)))) {
      const arts = voice.arts.slice().sort((a, b) => String(b.t).localeCompare(String(a.t)));
      const a = arts[0];
      return { text: `${voice.n}${voice.role || voice.o ? " (" + [voice.role, voice.role && voice.role.includes(voice.o) ? "" : voice.o].filter(Boolean).join(", ") + ")" : ""} has ${arts.length || "no"} piece${arts.length === 1 ? "" : "s"} on this page${a ? ". Latest: " + repLine(a) : ""}${arts[1] ? ". Before that: " + repLine(arts[1]) : ""}.`, act: ["Show " + voice.n.split(" ").pop() + " on this page", goName(voice.n, a && a.url ? () => open(a.url, "_blank", "noopener") : null)] };
    }
    if (person) {
      const sur = surOf(person.n);
      const mine = P.reports.filter((r) => (r.who || []).includes(person.k) || hasWord(r.h, sur) || low(r.h).includes(low(person.n)));
      let rest = low(text); low(person.n).split(/\s+/).forEach((w) => { rest = rest.split(w).join(" "); });
      rest = rest.replace(new RegExp(SAYS.source, "g"), " ").replace(LATEST, " ").replace(/\b(who|is|mention\w*|news|doing)\b/g, " ");
      const top = words(rest).length ? rank(rest)[0] : null;
      const st = mine.length ? storyOf(mine[0]) : null;
      const topic = top && top[0] >= 0.2 ? top[1] : null;
      const inTopic = topic ? mine.filter((r) => topic.reps.includes(r)) : [];
      const show = inTopic.length ? inTopic : mine;
      return {
        text: `${person.n}${person.role ? ", " + person.role : ""}. ${show.length ? `${show.length} report${show.length > 1 ? "s" : ""} on this page ${topic && inTopic.length ? "on “" + topic.h + "” " : ""}mention${show.length > 1 ? "" : "s"} ${person.n.split(" ").pop()}. Latest: ${repLine(show[0])}${show[1] ? "; before that " + repLine(show[1]) : ""}.` : "There are no reports naming them on this page yet."}`,
        act: show.length ? ["Show " + person.n.split(" ").pop() + " in the story", (topic && inTopic.length) ? goStory(topic) : st ? goStory(st) : goReport(show[0])] : ["Show " + person.n.split(" ").pop() + " on this page", goName(person.n)]
      };
    }

    // an outlet: what did News24 report?
    const outlet = P.outlets.find((o) => o.length > 2 && hasWord(raw, low(o).replace(/[^a-z0-9 &]/g, ""))) || P.outlets.find((o) => low(o).replace(GENERIC, " ").split(/\s+/).some((w) => w.length > 2 && hasWord(raw, w.replace(/[^a-z0-9]/g, ""))));
    if (outlet && (SAYS.test(raw) || qw.length <= 3)) {
      const mine = P.reports.filter((r) => r.src === outlet);
      return { text: `${outlet} has ${mine.length} report${mine.length > 1 ? "s" : ""} on this page. Latest: ${repLine(mine[0])}${mine[1] ? "; before that " + repLine(mine[1]) : ""}.`, act: ["Show the latest " + outlet + " report", goReport(mine[0])] };
    }

    // who is covering this?
    if (WHOCOV.test(raw) && P.voices.length) {
      const vs = P.voices.slice().sort((a, b) => b.arts.length - a.arts.length).slice(0, 4);
      return { text: `${P.voices.length} journalists and voices are tracked on this page. Most active: ${vs.map((v) => `${v.n} (${v.o || v.role}${v.arts.length ? ", " + v.arts.length : ""})`).join(", ")}.`, act: ["Show the voices", goName(vs[0].n)] };
    }

    // dates: when is / what's coming up
    if (/\b(when|date|deadline|next|coming up|upcoming|hearing)\b/.test(raw) && P.dates.length) {
      const hit = P.dates.find((d) => qw.some((w) => w.length > 3 && low(d.h).includes(w)));
      if (hit) return { text: `${day(hit.d) || hit.d}: ${hit.h}.`, act: ["Show on this page", goName(String(hit.h).slice(0, 40))] };
    }

    // a topic: the story that best matches
    const ranked = rank(text);
    const latestAsk = LATEST.test(raw) && !words(low(text).replace(new RegExp(LATEST.source, "g"), " ").replace(/\b(page|story|tracker|news)\b/g, " ")).length;
    if (!latestAsk && ranked[0] && ranked[0][0] >= 0.18) return storyAnswer(ranked[0][1]);

    // the latest
    if (LATEST.test(raw) || /\b(summary|summarise|summarize|overview|story|stories|going on|main|big)\b/.test(raw) || !qw.length) {
      const r = P.reports[0], s = r ? storyOf(r) : P.stories[0];
      if (s) return storyAnswer(s, r ? `Latest on this page, ${day(when(r))}: ${r.src} reports “${r.h}”. It belongs to: ` : "The main story on this page: ");
      if (r) return { text: `Latest on this page: ${repLine(r)}.`, act: ["Show it", goReport(r)] };
    }

    // a single report headline
    const rep = bestReport(text);
    if (rep) { const s = storyOf(rep); return { text: `The closest report on this page: ${repLine(rep)}${s ? `, part of “${s.h}”` : ""}.`, act: s ? ["Show this story", goStory(s)] : ["Show it", goReport(rep)] }; }
    if (ranked[0] && ranked[0][0] >= 0.1) return storyAnswer(ranked[0][1], "Closest story on this page: ");
    return null;
  }

  window.ASK_PAGE = (text) => answer(text);
  window.ASK_PAGE_MISS = (text) => P ? { text: `Nothing on this page matches “${text.trim()}”. Try a name, an outlet or a topic from this page, for example “${(window.ASK_EXAMPLES || ["What's the latest?"])[0]}”.` } : null;
  window.ASK_PAGE_LOAD = load;
  window.ASK_DATA = () => P; // the page's stories, for js/suggest.js
  // suggestions while typing: this page's stories, key players, voices and outlets
  window.ASK_SUGGEST = (q) => {
    if (!P || q.length < 2) return [];
    const ql = low(q), hit = (s) => low(s).split(/[\s-]+/).some((w) => w.startsWith(ql)) || low(s).includes(ql);
    return [].concat(
      P.people.filter((p) => hit(p.n)).map((p) => ({ label: p.n, kind: "Key player", sub: p.short || p.role, ask: "What is the latest on " + p.n + "?" })),
      P.voices.filter((v) => hit(v.n)).map((v) => ({ label: v.n, kind: "Voice", sub: v.o || v.role, ask: "What has " + v.n + " written?" })),
      P.stories.filter((s) => hit(s.h) || hit(s.cat)).map((s) => ({ label: s.h, kind: "Story", sub: s.cat || "On this page", ask: s.h })),
      P.outlets.filter((o) => hit(o)).map((o) => ({ label: o, kind: "Outlet", sub: "Reports on this page", ask: "What did " + o + " report?" }))
    ).slice(0, 6);
  };

  // example questions this page can answer, from its own data (a page's own data-ex come first)
  function examples() {
    if (!P) return;
    const ex = ex0.slice();
    const push = (s) => { if (s && !ex.includes(s)) ex.push(s); };
    push("What's the latest?");
    const cnt = (p) => P.reports.filter((r) => (r.who || []).includes(p.k) || hasWord(r.h, surOf(p.n))).length;
    P.people.map((p) => [cnt(p), p]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([, p]) => push("What is the latest on " + p.n + "?"));
    let nCat = 0;
    P.stories.slice(0, 4).forEach((st) => { if (nCat < 2 && st.cat && st.cat.length > 3 && !/^(latest|background|update|news|reaction|in |witness|ruling)/i.test(st.cat)) { const q = "What's happening with " + st.cat.replace(/^the /i, "") + "?"; const a = answer(q); if (a && a.act && a.act[0] === "Show this story" && rank(q)[0] && rank(q)[0][1] === st) { push(q); nCat++; } } });
    const oc = {}; P.reports.forEach((r) => { if (r.src) oc[r.src] = (oc[r.src] || 0) + 1; });
    const top = Object.entries(oc).sort((a, b) => b[1] - a[1])[0]; if (top) push("What did " + top[0] + " report?");
    const kp = P.people.map((p) => [cnt(p), p]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]);
    if (kp[0]) push("Who is " + kp[0][1].n + "?");
    if (kp[1]) push("Why is " + kp[1][1].n + " in the news?");
    if (kp.length > 2) push("Who are the key players?");
    const tv = P.voices.slice().sort((a, b) => b.arts.length - a.arts.length)[0];
    if (tv && tv.arts.length) push("Where does " + tv.n + " work?");
    if (P.voices.length) push("Who is covering this?");
    if (P.terms.length) push("What is " + P.terms[0].t + "?");
    // keep only questions this page really answers
    window.ASK_EXAMPLES = ex.filter((q) => answer(q)).slice(0, 10);
    if (!window.ASK_EXAMPLES.length) window.ASK_EXAMPLES = ["What's the latest?"];
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
