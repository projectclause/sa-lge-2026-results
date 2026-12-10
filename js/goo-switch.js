/* Section switch: one round button fixed at the middle of the right edge. Tap it and it splits like a
   cell (gooey "mitosis") into News, Sports and Data; tap again to merge them back.
   The goo is an SVG filter on SVG circles, so it also works on iPhone Safari.
   <script src="js/goo-switch.js" data-sports="..." data-data="..."></script> */
(function () {
  "use strict";
  const me = document.currentScript || {};
  const ds = me.dataset || {};
  const NS = "http://www.w3.org/2000/svg";
  const IC = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    news: '<path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h5"/>',
    sport: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>',
    data: '<path d="M5 20V10M12 20V4M19 20v-7"/>'
  };
  const ITEMS = [
    { k: "news", label: "News", col: "#111111", href: ds.news || "beta.html" },
    { k: "sport", label: "Sports", col: "#0a7d3b", href: ds.sports || "" },
    { k: "data", label: "Data", col: "#1d5fd1", href: ds.data || "" }
  ];
  const css = `
    .gsw { position: fixed; right: 0; top: 50%; width: 190px; height: 260px; margin-top: -130px; z-index: 60; pointer-events: none; }
    .gsw svg.gsw-goo { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .gsw a, .gsw button { all: unset; box-sizing: border-box; position: absolute; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%;
      display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; font: 700 10px/1.1 "DM Sans", system-ui, sans-serif;
      letter-spacing: .03em; cursor: pointer; pointer-events: auto; -webkit-tap-highlight-color: transparent; }
    .gsw .gsw-ic { width: 18px; height: 18px; margin-bottom: 2px; fill: none; stroke: currentColor; stroke-width: 2; }
    .gsw button .gsw-ic { width: 22px; height: 22px; margin: 0; stroke-width: 2.4; transition: transform .5s cubic-bezier(.5,1.6,.4,1); }
    .gsw.open button .gsw-ic { transform: rotate(45deg); }
    .gsw a { opacity: 0; pointer-events: none; transition: opacity .25s; }
    .gsw.open a { opacity: 1; pointer-events: auto; }
    .gsw a[aria-current="page"]::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid currentColor; opacity: .0; }
    .gsw a.soon { cursor: default; }
    .gsw .gsw-tip { position: absolute; right: 74px; top: 50%; transform: translateY(-50%); white-space: nowrap; background: #111; color: #fff; font: 600 12px/1 "DM Sans", system-ui, sans-serif;
      padding: 7px 10px; border-radius: 999px; opacity: 0; transition: opacity .2s; pointer-events: none; }
    .gsw .gsw-tip.on { opacity: 1; }
    .gsw a:focus-visible, .gsw button:focus-visible { outline: 2px solid #38bdf8; outline-offset: 3px; }
    @media (min-width: 721px) { .gsw { right: 8px; } }
    @media print { .gsw { display: none; } }
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const box = document.createElement("nav");
  box.className = "gsw"; box.setAttribute("aria-label", "Sections");
  box.innerHTML = `<svg class="gsw-goo" aria-hidden="true"><defs><filter id="gsw-goo" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/>
      <feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs><g filter="url(#gsw-goo)"></g></svg>` +
    ITEMS.map((it) => `<a href="${it.href || "#"}" data-k="${it.k}"${it.href ? "" : ' class="soon" aria-disabled="true"'}><svg class="gsw-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[it.k]}</svg>${it.label}</a>`).join("") +
    `<button type="button" aria-expanded="false" aria-label="Switch section: News, Sports, Data"><svg class="gsw-ic" viewBox="0 0 24 24" aria-hidden="true">${IC.plus}</svg></button><span class="gsw-tip" role="status"></span>`;
  document.body.appendChild(box);

  const g = box.querySelector("g"), btn = box.querySelector("button"), links = [...box.querySelectorAll("a")], tip = box.querySelector(".gsw-tip");
  const here = (location.pathname.split("/").pop() || "index.html");
  links.forEach((a, i) => { if (ITEMS[i].href && ITEMS[i].href.split("?")[0] === here) a.setAttribute("aria-current", "page"); });
  const circ = (col) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("fill", col); g.appendChild(c); return c; };
  const sat = ITEMS.map((it) => circ(it.col));
  const core = circ("#111111");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  // home of the button: right edge, vertical middle; the three cells fan out to the left in an arc
  const HOME = { x: 150, y: 130 };
  const OUT = [{ x: 76, y: 54 }, { x: 48, y: 130 }, { x: 76, y: 206 }];
  let k = 0, open = false, raf = 0;
  const place = () => {
    core.setAttribute("cx", HOME.x); core.setAttribute("cy", HOME.y); core.setAttribute("r", 28);
    btn.style.left = HOME.x + "px"; btn.style.top = HOME.y + "px";
    OUT.forEach((p, i) => {
      const e = ease(Math.max(0, Math.min(1, k * 1.3 - i * .15)));
      const x = HOME.x + (p.x - HOME.x) * e, y = HOME.y + (p.y - HOME.y) * e;
      sat[i].setAttribute("cx", x); sat[i].setAttribute("cy", y); sat[i].setAttribute("r", e < .02 ? 0 : 18 + 10 * e);
      links[i].style.left = x + "px"; links[i].style.top = y + "px";
    });
  };
  place();
  const go = (to) => {
    cancelAnimationFrame(raf);
    if (reduce) { k = to; place(); return; }
    const from = k, t0 = performance.now();
    const f = (n) => { const t = Math.min(1, (n - t0) / 720); k = from + (to - from) * t; place(); if (t < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  const setOpen = (v) => { open = v; box.classList.toggle("open", v); btn.setAttribute("aria-expanded", v); go(v ? 1 : 0); if (!v) tip.classList.remove("on"); };
  btn.addEventListener("click", () => setOpen(!open));
  links.forEach((a) => a.addEventListener("click", (e) => { if (a.classList.contains("soon")) { e.preventDefault(); tip.textContent = a.textContent.trim() + " is coming soon"; tip.classList.add("on"); setTimeout(() => tip.classList.remove("on"), 1800); } }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { setOpen(false); btn.focus(); } });
  document.addEventListener("click", (e) => { if (open && !box.contains(e.target)) setOpen(false); });
})();
