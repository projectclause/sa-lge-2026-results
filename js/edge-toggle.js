/* Section toggle on the middle of the right edge: News, Sports, Data.
   ?toggle=switch (or data-style="switch"): a three-way vertical light switch; the knob clicks to the section you tap.
   ?toggle=handle (or data-style="handle"): a thin handle; tap it and a card slides in with the three sections. */
(function () {
  "use strict";
  const me = document.currentScript || {}, ds = me.dataset || {};
  const style = new URLSearchParams(location.search).get("toggle") || ds.style || "switch";
  const IC = { news: '<path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h5"/>', sport: '<circle cx="12" cy="12" r="9.2"/><path d="M12 8.6l3.2 2.3-1.2 3.8h-4l-1.2-3.8z" fill="currentColor"/><path d="M12 8.6V2.9M15.2 10.9l5.2-1.7M14 14.7l3.3 4.5M10 14.7l-3.3 4.5M8.8 10.9 3.6 9.2"/>', data: '<path d="M5 20V10M12 20V4M19 20v-7"/>' };
  const S = [
    { k: "news", label: "News", sub: "Politics and trackers", col: "#111111", href: ds.news || "beta.html" },
    { k: "sport", label: "Sports", sub: "Scores and fixtures", col: "#0a7d3b", href: ds.sports || "" },
    { k: "data", label: "Data", sub: "Datasets and charts", col: "#1d5fd1", href: ds.data || "" }
  ];
  const ic = (k) => `<svg class="et-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const here = location.pathname.split("/").pop() || "index.html";
  let cur = Math.max(0, S.findIndex((s) => s.href && s.href.split("?")[0] === here));
  const st = document.createElement("style");
  st.textContent = `
    .et { position: fixed; right: 0; top: 50%; --ty: -50%; transform: translate(var(--tx, 0px), var(--ty)); z-index: 60; font-family: "DM Sans", system-ui, sans-serif; transition: transform .35s cubic-bezier(.3,.9,.3,1), opacity .3s; }
    .et .et-ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; }
    .et button, .et a { -webkit-tap-highlight-color: transparent; }
    .et button:focus-visible, .et a:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
    /* light switch */
    /* light switch in Liquid Glass: a clear frosted capsule with a bright rim; the knob is a glossy bead tinted by the section colour */
    .et-sw { right: 8px; width: 52px; height: 144px; border-radius: 999px; display: grid; grid-template-rows: repeat(3, 1fr);
      background: linear-gradient(160deg, rgba(255,255,255,.55), rgba(255,255,255,.22) 45%, rgba(255,255,255,.38));
      backdrop-filter: blur(14px) saturate(220%) brightness(1.06); -webkit-backdrop-filter: blur(14px) saturate(220%) brightness(1.06);
      box-shadow: 0 0 0 .5px rgba(0,0,0,.12), inset 0 1px 0 rgba(255,255,255,.9), inset 0 -1px 0 rgba(255,255,255,.35), 0 10px 28px rgba(0,0,0,.14), 0 2px 6px rgba(0,0,0,.06); }
    .et-sw::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none;
      background: linear-gradient(150deg, rgba(255,255,255,.95), rgba(255,255,255,.15) 35%, rgba(255,255,255,0) 55%, rgba(255,255,255,.7));
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
    .et-sw::after { content: ""; position: absolute; left: 8px; right: 8px; top: 5px; height: 38%; border-radius: 999px; pointer-events: none;
      background: radial-gradient(120% 90% at 50% 0%, rgba(255,255,255,.55), rgba(255,255,255,0) 70%); }
    .et-sw a { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; color: rgba(17,17,17,.6); transition: color .25s; }
    .et-sw a[aria-current="page"] { color: #fff; }
    .et-sw .et-knob { position: absolute; z-index: 1; left: 5px; top: 5px; width: 42px; height: 42px; border-radius: 50%;
      background: radial-gradient(70% 60% at 35% 25%, rgba(255,255,255,.45), rgba(255,255,255,0) 60%), var(--c, #111);
      box-shadow: inset 0 1px 1px rgba(255,255,255,.55), inset 0 -3px 6px rgba(0,0,0,.25), 0 6px 14px rgba(0,0,0,.28);
      transition: transform .45s cubic-bezier(.5,1.5,.4,1), background-color .3s; }
    .et-sw .et-name { position: absolute; right: 58px; white-space: nowrap; font-size: 12px; font-weight: 700; color: #fff; background: var(--c, #111); padding: 5px 9px; border-radius: 999px;
      opacity: 0; transform: translateX(6px); transition: opacity .25s, transform .25s, top .4s cubic-bezier(.5,1.5,.4,1); pointer-events: none; }
    .et-sw.say .et-name { opacity: 1; transform: none; }
    /* pull handle */
    .et-h .et-grip { all: unset; cursor: pointer; display: block; width: 16px; height: 84px; border-radius: 12px 0 0 12px; background: #111; position: relative; box-shadow: -2px 4px 12px rgba(0,0,0,.18); }
    .et-h .et-grip::after { content: ""; position: absolute; left: 6px; top: 26px; width: 4px; height: 32px; border-radius: 4px; background: #777; }
    .et-h .et-sheet { position: absolute; right: 22px; top: 50%; width: 236px; background: #fff; border-radius: 22px; box-shadow: 0 18px 44px rgba(0,0,0,.22); padding: 8px;
      transform: translate(calc(100% + 40px), -50%); transition: transform .42s cubic-bezier(.3,1.2,.4,1); }
    .et-h.open .et-sheet { transform: translate(0, -50%); }
    .et-h .et-sheet a { display: flex; align-items: center; gap: 12px; padding: 11px; border-radius: 15px; text-decoration: none; color: #111; }
    .et-h .et-sheet a[aria-current="page"] { background: #f3f3f1; }
    .et-h .et-sq { width: 40px; height: 40px; border-radius: 12px; color: #fff; display: flex; align-items: center; justify-content: center; flex: none; }
    .et-h .et-sheet b { display: block; font-size: 15px; } .et-h .et-sheet small { display: block; color: #6b6b6b; font-size: 12px; margin-top: 1px; }
    .et-h .et-sheet .soon small::after { content: " · coming soon"; color: #b0b0b0; }
    /* glass styles: ?glass=2 tinted, 3 smoked, 4 clear bead, 5 aurora */
    .et-sw.g2 { background: linear-gradient(160deg, color-mix(in srgb, var(--c, #111) 22%, rgba(255,255,255,.55)), rgba(255,255,255,.25) 50%, color-mix(in srgb, var(--c, #111) 14%, rgba(255,255,255,.4))); transition: background .4s; }
    .et-sw.g3 { background: linear-gradient(160deg, rgba(40,40,40,.62), rgba(10,10,10,.42) 50%, rgba(30,30,30,.58)); box-shadow: 0 0 0 .5px rgba(255,255,255,.18), inset 0 1px 0 rgba(255,255,255,.35), 0 10px 28px rgba(0,0,0,.25); }
    .et-sw.g3 a { color: rgba(255,255,255,.75); }
    .et-sw.g3 a[aria-current="page"] { color: var(--c, #111); }
    .et-sw.g3 .et-knob { background: radial-gradient(70% 60% at 35% 25%, rgba(255,255,255,1), rgba(255,255,255,.82) 70%); box-shadow: inset 0 -2px 5px rgba(0,0,0,.12), 0 6px 14px rgba(0,0,0,.35); }
    .et-sw.g4 .et-knob { background: radial-gradient(80% 70% at 35% 25%, rgba(255,255,255,.95), rgba(255,255,255,.35) 65%, rgba(255,255,255,.2));
      backdrop-filter: blur(4px) saturate(250%); -webkit-backdrop-filter: blur(4px) saturate(250%); box-shadow: 0 0 0 1px rgba(255,255,255,.9), 0 0 0 1.5px rgba(0,0,0,.08), inset 0 -3px 8px rgba(0,0,0,.08), 0 6px 16px rgba(0,0,0,.18); }
    .et-sw.g4 a[aria-current="page"] { color: var(--c, #111); }
    .et-sw.g5 { background: linear-gradient(165deg, rgba(227,255,214,.75), rgba(217,255,244,.55) 35%, rgba(222,248,255,.55) 65%, rgba(229,242,255,.75)); }
    .et-sw.g5 .et-knob { background: radial-gradient(70% 60% at 35% 25%, rgba(255,255,255,.5), rgba(255,255,255,0) 60%), linear-gradient(150deg, var(--c, #111), color-mix(in srgb, var(--c, #111) 60%, #38bdf8)); }
    .et-tip { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); background: #111; color: #fff; font: 600 13px/1 "DM Sans", system-ui, sans-serif; padding: 9px 13px; border-radius: 999px; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 80; }
    .et-tip.on { opacity: 1; }
    /* positions: ?pos=right (default) | left | br (bottom right, above search) | header */
    .et-sw.pos-left { right: auto; left: 8px; }
    .et-sw.pos-left .et-name { right: auto; left: 58px; }
    .et-sw.pos-br { top: auto; bottom: 104px; --ty: 0px; }
    .et-sw.hz { position: relative; top: auto; right: auto; bottom: auto; --ty: 0px; width: 132px; height: 40px; grid-template-rows: none; grid-template-columns: repeat(3, 1fr); margin-right: 6px; flex: none; }
    .et-sw.hz .et-knob { width: 34px; height: 34px; left: 3px; top: 3px; }
    .et-sw.hz .et-ic { width: 17px; height: 17px; }
    .et-sw.hz .et-name { right: auto; left: 50%; top: 46px !important; transform: translateX(-50%); }
    .mh-tools.et-in { display: flex; align-items: center; }
    @media (max-width: 720px) { .mh-tools.et-in [data-search] { width: 40px; height: 40px; padding: 0; justify-content: center; border-radius: 50%; } .mh-tools.et-in [data-search] .lbl, .mh-tools.et-in [data-search] kbd { display: none; } }
    /* reading: ?read=stay | hide | sliver | fade | top | dock */
    .et-sw.gone { --tx: calc(100% + 16px); opacity: 0; pointer-events: none; }
    .et-sw.pos-left.gone { --tx: calc(-100% - 16px); }
    .et-sw.pos-br.gone { --tx: 0px; --ty: calc(100% + 120px); }
    .et-sw.sliver { --tx: 46px; }
    .et-sw.pos-left.sliver { --tx: -46px; }
    .et-sw.sliver a { pointer-events: none; }
    .et-sw.faded { opacity: .22; }
    .et-sw.busy-hide:not(.hz) { opacity: 0; pointer-events: none; }
    @media print { .et { display: none; } }
    @media (prefers-reduced-motion: reduce) { .et * { transition: none !important; } }`;
  document.head.appendChild(st);
  const tip = document.createElement("div"); tip.className = "et-tip"; tip.setAttribute("role", "status"); document.body.appendChild(tip);
  const soon = (s) => { tip.textContent = s.label + " is coming soon"; tip.classList.add("on"); setTimeout(() => tip.classList.remove("on"), 1600); };
  const box = document.createElement("nav"); box.setAttribute("aria-label", "Sections");

  if (style === "handle") {
    box.className = "et et-h";
    box.innerHTML = `<div class="et-sheet">${S.map((s, i) => `<a href="${s.href || "#"}" data-i="${i}"${s.href ? "" : ' class="soon"'}${i === cur ? ' aria-current="page"' : ""}><span class="et-sq" style="background:${s.col}">${ic(s.k)}</span><span><b>${s.label}</b><small>${s.sub}</small></span></a>`).join("")}</div>` +
      `<button class="et-grip" aria-expanded="false" aria-label="Sections: News, Sports, Data"></button>`;
    document.body.appendChild(box);
    const grip = box.querySelector(".et-grip");
    const setOpen = (v) => { box.classList.toggle("open", v); grip.setAttribute("aria-expanded", v); };
    grip.addEventListener("click", () => setOpen(!box.classList.contains("open")));
    // pull it: a leftward drag from the handle opens the card
    let x0 = null; grip.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    addEventListener("pointerup", (e) => { if (x0 != null && x0 - e.clientX > 24) setOpen(true); x0 = null; });
    box.querySelectorAll(".et-sheet a").forEach((a) => a.addEventListener("click", (e) => { const s = S[+a.dataset.i]; if (!s.href) { e.preventDefault(); soon(s); } else if (+a.dataset.i === cur) { e.preventDefault(); setOpen(false); } }));
    document.addEventListener("click", (e) => { if (box.classList.contains("open") && !box.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  } else {
    const glass = new URLSearchParams(location.search).get("glass") || ds.glass || "1";
    box.className = "et et-sw g" + glass;
    box.innerHTML = `<span class="et-knob"></span><span class="et-name"></span>` + S.map((s, i) => `<a href="${s.href || "#"}" data-i="${i}" aria-label="${s.label}"${i === cur ? ' aria-current="page"' : ""}>${ic(s.k)}</a>`).join("");
    document.body.appendChild(box);
    const knob = box.querySelector(".et-knob"), name = box.querySelector(".et-name"), links = [...box.querySelectorAll("a")];
    const show = (i, say) => {
      box.style.setProperty("--c", S[i].col); knob.style.transform = box.classList.contains("hz") ? `translateX(${i * 42.7}px)` : `translateY(${i * 46.5}px)`;
      links.forEach((a, j) => j === i ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      name.textContent = S[i].label; name.style.top = (4 + i * 46 + 21 - 12) + "px";
      if (say) { box.classList.add("say"); clearTimeout(show.t); show.t = setTimeout(() => box.classList.remove("say"), 1300); }
    };
    show(cur, false);
    const q = new URLSearchParams(location.search);
    const pos = q.get("pos") || ds.pos || "right", read = q.get("read") || ds.read || "stay";
    const tools = document.querySelector(".mh-tools");
    const toHeader = (on) => { if (!tools) return; if (on) { box.classList.add("hz"); tools.classList.add("et-in"); tools.insertBefore(box, tools.firstChild); } else { box.classList.remove("hz"); tools.classList.remove("et-in"); document.body.appendChild(box); } show(cur, false); };
    if (pos === "header") toHeader(true); else box.classList.add("pos-" + pos);
    // stay out of the way of the search chat and an opened story card
    const busy = () => !!document.querySelector(".ask-thread:not([hidden]), .nt.nt-open");
    let lastY = scrollY, idle = 0;
    const onScroll = () => {
      const y = scrollY, down = y > lastY + 4, up = y < lastY - 4; lastY = y;
      if (read === "hide") { if (down && y > 80) box.classList.add("gone"); else if (up) box.classList.remove("gone"); }
      if (read === "sliver" && (down || up) && y > 80) { box.classList.add("sliver"); clearTimeout(idle); idle = setTimeout(() => box.classList.remove("sliver"), 900); }
      if (read === "fade" && (down || up)) { box.classList.add("faded"); clearTimeout(idle); idle = setTimeout(() => box.classList.remove("faded"), 700); }
      if (read === "top") box.classList.toggle("gone", y > 220);
      if (read === "dock" && pos !== "header") { const want = y > 220; if (want !== box.classList.contains("hz")) toHeader(want); }
      box.classList.toggle("busy-hide", busy());
    };
    if (read !== "stay" || true) addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("click", (e) => { if (box.classList.contains("sliver")) { e.preventDefault(); e.stopPropagation(); box.classList.remove("sliver"); } }, true);
    new MutationObserver(() => box.classList.toggle("busy-hide", busy())).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    links.forEach((a, i) => a.addEventListener("click", (e) => {
      e.preventDefault(); if (i === cur) { show(i, true); return; }
      const back = cur; show(i, true);
      if (S[i].href) { cur = i; setTimeout(() => { location.href = S[i].href; }, 450); }
      else { name.textContent = S[i].label + " · coming soon"; setTimeout(() => show(back, false), 1500); }
    }));
  }
})();
