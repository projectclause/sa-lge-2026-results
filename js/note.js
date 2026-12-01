// Small "i" notes outside the Coalitions Tracker (which has its own): tap the "i" beside the International pill
// for a short explanation, in a popover on desktop and a bottom sheet on phones, styled like the Public Broadcaster note.
(function () {
  "use strict";
  if (document.querySelector(".pl")) return; // the Coalitions Tracker handles its own notes
  const NOTES = { intl: ["International", "Reported by a news outlet based outside South Africa, such as Reuters, the BBC or The New York Times."] };
  document.body.insertAdjacentHTML("beforeend", '<div class="pl-how" role="dialog" hidden><button type="button" class="pl-how-x" aria-label="Close">×</button><p class="pl-how-h"></p><p class="pl-how-t"></p></div><div class="pl-how-bg" hidden></div>');
  const boxes = document.querySelectorAll(".pl-how[role=dialog]"), bgs = document.querySelectorAll(".pl-how-bg"), box = boxes[boxes.length - 1], bg = bgs[bgs.length - 1];
  let from = null;
  const close = () => { box.hidden = bg.hidden = true; if (from) from.setAttribute("aria-expanded", "false"); from = null; };
  const open = (el) => {
    if (from === el) return close();
    const n = NOTES[el.dataset.note]; if (!n) return;
    from = el; el.setAttribute("aria-expanded", "true");
    box.querySelector(".pl-how-h").textContent = n[0]; box.querySelector(".pl-how-t").textContent = n[1]; box.setAttribute("aria-label", "About " + n[0].toLowerCase());
    box.hidden = false;
    const phone = matchMedia("(max-width: 720px)").matches; bg.hidden = !phone; box.classList.toggle("sheet", phone);
    if (!phone) { const r = el.getBoundingClientRect(), w = box.offsetWidth; box.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12)) + scrollX + "px"; box.style.top = r.bottom + scrollY + 8 + "px"; }
    else box.style.left = box.style.top = "";
    box.querySelector(".pl-how-x").focus({ preventScroll: true });
  };
  // capture phase: the "i" sits inside a link, so the tap must not open the article
  document.addEventListener("click", (e) => {
    const i = e.target.closest(".pl-i[data-note]");
    if (i) { e.preventDefault(); e.stopPropagation(); open(i); return; }
    if (e.target.closest(".pl-how-x") || (!box.hidden && !e.target.closest(".pl-how"))) close();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !box.hidden) { const f = from; close(); f && f.focus(); }
    const i = e.target.closest && e.target.closest(".pl-i[data-note]");
    if (i && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); open(i); }
  }, true);
})();
