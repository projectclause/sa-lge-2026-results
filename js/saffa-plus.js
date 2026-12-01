/* SAFFA preview features: South Africans near you, change over time, coming home, rights and paperwork,
   sport and culture abroad, this week abroad, and a community story form. Reads data/saffa.json (communities,
   missions), data/saffa-key.json and data/saffa-key-news.json (Key South Africans) and data/saffa-plus.json. */
(function () {
  const root = document.querySelector('.sfx');
  if (!root) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n).toLocaleString('en-ZA').replace(/ /g, ' ').replace(/,/g, ' ');
  const day = t => new Date(t).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: 'Africa/Johannesburg' });
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => r.json());
  const ALIAS = { England: 'United Kingdom', Scotland: 'United Kingdom', UK: 'United Kingdom', USA: 'United States', Dubai: 'United Arab Emirates' };
  const art = a => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener"><span class="sfx-src">${esc(a.src)} · ${day(a.t)}</span>${esc(a.h)}</a></li>`;

  Promise.all([get('data/saffa.json'), get('data/saffa-key.json'), get('data/saffa-key-news.json').catch(() => ({})), get('data/saffa-plus.json')])
    .then(([S, K, KN, P]) => {
      const livesIn = (p, c) => p.lives !== 'Not confirmed' && !/\(\d{4}|died/.test(p.n + p.lives) &&
        (p.lives.includes(c) || Object.keys(ALIAS).some(a => ALIAS[a] === c && p.lives.includes(a)));

      /* 1. Near you */
      const countries = [...new Set(S.diaspora.map(d => d.name))];
      const near = root.querySelector('#sfx-near');
      near.innerHTML = `<div class="sfx-row"><label class="sfx-lab">Country <select class="sfx-sel">${countries.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
        <button type="button" class="sfx-btn sfx-loc">Use my location</button></div><div class="sfx-near-out"></div>`;
      const out = near.querySelector('.sfx-near-out'), sel = near.querySelector('select');
      const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
      function show(c, here) {
        const d = S.diaspora.find(x => x.name === c);
        let ms = S.missions.filter(m => m.country === c);
        if (here) ms = S.missions.map(m => ({ ...m, km: dist(here, m.ll) })).sort((a, b) => a.km - b.km).slice(0, 3);
        const ppl = K.filter(p => livesIn(p, c));
        const nw = (P.news[c] || []);
        out.innerHTML = `<div class="sfx-cards">
          <div class="sfx-card"><p class="sfx-k">South Africans living there</p><p class="sfx-big">${d ? (d.approx ? 'About ' : '') + fmt(d.n) : '—'}</p><p class="sfx-small">${d ? esc(d.source) + ', ' + esc(d.year) : 'No count published'}</p></div>
          <div class="sfx-card"><p class="sfx-k">${here ? 'Nearest South African missions' : 'South African missions'}</p>${ms.length ? '<ul class="sfx-ml">' + ms.map(m => `<li><b>${esc(m.city)}</b> ${esc(m.type)}${m.km != null ? ` · ${esc(m.country)}, ${fmt(Math.round(m.km))} km` : ''}</li>`).join('') + '</ul>' : '<p class="sfx-small">None in this country. The Missions tab shows the nearest.</p>'}</div>
        </div>
        ${ppl.length ? `<p class="sfx-k sfx-mt">Key South Africans who live there</p><div class="sfx-ppl">${ppl.map(p => `<span class="sfx-pp"><img src="${esc(p.img)}" alt="" loading="lazy">${esc(p.n)}</span>`).join('')}</div>` : ''}
        ${nw.length ? `<p class="sfx-k sfx-mt">South Africans in the news there</p><ul class="sfx-news">${nw.map(art).join('')}</ul>` : ''}`;
      }
      sel.onchange = () => show(sel.value);
      near.querySelector('.sfx-loc').onclick = e => {
        if (!navigator.geolocation) return;
        e.target.textContent = 'Finding you…';
        navigator.geolocation.getCurrentPosition(pos => {
          const here = [pos.coords.longitude, pos.coords.latitude];
          const m = S.missions.map(m => ({ c: m.country, km: dist(here, m.ll) })).sort((a, b) => a.km - b.km)[0];
          if (countries.includes(m.c)) sel.value = m.c;
          show(m.c, here); e.target.textContent = 'Use my location';
        }, () => { e.target.textContent = 'Location not shared'; });
      };
      show(countries[0]);

      /* 4. Over time: slider */
      const T = P.trend, yrs = T.flatMap(s => s.pts.map(p => p[0])), y0 = Math.min(...yrs), y1 = Math.max(...yrs);
      const tw = root.querySelector('#sfx-time');
      tw.innerHTML = `<div class="sfx-row"><label class="sfx-lab sfx-grow">Year <input type="range" min="${y0}" max="${y1}" value="${y1}" class="sfx-rng"></label><span class="sfx-yr">${y1}</span></div><div class="sfx-bars"></div>
        <p class="sfx-small">Each bar shows the latest count published by that year. Counts come from each country’s own statistics office, so they are taken in different years and in different ways.</p>`;
      const max = Math.max(...T.flatMap(s => s.pts.map(p => p[1])));
      const rng = tw.querySelector('input'), bars = tw.querySelector('.sfx-bars');
      function draw() {
        const y = +rng.value; tw.querySelector('.sfx-yr').textContent = y;
        bars.innerHTML = T.map(s => {
          const p = s.pts.filter(q => q[0] <= y).pop();
          const first = s.pts[0];
          return `<div class="sfx-bar"><span class="sfx-bn"><img src="assets/flags/${s.cc}.png" alt="">${esc(s.c)}</span>
            <span class="sfx-bt">${p ? `<i style="width:${(p[1] / max * 100).toFixed(1)}%"></i>` : ''}</span>
            <span class="sfx-bv">${p ? `<b>${fmt(p[1])}</b> <em>${p[0]}</em>` : `<em>first count ${first[0]}</em>`}</span></div>`;
        }).join('');
      }
      rng.oninput = draw; draw();
      tw.insertAdjacentHTML('beforeend', `<p class="sfx-small">Sources: ${T.map(s => `${esc(s.c)}: ${esc(s.src)}${s.note ? ' (' + esc(s.note) + ')' : ''}`).join('; ')}.</p>`);

      /* 3. Coming home */
      root.querySelector('#sfx-home').innerHTML = `<div class="sfx-cards">
          <div class="sfx-card sfx-todo"><p class="sfx-k">Money sent home</p><p class="sfx-big">To come</p><p class="sfx-small">Remittances received by South Africa, from World Bank figures. Not yet added: the source could not be checked for this preview.</p></div>
          <div class="sfx-card sfx-todo"><p class="sfx-k">South Africans returning</p><p class="sfx-big">To come</p><p class="sfx-small">South Africa does not publish a count of returning citizens. We will show what Stats SA and Home Affairs publish.</p></div>
        </div><p class="sfx-k sfx-mt">Coming home: in the news</p><ul class="sfx-news">${P.home.map(art).join('')}</ul>`;

      /* 5. Rights and paperwork */
      const R = P.rights;
      const cs = R.countries;
      root.querySelector('#sfx-rights').innerHTML = `<div class="sfx-rules">${R.sa.map(r => `<details class="sfx-rule"><summary>${esc(r.k)}</summary><p>${esc(r.v)}</p>
          ${r.a ? `<ul class="sfx-news">${r.a.map(art).join('')}</ul>` : ''}${r.link ? `<p class="sfx-small">Official source: <a href="${esc(r.link[1])}" target="_blank" rel="noopener">${esc(r.link[0])}</a></p>` : ''}</details>`).join('')}</div>
        <p class="sfx-k sfx-mt">Official pages, by country</p>
        <div class="sfx-tbl" role="table"><div class="sfx-tr sfx-th" role="row"><span>Country</span><span>Visas</span><span>Driving licence</span><span>Tax</span></div>
        ${cs.map(c => `<div class="sfx-tr" role="row"><span><img src="assets/flags/${esc(ccOf(c.c))}.png" alt="">${esc(c.c)}</span>${['visa', 'drive', 'tax'].map(k => `<span>${c[k] ? `<a href="${esc(c[k])}" target="_blank" rel="noopener"><span class="sfx-lt">Official page</span><span class="sfx-ls">Open</span>&nbsp;↗</a>` : '<em>—</em>'}</span>`).join('')}</div>`).join('')}</div>`;
      function ccOf(c) { return ({ 'United Kingdom': 'gb', Australia: 'au', 'United States': 'us', 'New Zealand': 'nz', Canada: 'ca', 'United Arab Emirates': 'ae', Netherlands: 'nl', Ireland: 'ie', Israel: 'il', Germany: 'de' })[c] || 'un'; }

      /* 6. Sport and culture */
      const SC = /actor|actress|singer|musician|DJ|comedian|dancer|swimmer|golfer|rugby|cricket|tennis|athlete|footballer|Olympi|model|author|writer|film|chef|presenter|YouTuber|Strictly/i;
      const sc = K.filter(p => SC.test(p.role) && !/\(\d{4}/.test(p.n) && p.lives !== 'Not confirmed' && p.region !== 'Africa');
      root.querySelector('#sfx-culture').innerHTML = `<ul class="sfx-news">${P.culture.map(art).join('')}</ul>
        <p class="sfx-k sfx-mt">Key South Africans in sport and culture</p><div class="sfx-ppl">${sc.map(p => `<span class="sfx-pp"><img src="${esc(p.img)}" alt="" loading="lazy">${esc(p.n)}<small>${esc(p.role)}</small></span>`).join('')}</div>`;

      /* 7. This week abroad */
      const wk = KN.week || {};
      const top = K.filter(p => wk[p.id] && p.lives !== 'Not confirmed' && p.region !== 'Africa' && !/\(\d{4}/.test(p.n)).sort((a, b) => wk[b.id] - wk[a.id]).slice(0, 6);
      root.querySelector('#sfx-week').innerHTML = `<div class="sfx-wk">${top.map((p, i) => {
          const a = (KN.people && KN.people[p.id] || [])[0];
          return `<div class="sfx-wi"><span class="sfx-wr">${i + 1}</span><img src="${esc(p.img)}" alt=""><div><b>${esc(p.n)}</b> <span class="sfx-small">${wk[p.id]} article${wk[p.id] === 1 ? '' : 's'}</span>${a ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.h)}</a>` : ''}</div></div>`;
        }).join('')}</div>
        <p class="sfx-small">Every Monday this becomes a shareable card for Instagram and WhatsApp, like the one below.</p>
        <img class="sfx-cardimg" src="assets/saffa-preview/abroad-week.png" alt="This week abroad: the South Africans abroad most in the news this week">`;

      /* 8. Share your story */
      const f = root.querySelector('#sfx-form');
      f.innerHTML = `<form class="sfx-f"><div class="sfx-cards">
          <label class="sfx-lab">Your name <input name="name" required maxlength="80"></label>
          <label class="sfx-lab">Where you live <input name="where" required maxlength="80" placeholder="City, country"></label></div>
          <label class="sfx-lab">What is it? <select name="kind"><option>A community group or club</option><option>A South African shop, restaurant or church</option><option>A story about South Africans here</option><option>A correction to this page</option></select></label>
          <label class="sfx-lab">Tell us <textarea name="msg" rows="4" required maxlength="1500"></textarea></label>
          <label class="sfx-lab">Email, so we can check with you <input name="email" type="email" required maxlength="120"></label>
          <p class="sfx-small">We read every submission before anything is published, and never publish your email.</p>
          <button class="sfx-btn sfx-go" type="submit">Send</button><p class="sfx-sent" role="status"></p></form>`;
      f.querySelector('form').onsubmit = e => { e.preventDefault(); f.querySelector('.sfx-sent').textContent = 'Preview only: nothing was sent.'; };
    });
})();
