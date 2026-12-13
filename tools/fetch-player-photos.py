#!/usr/bin/env python3
"""Fetch missing MTN 8 player photos from the clubs' OFFICIAL websites.

Run it on a computer with normal internet access (the cloud session that
built the sports page cannot reach the club sites):

    python3 tools/fetch-player-photos.py              # every club
    python3 tools/fetch-player-photos.py --club AmaZulu
    python3 tools/fetch-player-photos.py --dry-run    # show what it would fetch

It never asks for a photo we already have: it only looks at
`still_need_photo` in data/sports/player-photos-status.json, and it skips
any player already in already_have_photo, already_have_photo_extra,
photos_added_13dec or do_not_request, and any file already downloaded.

Where it looks, in this order (official sources only):
  1. the club photo link in the user's spreadsheet (data/sports/tournament-players.json)
  2. the player's profile page on the club site (spreadsheet link), reading the
     page's main image (og:image, then the first large <img>)
  3. a search of the club's own website for the player's name (WordPress-style
     "?s=" search), then step 2 on the first result whose address contains
     the player's surname

Output:
  downloads/player-photos/<Club>/<first-last>.<ext>   the original image, untouched
  downloads/player-photos/report.csv                  one row per player: found / not found, and where from

Then zip the downloads/player-photos folder and send it back: it will be
cropped, checked for duplicates and connected to the squads.

Standard library only (Python 3.8+).
"""
import argparse, csv, html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS = os.path.join(ROOT, "data/sports/player-photos-status.json")
SHEET = os.path.join(ROOT, "data/sports/tournament-players.json")
OUT = os.path.join(ROOT, "downloads/player-photos")

# Official club websites, used for step 3. Edit if a club moves its site.
# None = no official site with player pages is known; those players are
# reported as "not found" so you can look for them by hand.
CLUB_SITES = {
    "AmaZulu": "https://amazulufc.com",
    "Mamelodi Sundowns": "https://sundownsfc.co.za",
    "Kaizer Chiefs": "https://www.kaizerchiefs.com",
    "Golden Arrows": "https://goldenarrowsfc.com",
    "Sekhukhune United": None,   # squad page is several seasons out of date
    "Polokwane City": None,      # squad page is out of date
    "Durban City": None,         # no squad page found
}

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
IMG_EXT = (".png", ".jpg", ".jpeg", ".webp")


def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z ]", "", s.replace("-", " ")).strip()


def slug(s):
    return norm(s).replace(" ", "-")


def get(url, binary=False, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=25) as r:
                data = r.read()
                return (data, r.headers.get("Content-Type", "")) if binary else data.decode("utf-8", "replace")
        except Exception as e:
            err = e
            time.sleep(2 * (i + 1))
    raise err


class Imgs(HTMLParser):
    """Collects og:image and <img> candidates with their size hints."""
    def __init__(self):
        super().__init__(); self.og = None; self.imgs = []; self.links = []
    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag == "meta" and (a.get("property") == "og:image" or a.get("name") == "twitter:image") and a.get("content"):
            self.og = self.og or a["content"]
        if tag == "img":
            src = a.get("data-src") or a.get("data-lazy-src") or a.get("src") or ""
            if a.get("srcset"):
                src = a["srcset"].split(",")[-1].strip().split(" ")[0] or src
            w = int(re.sub(r"\D", "", a.get("width", "") or "0") or 0)
            self.imgs.append((src, w, (a.get("alt") or "") + " " + (a.get("class") or "")))
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])


def page_image(url, name):
    """Best image on a player's profile page."""
    p = Imgs(); p.feed(get(url))
    sur = norm(name).split()[-1]
    cands = [s for s, w, alt in p.imgs if s and sur in norm(s + " " + alt)]
    cands += [p.og] if p.og else []
    cands += [s for s, w, alt in sorted(p.imgs, key=lambda x: -x[1]) if s and w >= 300]
    for c in cands:
        u = urllib.parse.urljoin(url, html.unescape(c))
        if not re.search(r"logo|icon|sponsor|placeholder|favicon", u, re.I):
            return u
    return None


def search_site(base, name):
    """Find the player's page on the club's own site."""
    sur = norm(name).split()[-1]
    q = urllib.parse.urlencode({"s": name})
    p = Imgs(); p.feed(get(f"{base}/?{q}"))
    for h in p.links:
        u = urllib.parse.urljoin(base, h)
        if urllib.parse.urlparse(u).netloc == urllib.parse.urlparse(base).netloc and sur in norm(urllib.parse.urlparse(u).path):
            return u
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--club", help="only this club, e.g. AmaZulu")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    st = json.load(open(STATUS, encoding="utf-8"))
    sheet = {}
    for r in json.load(open(SHEET, encoding="utf-8")):
        if r.get("Player"):
            sheet.setdefault((r["Team"], norm(r["Player"])), r)
    have = set()
    for key in ("already_have_photo", "already_have_photo_extra", "photos_added_13dec", "do_not_request"):
        d = st.get(key, {})
        d = d.get("players", d) if isinstance(d, dict) else {}
        have |= {norm(k) for k in d}

    todo = [x for x in st["still_need_photo"] if norm(x["name"]) not in have and (not args.club or x["club"] == args.club)]
    print(f"{len(todo)} players still need a photo" + (f" at {args.club}" if args.club else ""))
    os.makedirs(OUT, exist_ok=True)
    rep_path = os.path.join(OUT, "report.csv")
    done = set()
    if os.path.exists(rep_path):
        done = {(r["club"], r["name"]) for r in csv.DictReader(open(rep_path, encoding="utf-8")) if r["status"] == "found"}
    rep = open(rep_path, "a", newline="", encoding="utf-8"); w = csv.writer(rep)
    if os.path.getsize(rep_path) == 0:
        w.writerow(["club", "name", "number", "position", "status", "source", "file"])

    found = 0
    for x in todo:
        club, name = x["club"], x["name"]
        if (club, name) in done:
            continue
        row = sheet.get((club, norm(name)), {})
        src, how = None, ""
        try:
            if row.get("Club website photo"):
                src, how = row["Club website photo"], "spreadsheet photo link"
            elif row.get("Club website profile"):
                src, how = page_image(row["Club website profile"], name), "club profile page (spreadsheet link)"
            elif CLUB_SITES.get(club):
                pg = search_site(CLUB_SITES[club], name)
                if pg:
                    src, how = page_image(pg, name), f"club site search: {pg}"
        except Exception as e:
            how = f"error: {e}"
        if not src:
            w.writerow([club, name, x.get("no"), x.get("position"), "not found", how or "no official page known", ""]); print(f"  -  {club}: {name}  ({how or 'no official page'})")
            continue
        if args.dry_run:
            print(f"  ?  {club}: {name}  <- {src}"); continue
        try:
            data, ctype = get(src, binary=True)
            ext = os.path.splitext(urllib.parse.urlparse(src).path)[1].lower()
            if ext not in IMG_EXT:
                ext = ".png" if "png" in ctype else ".webp" if "webp" in ctype else ".jpg"
            d = os.path.join(OUT, club.replace(" ", "-")); os.makedirs(d, exist_ok=True)
            f = os.path.join(d, slug(name) + ext)
            open(f, "wb").write(data)
            w.writerow([club, name, x.get("no"), x.get("position"), "found", f"{how}: {src}", os.path.relpath(f, ROOT)])
            found += 1; print(f"  +  {club}: {name}")
        except Exception as e:
            w.writerow([club, name, x.get("no"), x.get("position"), "download failed", f"{src} ({e})", ""]); print(f"  !  {club}: {name}  ({e})")
        time.sleep(1.5)  # be polite to the club sites
    rep.close()
    print(f"\n{found} photos saved in {os.path.relpath(OUT, ROOT)}/; see report.csv for the rest")


if __name__ == "__main__":
    sys.exit(main())
