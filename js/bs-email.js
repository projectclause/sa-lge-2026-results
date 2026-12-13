// Business Science on phones: 6 seconds into a visit, the "Email us to get started" sheet from the News Tracker
// slides up (once a week at most). Desktop never shows it.
(function () {
  "use strict";
  const KEY = "pre-bt-biz-seen", WEEK = 7 * 864e5;
  const due = () => { try { return Date.now() - (+localStorage.getItem(KEY) || 0) > WEEK; } catch (e) { return false; } };
  if (!matchMedia("(max-width: 720px)").matches || !due()) return;
  setTimeout(() => {
    if (!due() || document.querySelector(".bt-wrap")) return;
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* ignore */ }
    const box = document.createElement("div");
    box.className = "bt-wrap"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "bt-h");
    box.innerHTML = `<div class="bt">
      <button type="button" class="bt-x" aria-label="Close">×</button>
      <h2 id="bt-h">Build and track your own stories</h2>
      <p>Pick the people, companies or issues that matter to you. Preamble tracks every report, voice and outlet, and shows you where the story is heading.</p>
      <a class="bt-go" href="mailto:preamblehq@gmail.com?subject=Build%20and%20track%20my%20own%20stories"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Email us to get started</a>
      <span class="bt-mail">or write to <b>preamblehq@gmail.com</b></span>
      <button type="button" class="bt-no">Keep browsing</button></div>`;
    document.body.appendChild(box); document.body.style.overflow = "hidden";
    requestAnimationFrame(() => box.classList.add("on"));
    const close = () => { box.classList.remove("on"); document.body.style.overflow = ""; setTimeout(() => box.remove(), 250); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".bt-x,.bt-no")) close(); });
  }, 6000);
})();
