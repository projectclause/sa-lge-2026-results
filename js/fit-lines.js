// Keeps a headline to a set number of lines (Preamble's rule: 3). Mark it with data-fit-lines="3".
// It first shrinks the font, one pixel at a time, down to 66% of its normal size; only if it still runs over does it end
// with "…" (the full headline then shows on hover). Re-fits when the text changes, the window resizes or the web fonts load.
(() => {
  const css = document.createElement("style");
  css.textContent = ".fit-clamped{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}";
  document.head.appendChild(css);

  const lineCount = (el) => {
    const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.15;
    return Math.round(el.getBoundingClientRect().height / lh);
  };
  const fit = (el) => {
    const n = +el.dataset.fitLines || 3;
    el.style.fontSize = ""; el.style.webkitLineClamp = ""; el.classList.remove("fit-clamped"); el.removeAttribute("title");
    if (!el.offsetParent && getComputedStyle(el).position !== "fixed") return; // not on screen (e.g. a hidden tab)
    const base = parseFloat(getComputedStyle(el).fontSize), min = Math.round(base * 0.66);
    let size = base;
    while (lineCount(el) > n && size > min) { size -= 1; el.style.fontSize = size + "px"; }
    if (lineCount(el) > n) { el.classList.add("fit-clamped"); el.style.webkitLineClamp = String(n); el.title = el.textContent.trim(); }
  };
  let queued = false;
  const fitAll = () => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; document.querySelectorAll("[data-fit-lines]").forEach(fit); });
  };
  window.fitLines = fitAll;
  new MutationObserver(fitAll).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  addEventListener("resize", fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fitAll) : fitAll();
})();
