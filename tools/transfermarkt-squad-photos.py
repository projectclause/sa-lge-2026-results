#!/usr/bin/env python3
"""Save a club's Transfermarkt squad page and every player portrait on it.

Run on your own computer (cloud sessions cannot reach transfermarkt.com):

    python3 tools/transfermarkt-squad-photos.py "<squad page URL>" ["<another URL>" ...]

Copy the URL from your browser while you are on the club's squad page,
e.g. https://www.transfermarkt.com/durban-city-fc/kader/verein/XXXXX/saison_id/2026/plus/1
(the "Detailed squad" view works best; any squad page works).

For each URL it saves, under downloads/transfermarkt/<club>/:
  page.html                 the squad page as you would see it
  <first-last>.jpg          each player's portrait, in Transfermarkt's largest size
  players.csv               player name and the photo file saved for them

It does not touch the website files: send the downloads/transfermarkt folder
back as a zip and the photos are checked, matched by name and connected,
without replacing any photo that is already on the site.
Standard library only (Python 3.8+). Waits between requests to be polite.
"""
import csv, html, os, re, sys, time, unicodedata, urllib.request

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "downloads", "transfermarkt")
PLACEHOLDER = re.compile(r"default|platzhalter", re.I)


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-GB,en;q=0.9", "Referer": "https://www.transfermarkt.com/"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    return data if binary else data.decode("utf-8", "replace")


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def main(urls):
    if not urls:
        print(__doc__); return 1
    for url in urls:
        print(f"\n== {url}")
        page = get(url)
        m = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
        club = slug(re.sub(r"<[^>]+>", " ", m.group(1)) if m else url.split("/")[3])
        d = os.path.join(OUT, club); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "page.html"), "w", encoding="utf-8").write(page)
        rows, seen = [], set()
        # every player portrait on the page: <img ... title/alt="Name" ... src/data-src=".../portrait/...">
        for tag in re.findall(r"<img\b[^>]*>", page):
            src = re.search(r'(?:data-src|src)="(https://img\.a\.transfermarkt\.technology/portrait/[^"]+)"', tag)
            name = re.search(r'\b(?:title|alt)="([^"]+)"', tag)
            if not src or not name: continue
            name = html.unescape(name.group(1)).strip()
            if not name or name in seen: continue
            seen.add(name)
            row = {"name": name, "photo": ""}
            if PLACEHOLDER.search(src.group(1)):
                print(f"  -  {name}: no photo on Transfermarkt"); rows.append(row); continue
            big = re.sub(r"/portrait/(small|medium|header)/", "/portrait/big/", src.group(1).split("?")[0])
            fn = slug(name) + ".jpg"
            try:
                open(os.path.join(d, fn), "wb").write(get(big, binary=True)); row["photo"] = fn; print(f"  +  {name}")
            except Exception as e:
                print(f"  !  {name}: {e}")
            rows.append(row); time.sleep(1.2)
        with open(os.path.join(d, "players.csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=["name", "photo"]); w.writeheader(); w.writerows(rows)
        print(f"  {sum(1 for r in rows if r['photo'])} photos, {len(rows)} players -> {os.path.relpath(d, ROOT)}")
        time.sleep(3)
    print(f"\nDone. Zip it with:  cd \"{ROOT}\" && zip -r ~/Desktop/transfermarkt.zip downloads/transfermarkt")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
