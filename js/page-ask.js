/* Story-page search: the ask bar types this story's own topics and answers from this page's tracker data.
   <script src="js/page-ask.js" data-t="concourt-asylum" data-ex="Question one|Question two"></script> — load before search.js */
(function () {
  "use strict";
  const me = document.currentScript; if (!me) return;
  const key = me.dataset.t || "";
  const ex = (me.dataset.ex || "").split("|").map((s) => s.trim()).filter(Boolean);
  if (ex.length) window.ASK_EXAMPLES = ex;
  window.ASK_BASE = me.dataset.base || "Ask about this story…";
  window.ASK_HEAD = "Ask about this story";
  let D = null;
  const root = () => document.querySelector(".pr-root[data-src]");
  const get = () => { const r = root(); if (!r || D) return; fetch(r.dataset.src, { cache: "no-cache" }).then((x) => x.json()).then((j) => { D = j; }).catch(() => {}); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", get); else get();
  const STOPW = new Set("the a an and of in on to for with about what whats is are was did does how why who when where s it its or at by from latest news story this that".split(" "));
  const askW = (t) => String(t).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOPW.has(w));
  window.ASK_TOPIC = (q) => {
    if (!D || !D.stories) return null;
    const qw = askW(q); if (!qw.length) return null;
    const docs = D.stories.map((st) => [st, new Set(askW(st.h + " " + (st.cat || ""))), new Set(askW((st.dek || "") + " " + (st.brief || []).join(" ")))]);
    const idf = (w) => Math.log(1 + docs.length / (1 + docs.filter(([, h, b]) => h.has(w) || b.has(w)).length));
    const tot = qw.reduce((a, w) => a + 2 * idf(w), 0) || 1;
    let best = null, bs = 0;
    docs.forEach(([st, hw, bw]) => {
      const sc = qw.reduce((a, w) => a + idf(w) * (hw.has(w) ? 2 : bw.has(w) ? 1 : [...hw, ...bw].some((x) => x.startsWith(w) && w.length > 3) ? 0.5 : 0), 0) / tot;
      if (sc > bs) { bs = sc; best = st; }
    });
    if (!best || bs < 0.15) return null;
    const n = (best.r || []).length;
    return { text: `${best.h}. ${best.dek || ""}${n ? ` (${n} report${n > 1 ? "s" : ""})` : ""}`, act: ["See all the reporting", () => { location.href = "news-tracker.html?t=" + encodeURIComponent(key); }] };
  };
})();
