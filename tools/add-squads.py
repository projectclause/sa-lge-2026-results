#!/usr/bin/env python3
"""Add the researched squads of the non-MTN 8 Premiership clubs to data/sports/squads.js.

Reads data/sports/research/squads-*.json and writes one block at the end of squads.js
between markers, so it can be re-run safely. Photos are linked only where a file already
exists in assets/sports/players/<club-slug>/<player-slug>.jpg (never overwritten)."""
import glob, json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = {"Stellenbosch FC": "STE", "TS Galaxy": "TSG", "Chippa United": "CHI", "Richards Bay FC": "RIC", "Richards Bay": "RIC",
        "Marumo Gallants": "MAR", "Siwelele FC": "SIW", "Siwelele": "SIW", "Milford FC": "MIL", "Milford": "MIL", "Kruger United": "KRU"}
POS = {"Goalkeeper", "Defender", "Midfielder", "Forward"}
slug = lambda x: re.sub(r"[^a-z]+", "-", unicodedata.normalize("NFKD", x).encode("ascii", "ignore").decode().lower()).strip("-")
host = lambda u: re.sub(r"^www\.", "", re.sub(r"^https?://([^/]+).*$", r"\1", u or ""))

sq, bio = {}, {}
for f in sorted(glob.glob(os.path.join(ROOT, "data/sports/research/squads-*.json"))):
    d = json.load(open(f, encoding="utf-8"))
    for name, c in d["clubs"].items():
        code = CODE[name]
        players, B = [], {}
        for p in c["players"]:
            if p.get("pos") not in POS:
                continue
            img = f"assets/sports/players/{slug(name.replace(' FC', ''))}/{slug(p['n'])}.jpg"
            row = {"n": p["n"], "no": p.get("no"), "pos": p["pos"]}
            if p.get("nat"): row["nat"] = p["nat"]
            if os.path.exists(os.path.join(ROOT, img)): row["img"] = img
            players.append(row)
            b = {k: v for k, v in (("dob", p.get("dob")), ("nat", p.get("nat")), ("no", p.get("no"))) if v}
            if b: B[p["n"]] = b
        links = [[c["src"], c.get("srcName") or host(c["src"])]]
        note = f"Squad from {{0}}, read {d.get('read', '')}; other sources where a player’s own line says so. Blank where no source gives it."
        if c.get("coach"):
            links.append([c.get("coach_src") or c["src"], "source"])
            note += f" Head coach: {c['coach']} ({{1}})."
        sq[code] = {"src": c["src"], "srcName": links[0][1], "note": note, "links": links, "coach": c.get("coach"), "players": players}
        bio[code] = B

p = os.path.join(ROOT, "data/sports/squads.js")
s = open(p, encoding="utf-8").read()
s = re.sub(r"\n// >>> other clubs.*?// <<< other clubs\n", "\n", s, flags=re.S)
block = ("\n// >>> other clubs (tools/add-squads.py from data/sports/research/squads-*.json)\n"
         f"Object.assign(window.SP_SQUADS, {json.dumps(sq, ensure_ascii=False)});\n"
         f"Object.assign(window.SP_BIO, {json.dumps(bio, ensure_ascii=False)});\n// <<< other clubs\n")
open(p, "w", encoding="utf-8").write(s.rstrip("\n") + "\n" + block)
print({k: len(v["players"]) for k, v in sq.items()})

# technical staff with photos (data/sports/research/staff.json): current staff only, shown under each club's squad
st = os.path.join(ROOT, "data/sports/research/staff.json")
if os.path.exists(st):
    S = {}
    for x in json.load(open(st, encoding="utf-8"))["staff"]:
        if x["current"]:
            S.setdefault(x["club"], []).append({"n": x["n"], "role": x["role"], "img": x["img"], "src": x["src"]})
    s = open(p, encoding="utf-8").read()
    s = re.sub(r"\n// >>> staff.*?// <<< staff\n", "\n", s, flags=re.S)
    open(p, "w", encoding="utf-8").write(s.rstrip("\n") + "\n\n// >>> staff (tools/add-squads.py from data/sports/research/staff.json)\n"
        f"window.SP_STAFF = {json.dumps(S, ensure_ascii=False)};\n// <<< staff\n")
    print("staff", {k: len(v) for k, v in S.items()})
