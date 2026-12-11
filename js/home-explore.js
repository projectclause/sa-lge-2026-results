// Shared data for the desktop home-page explorations (home-a.html … home-e.html).
// Everything comes from the Beta page's loader (js/beta-data.js → HomeData()), so the explorations show the same live
// stories, reports and people as Beta, newest first. Nothing here is written by hand.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // a report's time, or midday (SAST) on its date when it has no time: the same clock as Beta's cards
  const WHEN = (v) => { v = String(v || ""); return v.length > 10 ? Date.parse(v) || 0 : v ? Date.parse(v + "T12:00:00+02:00") || 0 : 0; };
  const sastDay = (ms) => new Date(ms + 2 * 3600e3).toISOString().slice(0, 10);
  const ago = (v) => {
    v = String(v || "");
    if (v.length > 10) {
      const m = Math.max(0, Math.round((Date.now() - Date.parse(v)) / 6e4));
      if (m < 60) return { txt: `${Math.max(1, m)} min ago`, short: `${Math.max(1, m)} min`, fresh: true };
      if (m < 1440) return { txt: `${Math.round(m / 60)}h ago`, short: `${Math.round(m / 60)}h`, fresh: true };
    }
    const d = v.length > 10 ? sastDay(Date.parse(v)) : v.slice(0, 10);
    const n = Math.round((Date.parse(sastDay(Date.now())) - Date.parse(d)) / 864e5);
    if (n <= 0) return { txt: "Today", short: "Today", fresh: true };
    return { txt: n === 1 ? "Yesterday" : `${n} days ago`, short: n === 1 ? "1 day" : `${n} days`, fresh: false };
  };
  const newestR = (rs) => (rs || []).filter((r) => r.t || r.d).reduce((x, r) => (!x || WHEN(r.t || r.d) > WHEN(x.t || x.d) ? r : x), null);
  const words = (h) => new Set(String(h).toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 3));
  const same = (a, b) => { const A = words(a), B = words(b); let n = 0; A.forEach((w) => B.has(w) && n++); return n / Math.max(1, Math.min(A.size, B.size)) >= 0.5; };
  const LONG = { wef: "South Africa at the WEF", "us-sa": "US–SA Relations", gnu: "Government of National Unity" };

  async function load() {
    const D = await window.HomeData();
    const LOGOS = window.PRAIL_LOGOS || {};
    const logo = (src, l) => { const f = l || LOGOS[src]; return f ? `assets/logos-sm/${f}.png` : null; };
    // one lead story per tracker: its newest story, unless another tracker already leads with the same story
    const cands = D.trackers.map((t) => {
      const ss = (t.stories || []).map((s) => { const r = newestR(s.rs); return { s, time: r ? WHEN(r.t || r.d) : WHEN(s.last), at: r ? r.t || r.d : s.last }; })
        .sort((a, b) => b.time - a.time);
      return { t, ss };
    });
    const leads = [], shown = [];
    cands.map((c) => ({ ...c, top: c.ss[0] ? c.ss[0].time : 0 })).sort((a, b) => b.top - a.top).forEach((c) => {
      const pick = c.ss.find((x) => !shown.some((h) => same(h, x.s.h)));
      if (!pick) return;
      shown.push(pick.s.h);
      const byK = Object.fromEntries((c.t.people || []).map((p) => [p.k, p]));
      const count = {};
      (pick.s.rs || []).forEach((r) => (r.who || []).forEach((k) => (count[k] = (count[k] || 0) + 1)));
      const people = Object.keys(count).sort((a, b) => count[b] - count[a]).map((k) => byK[k]).filter((p) => p && p.img);
      const fallback = (c.t.people || []).filter((p) => p.img);
      // stories the hourly job opened but no editor has written up: show the outlets, not the "not yet summarised" note,
      // and the newest headlines instead of "Outlet: headline" bullets
      let s = pick.s;
      if (/not yet summarised/.test(s.dek || "")) {
        const srcs = [...new Set((s.rs || []).map((r) => r.src))].slice(0, 3);
        s = { ...s, dek: `Reported by ${srcs.length > 1 ? srcs.slice(0, -1).join(", ") + " and " + srcs.slice(-1) : srcs[0] || "several outlets"}.`, brief: [], auto: true };
      }
      leads.push({ t: c.t, name: LONG[c.t.k] || c.t.name, s, time: pick.time, at: pick.at, ago: ago(pick.at), url: pick.s.url || c.t.url,
        people: people.length ? people : fallback.slice(0, 1), rs: (pick.s.rs || []).slice().sort((a, b) => WHEN(b.t || b.d) - WHEN(a.t || a.d)) });
    });
    leads.sort((a, b) => b.time - a.time);
    // every report, newest first, one per headline
    const seen = new Set();
    const feed = D.reports.filter((r) => r.h && r.url).sort((a, b) => WHEN(b.t || b.d) - WHEN(a.t || a.d))
      .filter((r) => { const k = String(r.h).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; })
      .map((r) => ({ ...r, ago: ago(r.t || r.d), logoSrc: logo(r.src, r.logo), trackerName: r.tracker ? LONG[r.tracker.k] || r.tracker.name : "" }));
    // journalists and commentators with a photo, newest piece first
    const vseen = new Set();
    const voices = D.trackers.flatMap((t) => (t.voices || []).map((v) => ({ ...v, tracker: t })))
      .filter((v) => v.img && v.latest && v.latest.h && !vseen.has(v.n) && vseen.add(v.n))
      .sort((a, b) => WHEN(b.latest.t || b.latest.d) - WHEN(a.latest.t || a.latest.d))
      .map((v) => ({ ...v, ago: ago(v.latest.t || v.latest.d), logoSrc: logo(v.o, v.logo) }));
    // the people most in the news this week, with a photo
    const weekAgo = Date.now() - 7 * 864e5;
    const people = Object.values(D.people).filter((p) => p.img && p.rs && p.rs.length)
      .map((p) => ({ ...p, week: p.rs.filter((r) => WHEN(r.t || r.d) > weekAgo).length, last: newestR(p.rs) }))
      .filter((p) => p.week).sort((a, b) => b.week - a.week);
    const today = sastDay(Date.now());
    const dates = (D.dates || []).filter((x) => (x.end || x.d) >= today);
    return { D, leads, feed, voices, people, dates, results: D.results, mayors: D.mayors || [], logo, today };
  }

  const longDate = () => new Date().toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" });
  const clock = () => new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" });
  // a person's photo, or their initials on a grey disc
  const face = (p, cls = "") => p && p.img ? `<img class="${cls}" src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy">`
    : `<span class="${cls} ini">${esc(String((p && p.n) || "").split(/\s+/).map((w) => w[0]).slice(0, 2).join(""))}</span>`;
  const outlet = (r) => r.logoSrc ? `<img class="olg" src="${esc(r.logoSrc)}" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<span class="osrc">${esc(r.src)}</span>`;
  window.HX = { load, esc, ago, WHEN, longDate, clock, face, outlet };
})();
