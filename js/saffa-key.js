// SAFFA: Key South Africans abroad, grouped by industry. Each industry is a board led by the person named in the most
// articles in the past 7 days, with their latest headline and the faces of everyone else in it; tap a board to open
// the full ranked list under its row. People (and their industry, "ind") come from data/saffa-key.json and their
// articles from data/saffa-key-news.json (written hourly by tools/saffa-news.rb from Google News RSS).
(function () {
  const box = document.querySelector(".sf-key-people");
  if (!box) return;
  const grid = box.querySelector(".sf-kp-grid"), pills = box.querySelector(".sf-kp-pills");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (t) => {
    const m = Math.round((Date.now() - new Date(t)) / 60000);
    if (!(m >= 0)) return "";
    if (m < 60) return m <= 1 ? "just now" : m + " min ago";
    const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
    const d = Math.round(h / 24); if (d < 7) return d === 1 ? "yesterday" : d + " days ago";
    const old = Date.now() - new Date(t) > 300 * 864e5; // more than about a year back: say which year
    return new Date(t).toLocaleDateString("en-ZA", old ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" });
  };
  const ini = (p) => p.n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  const face = (p, c) => p.img ? `<img class="${c}" src="${esc(c === "sf-ib-ph" ? p.img : (window.thumb || String)(p.img))}" alt="" loading="lazy">` : `<i class="${c} sf-ib-ini" aria-hidden="true">${esc(ini(p))}</i>`;
  const CN = { us: "United States", gb: "United Kingdom", es: "Spain", ch: "Switzerland", il: "Israel", za: "South Africa", nl: "Netherlands", de: "Germany", fr: "France", ae: "United Arab Emirates", au: "Australia", ca: "Canada" };
  const flag = (p) => p.cc ? `<img loading="lazy" decoding="async" class="sf-ib-flag" src="assets/flags/${esc(p.cc)}.png" alt="${esc(CN[p.cc] || "")}" title="Lives in ${esc(p.lives)}">` : "";
  const born = (p) => p.born && !/^not confirmed$/i.test(p.born) ? `<i class="sf-kp-born">Born in ${esc(p.born.split(";")[0].trim())}</i>` : "";
  const ALL = "Everywhere";
  const REG = ["North America", "Europe", "Australia & Oceania", "Middle East & Asia", "Africa", "South America"];
  const IND = ["Tech & investing", "Business & finance", "Film & TV", "Music", "Sport", "Books, ideas & public life"];
  // Australia & Oceania, Middle East & Asia and Africa are for subscribers: blurred, with a subscribe prompt over them
  const LOCKED = ["Australia & Oceania", "Middle East & Asia", "Africa"];
  const subscribed = () => { try { return !!((window.PRE && PRE.me().email) || localStorage.getItem("pre-signed") === "1"); } catch (e) { return false; } };

  Promise.all([fetch("data/saffa-key.json").then((r) => r.json()), fetch("data/saffa-key-news.json").then((r) => r.json()).catch(() => ({ people: {}, week: {} }))])
    .then(([P, N]) => {
      const arts = (p) => ((N.people || {})[p.id] || []).slice().sort((a, b) => (b.t || "").localeCompare(a.t || ""));
      const week = (p) => (N.week || {})[p.id] ?? 0; // articles naming them in the past 7 days
      const by = Object.fromEntries(P.map((p) => [p.id, p]));
      const rank = (a, b) => week(b) - week(a) || ((arts(b)[0] || {}).t || "").localeCompare((arts(a)[0] || {}).t || "");
      let reg = ALL, open = null, who = null;

      const pool = () => P.filter((p) => reg === ALL ? (subscribed() || !LOCKED.includes(p.region)) : p.region === reg);
      const groups = () => {
        const ps = pool();
        return IND.map((g) => ({ g, ps: ps.filter((p) => (p.ind || "Business & finance") === g).sort(rank) }))
          .filter((x) => x.ps.length)
          .map((x) => ({ ...x, n: x.ps.reduce((s, p) => s + week(p), 0) }))
          .sort((a, b) => b.n - a.n || b.ps.length - a.ps.length);
      };
      const latest = (a, cls) => a ? `<p class="${cls}"><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.h)}</a></p><p class="sf-ib-src">${esc(a.src)}${a.t ? " · " + esc(ago(a.t)) : ""}</p>` : "";

      const board = ({ g, ps, n }) => {
        const t = ps[0], w = week(t), a = arts(t)[0], rest = ps.slice(1);
        return `<div class="sf-ib-card" role="button" tabindex="0" data-g="${esc(g)}" aria-expanded="${open === g}">
          <div class="sf-ib-k"><b>${esc(g)}</b><span>${n ? `${n} ${n === 1 ? "article" : "articles"} this week` : "No articles this week"}</span></div>
          <div class="sf-ib-top">${face(t, "sf-ib-ph")}<div><h3>${esc(t.n)}${flag(t)}</h3><small>${esc(t.role)}</small>${born(t)}<span class="sf-ib-lt">${w ? `${w} ${w === 1 ? "article" : "articles"} in 7 days` : a ? `Last article ${esc(ago(a.t))}` : "No coverage found"}</span></div></div>
          ${latest(a, "sf-ib-hl")}
          <div class="sf-ib-more">${rest.length ? `<span class="sf-ib-fc">${rest.slice(0, 6).map((p) => face(p, "sf-ib-mini")).join("")}</span><span class="sf-ib-go">${rest.length} more ›</span>` : `<span class="sf-ib-go">See coverage ›</span>`}</div>
        </div>`;
      };
      const row = (p, i) => {
        const a = arts(p), w = week(p), on = who === p.id;
        return `<div class="sf-ib-row${w ? "" : " sf-ib-z"}">
          <button type="button" class="sf-ib-rb" data-k="${esc(p.id)}" aria-expanded="${on}"><span class="sf-ib-rk">${i + 1}</span>${face(p, "sf-ib-rph")}<span class="sf-ib-rt"><b>${esc(p.n)}${flag(p)}</b><small>${esc(p.role)}</small>${born(p)}</span><em title="${w ? `Articles naming ${esc(p.n)} in the past 7 days` : "No articles in the past 7 days"}">${w}</em></button>
          ${a[0] && !on ? `<p class="sf-ib-rh"><span>${esc(a[0].src)}, ${esc(ago(a[0].t))}:</span> <a href="${esc(a[0].url)}" target="_blank" rel="noopener">${esc(a[0].h)}</a></p>` : ""}
          ${on ? (a.length ? `<ol class="sf-kp-list sf-ib-list">${a.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.h)}</a><span>${esc(x.src)}${x.t ? " · " + esc(ago(x.t)) : ""}</span></li>`).join("")}</ol>` : `<p class="sf-kp-none">No news coverage found.</p>`) : ""}
        </div>`;
      };
      const drawer = ({ g, ps }) => `<div class="sf-ib-open" role="region" aria-label="${esc(g)}"><div class="sf-ib-k"><b>${esc(g)} · ${ps.length} ${ps.length === 1 ? "person" : "people"}</b><button type="button" class="sf-ib-x">Close ✕</button></div>${ps.map(row).join("")}</div>`;

      const render = () => {
        pills.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", b.dataset.reg === reg));
        const G = groups();
        if (!G.length) { grid.innerHTML = `<p class="sf-kp-empty">No one from this region yet.</p>`; return; }
        if (open && !G.some((x) => x.g === open)) open = null;
        const ps = G.flatMap((x) => x.ps), hidden = reg === ALL && !subscribed() ? P.length - ps.length : 0;
        grid.innerHTML = `<div class="sf-ib-grid">${G.map(board).join("")}</div>
          ${hidden ? `<p class="sf-ib-note">${hidden} more in Australia &amp; Oceania, the Middle East &amp; Asia and Africa for subscribers. Pick one of those regions above to subscribe. It’s free.</p>` : ""}
          ${ps.some((p) => p.credit && p.img) ? `<p class="sf-kp-credit">Photos: ${ps.filter((p) => p.credit && p.img).map((p) => `${esc(p.n)}, ${esc(p.credit)}`).join("; ")}.</p>` : ""}`;
        // the open board's list goes under the row its board sits in
        const card = open && grid.querySelector(`.sf-ib-card[data-g="${CSS.escape(open)}"]`);
        if (card) {
          const cards = [...grid.querySelectorAll(".sf-ib-card")], top = card.offsetTop;
          const last = cards.filter((c) => Math.abs(c.offsetTop - top) < 4).pop();
          last.insertAdjacentHTML("afterend", drawer(G.find((x) => x.g === open)));
        }
      };

      const draw = () => {
        render();
        const lock = LOCKED.includes(reg) && !subscribed() && !!grid.querySelector(".sf-ib-card");
        grid.classList.toggle("sf-kp-locked", lock);
        if (!lock) return;
        const n = P.filter((p) => p.region === reg).length;
        grid.insertAdjacentHTML("beforeend", `<div class="sf-kp-lock"><p><b>See South Africans in ${esc(reg)}</b><span>${n} ${n === 1 ? "person" : "people"} here. This region is for Preamble subscribers. It’s free.</span></p><button type="button">Subscribe to see</button></div>`);
        grid.querySelector(".sf-kp-lock button").onclick = async () => {
          if (!window.PRE) return;
          const v = await PRE.ask({ title: "Subscribe to see more of SAFFA", note: `South Africans in ${reg} and the other regions are for Preamble subscribers. It’s free.`,
            fields: [{ name: "email", label: "Email address", type: "email", auto: "email" }], button: "Subscribe and see" });
          if (!v) return;
          PRE.send({ email: v.email, page: location.pathname + "#key-south-africans" }).catch(() => {});
          PRE.remember({ email: v.email });
          try { localStorage.setItem("pre-signed", "1"); } catch (e) {}
          draw();
        };
      };

      pills.innerHTML = [ALL, ...REG].map((r) => {
        const n = r === ALL ? P.length : P.filter((p) => p.region === r).length;
        return n ? `<button type="button" role="tab" data-reg="${esc(r)}" aria-selected="false">${esc(r)} <small>${n}</small></button>` : "";
      }).join("");
      pills.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; reg = b.dataset.reg; open = who = null; draw(); b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); });
      const toggle = (g) => {
        open = open === g ? null : g; who = null; draw();
        const el = grid.querySelector(open ? ".sf-ib-open" : `.sf-ib-card[data-g="${CSS.escape(g)}"]`);
        if (el && el.getBoundingClientRect().top > innerHeight - 120) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      grid.addEventListener("click", (e) => {
        if (e.target.closest("a")) return; // headlines open the article
        if (e.target.closest(".sf-ib-x")) { const g = open; open = null; draw(); const c = grid.querySelector(`.sf-ib-card[data-g="${CSS.escape(g)}"]`); if (c) c.scrollIntoView({ block: "nearest" }); return; }
        const r = e.target.closest(".sf-ib-rb"); if (r) { who = who === r.dataset.k ? null : r.dataset.k; draw(); return; }
        const c = e.target.closest(".sf-ib-card"); if (c) toggle(c.dataset.g);
      });
      grid.addEventListener("keydown", (e) => { const c = e.target.closest(".sf-ib-card"); if (c && e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(c.dataset.g); } });
      let cols = 0; // a different number of boards per row moves the open list: redraw
      addEventListener("resize", () => { const n = getComputedStyle(grid.querySelector(".sf-ib-grid") || grid).gridTemplateColumns.split(" ").length; if (cols && n !== cols && open) draw(); cols = n; });
      draw();
    })
    .catch(() => { box.hidden = true; });
})();
