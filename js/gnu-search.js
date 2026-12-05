// GNU News Tracker: after the tracker's own search runs, add web results on the GNU from Exa,
// through the Apps Script relay in google-apps-script/gnu-search.gs (the Exa key lives there, never here).
(function () {
  "use strict";
  // Paste the Apps Script web app URL here after deploying google-apps-script/gnu-search.gs
  const GNU_SEARCH_URL = "";
  if (!GNU_SEARCH_URL) return;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : ""; };
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const memo = new Map();
  let seq = 0;

  function web(box, q) {
    const mine = ++seq;
    const sec = document.createElement("div");
    sec.className = "gx-web";
    sec.innerHTML = `<p class="gx-h">More on the GNU from across the web <span>· search by Exa</span></p><p class="gx-wait">Searching the web…</p>`;
    box.appendChild(sec);
    const got = memo.get(q.toLowerCase()) || fetch(GNU_SEARCH_URL + "?q=" + encodeURIComponent(q)).then((r) => r.json());
    memo.set(q.toLowerCase(), got);
    got.then((d) => {
      if (mine !== seq || !sec.isConnected) return;
      const rs = (d && d.ok && d.results) || [];
      if (!d || !d.ok) { memo.delete(q.toLowerCase()); sec.querySelector(".gx-wait").textContent = "Web search isn’t available right now. Please try again later."; return; }
      if (!rs.length) { sec.querySelector(".gx-wait").textContent = "No web results on the GNU for that. Try a minister, party or policy."; return; }
      sec.innerHTML = `<p class="gx-h">More on the GNU from across the web <span>· search by Exa</span></p><ol class="gx-res">${rs.map((r) =>
        `<li><a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a><span class="gx-m">${[host(r.u), day(r.d)].filter(Boolean).map(esc).join(" · ")}</span>${r.h ? `<q class="gx-q">${esc(r.h)}</q>` : ""}</li>`).join("")}</ol>
        <p class="gx-fine">Web results come from Exa and link to the publishers. The quoted lines are from each page. Preamble hasn’t checked them.</p>`;
    }).catch(() => { memo.delete(q.toLowerCase()); if (mine === seq && sec.isConnected) sec.querySelector(".gx-wait").textContent = "Web search isn’t available right now. Please try again later."; });
  }

  const start = () => {
    const box = document.getElementById("pnt-results"), input = document.getElementById("ed-ask-in");
    if (!box || !input) return false;
    // the tracker writes its own results into the box; each time it does, add the web results under them
    new MutationObserver(() => {
      if (box.hidden || !box.firstChild || box.querySelector(".gx-web")) return;
      const q = input.value.trim();
      if (q.length > 1) web(box, q);
    }).observe(box, { childList: true });
    return true;
  };
  if (!start()) addEventListener("DOMContentLoaded", start);
})();
