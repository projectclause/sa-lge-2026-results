// Home page samples: one loader for all four designs. It reads the trackers' own data files and returns
// { stories, reports, trackers, people, mayors, dates, results, today }. Nothing here is written by hand except the
// dates list, and each date carries the source the tracker already cites for it.
(function () {
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
  const TRACKERS = [
    { k: "presidency", name: "Presidency", url: "presidency.html", src: "data/presidency.json" },
    { k: "gnu", name: "Government of National Unity", short: "GNU", url: "gnu.html", src: "data/gnu.json" },
    { k: "concourt-consent", name: "ConCourt consent ruling", short: "Consent ruling", url: "concourt-consent.html", src: "data/issues/concourt-consent.json", top: 2 },
    { k: "us-sa", name: "US–SA Relations", url: "us-sa-relations.html", src: "data/issues/us-sa.json", top: 1 },
    { k: "mayors", name: "Mayors Tracker", short: "Mayors", url: "mayors-tracker.html", src: "data/mayors-tracker.json" },
    { k: "coalitions", name: "Coalitions Tracker", short: "Coalitions", url: "coalitions.html", src: "data/coalition-auto.json" },
    { k: "wef", name: "SA at WEF", url: "sa-wef.html", src: "data/sa-wef.json" },
    { k: "cpt", name: "Cape Town", url: "mayors-cape-town.html", city: true },
    { k: "mbalula-ndz", name: "Mbalula v Dlamini-Zuma", short: "Mbalula v NDZ", url: "mbalula-v-dlamini-zuma.html", src: "data/issues/mbalula-ndz.json" },
    { k: "judge-motha", name: "Judge Motha", url: "judge-motha.html", src: "data/issues/judge-motha.json" },
    { k: "concourt-asylum", name: "ConCourt asylum costs", url: "concourt-asylum.html", src: "data/issues/concourt-asylum.json" },
    { k: "anti-illegal-immigration", name: "Anti-illegal immigration", url: "anti-illegal-immigration.html", src: "data/issues/anti-illegal-immigration.json" },
    { k: "uct-gaza", name: "UCT Gaza ruling", url: "uct-gaza.html", src: "data/issues/uct-gaza.json" },
    { k: "tsh", name: "Tshwane", url: "mayors-tshwane.html", city: true, end: true },
  ];
  // Upcoming dates, each as the tracker reports it (page + outlet)
  const DATES = [
    { d: "2026-12-10", h: "Israel’s new government faces a Knesset confidence vote", note: "Gadi Eisenkot’s coalition, The Times of Israel reports", src: "The Times of Israel", page: "us-sa-relations.html", t: "US–SA Relations" },
    { d: "2026-12-11", h: "Dlamini-Zuma’s papers due in Mbalula’s defamation case", note: "To admit her slain witness’s affidavits, EWN reports", src: "EWN", page: "mbalula-v-dlamini-zuma.html", t: "Mbalula v Dlamini-Zuma" },
    { d: "2026-12-14", end: "2026-12-15", h: "G20 leaders’ summit in Florida, without South Africa", note: "The US has barred Ramaphosa and SA officials, AP reports", src: "AP", page: "us-sa-relations.html", t: "US–SA Relations" },
    { d: "2027-01-01", h: "South Africa’s AGOA duty-free access ends", note: "Pretoria is reviewing a US letter of demands, News24 reports", src: "News24", page: "us-sa-relations.html", t: "US–SA Relations" },
    { d: "2027-12-01", month: true, h: "ANC 56th National Conference", note: "Scheduled for December 2027; some leaders want it moved to April, the Sunday Times reports", src: "The Citizen", page: "party-intelligence.html", t: "Party Intelligence" },
    { d: "2027-11-22", h: "South Africa’s reply due in its ICJ case against Israel", note: "Middle East Eye reports", src: "Middle East Eye", page: "us-sa-relations.html", t: "US–SA Relations" },
    { d: "2029-05-22", h: "Israel’s reply due at the ICJ", note: "Middle East Eye reports", src: "Middle East Eye", page: "us-sa-relations.html", t: "US–SA Relations" },
  ].sort((a, b) => a.d.localeCompare(b.d));
  // 2026 local elections, settled (IEC final, as on the results page)
  const RESULTS = {
    turnout: 52.25, registered: 29224650, voted: 15283966,
    parties: [["ANC", 30.75, "#00843d"], ["DA", 24.65, "#005ba6"], ["MK", 9.77, "#2b2b2b"], ["EFF", 6.22, "#c8102e"], ["ActionSA", 5.67, "#1b8a3d"], ["IFP", 4.69, "#e5a50a"]],
  };

  // start every download as soon as this file runs, before the page's other scripts have loaded; js/speed.js hands
  // the same download to HomeData() when it asks a moment later
  // pages that only need this for search (data-lazy on the script tag, e.g. Business Science) skip the head start
  const LAZY = document.currentScript && document.currentScript.hasAttribute("data-lazy");
  if (!LAZY) [...TRACKERS.filter((t) => t.src && t.k !== "coalitions").map((t) => t.src), "data/coalition-home.json", "data/mayco.json", "data/calendar.json"]
    .forEach((u) => { try { fetch(u, { cache: "no-cache" }).catch(() => {}); } catch (e) {} });
  window.HomeData = async function () {
    const [ds, ca, mc] = await Promise.all([Promise.all(TRACKERS.filter((t) => t.k !== "coalitions" && !t.city).map((t) => get(t.src))), get("data/coalition-home.json").catch(() => get("data/coalition-auto.json")), get("data/mayco.json").catch(() => null)]);
    const stories = [], reports = [], people = {}, trackers = [];
    let di = 0;
    for (const t of TRACKERS) {
      if (t.city) continue; // built below from the Mayors Tracker and the mayoral committee
      if (t.k === "coalitions") {
        const items = Object.fromEntries((ca.items || []).map((x) => [x.id, x]));
        const ss = (ca.events || []).map((e) => {
          const rs = (e.items || []).map((id) => items[id]).filter(Boolean);
          rs.forEach((r) => reports.push({ ...r, tracker: t, story: e.id }));
          const last = rs.map((r) => r.d).sort().pop() || e.first || "";
          return { id: e.id, cat: e.cat, h: e.h, dek: e.dek, n: rs.length, last, url: `coalitions/${e.id}.html`, tracker: t };
        });
        stories.push(...ss); trackers.push({ ...t, stories: ss, reports: reports.filter((r) => r.tracker === t) });
        continue;
      }
      const d = ds[di++];
      const byId = Object.fromEntries((d.reports || []).map((r) => [r.id, r]));
      const ppl = [d.president, d.deputy, d.minister, ...(d.team && Array.isArray(d.team) ? d.team : []), ...(d.people || []), ...(d.mayors || [])].filter(Boolean);
      ppl.forEach((p) => { if (!people[p.n]) people[p.n] = { ...p, rs: [], trackers: new Set() }; people[p.n]._keys = (people[p.n]._keys || {}); people[p.n]._keys[t.k] = p.k; if (!people[p.n].img && p.img) people[p.n].img = p.img; });
      const keyToName = Object.fromEntries(ppl.map((p) => [p.k, p.n]));
      (d.reports || []).forEach((r) => {
        const rr = { ...r, tracker: t };
        reports.push(rr);
        (r.who || []).forEach((k) => { const n = keyToName[k]; if (n) { people[n].rs.push(rr); people[n].trackers.add(t.name); } });
      });
      const ss = (d.stories || []).map((s) => {
        const rs = (s.r || []).map((id) => byId[id]).filter(Boolean);
        const last = rs.map((r) => r.d).sort().pop() || "";
        return { id: s.id, cat: s.cat, h: s.h, dek: s.dek, brief: s.brief, top: s.top, n: rs.length, last, url: t.url, tracker: t, rs };
      });
      stories.push(...ss);
      trackers.push({ ...t, updated: d.updated, voices: d.voices || [], people: ppl, stories: ss, reports: (d.reports || []).map((r) => ({ ...r, tracker: t })) });
    }
    // A city card (Cape Town): the mayor's story, reports and voices from the Mayors Tracker, plus the mayoral committee
    // and its reports from the committee page. Kept out of the shared feed so nothing is counted twice.
    for (const t of TRACKERS.filter((x) => x.city)) {
      const md = ds[TRACKERS.filter((x) => x.k !== "coalitions" && !x.city).findIndex((x) => x.k === "mayors")] || {};
      const mayor = (md.mayors || []).find((m) => m.k === t.k); if (!mayor) continue;
      const C = ((mc || {}).cities || {})[t.k] || { members: [], reports: [], names: [] };
      const ppl = [{ ...mayor }, ...(C.members || []).map((m) => ({ ...m, role: [m.role, m.port].filter(Boolean).join(" · ") || "Mayoral committee" }))];
      ppl.forEach((p) => { if (!people[p.n]) people[p.n] = { ...p, rs: [], trackers: new Set() }; people[p.n].trackers.add(t.name); if (!people[p.n].img && p.img) people[p.n].img = p.img; });
      const mine = (md.reports || []).filter((r) => (r.who || []).includes(t.k)).map((r) => ({ ...r, tracker: t }));
      const com = (C.reports || []).map((r, i) => ({ ...r, id: "mc-" + t.k + "-" + i, scope: r.scope || "South Africa", tracker: t }));
      com.forEach((r) => (r.who || []).forEach((k) => { const p = ppl.find((x) => x.k === k); if (p && people[p.n]) people[p.n].rs.push(r); }));
      const all = [...mine, ...com].sort((a, b) => String(b.t || b.d).localeCompare(String(a.t || a.d)));
      const byId = Object.fromEntries(all.map((r) => [r.id, r]));
      const ss = (md.stories || []).filter((x) => x.id === t.k).map((x) => {
        const rs = (x.r || []).map((id) => byId[id]).filter(Boolean);
        return { id: x.id, cat: x.cat, h: x.h, dek: x.dek, brief: x.brief, n: rs.length, last: rs.map((r) => r.d).sort().pop() || "", url: t.url, tracker: t, rs };
      });
      if (com.length && C.note) {
        const rs = com.filter((r) => (r.who || []).length > 1);
        ss.push({ id: t.k + "-mayco", cat: t.name, h: C.headline || (() => { const n = C.seats || C.members.length; return `${mayor.n.split(" ").slice(-1)[0]} names ${/^(8|11|18)$/.test(String(n)) ? "an" : "a"} ${n}-member mayoral committee`; })(), dek: C.note, n: rs.length, last: rs.map((r) => r.d).sort().pop() || "", url: t.url, tracker: t, rs });
      }
      // voices: journalists whose own headlines name the mayor or the city (as on the city page), latest such piece first
      const NM = (C.names && C.names.length ? C.names : [mayor.n.split(" ").slice(-1)[0], t.name]).map((w) => w.toLowerCase());
      const voices = (md.voices || []).map((v) => { const arts = (v.arts || []).filter((x) => NM.some((w) => String(x.h).toLowerCase().includes(w))).sort((a, b) => String(b.t).localeCompare(String(a.t))); return arts.length ? { ...v, arts, latest: arts[0], last: arts[0].t } : null; }).filter(Boolean);
      trackers.push({ ...t, updated: md.updated, voices, people: ppl, stories: ss, reports: all });
    }
    stories.sort((a, b) => b.last.localeCompare(a.last) || b.n - a.n);
    // the same event covered by two trackers (e.g. Mashaba's 100-day plan on Mayors and Coalitions): keep the better-sourced one in the shared feed
    const key = (h) => h.toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter((w) => w.length > 3).slice(0, 2).join(" ");
    const seen = new Map();
    stories.slice().sort((a, b) => b.n - a.n).forEach((s) => { const k = key(s.h); if (!seen.has(k)) seen.set(k, s); else s.dup = true; });
    const feed = stories.filter((s) => !s.dup);
    reports.sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const today = reports[0] ? reports[0].d : new Date().toISOString().slice(0, 10);
    const mayors = (ds[TRACKERS.findIndex((t) => t.k === "mayors")] || {}).mayors || [];
    const mt = trackers.find((t) => t.k === "mayors");
    mayors.forEach((m) => { m.story = mt.stories.find((s) => s.id === m.k); });
    return { stories: feed, all: stories, reports, trackers, people: Object.values(people), mayors, dates: DATES, results: RESULTS, today };
  };

  // small shared helpers
  window.HD = {
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    day: (d, o) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return x.toLocaleDateString("en-GB", o || { day: "numeric", month: "short" }); },
    ago: (d, today) => { const n = Math.round((new Date(today + "T12:00:00") - new Date(d + "T12:00:00")) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : HD.day(d); },
    days: (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5),
    // per-day counts for the last n days, oldest first
    spark: (rs, today, n = 14) => { const c = Array(n).fill(0); rs.forEach((r) => { const k = HD.days(r.d, today); if (k >= 0 && k < n) c[n - 1 - k]++; }); return c; },
    sparkSvg: (c, w = 120, h = 28) => { const m = Math.max(1, ...c), bw = w / c.length; return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${c.map((v, i) => `<rect x="${i * bw + 1}" y="${h - Math.max(2, (v / m) * h)}" width="${bw - 2}" height="${Math.max(2, (v / m) * h)}" rx="1.5" fill="${i === c.length - 1 ? "#c8102e" : "#1f1f1f"}" opacity="${i === c.length - 1 ? 1 : 0.75}"/>`).join("")}</svg>`; },
    // "since your last visit": the previous visit's date, stored per browser
    lastVisit: (key) => { let prev = null; try { prev = localStorage.getItem(key); localStorage.setItem(key, new Date().toISOString().slice(0, 10)); } catch (e) {} return prev; },
    ics: (ev) => {
      const d = ev.d.replace(/-/g, ""), e = (ev.end || ev.d).replace(/-/g, "");
      const end = new Date((ev.end || ev.d) + "T12:00:00"); end.setDate(end.getDate() + 1);
      const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Preamble//EN", "BEGIN:VEVENT", `UID:${d}-${ev.h.length}@preamble.co.za`, `DTSTAMP:${d}T000000Z`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replace(/-/g, "")}`, `SUMMARY:${ev.h}`, `DESCRIPTION:${ev.note} — https://preamble.co.za/${ev.page}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
    },
  };
})();
