# Baut das Spielarchiv (alle Spiele mit Quoten, ab 2000) für die Spielsuche.
# Aufruf: python archiv_bauen.py <Matches.csv> <fd-Ordner> <daten-Ordner> <ziel.json>
# Quellen: unsere aktuellen Daten (daten_*.js, ab 2021, mit Schiedsrichter),
# football-data-Dateien (Über/Unter 2,5 und Asian Handicap ab 2021) und
# Club-Football-Match-Data (xgabora, MIT): ältere Spiele ab 2000 mit Quoten und Elo.
import csv, glob, json, os, sys, collections

XG, FD, DATEN, ZIEL = sys.argv[1:5]

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ligen import DIV  # noqa: E402  (Liga-Codes, auch für auffaellig_bauen.py)
FDCODE = {k: v for k, v in DIV.items() if k in ("B1", "D1", "D2", "E0", "E1", "F1", "G1", "I1", "I2", "N1", "P1", "SC0", "SP1", "T1")}


def n(x, f=int):
    try:
        v = f(float(x))
        return round(v, 2) if f is float else v
    except (TypeError, ValueError):
        return None


def fd_date(d):
    d, m, y = d.split("/")
    return f"{'20' + y if len(y) == 2 else y}-{m}-{d}"


# 1) aktuelle Spiele
neu = []
for p in sorted(glob.glob(os.path.join(DATEN, "daten_*.js"))):
    for z in open(p, encoding="utf-8"):
        z = z.strip().rstrip(",")
        if z.startswith('{"land"'):
            neu.append(json.loads(z))
erste = {}
for g in neu:
    k = (g["land"], g["liga"])
    erste[k] = min(erste.get(k, "9999"), g["datum"])

# 2) Zusatzquoten aus football-data (ab 2021): Über/Unter 2,5 und Asian Handicap
fdq = {}  # (Land, Liga, Datum, Tore H, Tore A) -> [Quoten]
for code, (land, liga, _) in FDCODE.items():
    for p in glob.glob(os.path.join(FD, f"{code}_*.csv")):
        for r in csv.DictReader(open(p, encoding="utf-8-sig", errors="replace")):
            if not r.get("HomeTeam") or not r.get("Date"):
                continue
            o = n(r.get("Avg>2.5"), float) or n(r.get("B365>2.5"), float)
            u = n(r.get("Avg<2.5"), float) or n(r.get("B365<2.5"), float)
            fdq.setdefault((land, liga, fd_date(r["Date"]), n(r.get("FTHG")), n(r.get("FTAG"))), []).append((
                o, u, n(r.get("AHh"), float), n(r.get("AvgAHH"), float) or n(r.get("B365AHH"), float),
                n(r.get("AvgAHA"), float) or n(r.get("B365AHA"), float)))

# 3) Club-Football-Match-Data
xg_alt, xg_idx = [], collections.defaultdict(list)
for r in csv.DictReader(open(XG, encoding="utf-8")):
    if r["Division"] not in DIV or r["FTHome"] == "":
        continue
    land, liga, _ = DIV[r["Division"]]
    row = dict(datum=r["MatchDate"], land=land, liga=liga, heim=r["HomeTeam"], gast=r["AwayTeam"],
               toreH=n(r["FTHome"]), toreA=n(r["FTAway"]), htH=n(r["HTHome"]), htA=n(r["HTAway"]),
               eckenH=n(r["HomeCorners"]), eckenA=n(r["AwayCorners"]), gelbH=n(r["HomeYellow"]), gelbA=n(r["AwayYellow"]),
               rotH=n(r["HomeRed"]), rotA=n(r["AwayRed"]), schuesseH=n(r["HomeShots"]), schuesseA=n(r["AwayShots"]),
               aufsTorH=n(r["HomeTarget"]), aufsTorA=n(r["AwayTarget"]),
               quote1=n(r["OddHome"], float), quoteX=n(r["OddDraw"], float), quote2=n(r["OddAway"], float),
               o25=n(r["Over25"], float), u25=n(r["Under25"], float), ah=n(r["HandiSize"], float),
               ahH=n(r["HandiHome"], float), ahA=n(r["HandiAway"], float),
               eloH=n(r["HomeElo"]), eloA=n(r["AwayElo"]))
    if r["MatchDate"] < erste.get((land, liga), "9999"):
        xg_alt.append(row)
    else:
        xg_idx[(land, liga, r["MatchDate"], row["toreH"], row["toreA"])].append(row)

# 4) aktuelle Spiele anreichern
for g in neu:
    q = fdq.get((g["land"], g["liga"], g["datum"], g["toreH"], g["toreA"]))
    if q and len(q) == 1:  # gleiches Datum + gleiches Ergebnis, eindeutig
        g["o25"], g["u25"], g["ah"], g["ahH"], g["ahA"] = q[0]
    x = xg_idx.get((g["land"], g["liga"], g["datum"], g["toreH"], g["toreA"]))
    if x and len(x) == 1:
        x = x[0]
        for k in ("eloH", "eloA", "o25", "u25", "ah", "ahH", "ahA"):
            if g.get(k) is None:
                g[k] = x[k]

COLS = ["datum", "land", "liga", "heim", "gast", "toreH", "toreA", "htH", "htA", "eckenH", "eckenA", "gelbH", "gelbA",
        "rotH", "rotA", "schuesseH", "schuesseA", "aufsTorH", "aufsTorA", "quote1", "quoteX", "quote2",
        "o25", "u25", "ah", "ahH", "ahA", "eloH", "eloA", "schiri"]
alle = sorted(xg_alt + neu, key=lambda g: (g["datum"], g["land"], g["heim"]))
lig = {}
for land, liga, name in DIV.values():
    lig.setdefault(land, {})[str(liga)] = name
lig.setdefault("Deutschland", {}).setdefault("3", "3. Liga")
# spaltenweise, Vereine/Länder/Schiedsrichter als Nummern (kleiner und schneller)
namen = {c: sorted({g.get(c) for g in alle if g.get(c)} | ({g.get("gast") for g in alle if g.get("gast")} if c == "heim" else set()))
         for c in ("land", "heim", "schiri")}
nr = {c: {v: i for i, v in enumerate(l)} for c, l in namen.items()}
spalten = {}
for c in COLS:
    t = "heim" if c in ("heim", "gast") else c
    spalten[c] = [nr[t].get(g.get(c), -1) if t in nr else g.get(c) for g in alle]
out = {"lig": lig, "laender": namen["land"], "vereine": namen["heim"], "schiris": namen["schiri"], "n": len(alle), "s": spalten}
txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open(ZIEL, "w", encoding="utf-8").write(txt)
print("Archiv:", len(alle), "Spiele (davon", len(xg_alt), "ältere), ab", alle[0]["datum"], f"{len(txt)/1e6:.1f} MB")
