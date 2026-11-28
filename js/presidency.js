// Presidency Tracker (preview): what South African and international outlets report about the President, grouped into
// stories like the Coalitions Tracker. Data: data/presidency.json (headlines are each outlet's own; summaries Preamble's).
// The bar under the menu filters by All / South Africa / International.
(function () {
  "use strict";
  const root = document.querySelector(".pr-root"); if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const longDay = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${LONG[m - 1]} ${y}`; };
  const logo = (r) => (r.logo ? `<img class="pr-logo" src="assets/logos-sm/${esc(r.logo)}.png" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<b class="pr-src">${esc(r.src)}</b>`);
  const scopeOf = () => (location.hash === "#international" ? "intl" : location.hash === "#sa" ? "sa" : "all");
  const keep = (r, s) => s === "all" || (s === "intl") === (r.scope === "International");

  fetch("data/presidency.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const R = new Map(D.reports.map((r) => [r.id, r]));
    const updated = (st) => st.r.map((id) => R.get(id).d).sort().pop();

    function render() {
      const s = scopeOf();
      document.querySelectorAll(".pr-scope a").forEach((a) => (a.dataset.s === s ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      const reps = D.reports.filter((r) => keep(r, s)).sort((a, b) => b.d.localeCompare(a.d));
      const outlets = [...new Set(reps.map((r) => r.src))];
      const stories = D.stories.map((st) => ({ ...st, rs: st.r.map((id) => R.get(id)).filter((r) => keep(r, s)) })).filter((st) => st.rs.length)
        .sort((a, b) => b.rs.length - a.rs.length || updated(b).localeCompare(updated(a))); // the most-reported story leads, then the newest
      const P = D.president;
      const cov = (rs) => `<ul class="pr-cov">${rs.slice().sort((a, b) => b.d.localeCompare(a.d)).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta">${logo(r)}${r.scope === "International" ? '<i class="pl-intl">International</i>' : ""}<time>${day(r.d)}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
      const brief = (st) => `<ul class="pr-brief">${st.brief.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`;
      const [lead, ...rest] = stories;
      root.innerHTML = `
        <header class="pl-ed pr-ed">
          <h1 class="pl-date">The Presidency<span class="pl-infow"><button type="button" class="pl-info" aria-expanded="false" aria-controls="pr-infopop" aria-label="About the Presidency Tracker">i</button><span class="pl-infopop" id="pr-infopop" role="note" hidden>Preamble’s Presidency Tracker gathers reporting on President Cyril Ramaphosa and Deputy President Paul Mashatile from established news outlets in South Africa and around the world. It groups reports on the same event into one story, writes a short summary, and links back to every original article. Headlines are each outlet’s own. None of these journalists write for Preamble, and this is not an official Presidency page.</span></span></h1>
          <p class="pl-asof">Updated ${longDay(D.updated)} · ${reps.length} reports from ${outlets.length} outlets</p>
        </header>
        <div class="pr-people">${[P, D.deputy].filter(Boolean).map((x) => `<div class="pr-pres"><img src="${esc(x.img)}" alt="${esc(x.n)}"><span><b>${esc(x.n)}</b><span>${esc(x.role)}</span></span></div>`).join("")}</div>
        ${lead ? `<article class="pr-lead">
          <p class="pl-cat">${esc(lead.cat)} <span>updated ${day(updated(lead))}</span></p>
          <h2>${esc(lead.h)}</h2>
          <p class="pl-dek">${esc(lead.dek)}</p>
          <p class="pr-outs">${[...new Map(lead.rs.map((r) => [r.src, r])).values()].map(logo).join("")}<span>Reported by ${lead.rs.length} ${lead.rs.length === 1 ? "outlet" : "outlets"}</span></p>
          <section class="pl-brief"><h2>In brief</h2>${brief(lead)}</section>
          <h3 class="pl-sh pr-sh">Coverage</h3>${cov(lead.rs)}
        </article>` : `<p class="po-note">No reports in this view yet.</p>`}
        ${rest.length ? `<section class="pl-sec"><h3 class="pl-sh">More stories</h3>${rest.map((st) => `<details class="pr-story"><summary><span class="pl-cat">${esc(st.cat)} <span>updated ${day(updated(st))} · ${st.rs.length} ${st.rs.length === 1 ? "report" : "reports"}</span></span><b>${esc(st.h)}</b><span class="pr-dek">${esc(st.dek)}</span></summary>${brief(st)}${cov(st.rs)}</details>`).join("")}</section>` : ""}
        <section class="pl-sec"><h3 class="pl-sh">All reports <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps)}</section>
        <section class="pl-sec pr-voices"><h3 class="pl-sh">Voices</h3><p class="po-note">Journalists and commentators covering the Presidency will appear here, with their photos and outlets.</p></section>`;
    }
    render();
    addEventListener("hashchange", render);
    document.querySelector(".pr-scope").addEventListener("click", (e) => {
      const a = e.target.closest("a"); if (!a) return; e.preventDefault();
      const h = { all: "", sa: "#sa", intl: "#international" }[a.dataset.s];
      if (h) location.hash = h; else { history.replaceState(null, "", location.pathname); render(); }
    });
    // the "i" after the headline
    const iClose = () => root.querySelectorAll(".pl-info[aria-expanded='true']").forEach((b) => { b.setAttribute("aria-expanded", "false"); document.getElementById(b.getAttribute("aria-controls")).hidden = true; });
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".pl-info");
      if (b && root.contains(b)) { const open = b.getAttribute("aria-expanded") === "true"; iClose(); if (!open) { b.setAttribute("aria-expanded", "true"); document.getElementById(b.getAttribute("aria-controls")).hidden = false; } return; }
      if (!e.target.closest(".pl-infopop")) iClose();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") iClose(); });
  }).catch(() => { root.innerHTML = '<p class="po-note">The tracker could not load. Please refresh.</p>'; });
})();
