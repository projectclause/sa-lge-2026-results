// Party Intelligence: the ANC's elective conference vote counts, from data/party-intelligence.json, drawn with d3
(function () {
  "use strict";
  const root = document.querySelector(".pi-root"); if (!root || !window.d3) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => { const [y, m, dd] = d.split("-"); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const num = (n) => n.toLocaleString("en-ZA").replace(/[,\s ]/g, " ");
  const pct = (v) => (v * 100).toFixed(1) + "%";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = RM ? 0 : 650;
  // the seven top posts; before 2022 there was one deputy secretary-general, so it sits on the first DSG row
  const ROWS = [
    ["pres", "President", "President"], ["dp", "Deputy President", "Deputy Pres."], ["chair", "National Chairperson", "Chair"],
    ["sg", "Secretary-General", "Sec-General"], ["dsg1", "Deputy Secretary-General", "Deputy SG"], ["dsg2", "Second Deputy Secretary-General", "2nd Deputy SG"],
    ["tg", "Treasurer-General", "Treasurer"]];
  const rowKey = (pos) => ({ "President": "pres", "Deputy President": "dp", "National Chairperson": "chair", "Secretary-General": "sg", "Deputy Secretary-General": "dsg1", "First Deputy Secretary-General": "dsg1", "Second Deputy Secretary-General": "dsg2", "Treasurer-General": "tg" }[pos]);
  const FILL = ["#121212", "#8a9099", "#c3c8cf", "#dde1e6"];

  // one race, worked out once: shares, margin, who won
  const prep = (conf) => conf.races.map((r) => {
    const got = r.c.filter((c) => c[1] != null), tot = d3.sum(got, (c) => c[1]);
    const cands = r.c.map((c, i) => ({ n: c[0], v: c[1], tag: c[2] || "", i, s: c[1] == null ? 1 : c[1] / tot }));
    const margin = got.length > 1 ? got[0][1] - got[1][1] : null;
    const lead = got.length ? got[0][1] : 0;
    cands.forEach((c) => { c.lost = c.i > 0 && c.v != null ? lead - c.v : null; });
    return { key: rowKey(r.pos), pos: r.pos, cands, tot, margin, gap: margin == null ? null : margin / tot, conf: conf.id, nocount: !!r.nocount, unopp: !r.nocount && got.length === 0 };
  });

  fetch("data/party-intelligence.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const C = D.conferences, ALL = new Map(C.map((c) => [c.id, prep(c)]));
    const PH = D.photos || {};
    let fid = 0;
    const initials = (n) => n.split(/[\s-]+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).slice(0, 2).join("");
    // a round black-and-white photo, or the person's initials where we have no photo
    function face(g, name, cx, cy, r, won) {
      const f = g.append("g").attr("class", "pi-face" + (won ? " won" : "")).attr("transform", `translate(${cx},${cy})`);
      f.append("circle").attr("r", r).attr("class", "pi-face-bg");
      const src = PH[name];
      if (src) {
        const id = "pi-clip-" + (++fid);
        f.append("clipPath").attr("id", id).append("circle").attr("r", r);
        f.append("image").attr("href", src).attr("x", -r).attr("y", -r).attr("width", r * 2).attr("height", r * 2).attr("preserveAspectRatio", "xMidYMin slice").attr("clip-path", `url(#${id})`);
      } else f.append("text").attr("class", "pi-ini").attr("text-anchor", "middle").attr("y", r * 0.36).style("font-size", r * 0.8 + "px").text(initials(name));
      f.append("circle").attr("r", r).attr("class", "pi-face-ring");
      if (won) { const b = f.append("g").attr("transform", `translate(${r * 0.72},${r * 0.72})`); b.append("circle").attr("r", 7).attr("class", "pi-badge"); b.append("path").attr("d", "M-3.2 0.2 L-1 2.4 L3.3 -2.2").attr("class", "pi-badge-t"); }
    }
    const N = D.next;
    root.innerHTML = `
      <h1 class="pi-h1">How the ANC votes for its leaders</h1>
      <p class="pi-dek">Every vote count for the ANC’s top officials at its elective national conferences, since democracy, from Bloemfontein in 1994 to Nasrec in 2022: who stood, who won, and by how many votes each loser fell short, as announced by the party’s electoral officials and reported at the time.</p>
      <p class="pi-byline">By <b>Preamble</b> · Updated ${day(D.updated)}</p>
      <section class="pi-next"><h2>Next: ${esc(N.h)}</h2><p class="pi-when">${esc(N.when)}</p><ul>${N.points.map((p) => `<li>${esc(p.t)} <span class="pi-cite"><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.src)}</a>, ${day(p.d)}</span></li>`).join("")}</ul></section>
      <section class="pi-sec pi-first"><h2>The races for the Top 7</h2>
        <p>Every candidate in every race, with their votes and how far they finished behind the winner. Races won by fewer than 60 votes are marked close.</p>
        <div class="pi-tabs" role="tablist">${C.map((c, i) => `<button type="button" role="tab" data-c="${c.id}" aria-selected="${i === 0}">${c.id}<small>${esc(c.place.split(",")[0])}</small></button>`).join("")}</div>
        <p class="pi-meta"></p><p class="pi-note"></p>
        <div class="pi-viz pi-races-viz"></div>
        <p class="pi-src"></p></section>
      <section class="pi-sec"><h2>How close was each race?</h2>
        <p>The winning margin in every race since 1994 that went to a vote with a published count, in percentage points of the votes cast for that race. <b class="pi-yr"></b> is in black; the other conferences are in grey. The shaded strip marks races won by under 2 points.</p>
        <div class="pi-viz pi-gap-viz"></div></section>
      <section class="pi-sec pi-car-sec"></section>`;

    const tip = d3.select("body").append("div").attr("class", "pi-tip").attr("role", "tooltip").style("opacity", 0);
    const showTip = (ev, html) => { tip.html(html).style("opacity", 1); moveTip(ev); };
    const moveTip = (ev) => { const t = tip.node(), w = t.offsetWidth, h = t.offsetHeight; let x = ev.clientX + 14, y = ev.clientY - h - 12; if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y < 8) y = ev.clientY + 18; tip.style("left", Math.max(8, x) + "px").style("top", y + "px"); };
    const hideTip = () => tip.style("opacity", 0);

    let cur = C[0].id;

    // ---------- chart 1: the races, a results table each ----------
    const box1 = root.querySelector(".pi-races-viz");
    // a round black-and-white photo for the tables, or initials where we have no photo
    const avatar = (n, won) => `<span class="pi-av${won ? " won" : ""}">${PH[n] ? `<img src="${esc(PH[n])}" alt="" loading="lazy">` : `<i>${esc(initials(n))}</i>`}</span>`;
    function drawRaces(animate) {
      const conf = C.find((c) => c.id === cur), races = ALL.get(cur);
      box1.innerHTML = races.map((r) => {
        const n = r.cands.length, top = r.cands[0].v || 0;
        const close = r.margin != null && r.margin < 60;
        const right = r.unopp ? "Elected unopposed" : r.nocount ? "Contested · vote counts not published"
          : `${close ? `<span class="pi-pill">close</span>` : ""}won by <b>${num(r.margin)}</b> votes<span class="pi-tot"> · ${num(r.tot)} counted</span>`;
        const rows = r.cands.map((c, i) => {
          const w = i === 0, bar = c.v != null && top ? c.v / top : 0;
          const behind = w ? `<span class="pi-el">Elected</span>` : c.lost != null ? `<span class="pi-lost">−${num(c.lost)}</span>` : `<span class="pi-dash">–</span>`;
          return `<div class="pi-tr${w ? " w" : ""}" role="row">
            <span role="cell">${avatar(c.n, w)}</span>
            <span class="pi-nm" role="cell">${esc(c.n)}${w ? ` <span class="pi-ck" aria-label="elected">✓</span>` : ""}${c.tag && !r.unopp ? ` <span class="pi-tag">(${esc(c.tag)})</span>` : ""}</span>
            <span class="pi-bar" role="cell" aria-hidden="true"><i data-w="${bar}"></i></span>
            <span class="pi-v" role="cell">${c.v != null ? num(c.v) : "–"}</span>
            <span class="pi-sh" role="cell">${c.v != null && n > 1 ? pct(c.s) : "–"}</span>
            <span class="pi-bh" role="cell">${behind}</span></div>`;
        }).join("");
        return `<div class="pi-race${close ? " close" : ""}" role="table" aria-label="${esc(r.pos)}, ${conf.id}">
          <div class="pi-rh"><h3>${esc(r.pos)}</h3><span class="pi-rr">${right}</span></div>
          <div class="pi-th" role="row"><span></span><span role="columnheader">Candidate</span><span></span><span role="columnheader">Votes</span><span class="pi-sh" role="columnheader">Share</span><span role="columnheader">Behind</span></div>
          ${rows}</div>`;
      }).join("");
      // bars grow from zero when a conference is chosen
      const bars = box1.querySelectorAll(".pi-bar i");
      const set = () => bars.forEach((b) => { b.style.width = (+b.dataset.w * 100) + "%"; });
      if (animate && !RM) { bars.forEach((b) => { b.style.width = "0"; }); requestAnimationFrame(() => requestAnimationFrame(set)); } else set();


      const P = root.querySelector(".pi-first");
      P.querySelector(".pi-meta").innerHTML = `<span><b>${esc(conf.n)}</b></span><span>${esc(conf.place)}</span>${conf.announced ? `<span>Results announced ${day(conf.announced)}</span>` : `<span>${esc(conf.date)}</span>`}${conf.stats.map(([k, v]) => `<span>${esc(k)}: <b>${num(v)}</b></span>`).join("")}`;
      const note = P.querySelector(".pi-note"); note.textContent = conf.note || ""; note.hidden = !conf.note;
      P.querySelector(".pi-src").innerHTML = `Sources: ${conf.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")}. Shares are each candidate’s share of the votes counted for that race’s candidates.${conf.id === "2022" ? "" : " The ANC elected six top officials until 2022, when it added a second deputy secretary-general."}`;
    }
    const tipRace = (s) => {
      const c = s.c, r = s.r;
      if (r.unopp) return `<b>${esc(c.n)}</b><br>${esc(r.pos)}, ${r.conf}<br>Elected unopposed`;
      if (r.nocount) return `<b>${esc(r.pos)}, ${r.conf}</b><br>${r.cands.map((x, i) => `${esc(x.n)}${i ? " lost" : " won"}`).join("<br>")}<br>Vote counts not published`;
      return `<b>${esc(c.n)}</b>${c.i === 0 ? " ✓" : ""}<br>${esc(r.pos)}, ${r.conf}<br>${num(c.v)} votes · ${pct(c.s)} of ${num(r.tot)}${c.lost != null ? `<br>Lost by ${num(c.lost)} votes` : ""}${c.tag ? `<br>${esc(c.tag)}` : ""}`;
    };

    // ---------- chart 2: winning margins, every race since 2007 ----------
    const box2 = root.querySelector(".pi-gap-viz");
    const svg2 = d3.select(box2).append("svg").attr("class", "pi-svg").attr("role", "img").attr("aria-label", "Winning margins in every ANC top-official race since 2007");
    const pts = C.flatMap((c) => ALL.get(c.id).filter((r) => r.gap != null));
    function drawGaps(animate) {
      const W = box2.clientWidth, narrow = W < 620, L = narrow ? 96 : 250, R = 12, top = 26, rowH = 36;
      const x = d3.scaleLinear().domain([0, 70]).range([L, W - R]);
      const yb = d3.scaleBand().domain(ROWS.map((r) => r[0])).range([top, top + ROWS.length * rowH]).paddingInner(0);
      const H = top + ROWS.length * rowH + 8;
      svg2.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
      svg2.selectAll("rect.pi-band").data([0]).join("rect").attr("class", "pi-band").attr("x", x(0)).attr("y", top - 4).attr("width", x(2) - x(0)).attr("height", ROWS.length * rowH + 4);
      const ticks = [0, 10, 20, 30, 40, 50, 60, 70];
      svg2.selectAll("line.pi-grid").data(ticks).join("line").attr("class", "pi-grid").attr("x1", (d) => x(d)).attr("x2", (d) => x(d)).attr("y1", top - 4).attr("y2", H - 8);
      svg2.selectAll("text.pi-ax").data(ticks).join("text").attr("class", "pi-ax").attr("text-anchor", "middle").attr("x", (d) => x(d)).attr("y", 12).text((d) => (d === 70 ? "70 pts" : d));
      svg2.selectAll("line.pi-rule").data(ROWS).join("line").attr("class", "pi-rule").attr("x1", 0).attr("x2", W).attr("y1", (r) => yb(r[0]) + rowH).attr("y2", (r) => yb(r[0]) + rowH);
      svg2.selectAll("text.pi-rl").data(ROWS).join("text").attr("class", "pi-rl").attr("x", 0).attr("y", (r) => yb(r[0]) + rowH / 2 + 4).text((r) => (narrow ? r[2] : r[1]));
      const dots = svg2.selectAll("g.pi-dot").data(pts, (p) => p.conf + p.key).join((e) => {
        const g = e.append("g").attr("class", "pi-dot");
        g.append("circle").attr("class", "pi-hit").attr("r", 12);
        g.append("circle").attr("class", "pi-c");
        g.append("text").attr("class", "pi-dl").attr("x", 10).attr("y", 4);
        return g;
      });
      dots.on("pointerenter", (ev, p) => showTip(ev, `<b>${p.conf} · ${esc(p.pos)}</b><br>${esc(p.cands[0].n)} beat ${esc(p.cands[1].n)} by ${num(p.margin)} votes<br>${(p.gap * 100).toFixed(1)} points of ${num(p.tot)}`))
        .on("pointermove", moveTip).on("pointerleave", hideTip);
      dots.attr("transform", (p) => `translate(${x(p.gap * 100)},${yb(p.key) + rowH / 2})`);
      dots.classed("on", (p) => p.conf === cur);
      dots.filter((p) => p.conf === cur).raise();
      dots.select("circle.pi-c").transition().duration(animate ? DUR : 0).attr("r", (p) => (p.conf === cur ? 6.5 : 5));
      dots.select("text.pi-dl").text((p) => (p.conf === cur ? `${num(p.margin)} votes` : ""))
        .attr("text-anchor", (p) => (x(p.gap * 100) > W - 90 ? "end" : "start")).attr("x", (p) => (x(p.gap * 100) > W - 90 ? -10 : 10));
      root.querySelector(".pi-yr").textContent = cur;
      const none = !pts.some((p) => p.conf === cur);
      d3.select(box2).selectAll("p.pi-none").data(none ? [0] : []).join("p").attr("class", "pi-none").text(`No race in ${cur} went to a vote with a published count, so ${cur} has no black dots.`);
    }

    // ---------- the same people across conferences ----------
    const P = new Map();
    C.forEach((c) => c.races.forEach((r) => r.c.forEach((x, i) => { if (!P.has(x[0])) P.set(x[0], {}); P.get(x[0])[c.id] = { pos: r.pos, v: x[1], won: i === 0, nc: !!r.nocount, lost: x[1] == null || i === 0 ? null : r.c[0][1] - x[1] }; })));
    const multi = [...P.entries()].filter(([, v]) => Object.keys(v).length > 1).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length || a[0].localeCompare(b[0]));
    const years = C.map((c) => c.id).slice().reverse();
    root.querySelector(".pi-car-sec").innerHTML = `<h2>Same faces, different races</h2><p>Everyone who stood for a top post at more than one of these conferences. Bold means they won.</p>
      <div class="pi-scroll"><table class="pi-car"><thead><tr><th>Person</th>${years.map((y) => `<th>${y}</th>`).join("")}</tr></thead><tbody>${multi.map(([n, v]) => `<tr><td><span class="pi-cp">${PH[n] ? `<img src="${esc(PH[n])}" alt="" width="32" height="32" loading="lazy">` : `<i>${esc(initials(n))}</i>`}<b>${esc(n)}</b></span></td>${years.map((y) => { const x = v[y]; return `<td>${x ? `<span class="${x.won ? "w" : "l"}">${esc(x.pos)}</span><small>${x.v == null ? (x.nc ? (x.won ? "won, count not published" : "lost, count not published") : "unopposed") : num(x.v) + " votes" + (x.won ? "" : ` · lost by ${num(x.lost)}`)}</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;

    const CR = D.photoCredits || [];
    if (CR.length) root.querySelector(".pi-car-sec").insertAdjacentHTML("beforeend", `<p class="pi-credit">Photos: Preamble, and Wikimedia Commons: ${CR.map((c) => `<a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.n)}</a> (${esc(c.a)}, ${esc(c.l)})`).join("; ")}. Shown in black and white.</p>`);
    drawRaces(false); drawGaps(false);
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".pi-tabs button"); if (!b || b.dataset.c === cur) return;
      root.querySelectorAll(".pi-tabs button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      cur = b.dataset.c; drawRaces(true); drawGaps(true);
    });
    let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { drawRaces(false); drawGaps(false); }, 120); });
  }).catch((err) => { console.error(err); root.innerHTML = '<p class="pi-load">Party Intelligence could not load. Please refresh the page.</p>'; });
})();
