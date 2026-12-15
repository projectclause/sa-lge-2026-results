(() => {
  /* G20 Leaders' Summit (Without South Africa): what the leaders said, as reported. Shown until the summit ends. */
  if (Date.now() > Date.parse('2026-12-16T00:00:00+02:00')) return;
  const slot = document.getElementById('g20chat'); if (!slot) return;
  const IMG = { 'united-states': 'trump', 'united-kingdom': 'burnham', russia: 'putin', japan: 'takaichi', canada: 'carney', brazil: 'lula', au: 'ndayishimiye' };
  const F = (k) => `assets/g20/${IMG[k]}.webp`;
  const L = { trump: ['Donald Trump', 'united-states', 'US · host'], burnham: ['Andy Burnham', 'united-kingdom', 'UK'], putin: ['Vladimir Putin', 'russia', 'Russia · by video'], takaichi: ['Sanae Takaichi', 'japan', 'Japan'], carney: ['Mark Carney', 'canada', 'Canada'], lula: ['Lula da Silva', 'brazil', 'Brazil'], ndayishimiye: ['Évariste Ndayishimiye', 'au', 'African Union chair · Burundi'] };
  // q: words quoted by the outlet, verbatim. r: reported, not a quote.
  const M = [
    { sys: '14 Dec · Doral, Florida · South Africa and Zelenskiy not invited', one: true },
    { who: 'burnham', q: 'There is one person who could end the killing now and bring about a permanent ceasefire, and that is <mark>President Putin</mark>.', src: 'Reuters' },
    { sys: 'Merz, Macron, Meloni and Carney also called on Putin to end the war · Reuters' },
    { sys: 'Vladimir Putin joined by video' },
    { who: 'putin', q: 'We hear condemnation of allegedly illegal invasion of Russian troops into Ukraine… <mark>it’s not an invasion</mark> of Russian troops.', src: 'NBC News' },
    { who: 'trump', q: '<mark>It takes two to tango.</mark>', note: 'Asked about Burnham’s remarks', src: 'The Guardian' },
    { who: 'takaichi', r: 'Warned that <mark>export restrictions on critical minerals</mark> threaten supply chains critical to the global economy.', src: 'Reuters' },
    { who: 'carney', r: 'Said <mark>global debt exceeds 100%</mark> of world output, and urged governments to rein in day-to-day spending.', src: 'AP' },
    { who: 'trump', r: 'Announced a <mark>trade deal with India</mark> he said was worth more than $500 billion, including Boeing planes.', src: 'AP' },
    { who: 'lula', r: '<mark>Confronted Trump</mark> over South Africa’s exclusion and said tariffs weaponise trade.', src: 'News24' },
    { who: 'trump', q: 'Well, <mark>the African Union is here</mark>.', note: 'On having no regrets about excluding South Africa', src: 'EWN' },
    { who: 'ndayishimiye', q: 'Mr. President, the <mark>credibility and legitimacy of the G20</mark> rest on the full participation of all its members… the African Union <mark>deeply regrets the absence of South Africa</mark>, a founding member of the G20.', note: 'Addressing Trump at the summit', src: 'Africanews / AFP' },
  ];
  let prev = null;
  const row = (m) => {
    if (m.sys) { prev = null; return `<p class="gc-sys${m.one ? ' one' : ''}">${m.sys}</p>`; }
    const [n, img, c] = L[m.who]; const same = prev === m.who; prev = m.who;
    const me = m.who === 'trump';
    return `<div class="gc-m${me ? ' me' : ''}${same ? ' cont' : ''}">
      ${me ? '' : `<span class="gc-av">${same ? '' : `<img src="${F(img)}" alt="">`}</span>`}
      <div class="gc-b${m.r ? ' rep' : ''}">${same ? '' : `<p class="gc-n">${n} <span>${c}</span></p>`}
        ${m.note ? `<p class="gc-note">${m.note}</p>` : ''}
        ${m.q ? `<p class="gc-q">“${m.q}”</p>` : `<p class="gc-r"><i>Reported</i>${m.r}</p>`}
        <p class="gc-s">${m.src}</p></div>
      ${me ? `<span class="gc-av">${same ? '' : `<img src="${F(img)}" alt="">`}</span>` : ''}</div>`;
  };
  const faces = ['united-states', 'united-kingdom', 'russia', 'japan', 'canada', 'brazil'];
  const html = `<section class="gc"><header class="gc-hd"><span class="gc-fs">${faces.map((f) => `<i><img src="${F(f)}" alt=""></i>`).join('')}</span>
      <div><p class="gc-t">G20 Leaders’ Summit <span>(Without South Africa)</span></p><p class="gc-st"><b><i></i>LIVE</b> What the leaders are saying, as reported</p></div><button class="gc-up" hidden aria-label="Collapse the chat">Collapse<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button></header>
    <div class="gc-body">${(() => { const out = M.map(row); const k = M.findIndex((m) => m.who); const rest = out.slice(k + 1);
      const more = M.slice(k + 1).filter((m) => m.who); const fs = [...new Set(more.map((m) => L[m.who][1]))];
      return out.slice(0, k + 1).join('') + `<div class="gc-more" hidden>${rest.join('')}</div>
        <button class="gc-x" aria-expanded="false"><span class="gc-xf">${fs.map((f) => `<i><img src="${F(f)}" alt=""></i>`).join('')}</span><span class="gc-xt">Show ${more.length} more messages</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>`; })()}</div>
    <p class="gc-ft">Quotation marks show words an outlet quoted directly. “Reported” shows what an outlet said a leader said or did. Preamble does not write the words.<br><span class="gc-cr">Photos, cut out and made black and white by Preamble: Trump, Daniel Torok / White House (public domain); Burnham, Prime Minister’s Office (<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="noopener">OGL 3</a>); Putin, Presidential Press Service of Russia (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>); Takaichi, Cabinet Public Affairs Office of Japan (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>); Carney, Bryan Berlin (<a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>); Lula, Palácio do Planalto (<a href="https://creativecommons.org/licenses/by/2.0/" rel="noopener">CC BY 2.0</a>). All via Wikimedia Commons, except Ndayishimiye, an official portrait.</span></p></section>`;
  const css = `<style id="gccss">
  .gc{margin:8px 0 28px;font-family:"DM Sans",sans-serif;border:1px solid #e6e6e2;border-radius:20px;overflow:hidden;background:#fff;max-width:720px}
  .gc-hd{display:flex;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid #eee;background:#fff}
  .gc-fs{display:flex}.gc-fs i{width:34px;height:34px;border-radius:4px;overflow:hidden;background:#f6e9e4;border:2px solid #fff;margin-left:-12px}.gc-fs i:first-child{margin-left:0}.gc-fs img,.gc-av img{width:100%;height:100%;object-fit:cover;filter:grayscale(1)}
  .gc-t{margin:0;font:700 16px "DM Sans";color:#111}.gc-st{margin:2px 0 0;font-size:12.5px;color:#777;display:flex;align-items:center;gap:8px}
  .gc-st b{display:inline-flex;align-items:center;gap:5px;color:#c0272d;font:800 11px "DM Sans";letter-spacing:.06em}.gc-st b i{width:7px;height:7px;border-radius:50%;background:#c0272d;animation:sdp 1.4s infinite}@keyframes sdp{50%{opacity:.25}}
  .gc-body{background:#f4f4f1;padding:18px 18px 8px;display:flex;flex-direction:column;gap:4px}
  .gc-sys{align-self:center;margin:10px 0;padding:6px 12px;border-radius:999px;background:#e7e7e2;color:#555;font:600 12px "DM Sans";text-align:center;max-width:90%}
  .gc-m{display:flex;align-items:flex-end;gap:8px;max-width:86%;margin-top:8px}.gc-m.cont{margin-top:0}
  .gc-m.me{align-self:flex-end}
  .gc-av{width:36px;height:36px;border-radius:4px;overflow:hidden;background:#f6e9e4;flex:none}.gc-m.cont .gc-av{background:none}
  .gc-b{background:#fff;border-radius:16px 16px 16px 4px;padding:10px 14px 8px;box-shadow:0 1px 0 rgba(0,0,0,.05)}
  .gc-m.me .gc-b{background:#0c1724;color:#fff;border-radius:16px 16px 4px 16px}
  .gc-n{margin:0 0 3px;font:700 13px "DM Sans";color:#111}.gc-n span{font-weight:500;color:#888}.gc-m.me .gc-n{color:#fff}.gc-m.me .gc-n span{color:#9fb0c3}
  .gc-note{margin:0 0 4px;font-size:12.5px;color:#888}.gc-m.me .gc-note{color:#9fb0c3}
  .gc-q{margin:0;font:500 17px/1.42 "DM Sans"}
  .gc-r{margin:0;font:400 15.5px/1.45 "DM Sans";color:#333}.gc-m.me .gc-r{color:#e6ebf1}
  .gc-r i{display:inline-block;font:700 10.5px "DM Sans";letter-spacing:.07em;text-transform:uppercase;font-style:normal;color:#888;border:1px solid #ccc;border-radius:4px;padding:1px 5px;margin-right:7px;vertical-align:2px}
  .gc-m.me .gc-r i{color:#9fb0c3;border-color:#4a5a6c}
  .gc-x{align-self:center;display:flex;align-items:center;gap:10px;margin:12px 0 8px;padding:8px 14px 8px 8px;border:0;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.1);font:700 14px "DM Sans";color:#111;cursor:pointer}
  .gc-x svg{width:18px;height:18px;fill:none;stroke:#111;stroke-width:2;transition:transform .3s}.gc-x[aria-expanded="true"] svg{transform:rotate(180deg)}
  .gc-xf{display:flex}.gc-xf i{width:26px;height:26px;border-radius:4px;overflow:hidden;background:#f6e9e4;border:2px solid #fff;margin-left:-8px}.gc-xf i:first-child{margin-left:0}.gc-xf img{width:100%;height:100%;object-fit:cover;filter:grayscale(1)}
  .gc-more{display:flex;flex-direction:column;gap:4px;overflow:hidden;animation:gcin .45s ease}.gc-more[hidden]{display:none}@keyframes gcin{from{opacity:0;transform:translateY(-8px)}}
  .gc-x[aria-expanded="true"] .gc-xf{display:none}
  .gc-sys.one{white-space:nowrap;max-width:none}
  .gc-t span{color:#c0272d}
  .gc-hd > div{flex:1}
  .gc-up{display:flex;align-items:center;gap:6px;border:0;border-radius:999px;background:#0c1724;color:#fff;font:700 13px "DM Sans";padding:8px 12px 8px 14px;cursor:pointer}.gc-up[hidden]{display:none}.gc-up svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.2}
  .gc-hd{position:sticky;top:0;z-index:2}
  .gc{overflow:clip}
  .gc-cr{display:block;margin-top:6px;font-size:10.5px;line-height:1.45;color:#a0a09a}.gc-cr a{color:inherit}
  #g20chat{max-width:680px;margin:0 auto 28px}#g20chat .gc{margin:0;max-width:none;border-radius:22px}
  @media (min-width:1240px){#g20chat{position:relative;left:-60px}}
  @media (max-width:700px){#g20chat{margin:0 0 22px}main.wrap{display:flex;flex-direction:column}main.wrap>#cols{display:contents}main.wrap>#cols>*{order:3;margin-bottom:20px}main.wrap>#cols>:first-child{order:1}main.wrap>#g20chat{order:2}}
  .gc mark{background:#c9f078;color:#111;padding:0 2px}
  .gc-s{margin:5px 0 0;font:600 11.5px "DM Sans";color:#999;text-align:right}.gc-m.me .gc-s{color:#7f93a8}
  .gc-ft{margin:0;padding:12px 20px 16px;font-size:12px;color:#888;background:#f4f4f1}
  @media (max-width:700px){.gc-hd{flex-wrap:wrap;gap:10px;padding:14px 16px}.gc-hd > div{flex-basis:100%;order:2}.gc-t{white-space:nowrap;font-size:min(15px,3.95vw);letter-spacing:-.01em}.gc-up{order:1;margin-left:auto}.gc-fs i{width:28px;height:28px;margin-left:-9px}.gc-st{flex-wrap:wrap}.gc-sys{font-size:11.5px}.gc-sys.one{font-size:10.5px;padding:6px 10px;letter-spacing:-.01em}}@media (max-width:360px){.gc-sys.one{font-size:9px;padding:5px 8px}.gc{border-radius:16px}.gc-body{padding:14px 10px 6px}.gc-m{max-width:92%}.gc-q{font-size:16px}.gc-r{font-size:14.5px}.gc-av{width:30px;height:30px}}
  </style>`;
  document.head.insertAdjacentHTML('beforeend', css);
  slot.innerHTML = html;
  const x = document.querySelector('.gc-x'), more = document.querySelector('.gc-more'), body = document.querySelector('.gc-body');
  const n = more.querySelectorAll('.gc-m').length;
  x.onclick = () => { const open = more.hidden; more.hidden = !open; x.setAttribute('aria-expanded', open);
    x.querySelector('.gc-xt').textContent = open ? 'Show less' : `Show ${n} more messages`; if (open) body.appendChild(x); else more.before(x);
    up.hidden = !open; const off = topBars(); document.querySelector('.gc-hd').style.top = off + 'px';
    if (!open) { const g = document.querySelector('.gc'); scrollTo({ top: g.getBoundingClientRect().top + scrollY - off - 8, behavior: 'smooth' }); } };
  // height of anything pinned to the top of the page (header, story circles), so the chat's own bar sits under it
  const topBars = () => Math.max(0, ...[...document.querySelectorAll('body *')].filter((e) => { if (e.closest('.gc')) return false; const cs = getComputedStyle(e); if (cs.position !== 'sticky' && cs.position !== 'fixed') return false; const r = e.getBoundingClientRect(); return r.top <= 1 && r.height > 0 && r.height < 320 && r.width > innerWidth * 0.6; }).map((e) => e.getBoundingClientRect().bottom));
  const up = document.querySelector('.gc-up'); up.onclick = () => x.onclick();
})();
