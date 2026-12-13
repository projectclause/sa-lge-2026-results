// "Signup to Preamble": after a minute on the site, ask once for an email and send it to the
// Preamble sign-ups Google Sheet (through the Apps Script web app in google-apps-script/signup.gs).
(function () {
  "use strict";
  // Paste the Apps Script web app URL here after deploying google-apps-script/signup.gs
  const SIGNUP_URL = "https://script.google.com/macros/s/AKfycbzQ1dVbTh65mMQ2DRUu7SCzUDcplcfyr4Rtw2YiNQwe08SOoE40s4IckZPNNHradaZ7ig/exec";
  // a page can ask for its own timing: data-delay="6" (seconds on this page) and data-phone-only (no pop-up on desktop)
  const CS = document.currentScript, OWN = CS && Number(CS.dataset.delay) > 0, PHONE_ONLY = !!(CS && "phoneOnly" in CS.dataset);
  const DELAY = OWN ? Number(CS.dataset.delay) * 1000 : 60 * 1000;
  // what we remember about the reader in this browser: { email, first, last }
  const me = () => { try { return JSON.parse(localStorage.getItem("pre-me") || "{}"); } catch (e) { return {}; } };
  const remember = (o) => { try { localStorage.setItem("pre-me", JSON.stringify(Object.assign(me(), o))); } catch (e) {} };
  const send = (fields) => SIGNUP_URL
    ? fetch(SIGNUP_URL, { method: "POST", mode: "no-cors", body: new URLSearchParams(Object.assign({ page: location.pathname, device: matchMedia("(max-width: 720px)").matches ? "phone" : "desktop" }, fields)) })
    : Promise.reject(new Error("off"));
  // the Preamble Briefing look (design B): navy card, neon-green-to-sky-blue headline and button.
  // Kept here so every page that loads this file (Beta included) gets the same box.
  const TAG = "Find Trends Before Competitors";
  if (!document.getElementById("su-b-css")) {
    const st = document.createElement("style"); st.id = "su-b-css";
    st.textContent = `
.su{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:16px;opacity:0;transition:opacity .25s;font-family:"DM Sans",system-ui,sans-serif}
.su.on{opacity:1}.su-back{position:absolute;inset:0;background:rgba(6,14,28,.6);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.su .su-box{--g:linear-gradient(90deg,#3dff8f 0%,#2ff3e0 45%,#38bdf8 100%);position:relative;width:min(480px,100%);box-sizing:border-box;background:#0b1b33;color:#fff;text-align:center;padding:38px 30px 28px;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.45);transform:translateY(10px);transition:transform .25s}
.su.on .su-box{transform:none}
.su .su-box::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:var(--g)}
.su .su-box::after{content:"";position:absolute;inset:auto -15% -75% -15%;height:120%;background:radial-gradient(closest-side,rgba(47,243,224,.2),transparent);pointer-events:none}
.su .su-box>*{position:relative;z-index:1}
.su .su-x{position:absolute;top:12px;right:12px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#c7d3e3;font-size:20px;line-height:32px;cursor:pointer}
.su .su-brand{margin:0;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7fe9ff}
.su .su-box h2{margin:10px 0 10px;font-size:34px;line-height:1.06;font-weight:800;letter-spacing:-.02em;background:var(--g);-webkit-background-clip:text;background-clip:text;color:transparent}
.su .su-note{margin:0 auto 20px;max-width:380px;color:#c7d3e3;font:500 17px/1.45 "DM Sans",system-ui,sans-serif}
.su .su-lab{display:none}
.su .su-row{display:flex;gap:8px}
.su .su-row input,.su .su-in{flex:1;min-width:0;width:100%;box-sizing:border-box;padding:13px 14px;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:16px;margin:0 0 10px}
.su .su-row input{margin:0}
.su .su-row input::placeholder,.su .su-in::placeholder{color:#9fb0c6}
.su .su-row input:focus,.su .su-in:focus{outline:2px solid #2ff3e0;outline-offset:1px}
.su .su-go{flex:none;padding:0 20px;border:0;border-radius:8px;background:var(--g);color:#04121f;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.su .su-go-w{width:100%;padding:14px}.su .su-go:disabled{opacity:.6}
.su .su-priv{margin:12px 0 0;font-size:12px;line-height:1.4;color:#8ea0b8}.su .su-priv a{color:inherit;text-decoration:underline}
.su .su-msg{margin:10px 0 0;font-size:14px}.su .su-msg:empty{display:none}.su .su-ok{color:#3dff8f;font-weight:700;font-size:16px}.su .su-err{color:#ff8a80}
.su .su-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
@media (max-width:420px){.su .su-box{padding:34px 20px 24px}.su .su-box h2{font-size:29px}.su .su-row{flex-direction:column}.su .su-go{padding:13px}}
/* solid black, white text, white button with rounded corners */
.su .su-box{background:#000;color:#fff;border:1px solid rgba(255,255,255,.1);box-shadow:0 20px 50px rgba(0,0,0,.45)}
.su .su-box::before,.su .su-box::after{display:none}
.su-back{background:rgba(6,14,28,.35)}
.su .su-brand{color:rgba(255,255,255,.65)}
.su .su-box h2{background:none;-webkit-background-clip:initial;background-clip:initial;color:#fff}
.su .su-note{color:rgba(255,255,255,.8)}.su .su-priv{color:rgba(255,255,255,.7)}
.su .su-row input,.su .su-in{background:#1a1a1a;border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:10px;padding:13px 16px}
.su .su-row input::placeholder,.su .su-in::placeholder{color:rgba(255,255,255,.55)}
.su .su-row input:focus,.su .su-in:focus{outline:none;border-color:rgba(255,255,255,.5);background:rgba(255,255,255,.15)}
.su .su-go{border-radius:10px;padding:0 24px;background:#fff;color:#0a0a0a}.su .su-go-w{padding:14px}
.su .su-x{background:rgba(255,255,255,.14);color:#fff}
.su .su-ok{color:#fff}.su .su-err{color:#ffb4ab}
@media (max-width:420px){.su .su-go{padding:14px 24px}}
/* phones: the one-minute pop-up is a sheet that slides up over the bottom half of the screen */
@media (max-width:720px){
.su.su-bar{place-items:end stretch;padding:0}
.su.su-bar .su-box{width:100%;max-width:none;min-height:50vh;border-radius:0;border-width:1px 0 0;display:flex;flex-direction:column;justify-content:center;padding:34px 22px max(26px,env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .4s cubic-bezier(.2,.8,.2,1)}
.su.su-bar.on .su-box{transform:none}
.su.su-bar .su-box::before{display:block;content:"";position:absolute;top:10px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:rgba(255,255,255,.35)}
.su.su-bar .su-x{top:16px}
}
/* desktop: the one-minute pop-up is a bar along the bottom of the screen; the page stays usable */
@media (min-width:721px){
.su.su-bar{place-items:end stretch;padding:0;pointer-events:none}
.su.su-bar .su-back{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;pointer-events:none}
.su.su-bar .su-box{pointer-events:auto;width:100%;max-width:none;border-radius:0;display:grid;grid-template-columns:auto 1fr minmax(380px,460px);grid-template-areas:"h note form" "h note form" "h note priv";column-gap:36px;align-items:center;text-align:left;padding:22px max(64px,calc(50% - 600px)) 20px;transform:translateY(100%)}
.su.su-bar.on .su-box{transform:none}
.su.su-bar .su-brand{grid-area:brand;align-self:end}
.su.su-bar .su-box h2{grid-area:h;font-size:30px;margin:0;align-self:center}
.su.su-bar .su-note{grid-area:note;margin:0;max-width:none;font-size:15px}
.su.su-bar .su-row{grid-area:form}
.su.su-bar .su-priv{grid-area:priv;margin:4px 0 0}
.su.su-bar .su-msg{grid-area:priv}
.su.su-bar .su-x{top:50%;transform:translateY(-50%);right:16px}
.su.su-bar .su-box::after{inset:-40% 30% auto 30%}
.su.su-bar .su-box{transition:transform .35s cubic-bezier(.2,.8,.2,1)}
}
@media (min-width:721px) and (max-width:1100px){.su.su-bar .su-box{grid-template-columns:auto minmax(320px,1fr);grid-template-areas:"h form" "h form" "h priv";padding:20px 64px 18px 28px}.su.su-bar .su-note{display:none}}`;
    document.head.appendChild(st);
  }
  // under the submit button of any form that asks for an email
  const PRIVACY = `<p class="su-priv">We’ll only use your email for Preamble updates. <a href="privacy.html">Privacy &amp; cookies</a></p>`;
  // a small form prompt in the same style as the sign-up box; resolves with the values, or null if closed
  function ask({ title, note, fields, button }) {
    return new Promise((resolve) => {
      const last = document.activeElement, wrap = document.createElement("div");
      wrap.className = "su";
      wrap.innerHTML = `<div class="su-back"></div>
        <form class="su-box" role="dialog" aria-modal="true" aria-labelledby="su-h" novalidate>
          <button type="button" class="su-x" aria-label="Close">×</button>
          <p class="su-brand">${TAG}</p><h2 id="su-h">${title}</h2>${note ? `<p class="su-note">${note}</p>` : ""}
          ${fields.map((f) => `<label class="su-lab" for="su-${f.name}">${f.label}</label><input class="su-in" id="su-${f.name}" name="${f.name}" type="${f.type || "text"}" autocomplete="${f.auto || "off"}" placeholder="${f.label}" required>`).join("")}
          <button type="submit" class="su-go su-go-w">${button}</button>
          ${fields.some((f) => f.type === "email") ? PRIVACY : ""}
          <p class="su-msg" aria-live="polite"></p></form>`;
      document.body.appendChild(wrap);
      const form = wrap.querySelector("form"), msg = wrap.querySelector(".su-msg");
      requestAnimationFrame(() => { wrap.classList.add("on"); form.querySelector(".su-in").focus(); });
      const done = (v) => { wrap.classList.remove("on"); setTimeout(() => wrap.remove(), 250); document.removeEventListener("keydown", key); if (last && last.focus) last.focus(); resolve(v); };
      const key = (e) => { if (e.key === "Escape") done(null); };
      document.addEventListener("keydown", key);
      wrap.querySelector(".su-x").onclick = () => done(null);
      wrap.querySelector(".su-back").onclick = () => done(null);
      form.onsubmit = (e) => {
        e.preventDefault();
        const v = {}; let bad = "";
        fields.forEach((f) => { v[f.name] = form[f.name].value.trim(); if (!bad && (!v[f.name] || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v[f.name])))) bad = f.type === "email" ? "Please enter a valid email address." : "Please fill in your " + f.label.toLowerCase() + "."; });
        if (bad) { msg.textContent = bad; msg.className = "su-msg su-err"; return; }
        done(v);
      };
    });
  }
  window.PRE = { me, remember, send, ask };
  const store = (k, v) => { try { v === undefined ? null : localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
  const sess = (k, v) => { try { if (v !== undefined) sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch (e) { return null; } };
  // signed up: never ask again; closed: ask again after a week
  if (store("pre-signed") || Date.now() - Number(store("pre-signup-later") || 0) < 7 * 864e5) return;
  // the minute counts across pages in the same visit
  let start = Number(sess("pre-start")) || Date.now(); sess("pre-start", String(start));
  const wait = OWN ? DELAY : Math.max(0, DELAY - (Date.now() - start));

  function open() {
    if (document.querySelector(".su") || store("pre-signed")) return; // signed up elsewhere during this visit (e.g. the News Tracker search)
    const last = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "su su-bar";
    wrap.innerHTML = `
      <div class="su-back"></div>
      <form class="su-box" role="dialog" aria-modal="true" aria-labelledby="su-h" novalidate>
        <button type="button" class="su-x" aria-label="Close">×</button>
        <h2 id="su-h">${TAG}</h2>
        <p class="su-note">Discover Trends Before Everyone Else</p>
        <label class="su-lab" for="su-email">Email address</label>
        <div class="su-row">
          <input id="su-email" type="email" name="email" autocomplete="email" inputmode="email" required placeholder="Your email">
          <button type="submit" class="su-go">Sign up free</button>
        </div>
        <input type="text" name="website" class="su-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        ${PRIVACY}
        <p class="su-msg" aria-live="polite"></p>
      </form>`;
    document.body.appendChild(wrap);
    const form = wrap.querySelector("form"), input = wrap.querySelector("#su-email"), msg = wrap.querySelector(".su-msg");
    requestAnimationFrame(() => { wrap.classList.add("on"); if (matchMedia("(min-width: 721px)").matches) form.setAttribute("aria-modal", "false"); }); // no keyboard until the reader taps the email box
    const close = (later) => {
      if (later) store("pre-signup-later", String(Date.now()));
      wrap.classList.remove("on"); setTimeout(() => wrap.remove(), 250);
      document.removeEventListener("keydown", onKey);
      if (last && last.focus) last.focus();
    };
    const onKey = (e) => { if (e.key === "Escape") close(true); };
    document.addEventListener("keydown", onKey);
    wrap.querySelector(".su-x").onclick = () => close(true);
    wrap.querySelector(".su-back").onclick = () => close(true);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "Please enter a valid email address."; msg.className = "su-msg su-err"; input.focus(); return; }
      if (!SIGNUP_URL) { msg.textContent = "Sign-ups aren’t switched on yet. Please try again soon."; msg.className = "su-msg su-err"; return; }
      const btn = form.querySelector(".su-go"); btn.disabled = true; btn.textContent = "Signing up…";
      try {
        const body = new URLSearchParams({ email, website: form.website.value, page: location.pathname, device: matchMedia("(max-width: 720px)").matches ? "phone" : "desktop" });
        await fetch(SIGNUP_URL, { method: "POST", mode: "no-cors", body });
        store("pre-signed", "1"); remember({ email });
        form.querySelector(".su-row").remove(); form.querySelector(".su-lab").remove();
        msg.textContent = "✓ You’re on the list."; msg.className = "su-msg su-ok";
        setTimeout(() => close(false), 2200);
      } catch (err) {
        btn.disabled = false; btn.textContent = "Sign up free";
        msg.textContent = "Something went wrong. Please try again."; msg.className = "su-msg su-err";
      }
    };
  }
  if (!PHONE_ONLY || matchMedia("(max-width: 720px)").matches) setTimeout(open, wait);
})();
