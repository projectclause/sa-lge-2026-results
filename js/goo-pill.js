/* Liquid pill: News | Sports | Data switch whose black highlight stretches like liquid to the tab you tap.
   data-place="below" puts a full-width pill under the header; "header" puts a compact icon pill inside the header,
   next to the search button. The goo is an SVG filter on an SVG shape, so it also works on iPhone Safari. */
(function () {
  "use strict";
  const me = document.currentScript || {}, ds = me.dataset || {};
  const place = new URLSearchParams(location.search).get("pill") || ds.place || "below";
  const NS = "http://www.w3.org/2000/svg";
  const IC = { news: '<path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h5"/>', sport: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', data: '<path d="M5 20V10M12 20V4M19 20v-7"/>' };
  const ITEMS = [{ k: "news", label: "News", href: ds.news || "beta.html" }, { k: "sport", label: "Sports", href: ds.sports || "" }, { k: "data", label: "Data", href: ds.data || "" }];
  const st = document.createElement("style");
  st.textContent = `
    .gp { position: relative; border-radius: 999px; background: #ececea; user-select: none; }
    .gp > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
    .gp-tabs { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); height: 100%; }
    .gp a { display: flex; align-items: center; justify-content: center; gap: 6px; color: #444; text-decoration: none; font: 600 14px/1 "DM Sans", system-ui, sans-serif; transition: color .35s; -webkit-tap-highlight-color: transparent; }
    .gp a[aria-current="page"] { color: #fff; }
    .gp a:focus-visible { outline: 2px solid #38bdf8; outline-offset: -3px; border-radius: 999px; }
    .gp .gp-ic { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; flex: none; }
    .gp-row { background: #fff; border-bottom: 1px solid #ececec; padding: 8px 16px; }
    .gp-row .gp { height: 40px; max-width: 520px; margin: 0 auto; }
    .gp.gp-h { height: 36px; width: 120px; flex: none; margin-right: 6px; }
    .gp.gp-h a span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .gp-tip { position: fixed; left: 50%; top: 50%; transform: translateX(-50%); background: #111; color: #fff; font: 600 12px/1 "DM Sans", system-ui, sans-serif; padding: 8px 12px; border-radius: 999px; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 80; }
    .gp-tip.on { opacity: 1; }
    .mh-tools:has(.gp-h) [data-search] kbd { display: none; }
    @media (max-width: 720px) { .mh-tools:has(.gp-h) [data-search] { width: 40px; height: 40px; padding: 0; justify-content: center; border-radius: 50%; } .mh-tools:has(.gp-h) [data-search] .lbl { display: none; } }
    @media (max-width: 370px) { .gp.gp-h { width: 108px; } }`;
  document.head.appendChild(st);
  const pill = document.createElement("nav");
  pill.className = "gp" + (place === "header" ? " gp-h" : ""); pill.setAttribute("aria-label", "Sections");
  pill.innerHTML = `<svg aria-hidden="true"><defs><filter id="gp-goo" x="-20%" y="-60%" width="140%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs><g filter="url(#gp-goo)"><rect rx="16" ry="16" fill="#111"/></g></svg>` +
    `<div class="gp-tabs">${ITEMS.map((it) => `<a href="${it.href || "#"}" data-k="${it.k}"><svg class="gp-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[it.k]}</svg><span>${it.label}</span></a>`).join("")}</div>`;
  const tip = document.createElement("div"); tip.className = "gp-tip"; tip.setAttribute("role", "status"); document.body.appendChild(tip);
  if (place === "header") { const tools = document.querySelector(".mh-tools"); tools.style.display = "flex"; tools.style.alignItems = "center"; tools.insertBefore(pill, tools.firstChild); }
  else { const row = document.createElement("div"); row.className = "gp-row"; row.appendChild(pill); const h = document.querySelector("header.mh"); h.after(row); }

  const rect = pill.querySelector("rect"), tabs = [...pill.querySelectorAll("a")];
  const here = location.pathname.split("/").pop() || "index.html";
  let cur = Math.max(0, ITEMS.findIndex((it) => it.href && it.href.split("?")[0] === here));
  tabs[cur].setAttribute("aria-current", "page");
  const slot = (i) => { const w = pill.clientWidth / 3; return { x: i * w + 3, w: w - 6, h: pill.clientHeight - 6 }; };
  const set = (x0, x1, s, sq) => { rect.setAttribute("x", x0); rect.setAttribute("width", x1 - x0); rect.setAttribute("y", 3 + sq); rect.setAttribute("height", s.h - 2 * sq); rect.setAttribute("rx", (s.h - 2 * sq) / 2); };
  const rest = () => { const s = slot(cur); set(s.x, s.x + s.w, s, 0); };
  rest(); addEventListener("resize", rest);
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = (to, done) => {
    const a = slot(cur), z = slot(to); tabs[cur].removeAttribute("aria-current"); tabs[to].setAttribute("aria-current", "page"); cur = to;
    if (reduce) { rest(); done(); return; }
    const t0 = performance.now();
    const f = (n) => { const t = Math.min(1, (n - t0) / 620);
      const lead = a.x + (z.x - a.x) * ease(Math.min(1, t * 1.5)), tail = a.x + (z.x - a.x) * ease(Math.max(0, t * 1.5 - .5));
      set(Math.min(lead, tail), Math.max(lead, tail) + a.w, a, (a.h / 6) * Math.sin(Math.PI * t));
      t < 1 ? requestAnimationFrame(f) : done(); };
    requestAnimationFrame(f);
  };
  tabs.forEach((el, i) => el.addEventListener("click", (e) => {
    e.preventDefault(); if (i === cur) return;
    const it = ITEMS[i], back = cur;
    move(i, () => {
      if (it.href) { setTimeout(() => { location.href = it.href; }, 120); return; }
      tip.textContent = it.label + " is coming soon"; tip.classList.add("on");
      setTimeout(() => { tip.classList.remove("on"); move(back, () => {}); }, 1400);
    });
  }));
})();
