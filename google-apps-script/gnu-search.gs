/**
 * Preamble GNU search: the web search behind the search bar on gnu-news-tracker.html, powered by Exa.
 * The Exa key stays here, on Google's side; the website never sees it.
 *
 * Setup (once):
 *  1. script.google.com → New project → paste this file (name the project "Preamble GNU search").
 *  2. Project Settings (gear) → Script properties → Add property: EXA_API_KEY = your Exa key → Save.
 *  3. Deploy → New deployment → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy
 *     (allow the "connect to an external service" permission when asked).
 *  4. Copy the web app URL into GNU_SEARCH_URL at the top of js/gnu-search.js.
 * After changing this file later: Deploy → Manage deployments → edit → Version: New version → Deploy.
 *
 * Every search is about South Africa's Government of National Unity: the reader's words are added to a
 * fixed GNU query. Answers are cached for 6 hours and the script stops at DAILY_CAP Exa calls a day,
 * so a busy day (or a bot) can't run up the Exa bill.
 */
var DAILY_CAP = 400;

function doGet(e) {
  var q = String((e && e.parameter && e.parameter.q) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (q.length < 2) return json_({ ok: false, error: 'empty' });
  var key = 'q:' + q.toLowerCase();
  var cache = CacheService.getScriptCache();
  var hit = cache.get(key);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);

  var exaKey = PropertiesService.getScriptProperties().getProperty('EXA_API_KEY');
  if (!exaKey) return json_({ ok: false, error: 'not-set-up' });

  // daily cap, counted in SAST days
  var props = PropertiesService.getScriptProperties();
  var day = Utilities.formatDate(new Date(), 'Africa/Johannesburg', 'yyyy-MM-dd');
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var used = props.getProperty('used:' + day);
    used = used ? Number(used) : 0;
    if (used >= DAILY_CAP) return json_({ ok: false, error: 'busy' });
    props.setProperty('used:' + day, String(used + 1));
  } finally {
    lock.releaseLock();
  }

  var res = UrlFetchApp.fetch('https://api.exa.ai/search', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': exaKey },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      query: "South Africa's Government of National Unity (GNU): " + q,
      type: 'auto',
      numResults: 8,
      startPublishedDate: '2024-06-01T00:00:00.000Z',
      contents: { highlights: { numSentences: 2, highlightsPerUrl: 1 } }
    })
  });
  if (res.getResponseCode() !== 200) return json_({ ok: false, error: 'exa-' + res.getResponseCode() });

  var data = JSON.parse(res.getContentText());
  var out = (data.results || []).map(function (r) {
    return {
      t: String(r.title || '').slice(0, 200),
      u: String(r.url || ''),
      d: String(r.publishedDate || '').slice(0, 10),
      a: String(r.author || '').slice(0, 80),
      h: String((r.highlights && r.highlights[0]) || '').replace(/\s+/g, ' ').trim().slice(0, 320)
    };
  }).filter(function (r) { return /^https?:\/\//.test(r.u) && r.t; });

  var body = JSON.stringify({ ok: true, q: q, results: out });
  try { cache.put(key, body, 21600); } catch (err) {}
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
