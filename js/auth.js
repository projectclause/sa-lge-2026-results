/* Sign in with Google (Firebase Authentication).
   The 38 KB sign-in library (js/firebase-auth.bundle.js) loads only when a reader taps Sign in,
   or quietly after the page has loaded for a reader who signed in before. */
(() => {
  const KEY = "pre-auth", PK = "pre-prefs", LIB = "js/firebase-auth.bundle.js?v=5";
  // WhatsApp sign-in: off until the two Cloud Functions are deployed (firebase/functions); ?wa=1 shows it for testing
  const WA = false || /[?&]wa=1\b/.test(location.search), FN = "https://europe-west1-preamble-8789e.cloudfunctions.net/";
  const WAI = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/><path fill="#fff" d="M17.4 14.5c-.3-.1-1.7-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.6 7.6 0 0 1-3.8-3.3c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.5-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3z"/></svg>`;
  if (window.PreMe) return;
  const tools = document.querySelector(".mh-tools"); // the header Sign in button goes here; pages without it still get window.PreMe
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const css = `
  .si-b{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;margin-left:10px;border:1px solid #d9d9d9;border-radius:999px;background:#fff;color:#111;font:600 13.5px "DM Sans",system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  .si-b svg{width:17px;height:17px;flex:none}
  .si-b.me{padding:0;width:36px;justify-content:center;overflow:hidden;background:#0c1724;color:#fff;border-color:#0c1724;font-size:15px}
  .si-b.me img{width:100%;height:100%;object-fit:cover}
  html.dark .si-b{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff}
  @media (max-width:700px){.si-b{width:36px;padding:0;justify-content:center;margin-left:8px}.si-b span{display:none}}
  .si-m{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(10,14,20,.45);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:"DM Sans",system-ui,sans-serif;animation:sif .2s ease}
  @keyframes sif{from{opacity:0}}
  .si-c{position:relative;text-align:center;width:min(420px,calc(100vw - 24px));box-sizing:border-box;padding:34px 24px 22px;border-radius:16px;background:#fff;color:#111;box-shadow:0 30px 80px rgba(0,0,0,.25)}
  .si-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:#f1f1ee;font-size:20px;line-height:1;cursor:pointer;color:#111}
  .si-c h2{margin:4px 0 6px;padding:0;font:700 clamp(18px,5.6vw,24px)/1.2 "DM Sans",sans-serif;letter-spacing:-.015em;color:#111}
  .si-c p{margin:0 0 24px;font-size:16px;line-height:1.45;color:#333}
  .si-g{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:50px;border:1.5px solid #111;border-radius:8px;background:#fff;color:#111;font:600 16px "DM Sans",sans-serif;cursor:pointer}
  .si-ms,.si-wa{margin-top:10px}.si-wa[hidden]{display:none}.si-wf{margin-top:12px;text-align:left}.si-wf label{display:block;font-size:13px;font-weight:600;margin:0 0 6px;color:#333}.si-wf input{box-sizing:border-box;width:100%;height:46px;border:1px solid #c9ccd1;border-radius:10px;padding:0 14px;font-family:inherit;font-size:16px;font-weight:500;letter-spacing:.02em}.si-wf input:focus{outline:none;border-color:#0c1724}.si-wf .si-go{margin-top:10px;width:100%;height:46px;border:0;border-radius:10px;background:#0c1724;color:#fff;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer}.si-wf .si-go[disabled]{opacity:.6;cursor:wait}.si-wf .si-lk{margin:10px 0 0;font-size:13px;color:#555}.si-wf .si-lk button{border:0;background:none;padding:0;color:#2a5db0;text-decoration:underline;font:inherit;cursor:pointer}.si-g:hover{background:#f8f9fa}.si-g[disabled]{opacity:.6;cursor:wait}
  .si-g svg{width:20px;height:20px}
  .si-e{min-height:18px;margin:12px 0 0;font-size:13.5px;color:#b3261e}
  .si-f{margin:8px 0 0;font-size:13.5px;line-height:1.5;color:#333}.si-f a{color:#2a5db0;text-decoration:underline;text-underline-offset:2px}
  .si-u{display:flex;align-items:center;gap:14px;margin:0 0 18px}
  .si-av{width:52px;height:52px;border-radius:50%;overflow:hidden;background:#0c1724;color:#fff;display:grid;place-items:center;font:700 20px "DM Sans";flex:none}.si-av img{width:100%;height:100%;object-fit:cover}
  .si-u b{display:block;font-size:16.5px}.si-u small{font-size:13.5px;color:#777}
  .si-my{display:flex;flex-direction:column;gap:2px;margin:0 0 12px;padding:14px 16px;border:1px solid #e6e6e2;border-radius:14px;color:#111;text-decoration:none;font-weight:700;font-size:15.5px}.si-my small{font-weight:400;font-size:13px;color:#777}.si-my:hover{background:#f6f6f3}
  .si-o{width:100%;height:48px;border:0;border-radius:8px;background:#0c1724;color:#fff;font:600 15px "DM Sans";cursor:pointer}
  @media (max-width:700px){.si-c{padding:34px 18px 20px}}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);

  const MS = `<svg viewBox="0 0 21 21" aria-hidden="true"><path fill="#f25022" d="M1 1h9v9H1z"/><path fill="#7fba00" d="M11 1h9v9h-9z"/><path fill="#00a4ef" d="M1 11h9v9H1z"/><path fill="#ffb900" d="M11 11h9v9h-9z"/></svg>`;
  const G = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  const PERSON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`;

  const btn = document.createElement("button");
  btn.className = "si-b"; btn.type = "button";
  const showOut = () => { btn.className = "si-b"; btn.innerHTML = `${PERSON}<span>Sign in</span>`; btn.setAttribute("aria-label", "Sign in"); };
  const face = (u) => u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : !u.displayName && !u.email && u.phoneNumber ? WAI : esc((u.displayName || u.email || "?").trim()[0].toUpperCase());
  const showIn = (u) => { btn.className = "si-b me"; btn.innerHTML = face(u); btn.setAttribute("aria-label", `Signed in as ${u.displayName || u.email}`); };
  showOut();
  const place = () => tools && tools.appendChild(btn); // after the search and the light/dark switch
  place(); setTimeout(place, 0); addEventListener("load", place);

  let user = null, loading = null, known = false;
  // the reader's follows and saves, kept here and in this browser so buttons paint at once; Firestore is the record
  let prefs = (() => { try { const c = JSON.parse(localStorage.getItem(PK) || "null"); return c && localStorage.getItem(KEY) === "1" ? c.data || {} : {}; } catch (e) { return {}; } })();
  const keep = () => { try { user ? localStorage.setItem(PK, JSON.stringify({ uid: user.uid, data: prefs })) : localStorage.removeItem(PK); } catch (e) {} };
  const emit = () => document.dispatchEvent(new CustomEvent("preme:change", { detail: { user, prefs } }));
  const merge = (o, p) => { const r = { ...o }; for (const [k, v] of Object.entries(p)) { if (v === null) delete r[k]; else if (v && typeof v === "object" && !Array.isArray(v)) r[k] = merge(r[k] && typeof r[k] === "object" ? r[k] : {}, v); else r[k] = v; } return r; };
  const load = () => loading || (loading = new Promise((ok, no) => {
    if (window.PreAuth) return ok(window.PreAuth);
    document.addEventListener("preauth:ready", () => ok(window.PreAuth), { once: true });
    const s = document.createElement("script"); s.src = LIB; s.async = true; s.onerror = () => { loading = null; no(new Error("load")); };
    document.head.appendChild(s);
  }).then((A) => { A.onChange(async (u) => {
      user = u; known = true;
      if (u) { localStorage.setItem(KEY, "1"); showIn(u); emit(); try { prefs = (await A.prefs.get()) || {}; keep(); } catch (e) {} }
      else { localStorage.removeItem(KEY); prefs = {}; keep(); showOut(); }
      emit(); waiters.splice(0).forEach((f) => f(u));
    }); return A; }));
  const waiters = [];

  const why = (e) => ({
    "auth/unauthorized-domain": "Sign-in isn’t switched on for this web address yet. Please try again soon.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
    "auth/account-exists-with-different-credential": "This email already signs in with your other account. Please use that button instead.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and try again.",
  })[e && e.code] || "Sign-in didn’t work. Please try again.";

  const modal = (inner) => {
    const m = document.createElement("div"); m.className = "si-m"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = `<div class="si-c"><button class="si-x" aria-label="Close">×</button>${inner}</div>`;
    const close = () => { m.remove(); removeEventListener("keydown", key); btn.focus(); };
    const key = (e) => { if (e.key === "Escape") close(); };
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest(".si-x")) close(); });
    addEventListener("keydown", key); document.body.appendChild(m);
    return { m, close };
  };

  const openIn = (o = {}) => new Promise((done) => {
    const { m, close: shut } = modal(`<h2 id="si-h">${esc(o.title || "Thanks for reading Preamble.")}</h2>
      <p>${esc(o.note || "Log in to continue.")}</p>
      <button class="si-g" type="button" data-p="google">${G}Continue with Google</button>
      <button class="si-g si-ms" type="button" data-p="microsoft">${MS}Continue with Microsoft</button>
      ${WA ? `<button class="si-g si-wa" type="button" data-w="1">${WAI}Continue with WhatsApp</button><div class="si-wf" hidden></div>` : ""}
      <p class="si-e" role="alert"></p>
      <p class="si-f">By continuing, you agree to the <a href="terms.html">Terms of Service</a> and <a href="privacy.html#sign-in">Privacy Policy</a>.</p>`);
    m.setAttribute("aria-labelledby", "si-h");
    const bs = [...m.querySelectorAll(".si-g[data-p]")], err = m.querySelector(".si-e"); bs[0].focus();
    // WhatsApp: number -> a 6-digit code on WhatsApp -> type it in -> signed in
    const wb = m.querySelector(".si-wa"), wf = m.querySelector(".si-wf");
    if (wb) {
      const post = (fn, body) => fetch(FN + fn, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "net"); return j; });
      const WHY = { "bad-number": "Enter a South African cellphone number, like 082 123 4567.", "too-many": "Too many tries. Please wait an hour and try again.",
        "send-failed": "We couldn’t send the WhatsApp message. Check the number is on WhatsApp.", "wrong-code": "That code isn’t right. Check the WhatsApp message.",
        expired: "That code has expired. Send a new one.", net: "Couldn’t reach the sign-in service. Please try again." };
      let phone = "";
      const step1 = () => { wf.innerHTML = `<label for="si-ph">Your WhatsApp number</label><input id="si-ph" type="tel" inputmode="tel" autocomplete="tel" placeholder="082 123 4567" value="${esc(phone)}"><button class="si-go" type="button">Send code</button>`;
        const i = wf.querySelector("input"), b = wf.querySelector(".si-go"); i.focus();
        const send = async () => { err.textContent = ""; b.disabled = true; phone = i.value.trim();
          try { await post("waStart", { phone }); step2(); } catch (e) { err.textContent = WHY[e.message] || WHY.net; } finally { b.disabled = false; } };
        b.onclick = send; i.onkeydown = (e) => { if (e.key === "Enter") send(); }; };
      const step2 = () => { wf.innerHTML = `<label for="si-cd">Enter the 6-digit code we sent on WhatsApp</label><input id="si-cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456"><button class="si-go" type="button">Sign in</button><p class="si-lk">Sent to ${esc(phone)} · <button type="button" data-again="1">Change number or send again</button></p>`;
        const i = wf.querySelector("input"), b = wf.querySelector(".si-go"); i.focus();
        const check = async () => { err.textContent = ""; b.disabled = true;
          try { const [A, j] = await Promise.all([load(), post("waVerify", { phone, code: i.value })]); const r = await A.whatsapp(j.token); close(r && r.user); }
          catch (e) { err.textContent = WHY[e.message] || why(e); } finally { b.disabled = false; } };
        b.onclick = check; i.oninput = () => { i.value = i.value.replace(/\D/g, "").slice(0, 6); if (i.value.length === 6) check(); };
        wf.querySelector("[data-again]").onclick = step1; };
      wb.onclick = () => { wb.hidden = true; wf.hidden = false; err.textContent = ""; load().catch(() => {}); step1(); };
    }
    load().catch(() => {}); // start downloading as soon as the sheet opens
    bs.forEach((g) => g.onclick = async () => {
      bs.forEach((b) => b.disabled = true); err.textContent = "";
      try { const A = await load(); const r = await A[g.dataset.p](); close(r && r.user); }
      catch (e) { if (!(e && (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request"))) err.textContent = e && e.message === "load" ? "Couldn’t reach the sign-in service. Please try again." : why(e); }
      finally { bs.forEach((b) => b.disabled = false); }
    });
    let fin = false; const close = (u) => { if (fin) return; fin = true; shut(); done(u || null); };
    new MutationObserver((_, ob) => { if (!m.isConnected) { ob.disconnect(); if (!fin) { fin = true; done(null); } } }).observe(document.body, { childList: true });
  });

  const openMe = () => {
    const u = user; if (!u) return openIn();
    const { m, close } = modal(`<div class="si-u"><span class="si-av">${face(u)}</span><div><b>${esc(u.displayName || u.phoneNumber || "Signed in")}</b><small>${esc(u.email || (u.displayName ? u.phoneNumber || "" : ""))}</small></div></div>
      <a class="si-my" href="my-preamble.html">My Preamble<small>Stories you follow and save</small></a>
      <button class="si-o" type="button">Sign out</button>
      <p class="si-f">Signed in with ${!(u.providerData || []).length || (u.providerData[0] || {}).providerId === "phone" ? "WhatsApp" : u.providerData[0].providerId === "microsoft.com" ? "Microsoft" : "Google"}. <a href="privacy.html#sign-in">How we use your details</a>.</p>`);
    m.querySelector(".si-o").onclick = async () => { try { await (await load()).signOut(); } catch (e) {} close(); };
  };

  btn.addEventListener("click", () => (user ? openMe() : openIn()));

  // for the rest of the site (js/follow.js): who is signed in, their follows and saves, and a way to ask them to sign in
  window.PreMe = {
    user: () => user,
    prefs: () => prefs,
    known: () => known || localStorage.getItem(KEY) !== "1",
    // resolves with the user, or null if the reader closes the sheet
    signIn: (o) => (user ? Promise.resolve(user) : openIn(o)),
    whenKnown: () => (known || localStorage.getItem(KEY) !== "1" ? Promise.resolve(user) : new Promise((f) => { waiters.push(f); load().catch(() => f(null)); })),
    signOut: async () => { try { await (await load()).signOut(); } catch (e) {} },
    set: async (patch) => { if (!user) throw new Error("signed-out"); prefs = merge(prefs, patch); keep(); emit(); await (await load()).prefs.set(patch); },
  };
  // a reader who signed in before: restore their session once the page is quiet
  if (localStorage.getItem(KEY) === "1") {
    const go = () => load().catch(() => {});
    document.readyState === "complete" ? setTimeout(go, 300) : addEventListener("load", () => setTimeout(go, 300));
  }
})();
