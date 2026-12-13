// Business Science on phones, while the section is still being built: visitors get 60 seconds, then the
// "Email us to get started" sheet from the News Tracker slides up and can't be closed. The only ways on are
// to email us or go back to the Preamble home page. Every visit, every time. Desktop never shows it.
(function () {
  "use strict";
  if (!matchMedia("(max-width: 720px)").matches) return;
  const show = () => {
    if (document.querySelector(".bt-wrap")) return;
    const box = document.createElement("div");
    box.className = "bt-wrap"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "bt-h");
    box.innerHTML = `<div class="bt">
      <span class="bt-tag">Business Science is still being built</span>
      <h2 id="bt-h">Build and track your own stories</h2>
      <p>Pick the people, companies or issues that matter to you. Preamble tracks every report, voice and outlet, and shows you where the story is heading.</p>
      <a class="bt-go" href="mailto:preamblehq@gmail.com?subject=Build%20and%20track%20my%20own%20stories"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Email us to get started</a>
      <span class="bt-mail">or write to <b>preamblehq@gmail.com</b></span>
      <a class="bt-no" href="/">Back to Preamble</a></div>`;
    document.body.appendChild(box); document.body.style.overflow = "hidden";
    requestAnimationFrame(() => box.classList.add("on"));
    box.querySelector(".bt-go").focus({ preventScroll: true });
  };
  let t = setTimeout(show, 60000);
  // coming back via the browser's back/forward cache restarts the 60 seconds
  addEventListener("pageshow", (e) => { if (e.persisted && !document.querySelector(".bt-wrap")) { clearTimeout(t); t = setTimeout(show, 60000); } });
})();
