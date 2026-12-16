#!/usr/bin/env python3
"""Save every player photo from official club squad pages.

Run on your own computer (cloud sessions can't reach club websites):

    python3 tools/club-squad-photos.py                # all clubs below
    python3 tools/club-squad-photos.py stellenbosch   # one club

Output: downloads/club-photos/<club>/<first-last>.<ext> plus players.csv
(name, photo URL). Background removal is a separate step (see README note
printed at the end). Nothing in the site is changed by this script.
"""
import csv, html, os, re, sys, time, urllib.parse, urllib.request

CLUBS = {
    "stellenbosch":    "https://www.stellenboschfc.com/team/squad/psl/",
    "ts-galaxy":       "https://tsgalaxyfc.com/team/",
    "chippa-united":   "https://chippaunitedfc.co.za/senior-team/",
    "marumo-gallants": "https://marumogallants.co.za/player-category/players/",
    "kruger-united":   "https://krugerunitedfc.com/player-category/players/",
    "milford":         "https://milfordfc.com/",
    "richards-bay":    "https://richardsbayfc.com/",
}
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
SKIP = re.compile(r"logo|sponsor|icon|badge|crest|kit|flag|banner|placeholder|default|avatar|\.svg", re.I)
NAME = re.compile(r"^(?:\d{1,2}\.?\s+|#\d{1,2}\s+)?([A-Z][A-Za-z'’\-]+(?:\s+(?:van|de|der|da|du|le|la|[A-Z][A-Za-z'’\-]+)){1,3})$")

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-GB,en;q=0.9"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()

def text(s):
    return html.unescape(re.sub(r"<[^>]+>", " ", s)).strip()

def clean_name(s):
    s = re.sub(r"\s+", " ", text(s)).strip(" -–|")
    m = NAME.match(s)
    return m.group(1) if m else None

def img_url(tag, base):
    cands = []
    for attr in ("data-src", "data-lazy-src", "data-original", "src"):
        m = re.search(attr + r'\s*=\s*["\']([^"\']+)', tag)
        if m and not m.group(1).startswith("data:"):
            cands.append(m.group(1))
    for attr in ("data-srcset", "srcset"):
        m = re.search(attr + r'\s*=\s*["\']([^"\']+)', tag)
        if m:  # take the widest entry
            parts = [p.strip().split(" ") for p in m.group(1).split(",") if p.strip()]
            parts.sort(key=lambda p: int(re.sub(r"\D", "", p[1]) or 0) if len(p) > 1 else 0)
            if parts: cands.insert(0, parts[-1][0])
    for c in cands:
        if not SKIP.search(c):
            return urllib.parse.urljoin(base, html.unescape(c))
    return None

def players(page, base):
    out, seen = [], set()
    for m in re.finditer(r"<img\b[^>]*>", page, re.I):
        tag = m.group(0)
        url = img_url(tag, base)
        if not url: continue
        name = None
        for attr in ("alt", "title"):
            a = re.search(attr + r'\s*=\s*["\']([^"\']+)', tag)
            if a: name = clean_name(a.group(1))
            if name: break
        if not name:  # first heading after the image, inside the same card
            after = page[m.end(): m.end() + 2500]
            h = re.search(r"<h[1-6][^>]*>(.*?)</h[1-6]>", after, re.I | re.S)
            if h: name = clean_name(h.group(1))
        if not name or name.lower() in seen: continue
        seen.add(name.lower()); out.append((name, url))
    return out

def slug(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]+", "-", s).strip("-")

def main(args):
    clubs = {k: v for k, v in CLUBS.items() if not args or k in args}
    if not clubs:
        print("Unknown club. Choose from:", ", ".join(CLUBS)); return 1
    for club, url in clubs.items():
        print(f"\n== {club}  {url}")
        try:
            page = get(url).decode("utf-8", "replace")
        except Exception as e:
            print("  could not open page:", e); continue
        d = os.path.join("downloads", "club-photos", club); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "page.html"), "w", encoding="utf-8").write(page)
        rows = players(page, url)
        if not rows:
            print("  no player photos found on this page (saved page.html so it can be checked)")
        with open(os.path.join(d, "players.csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f); w.writerow(["name", "photo"])
            for name, src in rows:
                ext = os.path.splitext(urllib.parse.urlparse(src).path)[1].lower() or ".jpg"
                if ext not in (".jpg", ".jpeg", ".png", ".webp"): ext = ".jpg"
                dst = os.path.join(d, slug(name) + ext)
                try:
                    data = get(src)
                    if len(data) < 3000: raise ValueError("too small, probably a placeholder")
                    open(dst, "wb").write(data); w.writerow([name, os.path.basename(dst)])
                    print(f"  + {name}")
                except Exception as e:
                    w.writerow([name, ""]); print(f"  - {name}: {e}")
                time.sleep(0.4)
    print("\nDone. Photos are in downloads/club-photos/<club>/")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
