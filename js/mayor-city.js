// City page under the Mayors Tracker: a metro's mayor and mayoral committee, each member a square face with their
// portfolio, and the reports that name them. Data: data/mayco.json (the committee and its reports) and
// data/mayors-tracker.json (the mayor, and reports about the mayor). Headlines are each outlet's own.
(function () {
  "use strict";
  const root = document.querySelector(".pr-root[data-city]"); if (!root) return;
  const K = root.dataset.city;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const longDay = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${LONG[m - 1]} ${y}`; };
  const ago = (d) => { const t = new Date(d + "T12:00:00+02:00"), now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : day(d); };
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const face = (x) => (x.img ? `<img src="${esc(x.img)}" alt="${esc(x.n)}" loading="lazy">` : `<i class="pr-ini" aria-hidden="true">${x.n === "To be named" ? "?" : initials(x.n)}</i>`);
  const logo = (r) => (r.logo ? `<img class="pr-logo" src="assets/logos-sm/${esc(r.logo)}.png" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<b class="pr-src">${esc(r.src)}</b>`);
  const cov = (rs) => `<ul class="pr-cov">${rs.slice().sort((a, b) => (b.t || b.d).localeCompare(a.t || a.d)).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta">${logo(r)}<time>${day(r.d)}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
  // party logos beside each member's party
  const PL = { ANC: "anc", DA: "da", MK: "mk", EFF: "eff", ActionSA: "asa", IFP: "ifp", "VF Plus": "ffp", "FF Plus": "ffp", PA: "pa", ACDP: "acdp", UDM: "udm", SACP: "sacp", ATM: "atm", PAC: "pac", "Al Jama-ah": "aj", RISE: "rise", "Rise Mzansi": "rise", GOOD: "good" };
  const plogo = (p) => (PL[p] ? `<img class="mk-plogo" src="assets/logos-sm/${PL[p]}.png" alt="">` : "");
  // "2 hours ago", "yesterday", "3 days ago" for a timestamp
  const agoT = (iso) => { const h = (Date.now() - Date.parse(iso)) / 36e5; return h < 1 ? "under an hour ago" : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago` : ago(iso.slice(0, 10)); };
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());

  Promise.all([get("data/mayco.json"), get("data/mayors-tracker.json"), get("data/coalition-feed.json").catch(() => null)]).then(([M, D, F]) => {
    const C = (M.cities || {})[K], mayor = (D.mayors || []).find((x) => x.k === K);
    if (!C || !mayor) { root.innerHTML = '<p class="po-note">This city’s page is not ready yet.</p>'; return; }

    // the strip under the menu, as on the Mayors Tracker: this city's mayor is marked
    const rail = document.querySelector(".my-rail");
    if (rail) rail.innerHTML = D.mayors.map((x) => `<a href="${x.page ? esc(x.page) : "mayors-tracker.html"}"${x.k === K ? ' aria-current="page"' : ""} title="${esc(x.role)}${x.party ? ` · ${esc(x.party)}` : ""}">${face(x)}<b>${esc(x.n)}</b></a>`).join("");

    const reps = C.reports || [];
    const member = (m) => {
      const mine = reps.filter((r) => (r.who || []).includes(m.k)), last = mine.map((r) => r.d).sort().pop();
      const card = `${face(m)}<span><b>${esc(m.n)}</b><span class="mk-port">${esc(m.port)}</span><span class="mk-party">${plogo(m.party)}${m.role ? `${esc(m.role)} · ` : ""}${esc(m.party)}</span>${last ? `<i class="pl-vlast pr-last">Latest ${ago(last)}</i>` : ""}</span><em class="pr-cnt" title="Reports that name them">${mine.length}</em>`;
      return mine.length ? `<details class="pr-pdet"><summary class="pr-pres">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(mine)}</details>` : `<div class="pr-pres">${card}</div>`;
    };
    const vacant = (v) => `<div class="pr-pres mk-vac">${face(v)}<span><b>${esc(v.n)}</b>${v.port ? `<span class="mk-port">${esc(v.port)}</span>` : ""}<span class="mk-party">${plogo(v.party)}${esc(v.party)} seat, not yet filled</span></span></div>`;
    const about = D.reports.filter((r) => (r.who || []).includes(K));
    // the mayor leads the cards: opens into the reports about them
    const lastM = about.map((r) => r.d).sort().pop();
    const mcard = `${face(mayor)}<span><b>${esc(mayor.n)}</b><span class="mk-port">Mayor</span><span class="mk-party">${plogo(mayor.party)}${esc(mayor.party)}</span>${lastM ? `<i class="pl-vlast pr-last">Latest ${ago(lastM)}</i>` : ""}</span><em class="pr-cnt" title="Reports about the mayor">${about.length}</em>`;
    const lead = about.length ? `<details class="pr-pdet mk-lead"><summary class="pr-pres">${mcard}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(about)}</details>` : `<div class="pr-pres mk-lead">${mcard}</div>`;
    // Voices, as on the Mayors Tracker: journalists whose own articles name this mayor or city in the headline
    const NM = (C.names || []).map((w) => w.toLowerCase());
    const vcard = (v) => {
      const arts = v.mine.map((x) => ({ ...x, d: x.t.slice(0, 10) })), last = arts.map((x) => x.t).sort().pop(), top = arts.slice().sort((a, b) => b.t.localeCompare(a.t))[0];
      const card = `${face(v)}<span><b class="pr-vnm">${esc(v.n)}${v.flag ? `<img class="pr-vflag" src="assets/flags/${v.flag[0]}.png" alt="${esc(v.flag[1])}" title="${esc(v.o)} · ${esc(v.flag[1])}">` : ""}${v.logo ? `<img class="pr-vlogo" src="assets/logos-sm/${esc(v.logo)}.png" alt="${esc(v.o)}" title="${esc(v.o)}">` : ""}</b><span>${esc(v.o || v.role)}</span><i class="pl-vlast pr-last">Latest ${agoT(last)}</i><span class="pr-vh">${esc(top.h)}</span></span><em class="pr-cnt" title="Their articles naming the mayor or the city">${arts.length}</em>`;
      return `<details class="pr-vdet"><summary class="pr-voice">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(arts)}</details>`;
    };
    const V = NM.length ? (D.voices || []).map((v) => ({ ...v, mine: (v.arts || []).filter((x) => NM.some((w) => x.h.toLowerCase().includes(w))) })).filter((v) => v.mine.length)
      .sort((a, b) => b.mine.length - a.mine.length || b.mine.map((x) => x.t).sort().pop().localeCompare(a.mine.map((x) => x.t).sort().pop())) : [];
    // tabs as on the Coalitions Tracker, under a South Africa | International switch
    const JJ = (F && F.journalists) || {}, YT = new Set(((F && F.youtube_tv) || {}).order || []);
    const beat = (v) => { const j = JJ[v.k] || {}; return j.pb ? "pb" : YT.has(v.k) ? "yt" : j.beat === "analysis" ? "analysis" : "reporting"; };
    const sa = V.filter((v) => v.scope !== "International"), intl = V.filter((v) => v.scope === "International");
    const T = [["analysis", "Analysis &amp; commentary"], ["reporting", "Reporting"], ["pb", "Public Broadcaster"], ["yt", "YouTube TV"]]
      .map(([k, l]) => [k, l, sa.filter((v) => beat(v) === k)]).filter((t) => t[2].length);
    const none = (w) => `<p class="mk-vnone">No ${w} articles about the city from the voices we follow this week.</p>`;
    const voices = V.length ? `<section class="pl-sec pr-voices mk-voices"><h3 class="pl-sh">Voices</h3>
      <div class="mk-sc" role="tablist" aria-label="Voices"><button type="button" role="tab" data-sc="sa" aria-selected="true">South Africa</button><button type="button" role="tab" data-sc="intl" aria-selected="false">International</button></div>
      <div class="mk-scp" data-sc="sa"><p class="pl-gsub">Journalists and commentators · most articles about the city first</p>
        ${T.length ? `<div class="pl-vtabs" role="tablist">${T.map(([k, l, vs], i) => `<button type="button" role="tab" data-beat="${k}" aria-selected="${i === 0}">${l} <i>${vs.length}</i></button>`).join("")}</div>
        ${T.map(([k, , vs], i) => `<div class="pl-beat mk-beat" data-beat="${k}"${i ? " hidden" : ""}><div class="pr-vgrid">${vs.map(vcard).join("")}</div></div>`).join("")}` : none("South African")}</div>
      <div class="mk-scp" data-sc="intl" hidden><p class="pl-gsub">Foreign correspondents and international outlets · most articles about the city first</p>
        ${intl.length ? `<div class="pr-vgrid">${intl.map(vcard).join("")}</div>` : none("international")}</div></section>` : "";
    // the Mayors Tracker's story on this mayor, under their name
    const story = (D.stories || []).find((x) => x.id === K);
    const storyD = story ? (story.r || []).map((id) => (D.reports.find((r) => r.id === id) || {}).d).filter(Boolean).sort().pop() || D.updated : "";
    const named = C.members.length, upd = [M.updated, D.updated].sort().pop();
    root.innerHTML = `
      <header class="pl-ed pr-ed">
        <p class="mk-back"><a href="mayors-tracker.html">‹ Mayors Tracker</a></p>
        <div class="mk-mayor">${face(mayor)}<span><h1 class="pl-date">${esc(mayor.n)}</h1><span>${esc(mayor.role)} · ${esc(mayor.party)}</span></span></div>
        <p class="pl-asof">Updated ${longDay(upd)} · ${named} of ${C.seats} committee members named</p>
      </header>
      ${story ? `<article class="pr-lead mk-story">
        <p class="pl-cat">${esc(story.cat)} <span>updated ${day(storyD)}</span></p>
        <h2>${esc(story.h)}</h2>
        <p class="pl-dek">${esc(story.dek)}</p>
        <section class="pl-brief"><h2>In brief</h2><ul class="pr-brief">${story.brief.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></section>
      </article>` : ""}
      <section class="pl-sec">
        <h3 class="pl-sh">Mayoral committee <span class="pl-covn">${named} of ${C.seats}</span></h3>
        ${C.note ? `<p class="mk-note">${esc(C.note)}</p>` : ""}
        <div class="pr-people mk-people">${lead}${C.members.map(member).join("")}${(C.vacant || []).map(vacant).join("")}</div>
      </section>
      ${voices}
      ${reps.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the committee <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps)}</section>` : ""}
      ${about.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the mayor <span class="pl-covn">${about.length}, newest first</span></h3>${cov(about)}</section>` : ""}`;
    // South Africa | International, then the tabs
    root.addEventListener("click", (e) => {
      const sc = e.target.closest(".mk-sc button"), tb = e.target.closest(".mk-voices .pl-vtabs button");
      if (sc) { const sec = sc.closest(".mk-voices"); sec.querySelectorAll(".mk-sc button").forEach((x) => x.setAttribute("aria-selected", String(x === sc))); sec.querySelectorAll(".mk-scp").forEach((x) => { x.hidden = x.dataset.sc !== sc.dataset.sc; }); }
      if (tb) { const sec = tb.closest(".mk-scp"); sec.querySelectorAll(".pl-vtabs button").forEach((x) => x.setAttribute("aria-selected", String(x === tb))); sec.querySelectorAll(".mk-beat").forEach((x) => { x.hidden = x.dataset.beat !== tb.dataset.beat; }); }
    });
  }).catch(() => { root.innerHTML = '<p class="po-note">The page could not load. Please refresh.</p>'; });
})();
