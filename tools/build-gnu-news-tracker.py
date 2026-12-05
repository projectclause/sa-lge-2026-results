# Builds gnu-news-tracker.html from news-tracker.html: the same tracker, fed by data/gnu.json through js/gnu-feed.js.
# Run again after changing news-tracker.html:  python3 tools/build-gnu-news-tracker.py
import re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
s = (ROOT / "news-tracker.html").read_text(encoding="utf-8")
gnu = (ROOT / "gnu.html").read_text(encoding="utf-8")
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n < 1: sys.exit(f"not found: {old[:80]}")
    s = s.replace(old, new) if count == 0 else s.replace(old, new, count)
rep("<title>Preamble News Tracker (beta): how the coalition stories spread | PREAMBLE</title>", "<title>GNU News Tracker (beta): how the GNU stories spread | PREAMBLE</title>")
rep("An animated map of how South Africa’s 2026 coalition stories spread across news outlets and voices, day by day: play the timeline, see the surges and who is trending.",
    "An animated map of how stories about South Africa’s Government of National Unity spread across news outlets and voices, day by day: play the timeline, see the surges and who is trending.")
rep("news-tracker.html\">\n", "gnu-news-tracker.html\">\n")
rep('content="https://preamble.co.za/news-tracker.html"', 'content="https://preamble.co.za/gnu-news-tracker.html"')
rep('content="Preamble News Tracker (beta)"', 'content="GNU News Tracker (beta)"')
rep("How South Africa’s coalition stories spread across outlets and voices, day by day.", "How stories about the Government of National Unity spread across outlets and voices, day by day.")
# the GNU page's menu (Presidency › GNU …), with GNU not marked as the current page
nav = re.search(r'<nav class="page-tabs".*?</nav>', gnu, re.S).group(0).replace('<a href="gnu.html" aria-current="page">', '<a href="gnu.html">')
s = re.sub(r'<nav class="page-tabs".*?</nav>', lambda m: nav, s, count=1, flags=re.S)
rep("<h1 hidden>Preamble News Tracker</h1>", "<h1 hidden>GNU News Tracker</h1>")
rep('<p class="ed-kicker">Preamble News Tracker <span', '<p class="ed-kicker"><a class="gnt-back" href="gnu.html">‹ GNU</a> GNU News Tracker <span')
rep("Every report, column and video about South Africa’s 2026 coalition talks, traced from the outlet that published it to the story it belongs to.",
    "Every report, column and video on South Africa’s Government of National Unity that Preamble’s GNU tracker follows, traced from the outlet that published it to the story it belongs to.")
rep("Here’s how the coalitions story spread and went global today.", "Here’s how the GNU story spread and went global today.")
rep("Here’s how the coalitions story has spread so far.", "Here’s how the GNU story has spread so far.")
rep('placeholder="Search the tracker: who covered the Joburg mayor talks?"', 'placeholder="Search the GNU: ministers, parties, Cabinet, the budget…"')
rep('aria-label="Search the News Tracker"', 'aria-label="Search the GNU News Tracker"')
rep("The coalition story network", "The GNU story network")
rep("Network map of coalition stories", "Network map of GNU stories")
rep('a.href = "coalitions.html"; a.textContent = "See them on the Coalitions Tracker →";', 'a.href = "gnu.html"; a.textContent = "See them on the GNU tracker →";')
s = s.replace("location.href = `coalitions.html#${encodeURIComponent(s.ev)}`", "location.href = `gnu.html`")
s = s.replace('href="coalitions.html#${encodeURIComponent(r.s.ev)}"', 'href="gnu.html"')
s = re.sub(r'href="coalitions\.html#\$\{encodeURIComponent\(s\.ev\)\}">Read the story on the Coalitions Tracker →', 'href="gnu.html">Read the story on the GNU tracker →', s)
if "coalitions.html#" in s: sys.exit("a link to a Coalitions story is left: " + s[s.index("coalitions.html#") - 120:s.index("coalitions.html#") + 60])
rep('<script src="js/feed.js', '<script src="js/gnu-feed.js?v=20261205nt"></script>\n  <script src="js/feed.js')
rep("Source: Preamble Coalitions Tracker, compiled from South African and international news outlets.", "Source: Preamble GNU tracker, compiled from South African and international news outlets and YouTube channels.")
rep("lines connect it to its story and its outlet. Updated hourly.", "lines connect it to its story and its outlet.")
rep("a.href = `coalitions/${encodeURIComponent(s.ev)}.html`; a.textContent = \"Read the story →\";", "a.href = \"gnu.html\"; a.textContent = \"Read the story on the GNU tracker →\";")
rep("!window.PreambleFeed)", "!window.GNUFeed)")
rep("PreambleFeed.load().then((D) => {\n      build(D);", "GNUFeed.load().then((D) => {\n      build(D);")
s = s.replace("</style>", "    .ed-kicker .gnt-back { margin-right: 8px; color: inherit; text-decoration: none; font-weight: 700; }\n  </style>", 1)
rep('${com ? "COMMENTARY" : "ARTICLE"}', '${c.kind === "Video" ? "VIDEO" : com && c.kind === "Column" ? "COMMENTARY" : "ARTICLE"}')
rep('src="assets/news-tracker-map.jpg" alt="The News Tracker network map', 'src="assets/gnu-news-tracker-map.jpg" alt="The GNU News Tracker network map')
# search: GNU wording, web results from Exa (js/gnu-search.js), and the bar pinned to the bottom of the screen on the whole page
rep("Search every report, column and video in the News Tracker.", "Search every report, column and video on the GNU, plus the wider web.", 0)
rep("Subscribe to search the tracker", "Subscribe to search the GNU", 0)
rep('<script src="js/feed.js', '<script src="js/gnu-search.js?v=20261205gx"></script>\n  <script src="js/feed.js')
rep(".ed-ask { position: static; transform: none; width: auto; max-width: 680px; margin: 14px 0 14px; }",
    ".bx-srch .ed-ask { position: static; transform: none; width: auto; }\n    body:not(.bx-on) { padding-bottom: 96px; }\n"
    "    .gx-web { margin: 14px 0 0; padding: 12px 0 0; border-top: 1px solid var(--line); }\n"
    "    .gx-h { margin: 0 0 6px; font: 700 12px \"DM Sans\", sans-serif; letter-spacing: .08em; text-transform: uppercase; }\n"
    "    .gx-h span { font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--muted); }\n"
    "    .gx-wait { margin: 4px 0; font-size: 14px; color: var(--muted); }\n"
    "    .gx-res { margin: 8px 0 0; padding: 0 0 0 18px; } .gx-res li { margin: 0 0 12px; font-size: 15px; line-height: 1.35; }\n"
    "    .gx-res a { color: var(--fg); font-weight: 600; text-decoration: none; } .gx-res a:hover { text-decoration: underline; }\n"
    "    .gx-m { display: block; font-size: 12px; color: var(--muted); margin-top: 2px; }\n"
    "    .gx-q { display: block; margin-top: 4px; font-size: 13.5px; color: #3a3a3a; quotes: \"“\" \"”\"; }\n"
    "    .gx-fine { margin: 4px 0 0; font-size: 12px; color: var(--muted); }")
(ROOT / "gnu-news-tracker.html").write_text(s, encoding="utf-8")
left = [m for m in ["Joburg", "oalition"] if m in s]
print("written; still mentions:", {m: s.count(m) for m in left})
