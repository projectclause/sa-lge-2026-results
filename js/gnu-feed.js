// GNU News Tracker data: turns data/gnu.json (the GNU tracker page) into the shape the News Tracker reads
// ({ events, items, journalists, outlets_intl, edition }), so gnu-news-tracker.html can reuse the News Tracker as is.
// Stories become the map's stories; a report naming a key player becomes a piece with their face (an article about
// them); other reports are coverage. Each voice's article or video joins the story whose headlines share the most words
// with it; anything that matches none goes under "More on the GNU".
// Use: GNUFeed.load().then((D) => …)
(function () {
  "use strict";
  const STOP = new Set("the a an of to in on and for is are be as at by with from its it that this will over after says say said how what why who into out not has have was were his her their gnu da anc".split(" "));
  const words = (s) => new Set(String(s || "").toLowerCase().replace(/[^a-z0-9’' -]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
  function adapt(G) {
    const R = new Map(G.reports.map((r) => [r.id, r]));
    const J = {}, items = [], intl = new Set();
    (G.people || []).forEach((p) => { J[p.k] = { n: p.n, img: p.img || null, role: p.role, group: "player" }; });
    const used = new Set();
    const events = (G.stories || []).map((s) => {
      const e = { id: s.id, h: s.h, dek: s.dek, cat: s.cat || "GNU", place: "", brief: s.brief || [], items: [], coverage: [] };
      (s.r || []).forEach((id) => {
        const r = R.get(id); if (!r) return; used.add(id);
        if (r.scope === "International") intl.add(r.src);
        const who = (r.who || []).find((k) => J[k]);
        if (who) { const iid = "r-" + r.id; items.push({ id: iid, j: who, d: r.d, src: r.src, h: r.h, url: r.url, kind: "Report" }); e.items.push(iid); }
        else e.coverage.push({ d: r.d, src: r.src, h: r.h, url: r.url });
      });
      e.w = words([s.h, s.dek, s.cat, ...(s.r || []).map((id) => (R.get(id) || {}).h)].join(" "));
      return e;
    });
    const more = { id: "more", h: "More on the GNU", dek: "Other reporting, columns and videos on the Government of National Unity.", cat: "GNU", place: "", brief: [], items: [], coverage: [], w: new Set() };
    G.reports.forEach((r) => { if (used.has(r.id)) return; if (r.scope === "International") intl.add(r.src); more.coverage.push({ d: r.d, src: r.src, h: r.h, url: r.url }); });
    (G.voices || []).forEach((v) => {
      const k = "v-" + v.k;
      J[k] = { n: v.n, img: v.img || null, role: v.role, o: v.o, group: "voice" };
      (v.arts || []).forEach((a, n) => {
        const src = a.src === "YouTube" ? (v.o || "YouTube") : a.src;
        if (v.scope === "International") intl.add(src);
        const iid = `${k}-${n}`, w = words(a.h);
        let best = null, score = 0;
        events.forEach((e) => { let s = 0; w.forEach((x) => { if (e.w.has(x)) s++; }); if (s > score) { score = s; best = e; } });
        items.push({ id: iid, j: k, d: a.t.slice(0, 10), src, h: a.h, url: a.url, kind: a.src === "YouTube" ? "Video" : v.beat === "analysis" ? "Column" : "Article" });
        (score >= 2 ? best : more).items.push(iid);
      });
    });
    if (more.items.length || more.coverage.length) events.push(more);
    events.forEach((e) => delete e.w);
    return { events, items, journalists: J, outlets_intl: [...intl], edition: { date: G.updated || "" } };
  }
  let memo = null, at = 0;
  const load = () => { if (!memo || Date.now() - at > 6e4) { at = Date.now(); memo = fetch("data/gnu.json", { cache: "no-cache" }).then((r) => r.json()); memo.catch(() => { memo = null; }); }
    return memo.then((G) => adapt(JSON.parse(JSON.stringify(G)))); };
  window.GNUFeed = { load, adapt };
})();
