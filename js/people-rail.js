// Key people, shared by the Presidency, SA at WEF, Mayors Tracker and city pages: a swipeable row of faces (the red ring
// is each person's share of the reports, the bubble their count) and, under it, a panel for the person picked (the one with
// the latest story to start): photo, name, role, report count and their three latest reports, with the rest behind "Show more".
// PRail(list, o) returns the HTML. Each person: { k, n, img, bg, info, role, short, meta, rs, ini }.
// o: { title, note, list(rs) -> <ul> HTML, when(rs) -> "5 hours ago", unit, sel }
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ini = (n) => String(n || "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  let uid = 0;
  window.PRail = function (list, o) {
    if (!list || !list.length) return "";
    o = o || {};
    const id = "prr" + ++uid, unit = o.unit || "report";
    const ps = list.map((x) => ({ x, rs: (x.rs || []).slice().sort((a, b) => String(b.t || b.d).localeCompare(String(a.t || a.d))) }));
    // whoever has the latest story comes first; people with none keep their order at the end
    const latest = (p) => (p.rs.length ? String(p.rs[0].t || p.rs[0].d) : "");
    ps.sort((a, b) => latest(b).localeCompare(latest(a)));
    const max = Math.max(1, ...ps.map((p) => p.rs.length));
    const sel = (o.sel && ps.find((p) => p.x.k === o.sel)) || ps[0];
    const bg = (x) => (x.bg ? ` style="background:${esc(x.bg)}"` : "");
    const pic = (x) => (x.img ? `<img src="${esc(x.img)}" alt=""${bg(x)} loading="lazy">` : `<i class="pr-rini" aria-hidden="true">${esc(x.ini || ini(x.n))}</i>`);
    const info = (x) => (x.info ? `<span class="pl-infow pr-pinfo"><button type="button" class="pl-info" aria-expanded="false" aria-controls="${id}-i-${esc(x.k)}" aria-label="Who is ${esc(x.n)}?">i</button><span class="pl-infopop" id="${id}-i-${esc(x.k)}" role="note" hidden>${esc(x.info)}</span></span>` : "");
    const short = (x) => esc(x.short || String(x.role || "").split(" of ")[0]);
    const sur = (x) => esc(x.surname || (/^to be named$/i.test(x.n) ? "To be named" : String(x.n).split(" ").slice(-1)[0]));
    const reps = (rs) => (rs.length > 4 ? `${o.list(rs.slice(0, 3))}<details class="pr-more"><summary><span class="pr-more-o">Show ${rs.length - 3} more ${unit}s</span><span class="pr-more-c">Show fewer</span></summary>${o.list(rs.slice(3))}</details>` : o.list(rs));
    const line = (x, rs) => (rs.length ? `${rs.length} ${unit}${rs.length === 1 ? "" : "s"}, latest ${esc(o.when(rs[0]))}` : x.none || `no ${unit}s yet`);
    return `<div class="pr-rbox">${o.title ? `<h3 class="pl-sh pr-keyh">${o.title} <span class="pr-rnote">ring = share of coverage</span></h3>` : ""}${o.sub || ""}
      <div class="pr-rail" role="tablist" aria-label="${esc(o.label || "Key people")}">${ps.map(({ x, rs }) => `<button type="button" role="tab" class="pr-ra" data-k="${esc(x.k)}" aria-selected="${x === sel.x}"><span class="pr-ring" style="--p:${Math.round(rs.length / max * 100)}%">${pic(x)}</span><span class="pr-rc">${rs.length}</span><b>${sur(x)}</b><small>${short(x)}</small></button>`).join("")}</div>
      ${ps.map(({ x, rs }) => `<div class="pr-pan" role="tabpanel" data-k="${esc(x.k)}"${x === sel.x ? "" : " hidden"}>${pic(x)}<div class="pr-panb"><h4>${esc(x.n)}${info(x)}</h4><p>${x.meta || ""}${esc(x.role || "")} · ${line(x, rs)}</p>${rs.length ? reps(rs) : ""}</div></div>`).join("")}</div>`;
  };
  document.addEventListener("click", (e) => {
    const ra = e.target.closest(".pr-ra"); if (!ra) return;
    const box = ra.closest(".pr-rbox"); if (!box) return;
    box.querySelectorAll(".pr-ra").forEach((x) => x.setAttribute("aria-selected", String(x === ra)));
    box.querySelectorAll(".pr-pan").forEach((p) => { p.hidden = p.dataset.k !== ra.dataset.k; });
  });
})();
