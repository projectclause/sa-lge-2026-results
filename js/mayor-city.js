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

  Promise.all([get("data/mayco.json"), get("data/mayors-tracker.json")]).then(([M, D]) => {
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
      ${reps.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the committee <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps)}</section>` : ""}
      ${about.length ? `<section class="pl-sec"><h3 class="pl-sh">Reports on the mayor <span class="pl-covn">${about.length}, newest first</span></h3>${cov(about)}</section>` : ""}`;
  }).catch(() => { root.innerHTML = '<p class="po-note">The page could not load. Please refresh.</p>'; });
})();
