// Results strip on the SA at WEF page: the "investment case, in numbers" indicators (data/sa-wef-numbers.json) in
// the same card slots as the home page strip. Every second or so one slot, picked at random, swaps to a card picked at
// random from those not on screen. Phones show two slots.
(function () {
  "use strict";
  const el = document.querySelector(".tk[data-wef]"); if (!el) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CHEV = '<svg class="tk-ch" viewBox="0 0 7 11" aria-hidden="true"><path d="M1 1l4.5 4.5L1 10" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  const spark = (v) => { const w = 120, h = 30, max = Math.max(...v), min = Math.min(...v), r = max - min || 1;
    const pts = v.map((y, i) => `${(i * w / (v.length - 1)).toFixed(1)},${(h - 4 - (y - min) * (h - 8) / r).toFixed(1)}`);
    const [x, y] = pts[pts.length - 1].split(",");
    return `<svg class="wt-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(" ")}" fill="none" stroke="#0f2a44" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3" fill="#0f2a44"/></svg>`; };
  // three graph styles: "area" (shaded, with a dashed gold target line), "cols" (one bar per period, latest dark), "line"
  const area = (c) => { const v = c.series, w = 120, h = 30, all = v.concat(c.tgt != null ? [c.tgt] : []), max = Math.max(...all), min = Math.min(...all), r = max - min || 1;
    const Y = (y) => (h - 4 - (y - min) * (h - 8) / r).toFixed(1), pts = v.map((y, i) => `${(i * w / (v.length - 1)).toFixed(1)},${Y(y)}`).join(" ");
    return `<svg class="wt-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="wg-${c.k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0f2a44" stop-opacity=".28"/><stop offset="1" stop-color="#0f2a44" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${pts} ${w},${h}" fill="url(#wg-${c.k})"/>${c.tgt != null ? `<line x1="0" x2="${w}" y1="${Y(c.tgt)}" y2="${Y(c.tgt)}" stroke="#c99a2e" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>` : ""}<polyline points="${pts}" fill="none" stroke="#0f2a44" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`; };
  const cols = (c) => { const v = c.series, w = 120, h = 30, max = Math.max(...v), bw = w / v.length;
    return `<svg class="wt-sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${v.map((y, i) => { const bh = Math.max(2, y / max * (h - 2)); return `<rect x="${(i * bw + 1.5).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${i === v.length - 1 ? "#0f2a44" : "#c9d6e3"}"/>`; }).join("")}</svg>`; };
  const graph = (c) => (c.g === "area" ? area(c) : c.g === "cols" ? cols(c) : spark(c.series));
  const card = (c) => `<span class="tk-card wt-card" data-k="${esc(c.k)}">
      <span class="tk-h">${esc(c.h)}${CHEV}</span>
      <span class="wt-b"><span class="wt-l"><b>${esc(c.l)}</b><span>${esc(c.s)}</span></span><span class="wt-v">${esc(c.v)}</span></span>
      ${c.series ? graph(c) : c.bar != null ? `<span class="wt-bar"><span data-w="${c.bar}"></span>${c.mark ? `<i style="left:${c.mark}%"></i>` : ""}</span>` : ""}
      <span class="wt-f"><span>${esc(c.src)}</span>${c.pitch ? `<em>${esc(c.pitch)}</em>` : ""}</span>
    </span>`;
  fetch("data/sa-wef-numbers.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const C = D.cards || []; if (C.length < 4) return;
    el.innerHTML = `<div class="tk-row">${[0, 1, 2, 3].map(() => '<div class="tk-p tk-slot"></div>').join("")}</div>${D.placeholder ? '<span class="wt-ph">Preview: placeholder numbers</span>' : ""}`;
    const slots = [...el.querySelectorAll(".tk-slot")], shown = [];
    const grow = (n) => requestAnimationFrame(() => requestAnimationFrame(() => n.querySelectorAll("[data-w]").forEach((s) => { s.style.width = s.dataset.w + "%"; })));
    const put = (i, c, anim) => {
      shown[i] = c.k; const s = slots[i];
      const swap = () => { s.innerHTML = card(c); s.setAttribute("aria-label", c.l + ": " + c.v); grow(s); };
      if (!anim) return swap();
      s.classList.add("out");
      setTimeout(() => { swap(); s.classList.remove("out"); s.classList.add("in"); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove("in"))); }, 320);
    };
    // start with four different cards, in random order
    const order = C.slice().sort(() => Math.random() - 0.5);
    slots.forEach((_, i) => put(i, order[i], false));
    const phone = matchMedia("(max-width: 720px)");
    const tick = () => {
      const n = phone.matches ? 2 : 4, i = Math.floor(Math.random() * n);
      const free = C.filter((c) => !shown.slice(0, n).includes(c.k));
      if (!document.hidden && free.length) put(i, free[Math.floor(Math.random() * free.length)], true);
      setTimeout(tick, phone.matches ? 1800 : 1300);
    };
    setTimeout(tick, 1500);
  }).catch(() => {});
})();
