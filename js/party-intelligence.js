// Party Intelligence: the ANC's elective conference vote counts, from data/party-intelligence.json
(function () {
  "use strict";
  const root = document.querySelector(".pi-root"); if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => { const [y, m, dd] = d.split("-"); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const num = (n) => n.toLocaleString("en-ZA").replace(/,/g, " ");
  fetch("data/party-intelligence.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const C = D.conferences;
    const race = (r) => {
      const got = r.c.filter((c) => c[1] != null), tot = got.reduce((s, c) => s + c[1], 0), max = Math.max(1, ...got.map((c) => c[1]));
      const margin = got.length > 1 ? got[0][1] - got[1][1] : null;
      const head = r.c.length === 1 && r.c[0][1] == null ? "unopposed" : margin != null ? `won by ${num(margin)}${margin < 60 ? ' <i class="pi-close">close</i>' : ""}` : "";
      return `<article class="pi-race"><h3>${esc(r.pos)}<span>${head}</span></h3>${r.c.map((c, i) => `<div class="pi-c${i === 0 ? " pi-win" : ""}"><div class="pi-cn"><b>${esc(c[0])}</b>${c[2] ? `<i class="pi-tag">${esc(c[2])}</i>` : ""}<em>${c[1] == null ? "" : `${num(c[1])} · ${(c[1] / tot * 100).toFixed(1)}%`}</em></div>${c[1] == null ? "" : `<div class="pi-bar"><i style="width:${(c[1] / max * 100).toFixed(1)}%"></i></div>`}</div>`).join("")}</article>`;
    };
    const conf = (c) => `<p class="pi-meta"><span><b>${esc(c.n)}</b></span><span>${esc(c.place)}</span><span>Results announced ${day(c.announced)}</span>${c.stats.map(([k, v]) => `<span>${esc(k)}: <b>${num(v)}</b></span>`).join("")}</p>${c.note ? `<p class="pi-note">${esc(c.note)}</p>` : ""}
      <div class="pi-races">${c.races.map(race).join("")}</div>
      <p class="pi-src">Sources: ${c.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")}. Percentages are each candidate’s share of the votes counted for that race’s candidates.</p>`;
    // the same people across conferences: every race a person stood in
    const P = new Map();
    C.forEach((c) => c.races.forEach((r) => r.c.forEach((x, i) => { if (!P.has(x[0])) P.set(x[0], {}); P.get(x[0])[c.id] = { pos: r.pos, v: x[1], won: i === 0 }; })));
    const multi = [...P.entries()].filter(([, v]) => Object.keys(v).length > 1).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length || a[0].localeCompare(b[0]));
    const years = C.map((c) => c.id).slice().reverse();
    const careers = `<section class="pi-sec"><h2>Same faces, different races</h2><p>Everyone who stood for a top post at more than one of these conferences. Bold means they won.</p>
      <div class="pi-scroll"><table class="pi-car"><thead><tr><th>Person</th>${years.map((y) => `<th>${y}</th>`).join("")}</tr></thead><tbody>${multi.map(([n, v]) => `<tr><td><b>${esc(n)}</b></td>${years.map((y) => { const x = v[y]; return `<td>${x ? `<span class="${x.won ? "w" : "l"}">${esc(x.pos)}</span><small>${x.v == null ? "unopposed" : num(x.v) + " votes"}</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></section>`;
    const N = D.next;
    root.innerHTML = `<p class="pi-k">Party Intelligence · ${esc(D.party)}</p>
      <h1 class="pi-h1">How the ANC votes for its leaders</h1>
      <p class="pi-dek">Every vote count for the ANC’s top officials at its elective national conferences, from Polokwane in 2007 to Nasrec in 2022, as announced by the party’s electoral officials and reported at the time.</p>
      <p class="pi-asof">Updated ${day(D.updated)}</p>
      <section class="pi-next"><h2>Next: ${esc(N.h)}</h2><p class="pi-when">${esc(N.when)}</p><ul>${N.points.map((p) => `<li>${esc(p.t)} <span class="pi-cite"><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.src)}</a>, ${day(p.d)}</span></li>`).join("")}</ul></section>
      <div class="pi-tabs" role="tablist">${C.map((c, i) => `<button type="button" role="tab" data-c="${c.id}" aria-selected="${i === 0}">${c.id}<small>${esc(c.place.split(",")[0])}</small></button>`).join("")}</div>
      ${C.map((c, i) => `<div class="pi-conf" data-c="${c.id}"${i ? " hidden" : ""}>${conf(c)}</div>`).join("")}
      ${careers}`;
    root.addEventListener("click", (e) => { const b = e.target.closest(".pi-tabs button"); if (!b) return; root.querySelectorAll(".pi-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b))); root.querySelectorAll(".pi-conf").forEach((x) => (x.hidden = x.dataset.c !== b.dataset.c)); });
  }).catch(() => { root.innerHTML = '<p class="pi-load">Party Intelligence could not load. Please refresh the page.</p>'; });
})();
