#!/usr/bin/env python3
"""Build data/sports/competitions.js for samples/sports.html from researched JSON files.

Input (one JSON file per competition, each fact with a source URL):
  carling.json, nedbank.json, premiership.json  (shapes documented in data/sports/SCHEDULE-API.md)
Usage: python3 tools/build-competitions.py <folder with the JSON files>
Club names are mapped to the three-letter codes the sports page uses. An unknown name stops the build,
so nothing is shown under a wrong club.
"""
import json, os, sys

CODE = {
  "AmaZulu FC": "AMA", "AmaZulu": "AMA", "Chippa United": "CHI", "Durban City": "DUR", "Golden Arrows": "ARR",
  "Lamontville Golden Arrows": "ARR", "Kaizer Chiefs": "KAI", "Kruger United": "KRU", "Mamelodi Sundowns": "SUN",
  "Marumo Gallants": "MAR", "Milford FC": "MIL", "Milford": "MIL", "Orlando Pirates": "ORL", "Polokwane City": "POL",
  "Richards Bay": "RIC", "Richards Bay FC": "RIC", "Sekhukhune United": "SEK", "Siwelele": "SIW", "Siwelele FC": "SIW",
  "Stellenbosch FC": "STE", "Stellenbosch": "STE", "TS Galaxy": "TSG",
}
def code(n):
    n = (n or "").strip()
    if n in CODE: return CODE[n]
    raise SystemExit(f"unknown club name: {n!r} (add it to CODE)")

def srcs(v):
    return [x.strip() for x in (v or "").split(";") if x.strip().startswith("http")][:2]

def goals(lst):
    return [g.replace("'", "’") for g in (lst or [])]

def build(folder):
    out = {}
    p = os.path.join(folder, "carling.json")
    if os.path.exists(p):
        d = json.load(open(p, encoding="utf-8"))
        order = ["Round of 16", "Quarter-final", "Semi-final", "Final"]
        ms = []
        for m in d["matches"]:
            pens = m.get("pens")
            if isinstance(pens, str) and "-" in pens.replace("–", "-"): pens = [int(x) for x in pens.replace("–", "-").split("-")[:2]]
            elif isinstance(pens, dict): pens = [pens.get("home"), pens.get("away")]
            ms.append({"round": m["round"], "date": m["date"], "ko": m.get("ko"), "h": code(m["home"]), "a": code(m["away"]),
                       "hs": m["hs"], "as": m["as"], "aet": bool(m.get("aet")), "pens": pens, "venue": m.get("venue"),
                       "gh": goals(m.get("goals_home")), "ga": goals(m.get("goals_away")), "src": m.get("sources", [])[:2]})
        ms.sort(key=lambda x: (order.index(x["round"]) if x["round"] in order else 9, x["date"]))
        out["carling"] = {"id": "carling", "name": "Carling Knockout", "short": "Carling KO", "logo": "assets/sports/carling-knockout.webp",
                          "kind": "cup", "season": d.get("season", "2026"), "rounds": order, "matches": ms,
                          "clubs": sorted({code(c) for c in d.get("clubs", [])})}
    p = os.path.join(folder, "nedbank.json")
    if os.path.exists(p):
        d = json.load(open(p, encoding="utf-8"))
        cl = d.get("clubs", {})
        out["nedbank"] = {"id": "nedbank", "name": "Nedbank Cup", "short": "Nedbank Cup", "logo": "assets/sports/nedbank-cup.webp",
                          "kind": "cup", "season": d.get("season", "2027"), "status": d.get("status"), "draw_date": d.get("draw_date"),
                          "round_dates": d.get("round_dates", {}), "final_venue": d.get("final_venue"),
                          "clubs": sorted(code(c) for c in cl.get("premiership", [])),
                          "others": {"championship": cl.get("championship", []), "amateur": cl.get("amateur", [])},
                          "last_final": d.get("last_final"), "src": d.get("sources", [])[:4], "matches": []}
    p = os.path.join(folder, "premiership.json")
    if os.path.exists(p):
        d = json.load(open(p, encoding="utf-8"))
        tbl = [dict(r, club=code(r["club"])) for r in d.get("table", [])]
        res = [{"mw": r.get("matchweek"), "date": r["date"], "h": code(r["home"]), "a": code(r["away"]), "hs": r["hs"], "as": r["as"],
                "venue": r.get("venue"), "src": srcs(r.get("source"))} for r in d.get("results", [])]
        fx = [{"mw": r.get("matchweek"), "date": r["date"], "ko": r.get("ko"), "h": code(r["home"]), "a": code(r["away"]),
               "venue": r.get("venue"), "src": srcs(r.get("source"))} for r in d.get("fixtures", [])]
        out["prem"] = {"id": "prem", "name": "Betway Premiership", "short": "Premiership", "logo": "assets/sports/betway-premiership.webp",
                       "kind": "league", "season": d.get("season", "2026/27"), "table_as_of": d.get("table_as_of"),
                       "table_src": d.get("table_sources", [])[:2], "table": tbl, "matches": sorted(res, key=lambda r: r["date"]),
                       "fixtures": sorted(fx, key=lambda r: (r["date"], r.get("ko") or "")), "clubs": sorted(r["club"] for r in tbl)}
    p = os.path.join(folder, "soweto-derby.json")
    if os.path.exists(p):
        d = json.load(open(p, encoding="utf-8"))
        comp = lambda c: "League" if (c or "").lower().startswith("league") else (c or "Cup")
        season = lambda x: (x or "").replace("-", "/")
        ms = [{"date": m["date"], "comp": comp(m.get("competition")) + (f" · {m['round']}" if m.get("round") else ""), "season": season(m.get("season")),
               "h": code(m["home"]), "a": code(m["away"]), "hs": m["hs"], "as": m["as"], "aet": bool(m.get("aet")),
               "pens": m.get("pens") if isinstance(m.get("pens"), list) else None, "venue": m.get("venue"), "gh": [], "ga": [],
               "scorers": [x.split(" (")[0] + (" (" + x.split(" (")[1].split(";")[0].rstrip(")") + ")" if " (" in x else "") for x in (m.get("scorers") or [])],
               "src": srcs(m.get("source"))}
              for m in d.get("matches", []) if m.get("hs") is not None and "ABANDON" not in (m.get("note") or "").upper()]
        ms = [m for m in ms if m["season"] == "2026/27"]  # this season only (the full history stays in data/sports/research/soweto-derby.json)
        ms.sort(key=lambda m: m["date"])
        # head-to-head: only the club's own stated records (the others disagree or don't add up; see data/sports/research/soweto-derby.json)
        keep = {"All official competitions, 24 Jan 1970 to 26 Apr 2026 (before the 31 Oct 2026 match)": "All competitions since 1970 (to 26 Apr 2026)",
                "PSL-era league only, 1996-97 to 26 Apr 2026": "PSL-era league games (1996/97 to 26 Apr 2026)"}
        h2h = [dict(h, period=keep[h["period"]]) for h in d.get("head_to_head", []) if h.get("period") in keep]
        out["derby"] = {"id": "derby", "name": "Soweto Derby", "short": "Soweto Derby", "logo": "assets/sports/soweto-derby.webp",
                        "kind": "derby", "season": "2026/27 · Orlando Pirates v Kaizer Chiefs", "matches": ms,
                        "fixtures": [{"date": f["date"], "ko": (f.get("kickoff") or f.get("ko") or "").replace(" SAST", "") or None, "comp": comp(f.get("competition")),
                                      "h": code(f["home"]), "a": code(f["away"]), "venue": f.get("venue"), "src": srcs(f.get("source"))} for f in d.get("upcoming", []) if f.get("date") and f.get("home")],
                        "h2h": [], "facts": [], "clubs": ["KAI", "ORL"]}
    return out

if __name__ == "__main__":
    data = build(sys.argv[1] if len(sys.argv) > 1 else ".")
    dst = os.path.join(os.path.dirname(__file__), "..", "data", "sports", "competitions.js")
    with open(dst, "w", encoding="utf-8") as f:
        f.write("// Made by tools/build-competitions.py from researched, sourced JSON. Loaded by samples/sports.html on competition pages.\n")
        f.write("window.SP_COMPS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print({k: len(v.get("matches", [])) for k, v in data.items()})
