/* My Preamble: the trackers a signed-in reader follows (with what's new since their last visit there) and the
   stories they saved. Follows and saves come from window.PreMe (js/auth.js); tracker data from HomeData (js/beta-data.js). */
(() => {
  const box = document.getElementById("my"); if (!box || !window.PreMe) return;
  const M = window.PreMe;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let D = null;
  const when = (r) => String(r.t || (r.d ? r.d + "T23:59" : ""));
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Johannesburg" }); };
  // a report's own time is South African; a follow's "seen" is UTC: compare both as instants
  const t = (s) => { if (!s) return 0; const x = /[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : s + "+02:00"; const n = Date.parse(x); return isNaN(n) ? 0 : n; };

  function trackerFor(url) { return D && D.trackers.find((x) => x.url === url); }

  function render() {
    const u = M.user();
    if (!M.known()) { box.innerHTML = `<p class="my-sub">Loading…</p>`; return; }
    if (!u) {
      box.innerHTML = `<div class="my-in"><p>Sign in with Google or Microsoft to follow trackers and save stories. Your list stays with your account, so it’s there on any phone or computer you sign in on.</p><button type="button" class="my-go">Sign in</button></div>`;
      box.querySelector(".my-go").onclick = () => M.signIn();
      return;
    }
    const P = M.prefs(), F = P.follows || {}, S = P.saves || {};
    const face = u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc((u.displayName || u.email || "?").trim()[0].toUpperCase());
    let html = `<div class="my-who"><span class="my-av">${face}</span><div><b>${esc(u.displayName || "Signed in")}</b><small>${esc(u.email || "")}</small></div><button type="button" class="my-out">Sign out</button></div>`;

    // following
    const fk = Object.keys(F).sort((a, b) => String(F[b].at).localeCompare(String(F[a].at)));
    html += `<section class="my-sec"><h2>Following</h2><p class="my-sub">${fk.length ? "New reports since you last opened each tracker." : ""}</p>`;
    if (!fk.length) {
      html += `<div class="my-empty">You’re not following anything yet. Tap <b>Follow</b> on a tracker or a home page story, or start here:</div>`;
      if (D) {
        const sug = D.trackers.filter((x) => x.reports && x.reports.length).map((x) => ({ x, last: Math.max(...x.reports.map((r) => t(when(r)))) })).sort((a, b) => b.last - a.last).slice(0, 6);
        html += `<div class="my-sug">${sug.map(({ x }) => `<button type="button" class="fl-b sm" data-fk="${esc(x.url)}" data-fn="${esc(x.name)}"></button><a class="my-x" href="${esc(x.url)}">${esc(x.short || x.name)}</a>`).join("")}</div>`;
      }
    } else {
      html += `<ul class="my-list">${fk.map((k) => {
        const f = F[k], tr = trackerFor(k), seen = t(f.seen || f.at);
        const rs = tr ? tr.reports.slice().sort((a, b) => t(when(b)) - t(when(a))) : [];
        const fresh = rs.filter((r) => t(when(r)) > seen), top = fresh[0] || rs[0];
        const n = fresh.length;
        const pill = !tr ? "" : n ? `<span class="my-n">${n} new since your last visit</span>` : `<span class="my-n zero">Nothing new since ${day(f.seen || f.at)}</span>`;
        const latest = top ? `<span class="my-h">${n ? "Latest" : "Last report"}: <a href="${esc(top.url)}" target="_blank" rel="noopener">${esc(top.h)}</a> · ${esc(top.src || "")}</span>` : "";
        return `<li><div><a class="my-t" href="${esc(k)}">${esc((tr && tr.name) || f.n || k)}</a>${pill}${latest}</div><button type="button" class="fl-b sm" data-fk="${esc(k)}" data-fn="${esc((tr && tr.name) || f.n || k)}"></button></li>`;
      }).join("")}</ul>`;
    }
    html += `</section>`;

    // saved
    const sk = Object.keys(S).sort((a, b) => String(S[b].at).localeCompare(String(S[a].at)));
    html += `<section class="my-sec"><h2>Saved stories</h2><p class="my-sub"></p>`;
    html += sk.length ? `<ul class="my-list">${sk.map((id) => { const s = S[id]; return `<li><div><span class="my-c">${esc(s.cat || "")}</span><a class="my-t" href="${esc(s.href || "#")}">${esc(s.h || "Saved story")}</a><span class="my-h">Saved ${day(s.at)}</span></div><button type="button" class="my-x" data-unsave="${esc(id)}">Remove</button></li>`; }).join("")}</ul>`
      : `<div class="my-empty">No saved stories yet. Tap the bookmark next to <b>Share story</b> on any tracker to save it here.</div>`;
    html += `</section>`;
    box.innerHTML = html;
    box.querySelector(".my-out").onclick = () => M.signOut();
    box.querySelectorAll("[data-unsave]").forEach((b) => (b.onclick = () => M.set({ saves: { [b.dataset.unsave]: null } }).catch(() => {})));
    document.dispatchEvent(new Event("preme:paint")); // let js/follow.js draw the Follow buttons
  }

  document.addEventListener("preme:change", render);
  M.whenKnown().then(render); render();
  (window.HomeData ? HomeData() : Promise.reject()).then((d) => { D = d; render(); }).catch(() => {});
})();
