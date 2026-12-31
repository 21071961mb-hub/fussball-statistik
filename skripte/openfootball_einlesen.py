"""Liest openfootball-Textdateien (Ergebnisse + Halbzeit) und schreibt eine JSON-Liste.
Aufruf: python parse_of.py <ordner> <ausgabe.json>"""
import os, re, sys, json, glob

SRC, OUT = sys.argv[1], sys.argv[2]
MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
DATE = re.compile(r"^\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+(\d{1,2})(?:\s+(\d{4}))?\b")
DATE2 = re.compile(r"^\s*\[(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*/(\d{1,2})(?:\s+(\d{4}))?\]")
TIME = re.compile(r"^\s*\d{1,2}[:.]\d{2}\s+")
# Format A: Heim  1-2 (0-1)  Gast     Format B: Heim  v Gast  1-2 (0-1)
FA = re.compile(r"^(.+?)\s+(\d+)-(\d+)(?:\s+(?:a\.e\.t\.|n\.V\.))?(?:\s*\((\d+)-(\d+)\))?\s+(.+?)$")
FB = re.compile(r"^(.+?)\s+v\s+(.+?)\s+(\d+)-(\d+)(?:\s*\((\d+)-(\d+)\))?(?:\s+.*)?$")
ROUND = re.compile(r"(?:Matchday|Regular Season -|Round|Spieltag)\s*(\d+)", re.I)

# Datei -> (Land, Liga)
def meta(fn):
    b = os.path.basename(fn)
    if b.startswith("at_"):
        return "Österreich", (1 if "1-bundesliga" in b else 2)
    land = {"azerbaijan": "Aserbaidschan", "czech-republic": "Tschechien", "norway": "Norwegen",
            "slovakia": "Slowakei", "ukraine": "Ukraine",
            "netherlands": "Niederlande", "portugal": "Portugal", "de2": "Deutschland", "de3": "Deutschland"}[b.split("_")[0]]
    liga = int(re.search(r"(\d)\.txt$", b).group(1))
    return land, liga

games = []
for fn in sorted(glob.glob(os.path.join(SRC, "*.txt"))):
    land, liga = meta(fn)
    m = re.search(r"(\d{4})(?:-(\d{2}))?", os.path.basename(fn).replace("at_", ""))
    year = int(m.group(1))
    saison = f"{m.group(1)}/{m.group(2)}" if m.group(2) else m.group(1)
    cur = None
    rnd, phase = None, "Regulär"
    lastmon = None
    n0 = len(games)
    for line in open(fn, encoding="utf-8"):
        raw = line.rstrip("\n")
        s = raw.strip()
        if not s or s.startswith("#") or s.startswith("=") or s.startswith("("):
            continue
        if s.startswith("▪") or s.startswith("»"):
            mm = ROUND.search(s)
            rnd = int(mm.group(1)) if mm else None
            low = s.lower()
            phase = "Play-offs" if any(k in low for k in ["championship", "relegation", "play", "meister", "qualif", "europa", "conference", "final", "group"]) and "regular" not in low else "Regulär"
            continue
        d = DATE.match(raw) or DATE2.match(raw)
        if d:
            mon, day = MON[d.group(1)], int(d.group(2))
            if d.group(3):
                year = int(d.group(3))
            elif lastmon and mon < lastmon and lastmon - mon > 6:
                year += 1
            lastmon = mon
            cur = f"{year:04d}-{mon:02d}-{day:02d}"
            s = raw[d.end():].strip()
            if not s:
                continue
        s = TIME.sub("", s).strip()
        s = s.split(" @ ")[0].strip()
        if "a.e.t." in s or "n.V." in s or "pen." in s:
            continue
        hit = None
        b = FB.match(s)
        if b:
            hit = (b.group(1), b.group(2), b.group(3), b.group(4), b.group(5), b.group(6))
        else:
            a = FA.match(s)
            if a:
                hit = (a.group(1), a.group(6), a.group(2), a.group(3), a.group(4), a.group(5))
        if not hit or not cur:
            continue
        h, g, th, ta, hh, ha = hit
        h, g = re.sub(r"\s{2,}.*$", "", h.strip()), g.strip()
        g = re.sub(r"\s+\[.*$", "", g)
        games.append({"land": land, "liga": liga, "datum": cur, "heim": h, "gast": g,
                      "toreH": int(th), "toreA": int(ta),
                      "htH": int(hh) if hh is not None else None, "htA": int(ha) if ha is not None else None,
                      "saison": saison, "spieltag_quelle": rnd, "phase_quelle": phase, "quelle": "openfootball"})
    print(os.path.basename(fn), len(games) - n0)
json.dump(games, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
print("gesamt", len(games))
