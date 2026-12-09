// Search every story and report across the trackers: press / or ⌘K, or a button with data-search.
window.HomeSearch = function (D) {
  const { esc } = HD;
  const el = document.createElement("div");
  el.className = "sx"; el.hidden = true;
  el.innerHTML = `<div class="sx-box" role="dialog" aria-label="Search Preamble"><input class="sx-in" type="search" placeholder="Search people, cities, stories… e.g. Mashaba, AGOA, Madlanga" aria-label="Search"><div class="sx-res" role="listbox"></div><div class="sx-hint">↑ ↓ to move · Enter to open · Esc to close · ${D.stories.length} stories and ${D.reports.length} reports across ${D.trackers.length} trackers</div></div>`;
  document.body.appendChild(el);
  const inp = el.querySelector(".sx-in"), res = el.querySelector(".sx-res");
  const docs = [
    ...D.stories.map((s) => ({ kind: "Story", h: s.h, sub: `${s.tracker.name} · ${s.n} reports · ${HD.day(s.last)}`, url: s.url, text: `${s.h} ${s.dek || ""} ${s.cat || ""}`, d: s.last, w: 2 })),
    ...D.people.filter((p) => p.rs.length).map((p) => ({ kind: "Person", h: p.n, sub: `${p.role || ""} · ${p.rs.length} reports`, url: p.rs[0].tracker.url, text: `${p.n} ${p.role || ""}`, d: p.rs[0].d, w: 3 })),
    ...D.reports.map((r) => ({ kind: "Report", h: r.h, sub: `${r.src} · ${r.tracker.name} · ${HD.day(r.d)}`, url: r.url, text: `${r.h} ${r.src}`, d: r.d, w: 1, ext: true })),
  ];
  let sel = 0, hits = [];
  const mark = (s, q) => q ? esc(s).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"), "<mark>$1</mark>") : esc(s);
  function run() {
    const q = inp.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    hits = !words.length ? docs.filter((d) => d.kind === "Story").slice(0, 8) : docs.filter((d) => words.every((w) => d.text.toLowerCase().includes(w))).sort((a, b) => b.w - a.w || String(b.d).localeCompare(String(a.d))).slice(0, 30);
    sel = 0;
    res.innerHTML = hits.length ? hits.map((d, i) => `<a href="${esc(d.url)}"${d.ext ? ' target="_blank" rel="noopener"' : ""} class="${i === 0 ? "on" : ""}"><b>${mark(d.h, words[0])}</b><span>${d.kind} · ${esc(d.sub)}</span></a>`).join("") : `<p style="padding:14px 20px;color:#767676">Nothing found for “${esc(inp.value)}”.</p>`;
  }
  const open = () => { el.hidden = false; inp.value = ""; run(); inp.focus(); };
  const close = () => { el.hidden = true; };
  inp.addEventListener("input", run);
  el.addEventListener("click", (e) => { if (e.target === el) close(); });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName))) { e.preventDefault(); open(); return; }
    if (el.hidden) return;
    if (e.key === "Escape") close();
    const as = [...res.querySelectorAll("a")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(as.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); as.forEach((a, i) => a.classList.toggle("on", i === sel)); as[sel] && as[sel].scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter" && as[sel]) as[sel].click();
  });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-search]")) open(); });
  return { open };
};
