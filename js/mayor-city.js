const OLOGO_MC = {"702": "702", "The Guardian": "guardian", "Guardian": "guardian", "Vanguard": "vanguard", "Berea Mail": "bereamail", "GroundUp": "groundup", "groundup.org.za": "groundup", "KAYA 959": "kaya", "Kaya 959": "kaya", "Kaya FM": "kaya", "BD": "businessday", "Business Day": "businessday", "Daily Maverick": "dailymaverick", "News24": "news24", "EWN": "ewn", "IOL": "iol", "The Common Sense": "thecommonsense", "The Citizen": "citizen", "Sunday World": "sundayworld", "Sowetan": "sowetan", "TimesLIVE": "timeslive", "Sunday Times": "sundaytimes", "Financial Mail": "financialmail", "Mail & Guardian": "mailguardian", "eNCA": "enca", "SABC News": "sabcnews", "CapeTalk": "capetalk", "BusinessTech": "businesstech", "BizNews": "biznews", "Bloomberg": "bloomberg", "Reuters": "reuters", "Financial Times": "financialtimes", "The Economist": "theeconomist", "Al Jazeera": "aljazeera", "BBC": "bbc", "The South African": "thesouthafrican", "Rapport": "rapport", "Netwerk24": "netwerk24", "Briefly News": "briefly", "Die Papier": "diepapier", "Mining.com.au": "miningcomau", "Newzroom Afrika": "newzroomafrika", "Daily Dispatch": "dailydispatch", "The Witness": "witness", "Cape Times": "capetimes", "The Mercury": "mercury", "Semafor": "semafor", "Newsweek": "newsweek", "AFP": "afp", "AP": "ap", "The Africa Report": "theafricareport", "Jacaranda FM": "jacarandafm", "Daily Sun": "dailysun", "Beeld": "beeld", "Power 98.7": "power987", "Frank Dialogue": "frankdialogue", "CNBC Africa": "cnbcafrica", "ST": "sundaytimes", "DM": "dailymaverick"};
// City page under the Mayors Tracker: a metro's mayor and mayoral committee, each member a square face with their
// portfolio, and the reports that name them. Data: data/mayco.json (the committee and its reports) and
// data/mayors-tracker.json (the mayor, and reports about the mayor). Headlines are each outlet's own.
(function () {
  "use strict";
  const root = document.querySelector(".pr-root[data-city]"); if (!root) return;
  const K = root.dataset.city;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const day = (d) => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MON[m - 1]}`; };
  const longDay = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${LONG[m - 1]} ${y}`; };
  const ago = (d) => { const t = new Date(d + "T12:00:00+02:00"), now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n < 7 ? `${n} days ago` : day(d); };
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const face = (x) => (x.img ? `<img src="${esc((window.thumb || String)(x.img))}" alt="${esc(x.n)}" loading="lazy">` : `<i class="pr-ini" aria-hidden="true">${x.n === "To be named" || x.sworn ? "?" : initials(x.n)}</i>`);
  const logo = (r) => ((r.logo || OLOGO_MC[r.src] || (window.PRAIL_LOGOS || {})[r.src]) ? `<img loading="lazy" class="pr-logo" src="assets/logos-sm/${esc(r.logo || OLOGO_MC[r.src] || (window.PRAIL_LOGOS || {})[r.src])}.png" alt="${esc(r.src)}" title="${esc(r.src)}">` : `<b class="pr-src">${esc(r.src)}</b>`);
  const cov = (rs, keep) => `<ul class="pr-cov">${(keep === true ? rs : rs.slice().sort((a, b) => (b.t || b.d).localeCompare(a.t || a.d))).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="pr-meta">${logo(r)}<time>${day(r.d)}</time></span><span class="pr-h">${esc(r.h)}</span></a></li>`).join("")}</ul>`;
  // party logos beside each member's party
  const PL = { ANC: "anc", DA: "da", MK: "mk", EFF: "eff", ActionSA: "asa", IFP: "ifp", "VF Plus": "ffp", "FF Plus": "ffp", PA: "pa", ACDP: "acdp", UDM: "udm", SACP: "sacp", ATM: "atm", PAC: "pac", "Al Jama-ah": "aj", RISE: "rise", "Rise Mzansi": "rise", GOOD: "good" };
  const plogo = (p) => (PL[p] ? `<img loading="lazy" class="mk-plogo" src="assets/logos-sm/${PL[p]}.png" alt="">` : "");
  // "2 hours ago", "yesterday", "3 days ago" for a timestamp
  const agoT = (iso) => { const h = (Date.now() - Date.parse(iso)) / 36e5; return h < 1 ? "under an hour ago" : h < 24 ? `${Math.floor(h)} hour${Math.floor(h) === 1 ? "" : "s"} ago` : ago(iso.slice(0, 10)); };
  const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());

  Promise.all([get("data/mayco.json"), get("data/mayors-tracker.json"), (window.PreambleFeed ? window.PreambleFeed.load() : get("data/coalition-feed.json")).catch(() => null)]).then(([M, D, F]) => {
    const C = (M.cities || {})[K], mayor = (D.mayors || []).find((x) => x.k === K);
    if (!C || !mayor) { root.innerHTML = '<p class="po-note">This city’s page is not ready yet.</p>'; return; }

    // the strip under the menu, as on the Mayors Tracker: this city's mayor is marked
    const rail = document.querySelector(".my-rail");
    if (rail) rail.innerHTML = D.mayors.map((x) => `<a href="${x.page ? esc(x.page) : "mayors-tracker.html"}"${x.k === K ? ' aria-current="page"' : ""} title="${esc(x.role)}${x.party ? ` · ${esc(x.party)}` : ""}">${face(x)}<b>${esc(x.n)}</b></a>`).join("");

    const reps = C.reports || [];
    const member = (m) => {
      const mine = reps.filter((r) => (r.who || []).includes(m.k)), last = mine.map((r) => r.d).sort().pop();
      const card = `${face(m)}<span><b>${esc(m.n)}</b><span class="mk-port">${esc(m.port)}</span><span class="mk-party">${plogo(m.party)}${m.role ? `${esc(m.role)} · ` : ""}${esc(m.party)}</span>${last ? `<i class="pl-vlast pr-last">Latest ${ago(last)}</i>` : ""}</span><em class="pr-cnt" title="Reports that name them">${mine.length}</em>`;
      return mine.length ? `<details class="pr-pdet"><summary class="pr-pres">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(mine)}</details>` : `<div class="pr-pres">${card}</div>`;
    };
    const vacant = (v) => `<div class="pr-pres mk-vac">${face(v)}<span><b>${esc(v.n)}</b>${v.port ? `<span class="mk-port">${esc(v.port)}</span>` : ""}<span class="mk-party">${plogo(v.party)}${v.sworn ? `${esc(v.party)} · sworn in ${day(v.sworn)}, name to be added` : `${esc(v.party)} seat, not yet filled`}</span></span></div>`;
    const about = D.reports.filter((r) => (r.who || []).includes(K));
    // the mayor leads the cards: opens into the reports about them
    const lastM = about.map((r) => r.d).sort().pop();
    const mcard = `${face(mayor)}<span><b>${esc(mayor.n)}</b><span class="mk-port">Mayor${C.mayor_port ? ` · ${esc(C.mayor_port)}` : ""}</span><span class="mk-party">${plogo(mayor.party)}${esc(mayor.party)}</span>${lastM ? `<i class="pl-vlast pr-last">Latest ${ago(lastM)}</i>` : ""}</span><em class="pr-cnt" title="Reports about the mayor">${about.length}</em>`;
    const lead = about.length ? `<details class="pr-pdet mk-lead"><summary class="pr-pres">${mcard}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(about)}</details>` : `<div class="pr-pres mk-lead">${mcard}</div>`;
    // the mayor and the committee: the shared row of faces with a profile panel (js/people-rail.js); the mayor is picked first
    const when = (r) => (r.t ? agoT(r.t) : ago(r.d));
    const players = window.PRail([
      { ...mayor, k: K, role: `Mayor${C.mayor_port ? ` · ${C.mayor_port}` : ""} · ${mayor.party}`, short: "Mayor", meta: plogo(mayor.party), rs: about },
      // the mayor's key aides (e.g. chief of staff, party spokesperson), with their own sourced reports
      ...(C.aides || []).map((x) => ({ ...x, role: `${x.role} · ${x.party}`, short: x.short || x.role, meta: plogo(x.party), rs: (x.arts || []).map((a) => ({ ...a, d: a.d || String(a.t).slice(0, 10) })) })),
      ...C.members.map((m) => ({ ...m, role: [m.role, m.port === m.role ? "" : m.port].filter(Boolean).join(" · ") + ` · ${m.party}`, short: m.port || m.role, meta: plogo(m.party), ini: m.n === "To be named" ? "?" : "", rs: reps.filter((r) => (r.who || []).includes(m.k)) })),
      ...(C.vacant || []).map((v, i) => ({ ...v, k: "vac" + i, ini: "?", role: [v.port, v.party].filter(Boolean).join(" · "), short: v.port || v.party, meta: plogo(v.party), none: v.sworn ? `sworn in ${day(v.sworn)}, name to be added` : "seat not yet filled", rs: [] })),
    ], { list: cov, when, sel: K, label: "Key players" });
    // Voices, as on the Mayors Tracker: journalists whose own articles name this mayor or city in the headline
    const NM = (C.names || []).map((w) => w.toLowerCase());
    const vcard = (v) => {
      const arts = v.mine.map((x) => ({ ...x, d: x.t.slice(0, 10) })), last = arts.map((x) => x.t).sort().pop(), top = arts.slice().sort((a, b) => b.t.localeCompare(a.t))[0];
      const card = `${face(v)}<span><b class="pr-vnm">${esc(v.n)}${v.flag ? `<img loading="lazy" class="pr-vflag" src="assets/flags/${v.flag[0]}.png" alt="${esc(v.flag[1])}" title="${esc(v.o)} · ${esc(v.flag[1])}">` : ""}${(v.logo || OLOGO_MC[v.o]) ? `<img loading="lazy" class="pr-vlogo" src="assets/logos-sm/${esc(v.logo || OLOGO_MC[v.o])}.png" alt="${esc(v.o)}" title="${esc(v.o)}">` : ""}</b><span>${esc(v.o || v.role)}</span><i class="pl-vlast pr-last">Latest ${agoT(last)}</i><span class="pr-vh">${esc(top.h)}</span></span><em class="pr-cnt" title="Their articles naming the mayor or the city">${arts.length}</em>`;
      return `<details class="pr-vdet"><summary class="pr-voice">${card}<i class="pr-chev" aria-hidden="true"></i></summary>${cov(arts)}</details>`;
    };
    const V = NM.length ? (D.voices || []).map((v) => ({ ...v, mine: (v.arts || []).filter((x) => NM.some((w) => x.h.toLowerCase().includes(w))) })).filter((v) => v.mine.length)
      .sort((a, b) => b.mine.length - a.mine.length || b.mine.map((x) => x.t).sort().pop().localeCompare(a.mine.map((x) => x.t).sort().pop())) : [];
    // tabs as on the Coalitions Tracker, under a South Africa | International switch
    const JJ = (F && F.journalists) || {}, YT = new Set(((F && F.youtube_tv) || {}).order || []);
    const beat = (v) => { const j = JJ[v.k] || {}; return j.pb ? "pb" : YT.has(v.k) ? "yt" : j.beat === "analysis" ? "analysis" : "reporting"; };
    const sa = V.filter((v) => v.scope !== "International"), intl = V.filter((v) => v.scope === "International");
    const T = [["analysis", "Analysis &amp; commentary"], ["reporting", "Reporting"], ["pb", "Public Broadcaster"], ["yt", "YouTube TV"]]
      .map(([k, l]) => [k, l, sa.filter((v) => beat(v) === k)]).filter((t) => t[2].length);
    const none = (w) => `<p class="mk-vnone">No ${w} articles about the city from the voices we follow this week.</p>`;
    const voices = V.length ? `<section class="pl-sec pr-voices mk-voices"><h3 class="pl-sh">Voices</h3>
      <div class="mk-sc" role="tablist" aria-label="Voices"><button type="button" role="tab" data-sc="sa" aria-selected="true">South Africa</button><button type="button" role="tab" data-sc="intl" aria-selected="false">International</button></div>
      <div class="mk-scp" data-sc="sa"><p class="pl-gsub">Journalists and commentators · most articles about the city first</p>
        ${T.length ? `<div class="pl-vtabs" role="tablist">${T.map(([k, l, vs], i) => `<button type="button" role="tab" data-beat="${k}" aria-selected="${i === 0}">${l} <i>${vs.length}</i></button>`).join("")}</div>
        ${T.map(([k, , vs], i) => `<div class="pl-beat mk-beat" data-beat="${k}"${i ? " hidden" : ""}><div class="pr-vgrid">${vs.map(vcard).join("")}</div></div>`).join("")}` : none("South African")}</div>
      <div class="mk-scp" data-sc="intl" hidden><p class="pl-gsub">Foreign correspondents and international outlets · most articles about the city first</p>
        ${intl.length ? `<div class="pr-vgrid">${intl.map(vcard).join("")}</div>` : none("international")}</div></section>` : "";
    // the Mayors Tracker's story on this mayor, under their name
    const story = (D.stories || []).find((x) => x.id === K);
    const storyD = story ? (story.r || []).map((id) => (D.reports.find((r) => r.id === id) || {}).d).filter(Boolean).sort().pop() || D.updated : "";
    const named = C.members.length;
    // ---- laid out like the Coalitions Tracker: date and edition, lead story, top stories, voices, key players, all pieces ----
    const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const now = new Date(), sast = new Date(now.getTime() + 2 * 36e5), todayS = sast.toISOString().slice(0, 10);
    const longToday = `${DAYS[sast.getUTCDay()]} ${sast.getUTCDate()} ${LONG[sast.getUTCMonth()]}`;
    const re = NM.length ? new RegExp(NM.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i") : /$^/;
    // the coalition stories and pieces about this city, from the Coalitions Tracker
    const FI = (F && F.items) || [], FE = ((F && F.events) || []).filter((e) => re.test(`${e.cat} ${e.h}`));
    const itemsOf = (e) => (e.items || []).map((id) => FI.find((i) => i.id === id)).filter(Boolean);
    const updE = (e) => [...itemsOf(e).map((i) => i.d), ...(e.coverage || []).map((c) => c.d)].filter(Boolean).sort().pop() || "";
    const outletsE = (e) => new Set([...itemsOf(e).map((i) => i.src), ...(e.coverage || []).map((c) => c.src)]).size;
    const peopleE = (e) => [...new Set(itemsOf(e).map((i) => i.j))].map((k) => JJ[k]).filter((p) => p && p.img);
    const fc = (ps, cls, max) => `<span class="${cls}">${ps.slice(0, max).map((p) => `<img loading="lazy" src="${esc((window.thumb || String)(p.img))}" alt="${esc(p.n)}" title="${esc(p.n)}">`).join("")}${ps.length > max ? `<i class="pl-more-n">+${ps.length - max}</i>` : ""}</span>`;
    const tops = FE.slice().sort((x, y) => updE(y).localeCompare(updE(x)));
    // all pieces: the Coalitions Tracker's pieces about the city, the mayor's reports and the committee's, newest first
    const who = (r) => (r.who || []).map((k) => (k === K ? mayor : C.members.find((m) => m.k === k))).filter(Boolean)[0];
    const seenH = new Set(), all = [];
    FI.filter((i) => re.test(i.h) && JJ[i.j]).forEach((i) => { seenH.add(i.h.toLowerCase()); all.push({ d: i.d, t: i.d, img: JJ[i.j].img, by: JJ[i.j].n, kind: i.kind, h: i.h, s: i.s, src: i.src, url: i.url }); });
    [...about, ...reps].forEach((r) => { if (seenH.has(r.h.toLowerCase())) return; seenH.add(r.h.toLowerCase()); const w = who(r); all.push({ d: r.d, t: r.t || r.d, img: w && w.img, by: w ? w.n : r.src, kind: r.src, h: r.h, src: r.src, url: r.url }); });
    all.sort((x, y) => (y.t || y.d).localeCompare(x.t || x.d));
    const piece = (it, n) => `<details class="pl-piece${n >= 10 ? " mk-x" : ""}"><summary>${it.img ? `<img loading="lazy" src="${esc(it.img)}" alt="">` : `<i class="pr-ini" aria-hidden="true">${initials(it.by)}</i>`}<span class="pl-pt"><span class="pl-pm">${day(it.d)} · ${esc(it.by)} · ${esc(it.kind)}</span><b>${esc(it.h)}</b></span><span class="pl-plus" aria-hidden="true"></span></summary>
      <div class="pl-pb">${it.s ? `<p>${esc(it.s)}</p>` : ""}<a href="${esc(it.url)}" target="_blank" rel="noopener">${it.kind === "Video" ? "Watch" : "Read"} on ${esc(it.src)} →</a></div></details>`;
    // edition time: the newest report on the mayor or the committee
    // edition: the newest report with a time, in South African time; a dated-only report counts for its day
    const sastDay = (ts) => new Date(Date.parse(ts) + 2 * 36e5).toISOString().slice(0, 10);
    const stamps = [...about, ...reps, ...all].map((r) => r.t || r.d).filter(Boolean);
    const timed = stamps.filter((x) => x.length > 10).sort().pop();
    const edDay = [timed ? sastDay(timed) : "", ...stamps.filter((x) => x.length === 10)].sort().pop() || D.updated;
    const edTime = timed && sastDay(timed) === edDay ? new Date(timed).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Johannesburg" }) : "";
    const leadPeople = [mayor, ...V].filter((p) => p.img);
    const outletsL = story ? new Set((story.r || []).map((id) => (D.reports.find((r) => r.id === id) || {}).src).filter(Boolean)).size : 0;
    root.innerHTML = `
      <header class="pl-ed">
        <p class="mk-back"><a href="mayors-tracker.html">‹ Mayors Tracker</a></p>
        <h1 class="pl-date"><span class="pl-dt">${longToday}</span></h1>
        <p class="pl-asof">${esc(C.city)} edition, ${edDay === todayS ? (edTime ? `as of ${edTime}` : "updated today") : `last updated ${day(edDay)}`}</p>
        <div class="mk-mayor mk-mayor-s">${face(mayor)}<span><b>${esc(mayor.n)}</b><span>${esc(mayor.role)} · ${esc(mayor.party)}</span></span></div>
      </header>
      ${story ? `<article class="pl-lead mk-story">
        <p class="pl-cat">${esc(story.cat)} <span>updated ${day(storyD)}</span></p>
        <h2>${esc(story.h)}</h2>
        <p class="pl-dek">${esc(story.dek)}</p>
        <p class="pl-src">${fc(leadPeople, "pl-fc", 10)}<span>Reported by ${outletsL} outlet${outletsL === 1 ? "" : "s"} · ${V.length} voice${V.length === 1 ? "" : "s"}</span></p>
        <section class="pl-brief"><h2>In brief</h2><ul class="pr-brief">${story.brief.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></section>
      </article>
      <div class="ls-bar ls-lead" data-id="mayor-${esc(K)}" data-url="https://preamble.co.za/${esc(C.page || "mayors-tracker.html")}" data-text="${esc([story.h, story.dek, story.brief.length ? "In brief. " + story.brief.map((b) => (/[.!?…’'"]$/.test(b) ? b : b + ".")).join(" ") : ""].filter(Boolean).join(" \n"))}"><button type="button" class="sv-btn ls-ic" data-id="mayor-${esc(K)}" data-h="${esc(story.h)}" data-cat="${esc(C.city)} · Mayors Tracker" data-href="${esc(C.page || "mayors-tracker.html")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span></span></button></div>` : ""}
      ${tops.length ? `<section class="pl-sec pl-top3"><h3 class="pl-sh">Top stories</h3>
        ${tops.map((e, n) => `<a class="pl-row${n >= 3 ? " mk-x" : ""}" href="coalitions.html#${esc(e.id)}"><span class="pl-rt"><b>${esc(e.h)}</b><span>${esc(e.cat)} · ${day(updE(e))} · ${outletsE(e)} outlets</span></span>${fc(peopleE(e), "pl-fc pl-fc-s", 4)}</a>`).join("")}
        ${tops.length > 3 ? `<button type="button" class="pl-stmore mk-more" aria-expanded="false" data-sel=".pl-top3 .pl-row">Show ${tops.length - 3} more stories</button>` : ""}</section>` : ""}
      <section class="pl-sec">
        <h3 class="pl-sh">Key players</h3>
        <p class="pl-gsub">${C.sub ? esc(C.sub) : "The mayor and the mayoral committee"} · ${C.seats ? `${named} of ${C.seats} members named` : `${named} members named so far`}</p>
        ${C.note ? `<p class="mk-note">${esc(C.note)}</p>` : ""}
        ${players}
      </section>
      ${voices}
      ${all.length ? `<section class="pl-sec pl-allsec mk-all"><h3 class="pl-sh">All pieces, newest first</h3><div class="pl-all">${all.map(piece).join("")}</div>
        ${all.length > 10 ? `<button type="button" class="pl-stmore mk-more" aria-expanded="false" data-sel=".mk-all .pl-piece">Show ${all.length - 10} more pieces</button>` : ""}</section>` : ""}`;
    // "Show more" under top stories and all pieces
    root.querySelectorAll(".mk-more").forEach((b) => b.addEventListener("click", () => {
      const open = b.getAttribute("aria-expanded") !== "true", list = [...root.querySelectorAll(b.dataset.sel)], keep = b.dataset.sel.includes("pl-row") ? 3 : 10;
      list.forEach((x, n) => { if (n >= keep) x.classList.toggle("mk-x", !open); });
      b.setAttribute("aria-expanded", String(open)); b.textContent = open ? "Show fewer" : `Show ${list.length - keep} more ${keep === 3 ? "stories" : "pieces"}`;
    }));
    // South Africa | International, then the tabs
    root.addEventListener("click", (e) => {
      const sc = e.target.closest(".mk-sc button"), tb = e.target.closest(".mk-voices .pl-vtabs button");
      if (sc) { const sec = sc.closest(".mk-voices"); sec.querySelectorAll(".mk-sc button").forEach((x) => x.setAttribute("aria-selected", String(x === sc))); sec.querySelectorAll(".mk-scp").forEach((x) => { x.hidden = x.dataset.sc !== sc.dataset.sc; }); }
      if (tb) { const sec = tb.closest(".mk-scp"); sec.querySelectorAll(".pl-vtabs button").forEach((x) => x.setAttribute("aria-selected", String(x === tb))); sec.querySelectorAll(".mk-beat").forEach((x) => { x.hidden = x.dataset.beat !== tb.dataset.beat; }); }
    });
  }).catch(() => { root.innerHTML = '<p class="po-note">The page could not load. Please refresh.</p>'; });
})();
