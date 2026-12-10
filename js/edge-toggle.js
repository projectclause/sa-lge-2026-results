/* Section toggle on the middle of the right edge: News, Sports, Data.
   ?toggle=switch (or data-style="switch"): a three-way vertical light switch; the knob clicks to the section you tap.
   ?toggle=handle (or data-style="handle"): a thin handle; tap it and a card slides in with the three sections. */
(function () {
  "use strict";
  const me = document.currentScript || {}, ds = me.dataset || {};
  const style = new URLSearchParams(location.search).get("toggle") || ds.style || "switch";
  const IC = { news: '<path d="M4 5h16v14H4zM8 9h8M8 13h8M8 17h5"/>', sport: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', data: '<path d="M5 20V10M12 20V4M19 20v-7"/>' };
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
    .et { position: fixed; right: 0; top: 50%; transform: translateY(-50%); z-index: 60; font-family: "DM Sans", system-ui, sans-serif; }
    .et .et-ic { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; }
    .et button, .et a { -webkit-tap-highlight-color: transparent; }
    .et button:focus-visible, .et a:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
    /* light switch */
    .et-sw { right: 8px; width: 50px; height: 140px; border-radius: 999px; background: rgba(240,240,238,.92); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      box-shadow: inset 0 1px 3px rgba(0,0,0,.14), 0 4px 14px rgba(0,0,0,.10); display: grid; grid-template-rows: repeat(3, 1fr); }
    .et-sw a { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; color: #777; transition: color .25s; }
    .et-sw a[aria-current="page"] { color: #fff; }
    .et-sw .et-knob { position: absolute; left: 4px; top: 4px; width: 42px; height: 42px; border-radius: 50%; background: var(--c, #111); box-shadow: 0 4px 10px rgba(0,0,0,.28);
      transition: transform .4s cubic-bezier(.5,1.5,.4,1), background .3s; }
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
    .et-tip { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); background: #111; color: #fff; font: 600 13px/1 "DM Sans", system-ui, sans-serif; padding: 9px 13px; border-radius: 999px; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 80; }
    .et-tip.on { opacity: 1; }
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
    box.className = "et et-sw";
    box.innerHTML = `<span class="et-knob"></span><span class="et-name"></span>` + S.map((s, i) => `<a href="${s.href || "#"}" data-i="${i}" aria-label="${s.label}"${i === cur ? ' aria-current="page"' : ""}>${ic(s.k)}</a>`).join("");
    document.body.appendChild(box);
    const knob = box.querySelector(".et-knob"), name = box.querySelector(".et-name"), links = [...box.querySelectorAll("a")];
    const show = (i, say) => {
      box.style.setProperty("--c", S[i].col); knob.style.transform = `translateY(${i * 46}px)`;
      links.forEach((a, j) => j === i ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      name.textContent = S[i].label; name.style.top = (4 + i * 46 + 21 - 12) + "px";
      if (say) { box.classList.add("say"); clearTimeout(show.t); show.t = setTimeout(() => box.classList.remove("say"), 1300); }
    };
    show(cur, false);
    links.forEach((a, i) => a.addEventListener("click", (e) => {
      e.preventDefault(); if (i === cur) { show(i, true); return; }
      const back = cur; show(i, true);
      if (S[i].href) { cur = i; setTimeout(() => { location.href = S[i].href; }, 450); }
      else { soon(S[i]); setTimeout(() => show(back, false), 1500); }
    }));
  }
})();
