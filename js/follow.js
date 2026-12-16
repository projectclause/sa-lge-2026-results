/* Follow a tracker and save a story, for readers signed in with Google (js/auth.js, window.PreMe).
   Each reader's list is one private Firestore document; see My Preamble (my-preamble.html).
   - Tracker pages: a Follow button beside "Suggest a story", and the bookmark beside "Share story" saves the lead story.
   - Home page: a Follow button on each story card. */
(() => {
  if (!window.PreMe) return;
  const M = window.PreMe;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => new Date().toISOString();
  const page = () => location.pathname.split("/").pop() || "index.html";

  document.head.insertAdjacentHTML("beforeend", `<style>
  .fl-b{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 13px;border:1px solid #d9d9de;border-radius:999px;background:#fff;color:#111;font:600 13.5px "DM Sans",system-ui,sans-serif;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}
  .fl-b:hover{background:#f4f5f7}.fl-b:focus-visible{outline:2px solid #1f5fc2;outline-offset:2px}
  .fl-b svg{width:14px;height:14px;flex:none}
  .fl-b[aria-pressed="true"]{background:#0c1724;border-color:#0c1724;color:#fff}
  .fl-b.sm{height:28px;padding:0 11px;font-size:12.5px}
  .fl-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0 0}.fl-row .sg-wrap{margin:0}.fl-row .fl-b{height:34px}
  .c-head .fl-b{margin-left:auto;margin-right:10px}
  @media (min-width:721px){.c-head .fl-b{order:3;margin-left:14px;margin-right:0}}
  html.dark .fl-b{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.18);color:#fff}
  html.dark .fl-b[aria-pressed="true"]{background:#fff;color:#0c1724;border-color:#fff}
  .sv-btn[aria-pressed="true"] svg path,.sv-g[aria-pressed="true"] svg path{fill:currentColor}
  .fl-t{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translate(-50%,12px);opacity:0;z-index:9998;padding:11px 16px;border-radius:14px;background:#0c1724;color:#fff;font:500 14px/1.35 "DM Sans",system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.25);transition:.25s;max-width:calc(100vw - 32px)}
  .fl-t.on{opacity:1;transform:translate(-50%,0)}.fl-t a{color:#c8f06c;font-weight:700;margin-left:6px}
  </style>`);

  const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function toast(html) {
    document.querySelectorAll(".fl-t").forEach((e) => e.remove());
    const t = document.createElement("div"); t.className = "fl-t"; t.setAttribute("role", "status"); t.innerHTML = html;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add("on"));
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); }, 3200);
  }
  const follows = () => M.prefs().follows || {};
  const saves = () => M.prefs().saves || {};

  async function needUser(title, note) {
    if (M.user()) return M.user();
    return M.signIn({ title, note });
  }

  async function toggleFollow(key, name) {
    if (!(await needUser(`Follow ${name}`, "Sign in with Google to follow this story. Each time you come back, My Preamble shows what’s new since your last visit."))) return;
    const on = !!follows()[key];
    try {
      await M.set({ follows: { [key]: on ? null : { n: name, at: now(), seen: now() } } });
      toast(on ? `Unfollowed ${esc(name)}` : `Following ${esc(name)}<a href="my-preamble.html">My Preamble</a>`);
    } catch (e) { toast("That didn’t save. Please try again."); }
  }

  async function toggleSave(b) {
    const id = b.dataset.id;
    if (!(await needUser("Save this story", "Sign in with Google to save stories and read them later, on any device."))) return;
    const on = !!saves()[id];
    try {
      await M.set({ saves: { [id]: on ? null : { h: b.dataset.h || document.title, cat: b.dataset.cat || "", href: b.dataset.href || page(), at: now() } } });
      toast(on ? "Removed from your saved stories" : `Saved<a href="my-preamble.html">My Preamble</a>`);
    } catch (e) { toast("That didn’t save. Please try again."); }
  }

  const fbtn = (key, name, sm) => `<button type="button" class="fl-b${sm ? " sm" : ""}" data-fk="${esc(key)}" data-fn="${esc(name)}"></button>`;
  function paintBtn(b) {
    const on = !!follows()[b.dataset.fk];
    if (b.dataset.on === String(on)) return; // unchanged: leave it, so the page's observer doesn't loop
    b.dataset.on = on;
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", on ? `Following ${b.dataset.fn}. Tap to unfollow` : `Follow ${b.dataset.fn}`);
    b.innerHTML = on ? `${TICK}<span>Following</span>` : `${PLUS}<span>Follow</span>`;
  }

  // tracker page
  const root = document.querySelector(".pr-root[data-src]:not([data-city])");
  function trackerName() { const t = document.querySelector(".pr-subnav .tab-l"); return t ? t.textContent.trim() : document.title.split("|")[0].trim(); }
  function placeTracker() {
    const wrap = document.querySelector("header.pl-ed .sg-wrap");
    if (!wrap || wrap.closest(".fl-row")) return;
    const row = document.createElement("div"); row.className = "fl-row";
    wrap.before(row); row.innerHTML = fbtn(page(), trackerName()); row.appendChild(wrap);
  }

  // home page cards
  function placeCards() {
    document.querySelectorAll("#cols .card[data-k] .c-head").forEach((h) => {
      if (h.querySelector(".fl-b")) return;
      const a = h.querySelector("b a"); if (!a) return;
      h.querySelector(".when-t").insertAdjacentHTML("beforebegin", fbtn(a.getAttribute("href"), a.textContent.trim(), true));
    });
  }

  function paint() {
    if (root) placeTracker();
    placeCards();
    document.querySelectorAll(".fl-b").forEach(paintBtn);
    document.querySelectorAll(".sv-g").forEach((b) => {
      const on = !!saves()[b.dataset.id];
      if (b.dataset.on === String(on)) return;
      b.dataset.on = on; b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "Saved. Tap to remove" : "Save"); b.title = on ? "Saved" : "Save";
    });
    if (root) root.querySelectorAll(".sv-btn").forEach((b) => {
      const on = !!saves()[b.dataset.id];
      if (b.dataset.on === String(on)) return;
      b.dataset.on = on;
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "Saved. Tap to remove" : "Save story"); b.title = on ? "Saved" : "Save story";
    });
  }

  document.addEventListener("click", (e) => {
    const f = e.target.closest(".fl-b"); if (f) { e.preventDefault(); e.stopPropagation(); toggleFollow(f.dataset.fk, f.dataset.fn); return; }
    const g = e.target.closest(".sv-g"); if (g) { e.preventDefault(); e.stopPropagation(); toggleSave(g); return; }
    const s = root && e.target.closest(".pr-root .sv-btn"); if (s) { e.preventDefault(); toggleSave(s); }
  }, true);
  document.addEventListener("preme:change", paint);
  let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; paint(); }); }).observe(document.body, { childList: true, subtree: true });
  paint();

  // a reader who follows this tracker: remember this visit, so My Preamble counts what's new from here
  if (root) M.whenKnown().then((u) => { if (u && follows()[page()]) M.set({ follows: { [page()]: { seen: now() } } }).catch(() => {}); });
})();
