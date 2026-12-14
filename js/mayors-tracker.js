const OLOGO_MT = {"702": "702", "The Guardian": "guardian", "Guardian": "guardian", "Vanguard": "vanguard", "Berea Mail": "bereamail", "GroundUp": "groundup", "groundup.org.za": "groundup", "KAYA 959": "kaya", "Kaya 959": "kaya", "Kaya FM": "kaya", "BD": "businessday", "Business Day": "businessday", "Daily Maverick": "dailymaverick", "News24": "news24", "EWN": "ewn", "IOL": "iol", "The Common Sense": "thecommonsense", "The Citizen": "citizen", "Sunday World": "sundayworld", "Sowetan": "sowetan", "TimesLIVE": "timeslive", "Sunday Times": "sundaytimes", "Financial Mail": "financialmail", "Mail & Guardian": "mailguardian", "eNCA": "enca", "SABC News": "sabcnews", "CapeTalk": "capetalk", "BusinessTech": "businesstech", "BizNews": "biznews", "Bloomberg": "bloomberg", "Reuters": "reuters", "Financial Times": "financialtimes", "The Economist": "theeconomist", "Al Jazeera": "aljazeera", "BBC": "bbc", "The South African": "thesouthafrican", "Rapport": "rapport", "Netwerk24": "netwerk24", "Briefly News": "briefly", "Die Papier": "diepapier", "Mining.com.au": "miningcomau", "Newzroom Afrika": "newzroomafrika", "Daily Dispatch": "dailydispatch", "The Witness": "witness", "Cape Times": "capetimes", "The Mercury": "mercury", "Semafor": "semafor", "Newsweek": "newsweek", "AFP": "afp", "AP": "ap", "The Africa Report": "theafricareport", "Jacaranda FM": "jacarandafm", "Daily Sun": "dailysun", "Beeld": "beeld", "Power 98.7": "power987", "Frank Dialogue": "frankdialogue", "CNBC Africa": "cnbcafrica", "ST": "sundaytimes", "DM": "dailymaverick"};
// Mayors Tracker (preview): what outlets report about the eight metro mayors, grouped into one story per metro like
// the Coalitions Tracker. Data: data/mayors-tracker.json (headlines are each outlet's own; summaries Preamble's).
// Built on the Presidency Tracker's page (same classes, css/presidency.css). The bar under the menu links the Mayors
// page and this tracker.
(function () {
  "use strict";
  const root = document.querySelector(".pr-root"); if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const longDay = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${LONG[m - 1]} ${y}`; };
  const logo = (r) => ((r.logo || OLOGO_MT[r.src] || (window.PRAIL_LOGOS || {})[r.src]) ? `<img loading="lazy" class="pr-logo" src="assets/logos-sm/${esc(r.logo || OLOGO_MT[r.src] || (window.PRAIL_LOGOS || {})[r.src])}.png" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<b class="pr-src">${esc(r.src)}</b>`);
  // "today", "yesterday", "3 days ago" or "12 Nov" for a report date (dates are days, not times)
  const ago = (d) => { const t = new Date(d + "T12:00:00+02:00"), now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : day(d); };
  // "2 hours ago", "yesterday", "3 days ago" for a timestamp
  const agoT = (iso) => { const h = (Date.now() - Date.parse(iso)) / 36e5; return h < 1 ? "under an hour ago" : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago` : ago(iso.slice(0, 10)); };
  const initials = (n) => n.replace(/^Cllr\.?\s+/i, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const face = (x, cls) => (x.img ? `<img${cls ? ` class="${cls}"` : ""} src="${esc((window.thumb || String)(x.img))}" alt="${esc(x.n)}" loading="lazy">` : `<i class="pr-ini${cls ? " " + cls : ""}" aria-hidden="true">${initials(x.n)}</i>`);
  const scopeOf = () => "all"; // the bar under the menu links Mayors and Mayors Tracker; no coverage filter here
  const keep = (r, s) => s === "all" || (s === "intl") === (r.scope === "International");

  fetch("data/mayors-tracker.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const R = new Map(D.reports.map((r) => [r.id, r]));
    const updated = (st) => st.r.map((id) => R.get(id).d).sort().pop();

    // Voices: who covers the Presidency, South African and international, each in its own group
    // each card: their articles about the President in the last 7 days, and how long ago the latest came out
    // a list of reports or articles: outlet logo, date and headline, linking to the original
    const cov = (rs, keep) => `<ul class="pr-cov">${(keep === true ? rs : rs.slice().sort((a, b) => (b.t || b.d).localeCompare(a.t || a.d))).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta">${logo(r)}${r.scope === "International" ? '<span class="pl-intlw"><i class="pl-intl">International</i><span class="pl-i" data-note="intl" role="button" tabindex="0" aria-label="About international outlets" aria-haspopup="dialog">i</span></span>' : ""}<time>${day(r.d)}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
    const vcard = (v) => {
      const card = `${face(v)}<span><b class="pr-vnm">${esc(v.n)}${v.flag ? `<img loading="lazy" class="pr-vflag" src="assets/flags/${v.flag[0]}.png" alt="${esc(v.flag[1])}" title="${esc(v.o)} · ${esc(v.flag[1])}">` : ""}${(v.logo || OLOGO_MT[v.o]) ? `<img loading="lazy" class="pr-vlogo" src="assets/logos-sm/${esc(v.logo || OLOGO_MT[v.o])}.png" alt="${esc(v.o)}" title="${esc(v.o)}">` : ""}</b><span>${esc(v.o || v.role)}</span>${v.last ? `<i class="pl-vlast pr-last">Latest ${agoT(v.last)}</i>` : ""}${v.latest ? `<span class="pr-vh">${esc(v.latest.h)}</span>` : ""}</span>${v.n7 ? `<em class="pr-cnt" title="Articles in the last 7 days">${v.n7}</em>` : ""}`;
      // tap a voice to open their articles, newest first
      const arts = (v.arts || []).map((x) => ({ ...x, d: x.t.slice(0, 10) }));
      return arts.length ? `<details class="pr-vdet"><summary class="pr-voice">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(arts)}</details>` : `<div class="pr-voice">${card}</div>`;
    };
    const vgroup = (title, list) => list.length ? `<section class="pl-sec pr-voices"><h3 class="pl-sh">${title} <span class="pl-covn">${list.length}</span></h3><div class="pr-vgrid">${list.map((v, i) => (i < 8 ? vcard(v) : vcard(v).replace(/^<(details|div) class="/, '<$1 class="pr-vmore '))).join("")}</div>${list.length > 8 ? `<button type="button" class="pr-vbtn" aria-expanded="false">Show ${list.length - 8} more</button>` : ""}</section>` : "";
    // voices: journalists with an article naming a metro mayor in the last 7 days
    const voices = (s) => {
      const V = D.voices || [], sa = V.filter((v) => v.scope !== "International"), intl = V.filter((v) => v.scope === "International");
      return (s !== "intl" ? vgroup("Voices · South Africa", sa) : "") + (s !== "sa" ? vgroup("Voices · International", intl) : "");
    };
    // ?story=<id> (from Beta's News Events links): open that story once, scroll to it and flash it
    let jumped = false;
    function jumpToStory() {
      const want = new URLSearchParams(location.search).get("story"); if (!want || jumped) return;
      const el = [...document.querySelectorAll("[data-st]")].find((x) => x.dataset.st === want); if (!el) return;
      jumped = true; if (el.tagName === "DETAILS") el.open = true;
      const go = () => scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 90) });
      [500, 1200, 2200].forEach((ms) => setTimeout(() => { if (Math.abs(el.getBoundingClientRect().top - 90) > 40 && !userMoved) go(); }, ms)); // photos above it load late and push it down
      let userMoved = false; ["wheel", "touchstart", "keydown"].forEach((ev) => addEventListener(ev, () => (userMoved = true), { once: true, passive: true }));
      requestAnimationFrame(() => { go();
        el.style.transition = "box-shadow .4s, background-color .4s"; el.style.boxShadow = "0 0 0 3px #8cc4e4"; el.style.backgroundColor = "rgba(140,196,228,.12)";
        setTimeout(() => { el.style.boxShadow = ""; el.style.backgroundColor = ""; }, 2200); });
    }
    function render() {
      const s = scopeOf();
      const reps = D.reports.filter((r) => keep(r, s)).sort((a, b) => b.d.localeCompare(a.d));
      const outlets = [...new Set(reps.map((r) => r.src))];
      const stories = D.stories.map((st) => ({ ...st, rs: st.r.map((id) => R.get(id)).filter((r) => keep(r, s)) })).filter((st) => st.rs.length)
        .sort((a, b) => b.rs.length - a.rs.length || updated(b).localeCompare(updated(a))); // the most-reported story leads, then the newest
      const P = null;
      const brief = (st) => `<ul class="pr-brief">${st.brief.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`;
      const [lead, ...rest] = stories;
      // the metro mayors and the mayor's team: the shared row of faces with a profile panel (js/people-rail.js)
      const when = (r) => { const t = r.t || r.d; return t.length > 10 ? agoT(t) : ago(t); };
      const people = window.PRail((D.mayors || []).map((x) => ({ ...x, role: x.role + (x.party ? ` · ${x.party}` : ""), short: x.role.replace(/^Mayor of /, ""), rs: reps.filter((r) => (r.who || []).includes(x.k)) })), { title: "The metro mayors", list: cov, when, label: "The metro mayors" });
      const team = D.team && (D.team.people || []).length ? window.PRail(D.team.people.map((x, i) => ({ ...x, k: x.k || "t" + i, role: x.role + (x.party ? ` · ${x.party}` : ""), short: x.short || x.role.replace(/^MMC for /, "").split(" and ")[0], rs: (x.arts || []).map((a) => ({ ...a, d: a.d || a.t.slice(0, 10) })) })),
        { title: esc(D.team.title), sub: `<p class="pl-gsub">${new Set(D.team.people.flatMap((x) => (x.arts || []).map((r) => r.h))).size} articles in the past 30 days${D.team.note ? ` · ${esc(D.team.note)}` : ""}</p>`, list: cov, when, unit: "article", label: D.team.title }) : "";
      const former = "" && (D.former || []).length ? `<h3 class="pl-sh pr-keyh">Former presidents</h3><div class="pr-people pr-former">${D.former.map((x) => {
        const arts = (x.arts || []).map((a) => ({ ...a, d: a.d || a.t.slice(0, 10) }));
        const last = arts.map((a) => a.t).sort().pop();
        const card = `${face(x)}<span><b>${esc(x.n)}</b><span>${esc(x.role)}${x.note ? ` · ${esc(x.note)}` : ""}</span>${last ? `<i class="pl-vlast pr-last">Latest ${agoT(last)}</i>` : ""}</span><em class="pr-cnt" title="Recent articles">${arts.length}</em>`;
        return arts.length ? `<details class="pr-pdet"><summary class="pr-pres">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(arts)}</details>` : `<div class="pr-pres">${card}</div>`;
      }).join("")}</div>` : "";
      root.innerHTML = `
        <header class="pl-ed pr-ed">
          <h1 class="pl-date">Mayors Tracker<span class="pl-infow"><button type="button" class="pl-info" aria-expanded="false" aria-controls="pr-infopop" aria-label="About the Mayors Tracker">i</button><span class="pl-infopop" id="pr-infopop" role="note" hidden>Preamble’s Mayors Tracker gathers reporting on the mayors of South Africa’s eight metros, elected by the new councils after the 2026 local elections, from established news outlets. It groups each metro’s reports into one story, writes a short summary, and links back to every original article. Headlines are each outlet’s own. None of these journalists write for Preamble, and this is not an official municipal page.</span></span></h1>
          <p class="pl-asof">Updated ${longDay(D.updated)} · ${reps.length} reports from ${outlets.length} outlets</p>
        </header>
        ${lead ? `<article class="pr-lead" data-st="${esc(lead.id)}">
          <p class="pl-cat">${esc(lead.cat)} <span>updated ${day(updated(lead))}</span></p>
          <h2>${esc(lead.h)}</h2>
          <p class="pl-dek">${esc(lead.dek)}</p>
          <section class="pl-brief"><h2>In brief</h2>${brief(lead)}</section>
          ${people}${team}${former}
          <h3 class="pl-sh pr-sh">Coverage</h3>${cov(lead.rs)}
        </article>` : `${people}${team}${former}<p class="po-note">No reports in this view yet.</p>`}
        ${voices(s)}
        ${rest.length ? `<section class="pl-sec"><h3 class="pl-sh">More stories</h3>${rest.map((st) => `<details class="pr-story" data-st="${esc(st.id)}"><summary><span class="pl-cat">${esc(st.cat)} <span>updated ${day(updated(st))} · ${st.rs.length} ${st.rs.length === 1 ? "report" : "reports"}</span></span><b>${esc(st.h)}</b><span class="pr-dek">${esc(st.dek)}</span></summary>${brief(st)}${cov(st.rs)}</details>`).join("")}</section>` : ""}
        <section class="pl-sec"><h3 class="pl-sh">All reports <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps)}</section>`;

    }
    render();
    jumpToStory();
    addEventListener("hashchange", render);
    // the strip under the menu: each metro mayor's face (square, as on the Madlanga page) and name; a tap opens the
    // city's page (its mayoral committee) where there is one, and otherwise jumps to that metro's story and opens it
    const rail = document.querySelector(".my-rail");
    if (rail && (D.mayors || []).length) {
      rail.innerHTML = D.mayors.map((x) => `<a href="${x.page ? esc(x.page) : "#" + esc(x.k)}"${x.page ? "" : ` data-k="${esc(x.k)}"`} title="${esc(x.role)}${x.party ? ` · ${esc(x.party)}` : ""}">${face(x)}<b>${esc(x.n)}</b></a>`).join("");
      rail.addEventListener("click", (e) => {
        const a = e.target.closest("a[data-k]"); if (!a) return;
        e.preventDefault(); // no hash change: that would redraw the page and close the story again
        const st = root.querySelector(`[data-st="${a.dataset.k}"]`); if (!st) return;
        rail.querySelectorAll("a[aria-current]").forEach((x) => x.removeAttribute("aria-current"));
        a.setAttribute("aria-current", "true");
        if (st.tagName === "DETAILS") st.open = true;
        st.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    }
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".pr-vbtn"); if (!b) return;
      const sec = b.closest(".pr-voices"), open = sec.classList.toggle("pr-vall"), n = sec.querySelectorAll(".pr-vmore").length;
      b.setAttribute("aria-expanded", open); b.textContent = open ? "Show fewer" : `Show ${n} more`;
      if (!open) sec.scrollIntoView({ block: "start" });
    });
    // the "i" after the headline
    const iClose = () => root.querySelectorAll(".pl-info[aria-expanded='true']").forEach((b) => { b.setAttribute("aria-expanded", "false"); document.getElementById(b.getAttribute("aria-controls")).hidden = true; });
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".pl-info");
      if (b && root.contains(b)) { const open = b.getAttribute("aria-expanded") === "true"; iClose(); if (!open) { b.setAttribute("aria-expanded", "true"); document.getElementById(b.getAttribute("aria-controls")).hidden = false; } return; }
      if (!e.target.closest(".pl-infopop")) iClose();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") iClose(); });
  }).catch(() => { root.innerHTML = '<p class="po-note">The tracker could not load. Please refresh.</p>'; });
})();
