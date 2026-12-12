#!/usr/bin/env python3
"""Build Business Science webcast transcripts from caption files (.vtt with word timings).

Usage: python3 -I tools/build-webcasts.py <folder with raw/*.vtt>
Writes data/webcasts/<TICKER>.json (timed paragraphs) and data/webcasts.json (index).
"""
import sys, os, re, glob, json

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
TS = re.compile(r"(\d+):(\d\d):(\d\d)\.(\d+)")
# paragraph where the Q&A starts, checked by reading each transcript; leave a company out when the start is not clear
QA = {"ABG": 57, "ANG": 36, "ANH": 29, "APN": 117, "BID": 78, "BVT": 79, "CFR": 45, "CPI": 106, "DSY": 134, "FSR": 116, "GFI": 57, "GLN": 52, "GRT": 81, "IMP": 55, "MTN": 95, "NPH": 92, "NPN": 70, "PPH": 173, "SHP": 112, "SSW": 121}

def sec(s):
    h, m, x, ms = TS.match(s).groups(); return int(h) * 3600 + int(m) * 60 + int(x) + int(ms) / 1000

def words(path):
    """Word-level timings from a YouTube-style rolling caption file."""
    out, cue = [], None
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if "-->" in line:
            cue = sec(line.split("-->")[0].strip()); continue
        if "<c>" not in line or cue is None:
            continue
        # first word has no tag; the rest carry <hh:mm:ss.mmm><c>word </c>
        first, *rest = re.split(r"<(\d+:\d\d:\d\d\.\d+)>", line)
        f = re.sub(r"</?c>", "", first).strip()
        if f: out.append((cue, f))
        for i in range(0, len(rest) - 1, 2):
            w = re.sub(r"</?c>", "", rest[i + 1]).strip()
            if w: out.append((sec(rest[i]), w))
    return out

def plain(path):
    """Fallback for caption files without word timings: one entry per cue."""
    out, cue, seen = [], None, set()
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if "-->" in line: cue = sec(line.split("-->")[0].strip()); continue
        if not line or cue is None or line.startswith(("WEBVTT", "Kind:", "Language:")) or line in seen: continue
        seen.add(line); out.append((cue, re.sub(r"<[^>]+>", "", line)))
    return out

def paras(ws):
    ps, cur, start = [], [], None
    for t, w in ws:
        if start is None: start = t
        cur.append(w)
        long_enough = t - start > 28 or len(cur) > 70
        if (long_enough and re.search(r"[.?!]$", w)) or t - start > 60 or len(cur) > 140:
            ps.append([round(start, 1), " ".join(cur)]); cur, start = [], None
    if cur: ps.append([round(start, 1), " ".join(cur)])
    return ps

index = {}
files = sorted(glob.glob(os.path.join(SRC, "raw", "*.vtt")))
by = {}
for f in files:
    base = os.path.basename(f)
    key = re.sub(r"\.en(-orig|-en)?\.vtt$", "", base)
    rank = 0 if ".en-orig." in base else 1 if base.endswith(".en.vtt") else 2
    if key not in by or rank < by[key][0]: by[key] = (rank, f)
for key, (_, f) in sorted(by.items()):
    tk, co, label = (key.split(" - ", 2) + ["", ""])[:3]
    ws = words(f)
    ps = paras(ws) if len(ws) > 50 else paras(plain(f))
    if not ps: continue
    dur = round(max(p[0] for p in ps) + 10)
    qa = ps[QA[tk]][0] if tk in QA and QA[tk] < len(ps) else None
    json.dump({"ticker": tk, "company": co, "label": label, "paras": ps, "qa": qa}, open(os.path.join(OUT, "webcasts", tk + ".json"), "w"), ensure_ascii=False)
    index[tk] = {"label": label, "file": key, "paras": len(ps), "words": sum(len(p[1].split()) for p in ps), "approx_dur": dur, "qa": qa}
    print(tk, label, len(ps), "paragraphs", index[tk]["words"], "words", f"~{dur//60} min")
json.dump({"note": "Transcripts are automatic captions of each company's results webcast; names and figures can be misheard.", "webcasts": index},
          open(os.path.join(OUT, "webcasts.json"), "w"), indent=1, ensure_ascii=False)
