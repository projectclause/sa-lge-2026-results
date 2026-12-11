# Preamble — South Africa 2026 local elections

The Preamble website for South Africa's 4 November 2026 local government elections.

- **2026 Results** (`index.html`): national vote, ward map, who won each council, results by municipality, live refresh.
- **Coalitions Tracker** (`coalitions.html`): coverage of the coalition talks from South African and international outlets, grouped into stories with AI-written summaries and links to every original, plus what key journalists and politicians are saying.
- **Mayors** (`mayors.html`): every mayor of the eight metros, with a timeline.
- **PB, Presidential Brief** (`presidential-brief.html`): every head of state of South Africa since 1910, with portraits in `assets/presidential-brief/`. Styles in `css/presidential-brief.css`.

Static site, no build step. Hosted on Netlify from this repository; every push to `main` goes live.

## Updating
- Coalitions Tracker stories, people and coverage: `data/coalition-feed.json` (by hand)
- Every hour, `.github/workflows/auto-update.yml` runs `tools/auto-update.rb`, which adds newly found pieces, reports and
  stories to `data/coalition-auto.json`, then rebuilds the static pages (`tools/build-seo.rb`). The site joins the two
  files on load (`js/feed.js`) and an open Coalitions page refreshes itself in place. The job never edits
  `coalition-feed.json`: to keep or correct something it added, copy it into the feed (same link or same story id) and
  the hand-written version wins. Extra searches and YouTube channels: `data/auto-sources.json`.
- Results data: `data/`
- Portraits: every person photo is black and white on a pale-to-sky-blue gradient. After adding photos, run
  `python3 tools/blue-portraits.py assets/<folder>` (needs `pip install "rembg[cpu]" pillow scipy`); photos already done are skipped.
- Sign-ups: `js/signup.js` (`SIGNUP_URL`) and `google-apps-script/signup.gs`

## Data
- Results: IEC certified results.
- Boundaries: Municipal Demarcation Board.
