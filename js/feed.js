// Loads the Coalitions Tracker data: data/coalition-feed.json (written by hand) joined with
// data/coalition-auto.json (written every hour by tools/auto-update.rb: new pieces, new coverage, new stories).
// The same join as tools/feed.rb, so the live page and the static story pages agree. Anything already in the
// hand-written feed wins: a piece or report whose link is already there is skipped, and an hourly story whose
// id the editor reuses gives way to the editor's version.
// Use: PreambleFeed.load().then((D) => …)   (always fetches fresh copies, so it can be called again to refresh)
(function () {
  "use strict";
  function merge(d, a) {
    if (!a || typeof a !== "object") return d;
    const urls = new Set(), idOfUrl = {}, alias = {};
    d.items.forEach((i) => { urls.add(i.url); idOfUrl[i.url] = i.id; });
    d.events.forEach((e) => (e.coverage || []).forEach((c) => urls.add(c.url)));
    const ids = new Set(d.items.map((i) => i.id));
    (a.items || []).forEach((i) => {
      if (idOfUrl[i.url]) { alias[i.id] = idOfUrl[i.url]; return; }
      if (ids.has(i.id) || !d.journalists[i.j]) return;
      d.items.push(i); ids.add(i.id); urls.add(i.url);
    });
    const real = (id) => alias[id] || id;
    const evs = {}; d.events.forEach((e) => evs[e.id] = e);
    Object.entries(a.attach || {}).forEach(([eid, list]) => {
      const e = evs[eid]; if (!e) return;
      list.map(real).forEach((id) => { if (ids.has(id) && !e.items.includes(id)) e.items.push(id); });
    });
    Object.entries(a.coverage || {}).forEach(([eid, list]) => {
      const e = evs[eid]; if (!e) return;
      e.coverage = e.coverage || [];
      list.forEach((c) => { if (urls.has(c.url)) return; e.coverage.push(c); urls.add(c.url); });
    });
    (a.events || []).forEach((x) => {
      if (evs[x.id]) return;
      const e = Object.assign({ brief: [], sec: [], voices: {} }, x);
      e.items = [...new Set((x.items || []).map(real).filter((id) => ids.has(id)))];
      e.coverage = (x.coverage || []).filter((c) => !urls.has(c.url));
      e.coverage.forEach((c) => urls.add(c.url));
      if (!e.items.length && !e.coverage.length) return;
      d.events.push(e); evs[e.id] = e;
    });
    const ae = a.edition;
    if (ae && ae.date && (ae.date + " " + (ae.time || "")) > (d.edition.date + " " + (d.edition.time || ""))) d.edition = ae;
    return d;
  }
  const get = (f) => fetch(f, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); });
  // data/youtube-tv.json (written hourly by tools/youtube-tv.rb) refreshes the YouTube TV ranking and view counts
  const yt = (d, y) => { if (y && y.order && d.youtube_tv) d.youtube_tv = Object.assign({}, d.youtube_tv, { order: y.order, views7: y.views7, updated: y.updated, checked: y.checked }); return d; };
  // data/coalition-replies.json (written hourly by tools/coalition-replies.rb): key players' latest published responses
  const load = () => Promise.all([get("data/coalition-feed.json"), get("data/coalition-auto.json").catch(() => null), get("data/youtube-tv.json").catch(() => null), get("data/coalition-replies.json").catch(() => null)]).then(([d, a, y, r]) => { const o = yt(merge(d, a), y); o.replies = r || {}; return o; });
  // one download shared by every script on the page (the tracker, Save, the notification and the search box each ask for
  // it); a copy is handed out so no script changes another's data, and after a minute the next ask fetches afresh
  let memo = null, at = 0;
  const shared = () => { if (!memo || Date.now() - at > 6e4) { at = Date.now(); memo = load(); memo.catch(() => { memo = null; }); } return memo.then((d) => (typeof structuredClone === "function" ? structuredClone(d) : JSON.parse(JSON.stringify(d)))); };
  window.PreambleFeed = { load: shared, merge };
})();
