const OLOGO_PR = {"702": "702", "The Guardian": "guardian", "Guardian": "guardian", "Vanguard": "vanguard", "Berea Mail": "bereamail", "GroundUp": "groundup", "groundup.org.za": "groundup", "newsday.co.za": "newsday", "Newsday": "newsday", "The Herald": "theherald", "SA Jewish Report": "sajewishreport", "PBS": "pbs", "PBS News": "pbs", "JTA": "jta", "SAPeople": "sapeople", "SA People": "sapeople", "SA People News": "sapeople", "ThePrint": "theprint", "Council on Foreign Relations": "cfr", "Dallas News": "dallasnews", "The Dallas Morning News": "dallasnews", "Middle East Eye": "middleeasteye", "The Times of Israel": "timesofisrael", "The Times of India": "timesofindia", "Quartz": "quartz", "TIME": "time", "Business Insider Africa": "businessinsiderafrica", "Fox News": "foxnews", "Associated Press": "ap", "KAYA 959": "kaya", "Kaya 959": "kaya", "Kaya FM": "kaya", "BD": "businessday", "Business Day": "businessday", "Daily Maverick": "dailymaverick", "News24": "news24", "EWN": "ewn", "IOL": "iol", "The Common Sense": "thecommonsense", "The Citizen": "citizen", "Sunday World": "sundayworld", "Sowetan": "sowetan", "TimesLIVE": "timeslive", "Sunday Times": "sundaytimes", "Financial Mail": "financialmail", "Mail & Guardian": "mailguardian", "eNCA": "enca", "SABC News": "sabcnews", "CapeTalk": "capetalk", "BusinessTech": "businesstech", "BizNews": "biznews", "Bloomberg": "bloomberg", "Reuters": "reuters", "Financial Times": "financialtimes", "The Economist": "theeconomist", "Al Jazeera": "aljazeera", "BBC": "bbc", "The South African": "thesouthafrican", "Rapport": "rapport", "Netwerk24": "netwerk24", "Briefly News": "briefly", "Die Papier": "diepapier", "Mining.com.au": "miningcomau", "Newzroom Afrika": "newzroomafrika", "Daily Dispatch": "dailydispatch", "The Witness": "witness", "Cape Times": "capetimes", "The Mercury": "mercury", "Semafor": "semafor", "Newsweek": "newsweek", "AFP": "afp", "AP": "ap", "The Africa Report": "theafricareport", "Jacaranda FM": "jacarandafm", "Daily Sun": "dailysun", "Beeld": "beeld", "Power 98.7": "power987", "Frank Dialogue": "frankdialogue", "CNBC Africa": "cnbcafrica", "ST": "sundaytimes", "DM": "dailymaverick"};
// Presidency Tracker (preview): what South African and international outlets report about the President, grouped into
// stories like the Coalitions Tracker. Data: data/presidency.json (headlines are each outlet's own; summaries Preamble's).
// The bar under the menu filters by All / South Africa / International.
(function () {
  "use strict";
  // countries for the US–SA story's people: a small flag on each key-player circle
  const FLAG_BY_NAME = { "Donald Trump": ["us", "United States"], "Joe Biden": ["us", "United States"], "Kamala Harris": ["us", "United States"], "L. Brent Bozell III": ["us", "United States"], "Reuben E. Brigety II": ["us", "United States"], "Cyril Ramaphosa": ["za", "South Africa"], "Roelf Meyer": ["za", "South Africa"], "Parks Tau": ["za", "South Africa"], "Ronald Lamola": ["za", "South Africa"], "Benjamin Netanyahu": ["il", "Israel"], "Gadi Eisenkot": ["il", "Israel"] };
  const root = document.querySelector(".pr-root"); if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const longDay = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${LONG[m - 1]} ${y}`; };
  const logo = (r) => ((r.logo || OLOGO_PR[r.src] || (window.PRAIL_LOGOS || {})[r.src]) ? `<img loading="lazy" class="pr-logo" src="assets/logos-sm/${esc(r.logo || OLOGO_PR[r.src] || (window.PRAIL_LOGOS || {})[r.src])}.png" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<b class="pr-src">${esc(r.src)}</b>`);
  // "today", "yesterday", "3 days ago" or "12 Nov" for a report date (dates are days, not times)
  const ago = (d) => { const t = new Date(d + "T12:00:00+02:00"), now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : day(d); };
  // "2 hours ago", "yesterday", "3 days ago" for a timestamp
  const agoT = (iso) => { const h = (Date.now() - Date.parse(iso)) / 36e5; return h < 1 ? "under an hour ago" : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago` : ago(iso.slice(0, 10)); };
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const face = (x, cls) => (x.img ? `<img${cls ? ` class="${cls}"` : ""}${x.bg ? ` style="background:${esc(x.bg)}"` : ""} src="${esc((window.thumb || String)(x.img))}" alt="${esc(x.n)}" loading="lazy">` : `<i class="pr-ini${cls ? " " + cls : ""}" aria-hidden="true">${initials(x.n)}</i>`);
  const scopeOf = () => (location.hash === "#international" ? "intl" : location.hash === "#sa" ? "sa" : "all");
  const keep = (r, s) => s === "all" || (s === "intl") === (r.scope === "International");

  fetch(root.dataset.src || "data/presidency.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const R = new Map(D.reports.map((r) => [r.id, r]));
    const updated = (st) => st.r.map((id) => R.get(id).d).sort().pop();

    // Voices: who covers the Presidency, South African and international, each in its own group
    // each card: their articles about the President in the last 7 days, and how long ago the latest came out
    // a list of reports or articles: outlet logo, date and headline, linking to the original
    // a list of reports; with n, only the first n show and the rest open from "Show more"
    const cov = (rs, n) => { const all = rs.slice().sort((a, b) => (b.t || b.d).localeCompare(a.t || a.d)); if (n && all.length > n + 1) return `${covL(all.slice(0, n))}<details class="pr-more"><summary><span class="pr-more-o">Show ${all.length - n} more reports</span><span class="pr-more-c">Show fewer</span></summary>${covL(all.slice(n))}</details>`; return covL(all); };
    const covL = (rs) => `<ul class="pr-cov">${rs.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta">${logo(r)}${r.scope === "International" ? '<span class="pl-intlw"><i class="pl-intl">International</i><span class="pl-i" data-note="intl" role="button" tabindex="0" aria-label="About international outlets" aria-haspopup="dialog">i</span></span>' : ""}<time>${day(r.d)}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
    const vcard = (v) => {
      const card = `${face(v)}<span><b class="pr-vnm">${esc(v.n)}${v.flag ? `<img loading="lazy" class="pr-vflag" src="assets/flags/${v.flag[0]}.png" alt="${esc(v.flag[1])}" title="${esc(v.o)} · ${esc(v.flag[1])}">` : ""}${(v.logo || OLOGO_PR[v.o]) ? `<img loading="lazy" class="pr-vlogo" src="assets/logos-sm/${esc(v.logo || OLOGO_PR[v.o])}.png" alt="${esc(v.o)}" title="${esc(v.o)}">` : ""}</b><span>${esc(v.o || v.role)}</span>${/\b(SABC|BBC)\b/.test(`${v.o || ""} ${v.role || ""}`) ? `<i class="pl-pbpill">Public Broadcaster</i>` : ""}${v.last ? `<i class="pl-vlast pr-last">Latest ${agoT(v.last)}</i>` : ""}${v.latest ? `<span class="pr-vh">${esc(v.latest.h)}</span>` : ""}${v.views7 ? `<span class="pl-ytrow"><i class="pl-ytviews" title="Views on all videos the channel posted in the past 7 days (YouTube channel feed${D.page && D.page.views_checked ? `, ${day(D.page.views_checked)}` : ""})">Views, last 7 days: <b>${esc(v.views7)}</b></i></span>` : ""}</span>${v.n7 ? `<em class="pr-cnt" title="Articles in the last 7 days">${v.n7}</em>` : ""}`;
      // tap a voice to open their articles about the President, newest first
      const arts = (v.arts || []).map((x) => ({ ...x, d: x.t.slice(0, 10) }));
      return arts.length ? `<details class="pr-vdet"><summary class="pr-voice">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(arts)}</details>` : `<div class="pr-voice">${card}</div>`;
    };
    const vgroup = (title, list) => list.length ? `<section class="pl-sec pr-voices"><h3 class="pl-sh">${title} <span class="pl-covn">${list.length}</span></h3><div class="pr-vgrid">${list.map((v, i) => (i < 8 ? vcard(v) : vcard(v).replace(/^<(details|div) class="/, '<$1 class="pr-vmore '))).join("")}</div>${list.length > 8 ? `<button type="button" class="pr-vbtn" aria-expanded="false">Show ${list.length - 8} more</button>` : ""}</section>` : "";
    const voices = (s) => {
      const V = D.voices || [], sa = V.filter((v) => v.scope !== "International"), intl = V.filter((v) => v.scope === "International");
      // tracker pages (SA at WEF): one Voices section with South Africa | International tabs, as on the Coalitions Tracker
      if (D.page && s === "all" && V.length) {
        const none = (w) => `<p class="mk-vnone">No ${w} articles from the voices we follow yet.</p>`;
        const grid = (l) => l.length ? `<div class="pr-vgrid">${l.map(vcard).join("")}</div>` : "";
        // GNU: South African voices under Analysis & commentary | Reporting | Public Broadcaster tabs, as on the Mayors Tracker
        // All (newest first) leads; All and YouTube TV show 8 cards, the rest open from "Show more"
        const grid8 = (l) => l.length ? `<div class="pr-vgrid">${l.map((v, i) => (i < 8 ? vcard(v) : vcard(v).replace(/^<(details|div) class="/, '<$1 class="pr-vmore '))).join("")}</div>${l.length > 8 ? `<button type="button" class="mk-vbtn" aria-expanded="false">Show ${l.length - 8} more</button>` : ""}` : "";
        const beats = (l) => { const T = [["all", "All", l.slice().sort((a, b) => String(b.last || "").localeCompare(String(a.last || "")))], ...[["yt", "YouTube TV"], ["analysis", "Analysis &amp; commentary"], ["reporting", "Reporting"], ["pb", "Public Broadcaster"]].map(([k, t]) => [k, t, l.filter((v) => (v.beat || "reporting") === k)])].filter((t) => t[2].length);
          return `<div class="pl-vtabs" role="tablist">${T.map(([k, t, vs], i) => `<button type="button" role="tab" data-beat="${k}" aria-selected="${i === 0}">${t} <i>${vs.length}</i></button>`).join("")}</div>${T.map(([k, , vs], i) => `<div class="pl-beat mk-beat" data-beat="${k}"${i ? " hidden" : ""}>${k === "all" || k === "yt" ? grid8(vs) : grid(vs)}</div>`).join("")}`; };
        return `<section class="pl-sec pr-voices mk-voices"><h3 class="pl-sh">Voices</h3>
          <div class="mk-sc" role="tablist" aria-label="Voices"><button type="button" role="tab" data-sc="sa" aria-selected="true">South Africa <i>${sa.length}</i></button><button type="button" role="tab" data-sc="intl" aria-selected="false">International <i>${intl.length}</i></button></div>
          <div class="mk-scp" data-sc="sa">${(D.page.beats && sa.length) ? beats(sa) : (grid(sa) || none("South African"))}</div><div class="mk-scp" data-sc="intl" hidden>${grid(intl) || none("international")}</div></section>`;
      }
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
      document.querySelectorAll(".pr-scope a").forEach((a) => (a.dataset.s === s ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      const reps = D.reports.filter((r) => keep(r, s)).sort((a, b) => b.d.localeCompare(a.d));
      const outlets = [...new Set(reps.map((r) => r.src))];
      const stories = D.stories.map((st) => ({ ...st, rs: st.r.map((id) => R.get(id)).filter((r) => keep(r, s)) })).filter((st) => st.rs.length)
        .sort((a, b) => (+b.top || 0) - (+a.top || 0) || b.rs.length - a.rs.length || updated(b).localeCompare(updated(a))); // a story given top: N in the data leads; then the most-reported, then the newest
      const P = D.president;
      const brief = (st) => `<ul class="pr-brief">${st.brief.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`;
      const [lead, ...rest] = stories;
      // Key people and former presidents: the shared row of faces with a profile panel (js/people-rail.js)
      const when = (r) => { const t = r.t || r.d; return t.length > 10 ? agoT(t) : ago(t); };
      const people = window.PRail((D.people || [P, D.deputy, D.minister, ...(D.team || [])]).filter(Boolean).map((x) => ({ ...x, flag: x.flag || (/us-sa-relations/.test(location.pathname) ? FLAG_BY_NAME[x.n] : null) || null, rs: reps.filter((r) => (r.who || []).includes(x.k)) })), { title: (D.page && D.page.peopleTitle) || "Key people", label: (D.page && D.page.peopleTitle) || "Key people", list: covL, when });
      const former = window.PRail((D.former || []).map((x) => ({ ...x, role: x.role + (x.note ? ` · ${x.note}` : ""), short: x.role.split(" of ")[0], rs: (x.arts || []).map((a) => ({ ...a, d: a.d || a.t.slice(0, 10) })) })), { title: "Former presidents", list: covL, when, unit: "article", label: "Former presidents" });
      root.innerHTML = `
        <header class="pl-ed pr-ed">
          ${D.page ? "" : '<img loading="lazy" class="pr-mast" src="assets/presidency/presidential-brief-logo.png" alt="Presidential Brief by Preamble" width="807" height="474">'}
          <h1 class="pl-date">${D.page ? esc(D.page.title) : "The Presidency"}<span class="pl-infow"><button type="button" class="pl-info" aria-expanded="false" aria-controls="pr-infopop" aria-label="About this tracker">i</button><span class="pl-infopop" id="pr-infopop" role="note" hidden>${D.page ? esc(D.page.info) : `Preamble’s Presidency Tracker gathers reporting on President Cyril Ramaphosa, Deputy President Paul Mashatile and the Minister in the Presidency, Khumbudzo Ntshavheni, from established news outlets in South Africa and around the world. It groups reports on the same event into one story, writes a short summary, and links back to every original article. Headlines are each outlet’s own. None of these journalists write for Preamble, and this is not an official Presidency page.`}</span></span></h1>
          <p class="pl-asof">Updated ${longDay(D.updated)} · ${reps.length} reports from ${outlets.length} outlets</p>
        </header>
        ${lead ? `<article class="pr-lead" data-st="${esc(lead.id)}">
          <p class="pl-cat">${esc(lead.cat)} <span>updated ${day(updated(lead))}</span></p>
          <h2>${esc(lead.h)}</h2>
          <p class="pl-dek">${esc(lead.dek)}</p>
          <section class="pl-brief"><h2>In brief</h2>${brief(lead)}</section>
          ${D.page ? (() => { const id = (D.page.key || "wef") + "-" + lead.id, pg = (location.pathname.split("/").pop() || "sa-wef.html"); return `<div class="ls-bar ls-lead" data-id="${esc(id)}" data-url="https://preamble.co.za/${esc(pg)}" data-text="${esc([lead.h, lead.dek, (lead.brief || []).length ? "In brief. " + lead.brief.map((b) => (/[.!?…’'"]$/.test(b) ? b : b + ".")).join(" ") : ""].filter(Boolean).join(" \n"))}"><button type="button" class="sv-btn ls-ic" data-id="${esc(id)}" data-h="${esc(lead.h)}" data-cat="${esc(D.page.title)}" data-href="${esc(pg)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span></span></button></div>`; })() : ""}
          ${people}${former}
          <h3 class="pl-sh pr-sh">Coverage</h3>${cov(lead.rs, 3)}
        </article>` : `${people}${former}<p class="po-note">No reports in this view yet.</p>`}
        ${voices(s)}
        ${rest.length ? `<section class="pl-sec"><h3 class="pl-sh">More stories</h3>${rest.map((st) => `<details class="pr-story" data-st="${esc(st.id)}"><summary><span class="pl-cat">${esc(st.cat)} <span>updated ${day(updated(st))} · ${st.rs.length} ${st.rs.length === 1 ? "report" : "reports"}</span></span><b>${esc(st.h)}</b><span class="pr-dek">${esc(st.dek)}</span></summary>${brief(st)}${cov(st.rs, 3)}</details>`).join("")}</section>` : ""}
        <section class="pl-sec"><h3 class="pl-sh">All reports <span class="pl-covn">${reps.length}, newest first</span></h3>${cov(reps, 3)}</section>`;
      lockYouTube();
      jumpToStory();
    }
    // YouTube TV (GNU): from place page.ytLockFrom on, the cards are blurred behind a subscribe prompt, as on the Coalitions Tracker
    const subscribed = () => { try { return !!((window.PRE && PRE.me().email) || localStorage.getItem("pre-signed") === "1"); } catch (e) { return false; } };
    function lockYouTube() {
      const from = D.page && D.page.ytLockFrom; if (!from) return;
      const beat = root.querySelector('.mk-beat[data-beat="yt"]'), wrap = beat && beat.querySelector(".pr-vgrid"); if (!wrap) return;
      wrap.querySelectorAll(".pl-ytlock").forEach((x) => x.remove());
      const cards = [...wrap.children];
      if (subscribed() || cards.length < from) { beat.classList.remove("pr-locked"); return; }
      beat.classList.add("pr-locked"); beat.style.setProperty("--lock-from", from);
      cards.forEach((c, i) => c.classList.toggle("pr-blur", i >= from - 1));
      const lock = document.createElement("div");
      lock.className = "pl-ytlock";
      lock.innerHTML = `<p><b>See the full YouTube TV ranking</b><span>Places ${from} to ${cards.length} are for Preamble subscribers. It’s free.</span></p><button type="button">Subscribe to see all</button>`;
      wrap.appendChild(lock);
      const place = () => { const a = cards[from - 2], b = cards[from - 1]; lock.style.top = Math.max(a.offsetTop + a.offsetHeight, b.offsetTop) + "px"; };
      place(); if (window.ResizeObserver) new ResizeObserver(place).observe(wrap);
      lock.querySelector("button").onclick = async () => {
        if (!window.PRE) return;
        const v = await PRE.ask({ title: "Subscribe to see YouTube TV", note: "The full ranking of the YouTube channels covering the GNU is for Preamble subscribers. It’s free.",
          fields: [{ name: "email", label: "Email address", type: "email", auto: "email" }], button: "Subscribe and see all" });
        if (!v) return;
        PRE.send({ email: v.email, page: location.pathname + "#youtube-tv" }).catch(() => {});
        PRE.remember({ email: v.email });
        try { localStorage.setItem("pre-signed", "1"); } catch (e) {}
        lockYouTube();
      };
    }
    render();
    addEventListener("hashchange", render);
    root.addEventListener("click", (e) => {
      const sc = e.target.closest(".mk-sc button");
      if (sc) { const sec = sc.closest(".mk-voices"); sec.querySelectorAll(".mk-sc button").forEach((x) => x.setAttribute("aria-selected", String(x === sc))); sec.querySelectorAll(".mk-scp").forEach((x) => (x.hidden = x.dataset.sc !== sc.dataset.sc)); return; }
      const tb = e.target.closest(".pl-vtabs button");
      if (tb) { const sec = tb.closest(".mk-scp"); sec.querySelectorAll(".pl-vtabs button").forEach((x) => x.setAttribute("aria-selected", String(x === tb))); sec.querySelectorAll(".mk-beat").forEach((x) => { x.hidden = x.dataset.beat !== tb.dataset.beat; }); return; }
      const mb = e.target.closest(".mk-vbtn");
      if (mb) { const bt = mb.closest(".mk-beat"), open = bt.classList.toggle("mk-open"), n = bt.querySelectorAll(".pr-vmore").length; mb.setAttribute("aria-expanded", open); mb.textContent = open ? "Show fewer" : `Show ${n} more`; if (!open) bt.closest(".mk-voices").scrollIntoView({ block: "start" }); return; }
      const b = e.target.closest(".pr-vbtn"); if (!b) return;
      const sec = b.closest(".pr-voices"), open = sec.classList.toggle("pr-vall"), n = sec.querySelectorAll(".pr-vmore").length;
      b.setAttribute("aria-expanded", open); b.textContent = open ? "Show fewer" : `Show ${n} more`;
      if (!open) sec.scrollIntoView({ block: "start" });
    });
    document.querySelector(".pr-scope").addEventListener("click", (e) => {
      const a = e.target.closest("a"); if (!a) return; e.preventDefault();
      const h = { all: "", sa: "#sa", intl: "#international" }[a.dataset.s];
      if (h) location.hash = h; else { history.replaceState(null, "", location.pathname); render(); }
    });
    // the "i" after the headline
    const iClose = () => root.querySelectorAll(".pl-info[aria-expanded='true']").forEach((b) => { b.setAttribute("aria-expanded", "false"); document.getElementById(b.getAttribute("aria-controls")).hidden = true; });
    document.addEventListener("click", (e) => {
      if (e.target.closest("summary .pl-info, summary .pl-infopop")) e.preventDefault();
      const b = e.target.closest(".pl-info");
      if (b && root.contains(b)) { const open = b.getAttribute("aria-expanded") === "true"; iClose(); if (!open) { b.setAttribute("aria-expanded", "true"); document.getElementById(b.getAttribute("aria-controls")).hidden = false; } return; }
      if (!e.target.closest(".pl-infopop")) iClose();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") iClose(); });
  }).catch(() => { root.innerHTML = '<p class="po-note">The tracker could not load. Please refresh.</p>'; });
})();
