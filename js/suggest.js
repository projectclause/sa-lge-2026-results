/* "Suggest a story": a reader pastes a link to a piece the tracker has missed; it reaches the editors by email
   (preamblehq@gmail.com) with the tracker, the story it fits and an optional note. Nothing is published without review. */
(function () {
  const TO = "preamblehq@gmail.com";
  const css = `
  .sg-wrap{position:relative;display:flex;justify-content:center;margin:10px 0 0}
  .sg-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;padding:7px 14px;border:1px solid #d9d9de;border-radius:999px;background:#fff;font:600 13.5px "DM Sans",sans-serif;color:#121212;cursor:pointer}
  .sg-btn:hover{background:#f4f5f7}.sg-btn:focus-visible{outline:2px solid #1f5fc2;outline-offset:2px}
  .sg-p{position:absolute;left:50%;transform:translateX(-50%);top:46px;z-index:60;width:380px;max-width:calc(100vw - 32px);text-align:left;padding:16px;border-radius:22px;
    background:linear-gradient(180deg,rgba(255,255,255,.94),rgba(255,255,255,.84));-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);
    border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 #fff,inset 0 0 0 1px rgba(140,196,228,.18),0 12px 40px rgba(20,32,56,.18);font-family:"DM Sans",sans-serif;color:#1d2a3c}
  .sg-p[hidden]{display:none}
  .sg-p h4{margin:0 26px 4px 0;font:700 15px/1.3 "DM Sans",sans-serif}.sg-p .sg-d{margin:0 0 10px;font-size:13px;line-height:1.4;color:#5a6577}
  .sg-x{all:unset;position:absolute;right:12px;top:10px;font-size:20px;line-height:1;color:#5a6577;cursor:pointer;padding:4px}
  .sg-p input,.sg-p textarea{box-sizing:border-box;display:block;width:100%;border:1px solid #d6dae1;border-radius:12px;padding:10px 12px;font:14px "DM Sans",sans-serif;background:#fff;color:#121212;margin:0 0 8px;resize:vertical}
  .sg-p textarea.sg-n{height:58px}
  .sg-p textarea.sg-u{height:auto;min-height:42px;resize:none;overflow:hidden;word-break:break-all;line-height:1.35}
  .sg-chk{font-size:12.5px;margin:-2px 0 8px;min-height:1em}.sg-chk.ok{color:#0b5d97}.sg-chk.bad{color:#b42318}
  .sg-lab{font:700 11px "DM Sans",sans-serif;letter-spacing:.08em;color:#5a6577;margin:2px 0 6px}
  .sg-sel{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
  .sg-sel button{all:unset;cursor:pointer;font:600 12px "DM Sans",sans-serif;padding:6px 10px;border-radius:999px;border:1px solid #d6dae1;background:#fff;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sg-sel button[aria-pressed="true"]{background:#0f1b2d;color:#fff;border-color:#0f1b2d}
  .sg-go{all:unset;box-sizing:border-box;display:block;width:100%;text-align:center;padding:11px;border-radius:12px;background:#0f1b2d;color:#fff;font:600 14px "DM Sans",sans-serif;cursor:pointer}
  .sg-go[disabled]{opacity:.45;cursor:default}
  .sg-f{font-size:11.5px;color:#5a6577;margin:8px 0 0;text-align:center}
  .sg-ok{text-align:center;padding:8px 2px}.sg-ok i{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#e3f3e8;color:#14833b;font:700 20px "DM Sans";font-style:normal}
  .sg-ok b{display:block;font-size:16px;margin:8px 0 4px}.sg-ok span{font-size:13px;color:#5a6577;line-height:1.45}
  @media (max-width:620px){.sg-p{position:fixed;left:0;right:0;bottom:0;top:auto;transform:none;width:auto;max-width:none;max-height:86vh;overflow:auto;z-index:10000;border-radius:22px 22px 0 0;padding-bottom:max(18px,env(safe-area-inset-bottom));box-shadow:inset 0 1px 0 #fff,0 -8px 40px rgba(20,32,56,.25)}}
  /* liquid glass, matching the ask bar and the (i) box */
  .sg-btn{background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(236,244,250,.5));-webkit-backdrop-filter:blur(16px) saturate(180%);backdrop-filter:blur(16px) saturate(180%);border:1px solid rgba(255,255,255,.85);
    box-shadow:inset 0 1px 0 #fff,inset 0 -1px 0 rgba(140,196,228,.4),inset 1px 0 0 rgba(255,200,230,.3),inset -1px 0 0 rgba(140,196,228,.35),0 4px 14px rgba(16,32,64,.1)}
  .sg-btn:hover{background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(236,244,250,.65))}
  .sg-p{background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(236,244,250,.42));-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border:1px solid rgba(255,255,255,.75);
    box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(140,196,228,.35),inset 1px 0 0 rgba(255,200,230,.25),inset -1px 0 0 rgba(140,196,228,.3),0 14px 40px rgba(16,32,64,.18),0 2px 6px rgba(16,32,64,.06)}
  .sg-p input,.sg-p textarea{background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.9);box-shadow:inset 0 1px 2px rgba(16,32,64,.08),0 1px 0 rgba(255,255,255,.8)}
  .sg-p input:focus,.sg-p textarea:focus{outline:2px solid rgba(11,93,151,.45);outline-offset:1px;background:rgba(255,255,255,.8)}
  .sg-p input::placeholder,.sg-p textarea::placeholder{color:#4c5a70}
  .sg-sel button{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.9);box-shadow:inset 0 1px 0 #fff,0 1px 3px rgba(16,32,64,.06)}
  .sg-sel button[aria-pressed="true"]{background:rgba(20,32,56,.86);border-color:rgba(20,32,56,.86);box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
  .sg-go{background:rgba(20,32,56,.88);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 4px 14px rgba(16,32,64,.2)}
  .sg-ok i{background:rgba(227,243,232,.8);box-shadow:inset 0 1px 0 #fff}
  .sg-ok .sg-copy{background:rgba(255,255,255,.6)!important;border-color:rgba(255,255,255,.9)!important}
  @media (max-width:620px){.sg-p{background:linear-gradient(180deg,rgba(255,255,255,.72),rgba(236,244,250,.6));box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 1px 0 0 rgba(255,200,230,.25),inset -1px 0 0 rgba(140,196,228,.3),0 -10px 40px rgba(16,32,64,.22)}}
  .sg-ok .sg-copy{all:unset;cursor:pointer;display:inline-block;margin-top:10px;font:600 12.5px "DM Sans";padding:7px 12px;border-radius:999px;border:1px solid #d9d9de;background:#fff;color:#121212}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const host = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.hostname.replace(/^www\./, "") : null; } catch (e) { return null; } };
  // tidy a pasted link: add https://, unwrap Google/Facebook redirects, drop tracking tags, trim stray characters
  const fix = (raw) => {
    let v = String(raw || "").trim().replace(/^[<("'\s]+|[>)"'.,;\s]+$/g, "");
    const m = v.match(/https?:\/\/\S+/i); if (m) v = m[0]; // a link pasted with words around it
    if (v && !/^https?:\/\//i.test(v) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v)) v = "https://" + v;
    let x; try { x = new URL(v); } catch (e) { return v; }
    for (let k = 0; k < 2; k++) {
      const inner = (/(^|\.)google\.[a-z.]+$/.test(x.hostname) && x.pathname === "/url" && (x.searchParams.get("q") || x.searchParams.get("url")))
        || (/(^|\.)facebook\.com$/.test(x.hostname) && x.pathname === "/l.php" && x.searchParams.get("u"));
      if (!inner) break; try { x = new URL(inner); } catch (e) { break; }
    }
    [...x.searchParams.keys()].forEach((k) => { if (/^(utm_|mc_|fbclid$|gclid$|igshid$|ref$|ref_src$|cmpid$|ocid$|s$|smid$|at_|_ga$|share$)/i.test(k)) x.searchParams.delete(k); });
    x.hash = ""; return x.toString().replace(/\?$/, "");
  };
  const norm = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, "").toLowerCase(); } catch (e) { return ""; } };

  function mount() {
    const hd = document.querySelector("header.pl-ed"), h1 = hd && hd.querySelector("h1");
    if (!hd || !h1 || hd.querySelector(".sg-wrap")) return !!(hd && hd.querySelector(".sg-wrap"));
    const name = [...h1.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim() || "this tracker"; // the title, without the (i) box inside it
    const st = document.createElement("style"); st.textContent = css; document.head.append(st);
    const w = document.createElement("div"); w.className = "sg-wrap";
    w.innerHTML = `<button type="button" class="sg-btn" aria-expanded="false" aria-controls="sg-p"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Suggest a story</button>
      <div class="sg-p" id="sg-p" role="dialog" aria-label="Suggest a story" hidden></div>`;
    (hd.querySelector(".pl-asof") || h1).after(w);
    const btn = w.querySelector(".sg-btn"), p = w.querySelector(".sg-p");
    let pick = "";
    const form = () => {
      const D = window.ASK_DATA && window.ASK_DATA();
      const stories = ((D && D.stories) || []).filter((s) => s.h).slice(0, 4);
      pick = "";
      p.innerHTML = `<button type="button" class="sg-x" aria-label="Close">×</button><h4>Suggest a story for ${esc(name)}</h4>
        <p class="sg-d">Seen a piece we’ve missed? Paste the link. An editor checks every suggestion before anything is added.</p>
        <textarea class="sg-u" rows="1" inputmode="url" placeholder="Paste a link to the article" aria-label="Link to the article" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
        <p class="sg-chk" aria-live="polite"></p>
        ${stories.length ? `<p class="sg-lab">IT FITS</p><div class="sg-sel">${stories.map((s) => `<button type="button" aria-pressed="false" data-v="${esc(s.h)}" title="${esc(s.h)}">${esc((s.cat ? s.cat + ": " : "") + s.h.split(/[;:,]/)[0].split(" ").slice(0, 4).join(" ") + "…")}</button>`).join("")}<button type="button" aria-pressed="false" data-v="A new story">New story</button><button type="button" aria-pressed="true" data-v="">Not sure</button></div>` : ""}
        <textarea class="sg-n" placeholder="Optional: why it matters (e.g. it names a new official)" aria-label="Note for the editors"></textarea>
        <button type="button" class="sg-go" disabled>Send for review</button>
        <p class="sg-f">Opens your email app, addressed to ${TO}. We only use the link and your note.</p>`;
      const u = p.querySelector(".sg-u"), chk = p.querySelector(".sg-chk"), go = p.querySelector(".sg-go");
      const have = new Set([...document.querySelectorAll("a[href]")].map((a) => norm(a.href)).filter(Boolean));
      const grow = () => { u.style.height = "auto"; u.style.height = u.scrollHeight + 2 + "px"; };
      let tidied = false;
      const tidy = () => { const was = u.value, now = fix(was); if (now && now !== was.trim()) { u.value = now; tidied = true; } grow(); };
      const check = () => {
        grow();
        const v = u.value.trim(), hst = host(v);
        if (!v) { chk.textContent = ""; chk.className = "sg-chk"; go.disabled = true; return; }
        if (!hst) { chk.textContent = "That doesn’t look like a web link."; chk.className = "sg-chk bad"; go.disabled = true; return; }
        if (have.has(norm(v))) { chk.textContent = "This piece is already on the tracker. Thanks!"; chk.className = "sg-chk bad"; go.disabled = true; return; }
        chk.textContent = "✓ " + hst + (tidied ? " · link tidied up" : ""); chk.className = "sg-chk ok"; go.disabled = false;
      };
      u.addEventListener("input", check);
      u.addEventListener("paste", () => setTimeout(() => { tidy(); check(); }, 0));
      u.addEventListener("blur", () => { tidy(); check(); });
      u.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tidy(); check(); if (!go.disabled) go.focus(); } });
      p.querySelectorAll(".sg-sel button").forEach((b) => b.addEventListener("click", () => { p.querySelectorAll(".sg-sel button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pick = b.dataset.v; }));
      p.querySelector(".sg-x").addEventListener("click", close);
      go.addEventListener("click", () => {
        const link = fix(u.value), note = p.querySelector(".sg-n").value.trim();
        const body = [`Link: ${link}`, `Tracker: ${name}`, `Story: ${pick || "Not sure"}`, note ? `Note: ${note}` : "", `Sent from: ${location.href.split("#")[0]}`].filter(Boolean).join("\n");
        const subject = `Story suggestion: ${name}`;
        location.href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        p.innerHTML = `<button type="button" class="sg-x" aria-label="Close">×</button><div class="sg-ok"><i>✓</i><b>Thanks, it’s on its way to our editors</b>
          <span>Send the email that just opened. If the piece fits, it will appear on the tracker, credited to the outlet and writer.<br>No email app? Copy the details and send them to ${TO}.</span><br><button type="button" class="sg-copy">Copy details</button></div>`;
        p.querySelector(".sg-x").addEventListener("click", close);
        p.querySelector(".sg-copy").addEventListener("click", (e) => { (navigator.clipboard ? navigator.clipboard.writeText(`To: ${TO}\n${subject}\n\n${body}`) : Promise.reject()).then(() => { e.target.textContent = "Copied"; }, () => { e.target.textContent = TO; }); });
      });
      setTimeout(() => u.focus(), 30);
    };
    const open = () => { form(); p.hidden = false; btn.setAttribute("aria-expanded", "true");
      if (!(window.ASK_DATA && window.ASK_DATA()) && window.ASK_PAGE_LOAD) Promise.resolve(window.ASK_PAGE_LOAD()).then(() => { if (!p.hidden && !p.querySelector(".sg-u").value) form(); }); }; // stories load on first use
    function close() { p.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.focus(); }
    btn.addEventListener("click", () => (p.hidden ? open() : close()));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !p.hidden) close(); });
    document.addEventListener("click", (e) => { if (!p.hidden && !w.contains(e.target)) close(); });
    return true;
  }
  // the tracker header is drawn by the page's own script, so wait for it
  if (!mount()) { const mo = new MutationObserver(() => { if (mount()) mo.disconnect(); }); mo.observe(document.documentElement, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 15000); }
})();
