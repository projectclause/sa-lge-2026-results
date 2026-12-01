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
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());

  const agoT = (iso) => { const h = (Date.now() - Date.parse(iso)) / 36e5; return h < 1 ? "under an hour ago" : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago` : ago(iso.slice(0, 10)); };
  // the headline must be about this city's mayor or council
  const CITY = { jhb: /Mashaba|Joburg|Johannesburg/i, cpt: /Hill-Lewis|Cape Town/i, tsh: /Moya|Tshwane/i, eku: /Mketsu|Ekurhuleni/i, eth: /Phakathi|eThekwini|Durban/i, nma: /Odendaal|Nelson Mandela Bay/i, buf: /Faku|Buffalo City/i, man: /Nikelo|Mangaung/i };
  // Voices: the Mayors Tracker voices with articles about this city, in the Coalitions Tracker's tabs
  function voices(D, F, K) {
    const re = CITY[K]; if (!re) return "";
    const J = (F && F.journalists) || {}, yt = new Set(((F && F.youtube_tv) || {}).order || []);
    const list = (D.voices || []).map((v) => ({ ...v, arts: (v.arts || []).filter((a) => re.test(a.h)) })).filter((v) => v.arts.length)
      .map((v) => ({ ...v, last: v.arts.map((a) => a.t).sort().pop(), latest: v.arts.slice().sort((a, b) => b.t.localeCompare(a.t))[0] }))
      .sort((a, b) => b.arts.length - a.arts.length || b.last.localeCompare(a.last));
    const beat = (v) => { const j = J[v.k] || {}; return v.scope === "International" ? "intl" : j.pb ? "pb" : yt.has(v.k) ? "yt" : j.beat === "analysis" ? "analysis" : "reporting"; };
    const T = [["analysis", "Analysis &amp; commentary"], ["reporting", "Reporting"], ["pb", "Public Broadcaster"], ["yt", "YouTube TV"]]
      .map(([b, l]) => [b, l, list.filter((v) => beat(v) === b)]).filter((t) => t[2].length);
    const intl = list.filter((v) => beat(v) === "intl");
    if (!T.length && !intl.length) return "";
    const cov = (rs) => `<ul class="pr-cov">${rs.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta"><b class="pr-src">${esc(r.src)}</b><time>${day(r.t.slice(0, 10))}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
    const vcard = (v) => {
      const card = `${face(v)}<span><b class="pr-vnm">${esc(v.n)}${v.logo ? `<img class="pr-vlogo" src="assets/logos-sm/${esc(v.logo)}.png" alt="${esc(v.o)}" title="${esc(v.o)}">` : ""}</b><span>${esc(v.o || v.role)}</span><i class="pl-vlast pr-last">Latest ${agoT(v.last)}</i><span class="pr-vh">${esc(v.latest.h)}</span></span><em class="pr-cnt" title="Articles about the city">${v.arts.length}</em>`;
      return `<details class="pr-vdet"><summary class="pr-voice">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(v.arts.slice().sort((a, b) => b.t.localeCompare(a.t)))}</details>`;
    };
    const none = (w) => `<p class="mk-vnone">No ${w} articles about the city from the voices we follow this week.</p>`;
    return `<section class="pl-sec pr-voices mk-voices"><h3 class="pl-sh">Voices</h3>
      <div class="mk-sc" role="tablist" aria-label="Voices"><button type="button" role="tab" data-sc="sa" aria-selected="true">South Africa</button><button type="button" role="tab" data-sc="intl" aria-selected="false">International</button></div>
      <div class="mk-scp" data-sc="sa">
        <p class="pl-gsub">Journalists and commentators · most articles about the city first</p>
        ${T.length ? `<div class="pl-vtabs" role="tablist">${T.map(([b, l, vs], i) => `<button type="button" role="tab" data-beat="${b}" aria-selected="${i === 0}">${l} <i>${vs.length}</i></button>`).join("")}</div>
        ${T.map(([b, , vs], i) => `<div class="pl-beat mk-beat" data-beat="${b}"${i ? " hidden" : ""}><div class="pr-vgrid">${vs.map(vcard).join("")}</div></div>`).join("")}` : none("South African")}
      </div>
      <div class="mk-scp" data-sc="intl" hidden>
        <p class="pl-gsub">Foreign correspondents and international outlets · most articles about the city first</p>
        ${intl.length ? `<div class="pr-vgrid">${intl.map(vcard).join("")}</div>` : none("international")}
      </div></section>`;
  }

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
    const named = C.members.length, upd = [M.updated, D.updated].sort().pop();
    root.innerHTML = `
      <header class="pl-ed pr-ed">
        <p class="mk-back"><a href="mayors-tracker.html">‹ Mayors Tracker</a></p>
        <div class="mk-mayor">${face(mayor)}<span><h1 class="pl-date">${esc(mayor.n)}</h1><span>${esc(mayor.role)} · ${esc(mayor.party)}</span></span></div>
        <p class="pl-asof">Updated ${longDay(upd)} · ${named} of ${C.seats} committee members named</p>
      </header>
      <section class="pl-sec">
        <h3 class="pl-sh">Mayoral committee <span class="pl-covn">${named} of ${C.seats}</span></h3>
        ${C.note ? `<p class="mk-note">${esc(C.note)}</p>` : ""}
        <div class="pr-people mk-people">${C.members.map(member).join("")}${(C.vacant || []).map(vacant).join("")}</div>
      </section>
      ${voices(D, F, K)}
      ${reps.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the committee <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps)}</section>` : ""}
      ${about.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the mayor <span class="pl-covn">${about.length}, newest first</span></h3>${cov(about)}</section>` : ""}`;
    root.querySelectorAll(".mk-sc button").forEach((b) => b.addEventListener("click", () => {
      const sec = b.closest(".mk-voices");
      sec.querySelectorAll(".mk-sc button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      sec.querySelectorAll(".mk-scp").forEach((x) => { x.hidden = x.dataset.sc !== b.dataset.sc; });
    }));
    root.querySelectorAll(".mk-voices .pl-vtabs button").forEach((b) => b.addEventListener("click", () => {
      const sec = b.closest(".mk-voices");
      sec.querySelectorAll(".pl-vtabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      sec.querySelectorAll(".mk-beat").forEach((x) => { x.hidden = x.dataset.beat !== b.dataset.beat; });
    }));
  }).catch(() => { root.innerHTML = '<p class="po-note">The page could not load. Please refresh.</p>'; });
})();
