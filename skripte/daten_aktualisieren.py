"""Baut die Fußball-Statistik für alle Länder.
Erzeugt im Zielordner: daten_<land>.js, daten.js (Lader), STATİSTİKEN.csv und die Obsidian-Notizen.
Aufruf: python build_all.py <fd-Ordner> <xgabora-Matches.csv> <openfootball.json> <Zielordner>
"""
import csv, json, os, sys, collections, datetime

FD, XG, OF, OUT = sys.argv[1:5]
OFMAP = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5] != "-" else None
IMPORT = sys.argv[6] if len(sys.argv) > 6 else None  # Ordner mit geprüften Import-CSVs (Format aus AUFGABE_GEMINI.md)
NOR_MAP = {}  # openfootball-Dateien nur zur Namenszuordnung (1. Ligen NL/PT)
_heute = datetime.date.today()
AKT = _heute.year if _heute.month >= 7 else _heute.year - 1        # Startjahr der laufenden Saison
SEASONS_FD = [f"{str(y)[2:]}{str(y + 1)[2:]}" for y in range(2021, AKT + 1)]   # 2122, 2223, … (neue Saison kommt automatisch dazu)
START = "2021-07-01"
import datetime as _dt
stamp_today = _dt.date.today().isoformat()

# Land -> Liste (Code, Liga, Quelle). fd = football-data (aktuell), xg = xgabora (bis ca. Sept. 2026), of = openfootball
LAENDER = collections.OrderedDict([
    ("Belgien", [("B1", 1, "fd")]),
    ("England", [("E0", 1, "fd"), ("E1", 2, "fd")]),
    ("Spanien", [("SP1", 1, "fd"), ("SP2", 2, "xg")]),
    ("Deutschland", [("D1", 1, "fd"), ("D2", 2, "xg")]),
    ("Italien", [("I1", 1, "fd"), ("I2", 2, "xg")]),
    ("Frankreich", [("F1", 1, "fd"), ("F2", 2, "xg")]),
    ("Niederlande", [("N1", 1, "fd")]),
    ("Portugal", [("P1", 1, "fd")]),
    ("Türkei", [("T1", 1, "fd")]),
    ("Griechenland", [("G1", 1, "fd")]),
    ("Österreich", []), ("Norwegen", [("NOR", 1, "xg")]), ("Tschechien", []),
    ("Slowakei", []), ("Ukraine", []), ("Aserbaidschan", []),
    # Erweiterung Dezember 2026: weitere Länder (fn = football-data.co.uk Zusatzligen, nur Ergebnisse + Quoten)
    ("Schottland", [("SC0", 1, "fd"), ("SC1", 2, "xg")]),
    ("Schweiz", [("SWZ", 1, "fn")]), ("Dänemark", [("DNK", 1, "fn")]), ("Schweden", [("SWE", 1, "fn")]),
    ("Polen", [("POL", 1, "fn")]), ("Rumänien", [("ROU", 1, "fn")]), ("Irland", [("IRL", 1, "fn")]),
    ("Finnland", [("FIN", 1, "fn")]), ("Russland", [("RUS", 1, "fn")]),
    ("Brasilien", [("BRA", 1, "fn")]), ("Argentinien", [("ARG", 1, "fn")]),
    ("USA", [("USA", 1, "fn")]), ("Mexiko", [("MEX", 1, "fn")]),
    ("Japan", [("JPN", 1, "fn")]), ("China", [("CHN", 1, "fn")]),
])
# Kontinentalverband je Land (wie bei der FIFA)
VERBAND = {l: "UEFA" for l in ["Belgien", "England", "Spanien", "Deutschland", "Italien", "Frankreich", "Niederlande", "Portugal", "Türkei",
                               "Griechenland", "Österreich", "Norwegen", "Tschechien", "Slowakei", "Ukraine", "Aserbaidschan", "Schottland",
                               "Schweiz", "Dänemark", "Schweden", "Polen", "Rumänien", "Irland", "Finnland", "Russland"]}
VERBAND.update({"Brasilien": "CONMEBOL", "Argentinien": "CONMEBOL", "USA": "CONCACAF", "Mexiko": "CONCACAF", "Japan": "AFC", "China": "AFC"})
LIGANAMEN = {
    "Belgien": {1: "Pro League", 2: "Challenger Pro League"}, "England": {1: "Premier League", 2: "Championship"},
    "Spanien": {1: "LaLiga", 2: "LaLiga 2"}, "Deutschland": {1: "Bundesliga", 2: "2. Bundesliga", 3: "3. Liga"},
    "Italien": {1: "Serie A", 2: "Serie B"}, "Frankreich": {1: "Ligue 1", 2: "Ligue 2"},
    "Niederlande": {1: "Eredivisie", 2: "Eerste Divisie"}, "Portugal": {1: "Liga Portugal", 2: "Liga Portugal 2"},
    "Türkei": {1: "Süper Lig", 2: "1. Lig"}, "Griechenland": {1: "Super League", 2: "Super League 2"},
    "Österreich": {1: "Bundesliga", 2: "2. Liga"}, "Norwegen": {1: "Eliteserien", 2: "1. divisjon"},
    "Tschechien": {1: "1. Liga", 2: "2. Liga"}, "Slowakei": {1: "Niké liga", 2: "2. liga"},
    "Ukraine": {1: "Premier Liga", 2: "Persha Liga"}, "Aserbaidschan": {1: "Premyer Liqa", 2: "Birinci Divizion"},
    "Schottland": {1: "Premiership", 2: "Championship"}, "Schweiz": {1: "Super League"}, "Dänemark": {1: "Superliga"},
    "Schweden": {1: "Allsvenskan"}, "Polen": {1: "Ekstraklasa"}, "Rumänien": {1: "Liga 1"}, "Irland": {1: "Premier Division"},
    "Finnland": {1: "Veikkausliiga"}, "Russland": {1: "Premier Liga"}, "Brasilien": {1: "Série A"}, "Argentinien": {1: "Liga Profesional"},
    "USA": {1: "MLS"}, "Mexiko": {1: "Liga MX"}, "Japan": {1: "J1 League"}, "China": {1: "Super League"},
}
KALENDERJAHR = {"Norwegen", "Schweden", "Finnland", "Irland", "Brasilien", "Argentinien", "USA", "Japan", "China"}   # Saison = Kalenderjahr
SLUG = lambda l: l.lower().replace("ü", "ue").replace("ö", "oe").replace("ä", "ae").replace("ß", "ss").replace(" ", "_")

# einheitliche, lesbare Vereinsnamen (Quelle -> Anzeige)
RENAME = {
    "Belgien": {"Beerschot VA": "Beerschot", "Lommel SK": "Lommel", "Oud-Heverlee Leuven": "OH Leuven",
                "RAAL La Louviere": "La Louviere", "St Truiden": "St. Truiden", "St. Gilloise": "Union SG", "Waregem": "Zulte Waregem"},
    "England": {"Man City": "Manchester City", "Man United": "Manchester United", "Nott'm Forest": "Nottingham Forest",
                "Sheffield Weds": "Sheffield Wednesday", "Peterboro": "Peterborough"},
    "Spanien": {"Ath Madrid": "Atlético Madrid", "Ath Bilbao": "Athletic Bilbao", "Betis": "Real Betis", "Sociedad": "Real Sociedad",
                "Sociedad B": "Real Sociedad B", "Espanol": "Espanyol", "Vallecano": "Rayo Vallecano", "La Coruna": "Deportivo La Coruña",
                "Sp Gijon": "Sporting Gijón", "Santander": "Racing Santander", "Celta": "Celta Vigo", "Alaves": "Alavés",
                "Almeria": "Almería", "Cadiz": "Cádiz", "Leganes": "Leganés", "Malaga": "Málaga", "Mirandes": "Mirandés", "Cordoba": "Córdoba"},
    "Deutschland": {"Bayern Munich": "Bayern München", "Ein Frankfurt": "Eintracht Frankfurt", "FC Koln": "1. FC Köln",
                    "M'gladbach": "Mönchengladbach", "MGladbach": "Mönchengladbach", "Nurnberg": "Nürnberg", "Osnabruck": "Osnabrück",
                    "Greuther Furth": "Greuther Fürth", "Fortuna Dusseldorf": "Fortuna Düsseldorf", "Preussen Munster": "Preußen Münster",
                    "Hertha": "Hertha BSC", "Wehen": "Wehen Wiesbaden", "Dortmund": "Borussia Dortmund", "Leverkusen": "Bayer Leverkusen",
                    "Stuttgart": "VfB Stuttgart", "Schalke 04": "Schalke 04"},
    "Italien": {"Milan": "AC Milan", "Spal": "SPAL", "Sudtirol": "Südtirol", "Verona": "Hellas Verona", "Inter": "Inter Mailand"},
    "Frankreich": {"Paris SG": "Paris Saint-Germain", "St Etienne": "Saint-Étienne", "Nimes": "Nîmes"},
    "Niederlande": {"For Sittard": "Fortuna Sittard", "Nijmegen": "NEC Nijmegen", "Waalwijk": "RKC Waalwijk", "Den Haag": "ADO Den Haag",
                    "Zwolle": "PEC Zwolle", "Cambuur": "SC Cambuur"},
    "Portugal": {"Estrela Amadora": "Estrela", "Académico de Viseu": "Académico Viseu", "B-SAD": "Belenenses", "Sp Lisbon": "Sporting CP", "Sp Braga": "Sporting Braga", "Guimaraes": "Vitória Guimarães", "Famalicao": "Famalicão",
                 "Pacos Ferreira": "Paços de Ferreira", "Academico Viseu": "Académico Viseu", "Maritimo": "Marítimo"},
    "Türkei": {"Buyuksehyr": "Başakşehir", "Goztep": "Göztepe", "Ad. Demirspor": "Adana Demirspor", "Karagumruk": "Fatih Karagümrük",
               "Fenerbahce": "Fenerbahçe", "Besiktas": "Beşiktaş", "Ankaragucu": "Ankaragücü", "Umraniyespor": "Ümraniyespor",
               "Eyupspor": "Eyüpspor", "Genclerbirligi": "Gençlerbirliği", "Kasimpasa": "Kasımpaşa", "Istanbulspor": "İstanbulspor",
               "Corum": "Çorum", "Rizespor": "Çaykur Rizespor"},
    "Griechenland": {"AEK": "AEK Athen", "Giannina": "PAS Giannina", "Olympiakos": "Olympiakos Piräus", "OFI Crete": "OFI Kreta"},
    "Österreich": {"Blau-Weiß Linz": "Blau-Weiß Linz", "FC Blau Weiß Linz": "Blau-Weiß Linz", "FC Salzburg": "RB Salzburg",
                   "LASK Linz": "LASK", "SK Austria Klagenfurt": "Austria Klagenfurt"},
    "Aserbaidschan": {"Sumgayit FK": "Sumgayıt FK"},
    "Tschechien": {"1. FC Slovácko": "Slovácko", "1.FC Slovácko": "Slovácko", "AC Sparta Praha": "Sparta Prag", "Sparta Praha": "Sparta Prag",
                   "AC Sparta Praha B": "Sparta Prag B", "Slavia Praha": "Slavia Prag", "Slavia Praha B": "Slavia Prag B",
                   "Bohemians Praha 1905": "Bohemians 1905", "FC Fastav Zlín": "FC Zlín", "FC Hradec Králové": "Hradec Králové",
                   "Hradec Kralove": "Hradec Králové", "FK Mlada Boleslav": "Mladá Boleslav", "FK Mladá Boleslav": "Mladá Boleslav",
                   "Viktoria Plzeň": "Viktoria Pilsen"},
    "Ukraine": {"Dinamo Kiev": "Dynamo Kiew"},
    "Norwegen": {"Kongsvinger": "Kongsvinger IL", "Mjondalen": "Mjøndalen IF"},
}


def num(v, f=int):
    v = (v or "").strip()
    if v == "":
        return None
    try:
        return int(float(v)) if f is int else float(v)
    except ValueError:
        return None


def season_of(land, iso):
    y, m = int(iso[:4]), int(iso[5:7])
    if land in KALENDERJAHR:
        return str(y)
    if m < 7:
        y -= 1
    return f"{y}/{str(y + 1)[2:]}"


def fd_date(s):
    for fmt in ("%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.datetime.strptime(s.strip(), fmt).date().isoformat()
        except ValueError:
            pass
    raise ValueError(s)


FIELDS = ["toreH", "toreA", "htH", "htA", "eckenH", "eckenA", "gelbH", "gelbA", "rotH", "rotA",
          "schuesseH", "schuesseA", "aufsTorH", "aufsTorA", "quote1", "quoteX", "quote2"]


def load_fd(code):
    out = []
    for s in SEASONS_FD:
        p = os.path.join(FD, f"{code}_{s}.csv")
        if not os.path.exists(p):
            continue
        with open(p, encoding="utf-8-sig", errors="replace") as fh:
            for r in csv.DictReader(fh):
                if not r.get("HomeTeam") or num(r.get("FTHG")) is None:
                    continue
                out.append((fd_date(r["Date"]), r["HomeTeam"].strip(), r["AwayTeam"].strip(), {
                    "toreH": num(r.get("FTHG")), "toreA": num(r.get("FTAG")), "htH": num(r.get("HTHG")), "htA": num(r.get("HTAG")),
                    "eckenH": num(r.get("HC")), "eckenA": num(r.get("AC")), "gelbH": num(r.get("HY")), "gelbA": num(r.get("AY")),
                    "rotH": num(r.get("HR")), "rotA": num(r.get("AR")), "schuesseH": num(r.get("HS")), "schuesseA": num(r.get("AS")),
                    "aufsTorH": num(r.get("HST")), "aufsTorA": num(r.get("AST")),
                    "quote1": num(r.get("AvgH"), float) or num(r.get("B365H"), float),
                    "quoteX": num(r.get("AvgD"), float) or num(r.get("B365D"), float),
                    "quote2": num(r.get("AvgA"), float) or num(r.get("B365A"), float),
                    "schiri": (r.get("Referee") or "").strip() or None}))
    return out


def load_fn(code):
    """football-data.co.uk Zusatzligen (Datei new/<code>.csv): Ergebnisse + Quoten (Durchschnitt, sonst Pinnacle/Bet365)."""
    out = []
    p = os.path.join(FD, f"NEW_{code}.csv")
    if not os.path.exists(p):
        print("FEHLT:", p)
        return out
    with open(p, encoding="utf-8-sig", errors="replace") as fh:
        for r in csv.DictReader(fh):
            if not r.get("Home") or num(r.get("HG")) is None:
                continue
            q = lambda *ks: next((num(r.get(k), float) for k in ks if num(r.get(k), float)), None)
            out.append((fd_date(r["Date"]), r["Home"].strip(), r["Away"].strip(), {
                "toreH": num(r.get("HG")), "toreA": num(r.get("AG")),
                "quote1": q("AvgCH", "AvgH", "PSCH", "B365CH"), "quoteX": q("AvgCD", "AvgD", "PSCD", "B365CD"),
                "quote2": q("AvgCA", "AvgA", "PSCA", "B365CA")}))
    return out


XGROWS = collections.defaultdict(list)
with open(XG, encoding="utf-8-sig") as fh:
    for r in csv.DictReader(fh):
        if r["MatchDate"] >= "2021-01-01" and num(r.get("FTHome")) is not None:
            XGROWS[r["Division"]].append((r["MatchDate"], r["HomeTeam"].strip(), r["AwayTeam"].strip(), {
                "toreH": num(r.get("FTHome")), "toreA": num(r.get("FTAway")), "htH": num(r.get("HTHome")), "htA": num(r.get("HTAway")),
                "eckenH": num(r.get("HomeCorners")), "eckenA": num(r.get("AwayCorners")),
                "gelbH": num(r.get("HomeYellow")), "gelbA": num(r.get("AwayYellow")), "rotH": num(r.get("HomeRed")), "rotA": num(r.get("AwayRed")),
                "schuesseH": num(r.get("HomeShots")), "schuesseA": num(r.get("AwayShots")),
                "aufsTorH": num(r.get("HomeTarget")), "aufsTorA": num(r.get("AwayTarget")),
                "quote1": num(r.get("OddHome"), float), "quoteX": num(r.get("OddDraw"), float), "quote2": num(r.get("OddAway"), float)}))


def learn_map(src_rows, ref_rows, use_ht=True):
    """Lernt Namen der Quelle A -> Namen der Quelle B über gleiche Spiele (Datum + Ergebnis)."""
    key = collections.defaultdict(list)
    for d, h, a, v in ref_rows:
        key[(d, v["toreH"], v["toreA"], v["htH"] if use_ht else 0)].append((h, a))
    votes = collections.defaultdict(collections.Counter)
    for d, h, a, v in src_rows:
        k = (d, v["toreH"], v["toreA"], v["htH"] if use_ht else 0)
        if len(key.get(k, [])) == 1:
            votes[h][key[k][0][0]] += 1
            votes[a][key[k][0][1]] += 1
    return {x: c.most_common(1)[0][0] for x, c in votes.items() if c.most_common(1)[0][1] >= 2}


OFGAMES = json.load(open(OF, encoding="utf-8"))
OFMAPGAMES = json.load(open(OFMAP, encoding="utf-8")) if OFMAP else []

# ---------- sammeln ----------
games = []
for land, ligen in LAENDER.items():
    fd1 = [c for c, l, s in ligen if s == "fd" and l == 1]
    fd1_rows = load_fd(fd1[0]) if fd1 else []
    nm = learn_map(XGROWS.get(fd1[0], []), fd1_rows) if fd1 else {}
    rows_all = []
    for code, liga, src in ligen:
        if src == "fd":
            rows = fd1_rows if code == fd1[0] else load_fd(code)
        elif src == "fn":
            rows = load_fn(code)
        else:
            rows = [(d, nm.get(h, h), nm.get(a, a), v) for d, h, a, v in XGROWS.get(code, [])]
            # Serie B ab 2026/27: vollständige Datei von football-data vorhanden? Dann ab dort diese nehmen
            direkt = load_fd(code) if land == "Italien" else []
            if direkt:
                ab = min(r[0] for r in direkt)
                rows = [r for r in rows if r[0] < ab] + direkt
        rows_all += [(liga, r) for r in rows]
    if land == "Deutschland":
        # 2. Bundesliga ab 2026/27 direkt von football-data.co.uk (mit Quoten); xgabora endet im September 2026
        da = {(d, h, a) for _, (d, h, a, _v) in rows_all}
        rows_all += [(2, r) for r in load_fd("D2") if r[:3] not in da]
    of_rows = [g for g in OFGAMES if g["land"] == land]
    helper = [g for g in OFMAPGAMES if g["land"] == land]
    if helper and of_rows:
        # openfootball-Namen über die 1. Liga (gleiche Spiele in beiden Quellen) auf football-data-Namen umstellen
        hr = [(g["datum"], g["heim"], g["gast"], {"toreH": g["toreH"], "toreA": g["toreA"], "htH": g["htH"]}) for g in helper]
        omap = learn_map(hr, [r for _, r in rows_all])
        of_rows = [dict(g, heim=omap.get(g["heim"], g["heim"]), gast=omap.get(g["gast"], g["gast"])) for g in of_rows]
        print(land, "Namenszuordnung openfootball:", len(omap), "Vereine")
    if land == "Norwegen":
        # xgabora (2021, 2022) + openfootball (ab 2023); Namen von xgabora auf openfootball umstellen
        ofr = [(g["datum"], g["heim"], g["gast"], {"toreH": g["toreH"], "toreA": g["toreA"], "htH": None}) for g in of_rows]
        nmap = learn_map([r for _, r in rows_all], ofr, use_ht=False)
        rows_all = [(l, (d, nmap.get(h, h), nmap.get(a, a), v)) for l, (d, h, a, v) in rows_all if d < "2023-01-01"]
        print("Norwegen Namenszuordnung:", nmap)
        NOR_MAP.update(nmap)
    for liga, (d, h, a, v) in rows_all:
        if d < (START if land not in KALENDERJAHR else "2021-01-01"):
            continue
        g = {"land": land, "liga": liga, "saison": season_of(land, d), "datum": d, "heim": h, "gast": a}
        g.update(v)
        games.append(g)
    for g in of_rows:
        g = {k: g[k] for k in ["land", "liga", "saison", "datum", "heim", "gast", "toreH", "toreA", "htH", "htA"]}
        if g["htH"] is None and g["toreH"] == 0 and g["toreA"] == 0:
            g["htH"], g["htA"] = 0, 0
        games.append(g)

# ---------- OpenLigaDB: 2. Bundesliga (laufende Saison) und 3. Liga ----------
OLG = os.environ.get("OLG_JSON")
if OLG and os.path.exists(OLG):
    olg = [s for s in json.load(open(OLG, encoding="utf-8")) if s["fertig"] and s["toreH"] is not None]
    de = [g for g in games if g["land"] == "Deutschland"]
    # Namen nur über gleiche Spiele derselben Liga lernen (sonst falsche Zufallstreffer)
    omap = {}
    for nr, code in [(1, "bl1"), (2, "bl2")]:
        src = [(s["datum"], s["heim"], s["gast"], {"toreH": s["toreH"], "toreA": s["toreA"], "htH": s["htH"]}) for s in olg if s["liga"] == code]
        ref = [(g["datum"], g["heim"], g["gast"], {"toreH": g["toreH"], "toreA": g["toreA"], "htH": g.get("htH")}) for g in de if g["liga"] == nr]
        for k, v in learn_map(src, ref).items():
            omap.setdefault(k, v)
    print("OpenLigaDB Namenszuordnung:", len(omap), "Vereine")
    # gleicher Zielname für zwei Quellnamen -> unsicher, nicht umbenennen
    ziel = collections.Counter(omap.values())
    omap = {k: v for k, v in omap.items() if ziel[v] == 1}
    keys = {(g["datum"], g["heim"], g["gast"]) for g in de}
    neu = collections.Counter()
    for nr, code in [(2, "bl2"), (3, "bl3")]:
        last = max((g["datum"] for g in de if g["liga"] == nr), default="0000")
        for s in olg:
            if s["liga"] != code or s["datum"] <= last or s["datum"] > stamp_today:
                continue
            h, a = omap.get(s["heim"], s["heim"]), omap.get(s["gast"], s["gast"])
            if h == a or (s["datum"], h, a) in keys:
                continue
            hh, ha = s["htH"], s["htA"]
            if hh is not None and (hh > s["toreH"] or ha > s["toreA"]):
                hh = ha = None
            games.append({"land": "Deutschland", "liga": nr, "saison": season_of("Deutschland", s["datum"]), "datum": s["datum"],
                          "heim": h, "gast": a, "toreH": s["toreH"], "toreA": s["toreA"], "htH": hh, "htA": ha})
            keys.add((s["datum"], h, a)); neu[nr] += 1
    print("OpenLigaDB neu:", dict(neu))

# ---------- openfootball: 3. Liga ergänzen und korrigieren ----------
# OpenLigaDB hat in der 3. Liga Lücken (2022/23 fehlen rund 240 Spiele) und einzelne falsche Endstände, Halbzeiten und Termine
# (z. B. Osnabrück – Magdeburg 14.05.2022: 0:0 statt 1:5). Bei Abweichungen gilt openfootball.
OFDE = os.environ.get("OFDE_JSON")
if OFDE and os.path.exists(OFDE):
    of3 = [g for g in json.load(open(OFDE, encoding="utf-8")) if g["liga"] == 3 and g["datum"] <= stamp_today]
    da3 = [g for g in games if g["land"] == "Deutschland" and g["liga"] == 3]
    zeile = lambda g: (g["datum"], g["heim"], g["gast"], {"toreH": g["toreH"], "toreA": g["toreA"], "htH": None})
    omap3 = learn_map([zeile(g) for g in of3], [zeile(g) for g in da3], use_ht=False)
    ziel = collections.Counter(omap3.values())
    omap3 = {k: v for k, v in omap3.items() if ziel[v] == 1}          # zwei Quellnamen mit gleichem Ziel sind unsicher
    paar = {(g["saison"], g["heim"], g["gast"]): g for g in da3}      # jede Paarung gibt es je Saison genau einmal
    zahl, unbekannt = collections.Counter(), set()
    for s in of3:
        h, a = omap3.get(s["heim"]), omap3.get(s["gast"])
        if not h or not a:
            unbekannt |= {n for n in (s["heim"], s["gast"]) if n not in omap3}
            continue
        hh, ha = s["htH"], s["htA"]
        if hh is None and s["toreH"] == 0 and s["toreA"] == 0:
            hh = ha = 0
        g = paar.get((s["saison"], h, a))
        if g is None:
            g = {"land": "Deutschland", "liga": 3, "saison": s["saison"], "datum": s["datum"], "heim": h, "gast": a,
                 "toreH": s["toreH"], "toreA": s["toreA"], "htH": hh, "htA": ha}
            games.append(g); paar[(s["saison"], h, a)] = g; zahl["neu"] += 1
            continue
        if (g["toreH"], g["toreA"]) != (s["toreH"], s["toreA"]):
            print("  3. Liga Endstand korrigiert:", s["datum"], h, "–", a, f"{g['toreH']}:{g['toreA']} -> {s['toreH']}:{s['toreA']}")
            g["toreH"], g["toreA"] = s["toreH"], s["toreA"]
            g["htH"], g["htA"] = hh, ha
            zahl["Endstand"] += 1
        elif hh is not None and (g["htH"], g["htA"]) != (hh, ha):
            g["htH"], g["htA"] = hh, ha
            zahl["Halbzeit"] += 1
        if g["datum"] != s["datum"]:
            g["datum"] = s["datum"]
            zahl["Datum"] += 1
    print("openfootball 3. Liga:", dict(zahl), "| Vereine ohne Zuordnung:", sorted(unbekannt) or "keine")

# ---------- Zusatz-Importe (Gemini-Import/…, Format aus AUFGABE_GEMINI.md) ----------
import glob, unicodedata, re as _re
PRUEF = []
def _norm(n):
    n = unicodedata.normalize("NFKD", n.replace("ø", "o").replace("Ø", "O").replace("ß", "ss").replace("ı", "i")).encode("ascii", "ignore").decode().lower()
    n = n.replace("prague", "praha").replace("vienna", "wien").replace("athens", "athen")
    toks = [t for t in _re.split(r"[^a-z0-9]+", n) if t and t not in {"fc", "fk", "sk", "kv", "k", "s", "as", "sc", "cf", "afc", "cd", "ud", "sd", "rfc", "krc", "kaa", "vfl", "sv", "if", "bk", "fotball", "club", "de", "ac", "1", "j"}]
    return " ".join(toks)
IMPORT_RENAME = {
    "Ukraine": {"Dyn. Kyiv": "Dynamo Kiew", "Ch. Odesa": "Chernomorets Odessa", "FK Zorya Luhansk": "Zorya Lugansk", "Livyi Bereg": "Livyi Bereh",
                "Veres-Rivne": "NK Veres", "FC Kharkiv": "FC Kharkiv"},
    "Slowakei": {"Dun. Streda": "FC DAC 1904"},
    "Griechenland": {"AEL Larissa": "Larisa"},
    # open-matchday mischt hier zwei Quellen mit verschiedenen Schreibweisen; Ziel sind die Namen von football-data
    "Russland": {"Akron Tolyatti": "Akron Togliatti", "FC Baltika Kaliningrad": "Baltika", "Dinamo Moscow": "Dynamo Moscow",
                 "Rostov": "FK Rostov", "Gazovik Orenburg": "Orenburg", "Krylia Sovetov": "Krylya Sovetov", "Zenit St Petersburg": "Zenit"},
    # auch hier zwei Quellen; Ziel sind die Namen von openfootball
    "Norwegen": {"HamKam": "Hamarkameratene", "Brann": "SK Brann", "Start": "IK Start", "Kristiansund": "Kristiansund BK",
                 "Sarpsborg FK": "Sarpsborg 08", "Viking": "Viking FK"},
}
_RES = {"u23", "u21", "u19", "b", "ii", "jong", "reserves"}
def _fuzzy(name, known):
    if _RES & set(_re.split(r"[^a-z0-9]+", name.lower())):
        return None   # Reserve-/Jugendteams nie auf die erste Mannschaft legen
    nn = _norm(name)
    if not nn:
        return None
    ex = [k for k in known if _norm(k) == nn]
    if len(ex) == 1:
        return ex[0]
    ts = set(nn.split())
    part = [k for k in known if not (_RES & set(_re.split(r"[^a-z0-9]+", k.lower()))) and _norm(k)
            and (ts <= set(_norm(k).split()) or set(_norm(k).split()) <= ts) and len(min(nn, _norm(k), key=len)) >= 4]
    return part[0] if len(part) == 1 else None
IMPORT_ROWS = []
if IMPORT:
    for fn in sorted(glob.glob(os.path.join(IMPORT, "**", "*.csv"), recursive=True)):
        IMPORT_ROWS += [dict(r, _datei=os.path.relpath(fn, IMPORT)) for r in csv.DictReader(open(fn, encoding="utf-8-sig"), delimiter=";")]
by_ll = collections.defaultdict(list)
for r in IMPORT_ROWS:
    by_ll[(r["Land"], int(r["Liga"]))].append(r)
def _i(v):
    v = (v or "").strip()
    return int(v) if v.lstrip("-").isdigit() else None
def _f(v):
    try:
        return float((v or "").replace(",", "."))
    except ValueError:
        return None
for (land, liga), rows in sorted(by_ll.items()):
    rows.sort(key=lambda r: not (r["Ecken_Heim"] or "").strip())   # doppelt gelieferte Spiele: die Zeile mit Ecken und Karten gewinnt
    ex = [g for g in games if g["land"] == land]
    ex_l = [g for g in ex if g["liga"] == liga]
    last = max((g["datum"] for g in ex_l), default="0000")
    known = sorted({t for g in ex for t in (g["heim"], g["gast"])})
    # 1) Namen über gleiche Spiele lernen, 2) Norwegen-Tabelle, 3) ähnliche Schreibweise
    src = [(r["Datum"], r["Heimteam"], r["Gastteam"], {"toreH": _i(r["Tore_Heim"]), "toreA": _i(r["Tore_Gast"]), "htH": None}) for r in rows]
    # nur Spiele derselben Liga: sonst zufällige Treffer mit der 1. Liga (gleicher Tag, gleiches Ergebnis, anderes Spiel)
    ref = [(g["datum"], g["heim"], g["gast"], {"toreH": g["toreH"], "toreA": g["toreA"], "htH": None}) for g in ex_l]
    mp = learn_map(src, ref, use_ht=False)
    names = sorted({x for r in rows for x in (r["Heimteam"], r["Gastteam"])})
    how = {}
    for n in names:
        if n in IMPORT_RENAME.get(land, {}): how[n] = (IMPORT_RENAME[land][n], "Liste (von Hand geprüft)")
        elif n in mp: how[n] = (mp[n], "gleiche Spiele")
        elif land == "Norwegen" and n in NOR_MAP: how[n] = (NOR_MAP[n], "Namensliste Norwegen")
        elif n in known: how[n] = (n, "gleich")
        else:
            fz = _fuzzy(n, known)
            how[n] = (fz, "ähnliche Schreibweise") if fz else (n, "neu (nur in dieser Liga)")
    # zwei Quellnamen mit gleichem Ziel sind unsicher – außer sie stehen in der von Hand geprüften Liste
    targets = collections.Counter(v[0] for v in how.values() if not v[1].startswith("Liste"))
    probleme, neu, alt, ausgelassen = [], 0, 0, 0
    exkeys = {(g["datum"], g["heim"], g["gast"]): g for g in ex}
    ergaenzt = 0
    per_team = collections.Counter()
    for r in rows:
        d = r["Datum"]
        h, a = how[r["Heimteam"]][0], how[r["Gastteam"]][0]
        th, ta, hh, ha = _i(r["Tore_Heim"]), _i(r["Tore_Gast"]), _i(r["HZ_Heim"]), _i(r["HZ_Gast"])
        err = None
        if not _re.match(r"^\d{4}-\d{2}-\d{2}$", d): err = "Datum falsch"
        elif th is None or ta is None: err = "Endstand fehlt"
        elif hh is not None and (hh > th or ha > ta): err = "Halbzeit höher als Endstand"
        elif h == a: err = "gleiches Team"
        elif season_of(land, d) != r["Saison"]: err = "Datum nicht in der Saison"
        elif d < "2021-01-01" or d > stamp_today: err = "Datum außerhalb"
        if err:
            probleme.append(f"{d} {r['Heimteam']} – {r['Gastteam']}: {err}"); continue
        if d <= last or (d, h, a) in exkeys:
            alt += 1
            # 2. Bundesliga: das Ergebnis kommt zuerst aus OpenLigaDB (nur Tore) -> Ecken, Karten und Schüsse hier nachtragen
            g = exkeys.get((d, h, a))
            if land == "Deutschland" and g and g["liga"] == liga and (g["toreH"], g["toreA"]) == (th, ta) and g.get("eckenH") is None:
                for f, sp in [("ecken", "Ecken"), ("gelb", "Gelb"), ("rot", "Rot"), ("schuesse", "Schuesse"), ("aufsTor", "AufsTor")]:
                    wh, wa = _i(r.get(sp + "_Heim")), _i(r.get(sp + "_Gast"))
                    if wh is not None and wa is not None and g.get(f + "H") is None:
                        g[f + "H"], g[f + "A"] = wh, wa
                ergaenzt += g.get("eckenH") is not None
            continue
        if targets[h] > 1 or targets[a] > 1:
            ausgelassen += 1; continue
        g = {"land": land, "liga": liga, "saison": r["Saison"], "datum": d, "heim": h, "gast": a, "toreH": th, "toreA": ta, "htH": hh, "htA": ha,
             "eckenH": _i(r["Ecken_Heim"]), "eckenA": _i(r["Ecken_Gast"]), "gelbH": _i(r["Gelb_Heim"]), "gelbA": _i(r["Gelb_Gast"]),
             "rotH": _i(r["Rot_Heim"]), "rotA": _i(r["Rot_Gast"]), "quote1": _f(r["Quote_1"]), "quoteX": _f(r["Quote_X"]), "quote2": _f(r["Quote_2"])}
        if g["htH"] is None and th == 0 and ta == 0:
            g["htH"], g["htA"] = 0, 0
        games.append(g); exkeys[(d, h, a)] = g; neu += 1
        per_team[h] += 1; per_team[a] += 1
    PRUEF.append({"land": land, "liga": liga, "dateien": sorted({r["_datei"] for r in rows}), "zeilen": len(rows), "neu": neu, "schon_da": alt,
                  "fehler": probleme, "unklar": ausgelassen, "namen": how, "spiele_je_team": (min(per_team.values()), max(per_team.values())) if per_team else None})
    print("Import", land, liga, "neu", neu, "schon da", alt, "Fehler", len(probleme), "unklar", ausgelassen, "ergänzt", ergaenzt)

# ---------- Play-offs, die in den Ligadateien fehlen (importe/playoffs/*.csv im Projekt, Namen wie auf der Seite) ----------
for fn in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "importe", "playoffs", "*.csv"))):
    with open(fn, encoding="utf-8-sig") as fh:
        po = [{"land": r["Land"], "liga": int(r["Liga"]), "saison": r["Saison"], "datum": r["Datum"], "heim": r["Heimteam"], "gast": r["Gastteam"],
               "toreH": _i(r["Tore_Heim"]), "toreA": _i(r["Tore_Gast"]), "htH": _i(r["HZ_Heim"]), "htA": _i(r["HZ_Gast"])} for r in csv.DictReader(fh, delimiter=";")]
    games += po
    print("Play-offs", os.path.basename(fn), len(po))

for g in games:
    rn = RENAME.get(g["land"], {})
    g["heim"], g["gast"] = rn.get(g["heim"], g["heim"]), rn.get(g["gast"], g["gast"])
    for f in FIELDS:
        g.setdefault(f, None)

# 3. Liga 2021/22: Türkgücü München schied im März 2022 aus, alle Spiele wurden annulliert und zählen nicht
_vorher = len(games)
games = [g for g in games if not (g["land"] == "Deutschland" and g["liga"] == 3 and g["saison"] == "2021/22"
                                  and "Türkgücü München" in (g["heim"], g["gast"]))]
print("3. Liga annullierte Spiele entfernt (Türkgücü München):", _vorher - len(games))

games.sort(key=lambda g: (list(LAENDER).index(g["land"]), g["datum"], g["heim"]))
seen, uniq = set(), []
for g in games:
    k = (g["land"], g["datum"], g["heim"], g["gast"])
    if k not in seen:
        seen.add(k)
        uniq.append(g)
print("Doppelte entfernt:", len(games) - len(uniq))
games = uniq

# ---------- Spieltag und Phase berechnen ----------
groups = collections.defaultdict(list)
for g in games:
    groups[(g["land"], g["liga"], g["saison"])].append(g)
for key, gs in groups.items():
    gs.sort(key=lambda g: g["datum"])
    per = collections.Counter()
    for g in gs:
        per[g["heim"]] += 1
        per[g["gast"]] += 1
    n = len(per)
    R = 2 * (n - 1)
    counts = set(per.values())
    if len(counts) == 1:
        G = counts.pop()
        if n > 1 and G % (n - 1) == 0 and G >= R:
            R = G
    cnt = collections.Counter()
    for g in gs:
        cnt[g["heim"]] += 1
        cnt[g["gast"]] += 1
        md = max(cnt[g["heim"]], cnt[g["gast"]])
        if md > R:
            g["phase"], g["spieltag"] = "Play-offs", md - R
        else:
            g["phase"], g["spieltag"] = "Regulär", md

# ---------- Schiedsrichter von football-data.org (optional, Ordner in Umgebungsvariable SCHIRI_DIR) ----------
SCHIRI_DIR = os.environ.get("SCHIRI_DIR")
if SCHIRI_DIR and os.path.isdir(SCHIRI_DIR):
    import difflib
    WETTB = {"BL1": ("Deutschland", 1), "PD": ("Spanien", 1), "SA": ("Italien", 1), "FL1": ("Frankreich", 1),
             "DED": ("Niederlande", 1), "PPL": ("Portugal", 1), "BSA": ("Brasilien", 1)}
    norm = lambda t: _re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower())
    idx = collections.defaultdict(list)
    for g in games:
        if g.get("toreH") is not None:
            idx[(g["land"], g["liga"], g["datum"], g["toreH"], g["toreA"])].append(g)
    sc_n = collections.Counter(); sc_ok = collections.Counter()
    for fn in sorted(glob.glob(os.path.join(SCHIRI_DIR, "*.json"))):
        comp = os.path.basename(fn).split("_")[0]
        if comp not in WETTB:
            continue
        land, liga = WETTB[comp]
        for m in json.load(open(fn, encoding="utf-8")).get("matches", []):
            refs = [r.get("name") for r in m.get("referees") or [] if r.get("type") == "REFEREE" and r.get("name")]
            ft = (m.get("score") or {}).get("fullTime") or {}
            if not refs or ft.get("home") is None:
                continue
            sc_n[land] += 1
            d0 = datetime.date.fromisoformat(m["utcDate"][:10])
            kand = []
            for dd in (d0, d0 - datetime.timedelta(days=1), d0 + datetime.timedelta(days=1)):
                kand += idx.get((land, liga, dd.isoformat(), ft["home"], ft["away"]), [])
            hns = [norm(m["homeTeam"].get(k) or "") for k in ("shortName", "name", "tla")]
            aehnl = lambda g: max(difflib.SequenceMatcher(None, norm(g["heim"]), x).ratio() for x in hns if x) if any(hns) else 0
            kand = sorted(kand, key=aehnl, reverse=True)[:1]
            kand = [g for g in kand if aehnl(g) >= 0.4 or any(x and (x in norm(g["heim"]) or norm(g["heim"]) in x) for x in hns[:2])]
            if kand and not kand[0].get("schiri"):
                kand[0]["schiri"] = refs[0]; sc_ok[land] += 1
    for l in sc_n:
        print("Schiedsrichter", l, sc_ok[l], "von", sc_n[l], "zugeordnet")

# ---------- Daten-Dateien ----------
by_land = collections.OrderedDict((l, [g for g in games if g["land"] == l]) for l in LAENDER)
stamp = datetime.date.today().isoformat()
KEYS = ["land", "liga", "saison", "spieltag", "phase", "datum", "heim", "gast"] + FIELDS
files = []
for land, gs in by_land.items():
    if not gs:
        continue
    fn = f"daten_{SLUG(land)}.js"
    files.append(fn)
    with open(os.path.join(OUT, fn), "w", encoding="utf-8") as fh:
        fh.write(f"// {land}, Stand {stamp}\n(window.SPIELE = window.SPIELE || []).push(\n")
        fh.write(",\n".join(json.dumps(dict({k: g[k] for k in KEYS}, **({"schiri": g["schiri"]} if g.get("schiri") else {})), ensure_ascii=False, separators=(",", ":")) for g in gs))
        fh.write("\n);\n")
with open(os.path.join(OUT, "daten.js"), "w", encoding="utf-8") as fh:
    fh.write(f"// Lädt alle Länder-Dateien (eine pro Land). Stand {stamp}\nwindow.SPIELE = window.SPIELE || [];\n")
    fh.write("window.LIGANAMEN = " + json.dumps(LIGANAMEN, ensure_ascii=False) + ";\n")
    fh.write("window.VERBAND = " + json.dumps(VERBAND, ensure_ascii=False) + ";\n")
    for fn in files:
        fh.write(f'document.write(\'<script src="{fn}" charset="utf-8"><\\/script>\');\n')


def fmt(v):
    if v is None:
        return ""
    return f"{v:.2f}".replace(".", ",") if isinstance(v, float) else str(v)


with open(os.path.join(OUT, "STATİSTİKEN.csv"), "w", encoding="utf-8-sig", newline="") as fh:
    w = csv.writer(fh, delimiter=";")
    w.writerow(["Land", "Liga", "Saison", "Spieltag", "Phase", "Datum", "Heimteam", "Gastteam", "Endstand", "Halbzeitstand",
                "Tore_Heim", "Tore_Gast", "HZ_Heim", "HZ_Gast", "Ecken_Heim", "Ecken_Gast", "Gelb_Heim", "Gelb_Gast", "Rot_Heim", "Rot_Gast",
                "Schuesse_Heim", "Schuesse_Gast", "AufsTor_Heim", "AufsTor_Gast", "Quote_1", "Quote_X", "Quote_2"])
    for g in games:
        es = f"{g['toreH']}–{g['toreA']}" if g["toreH"] is not None else ""
        hz = f"{g['htH']}–{g['htA']}" if g["htH"] is not None else ""
        w.writerow([g["land"], g["liga"], g["saison"], g["spieltag"], g["phase"], g["datum"], g["heim"], g["gast"], es, hz]
                   + [fmt(g[k]) for k in FIELDS])

# ---------- Notizen ----------
def avg(vals):
    vals = [v for v in vals if v is not None]
    return (sum(vals) / len(vals)) if vals else None


def f1(v):
    return "–" if v is None else f"{v:.2f}".replace(".", ",")


def pct(n, d):
    return "–" if not d else f"{round(100 * n / d)} %"


def d_de(iso):
    y, m, d = iso.split("-")
    return f"{d}.{m}.{y}"


def team_rows(team, gs):
    out = []
    for g in gs:
        if g["heim"] == team:
            s, o, h = "H", "A", True
        elif g["gast"] == team:
            s, o, h = "A", "H", False
        else:
            continue
        out.append({"g": g, "heim": h, "gegner": g["gast"] if h else g["heim"], "tore": g["tore" + s], "gegen": g["tore" + o],
                    "hz": g["ht" + s], "hzg": g["ht" + o], "ecken": g["ecken" + s], "eckenG": g["ecken" + o],
                    "gelb": g["gelb" + s], "rot": g["rot" + s]})
    return out


def summary(rows):
    n = len(rows)
    s = sum(1 for r in rows if r["tore"] > r["gegen"])
    u = sum(1 for r in rows if r["tore"] == r["gegen"])
    return {"n": n, "S": s, "U": u, "N": n - s - u, "pkt": 3 * s + u,
            "tore": avg([r["tore"] for r in rows]), "gegen": avg([r["gegen"] for r in rows]),
            "hz": avg([None if r["hz"] is None else r["hz"] + r["hzg"] for r in rows]),
            "ecken": avg([r["ecken"] for r in rows]),
            "eckenGes": avg([None if r["ecken"] is None else r["ecken"] + r["eckenG"] for r in rows]),
            "gelb": avg([r["gelb"] for r in rows]), "rot": avg([r["rot"] for r in rows]),
            "o25": pct(sum(1 for r in rows if r["tore"] + r["gegen"] > 2.5), n),
            "btts": pct(sum(1 for r in rows if r["tore"] > 0 and r["gegen"] > 0), n)}


HEAD_AVG = ("| {c} | Spiele | S-U-N | Ø Tore | Ø Gegentore | Über 2,5 | Beide treffen | Ø Tore 1. HZ (Spiel) | Ø eigene Ecken | Ø Ecken Spiel | Ø Gelb | Ø Rot |\n"
            "|---|---|---|---|---|---|---|---|---|---|---|---|\n")


def avg_line(name, sm):
    return (f"| {name} | {sm['n']} | {sm['S']}-{sm['U']}-{sm['N']} | {f1(sm['tore'])} | {f1(sm['gegen'])} | {sm['o25']} | {sm['btts']} | "
            f"{f1(sm['hz'])} | {f1(sm['ecken'])} | {f1(sm['eckenGes'])} | {f1(sm['gelb'])} | {f1(sm['rot'])} |\n")


HEAD_M = "| Datum | Heim | Gast | Endstand | HZ | Ecken | Gelb | Rot | Schüsse | Quote 1/X/2 |\n|---|---|---|---|---|---|---|---|---|---|\n"


def match_line(g, link):
    p = lambda a, b: "–" if g[a] is None else f"{g[a]}:{g[b]}"
    q = "–" if g["quote1"] is None or g["quoteX"] is None or g["quote2"] is None else \
        f"{g['quote1']:.2f} / {g['quoteX']:.2f} / {g['quote2']:.2f}".replace(".", ",")
    return (f"| {d_de(g['datum'])} | {link(g['heim'])} | {link(g['gast'])} | **{p('toreH', 'toreA')}** | {p('htH', 'htA')} | "
            f"{p('eckenH', 'eckenA')} | {p('gelbH', 'gelbA')} | {p('rotH', 'rotA')} | {p('schuesseH', 'schuesseA')} | {q} |\n")


SPIELTAG_HINWEIS = ("> [!info] Spieltage sind berechnet\n> Die Quelle hat keine Spieltag-Angabe. Der Spieltag ist die Zahl der Spiele, "
                    "die die beiden Vereine bis dahin in dieser Saison hatten (der größere Wert). Bei Nachholspielen kann er vom offiziellen Spieltag abweichen. "
                    "Nach der regulären Saison zählen die Spiele als Play-offs (Play-off 1, 2, …).\n\n")

# Namen der Vereinsnotizen: bei gleichen Namen in zwei Ländern Land anhängen
team_land = collections.defaultdict(set)
for g in games:
    team_land[g["heim"]].add(g["land"])
    team_land[g["gast"]].add(g["land"])
SAFE = str.maketrans({c: "-" for c in '\\/:*?"<>|#^[]'})


def note_name(team, land):
    n = team.translate(SAFE)
    return f"{n} ({land})" if len(team_land[team]) > 1 else n


overview = collections.OrderedDict()
for land, gs in by_land.items():
    if not gs:
        continue
    base = OUT if land == "Belgien" else os.path.join(OUT, "Länder", land)
    os.makedirs(os.path.join(base, "Saisons"), exist_ok=True)
    os.makedirs(os.path.join(base, "Vereine"), exist_ok=True)
    pre = "" if land == "Belgien" else f"{land} "
    link = lambda t, land=land: f"[[{note_name(t, land)}\\|{t}]]" if note_name(t, land) != t else f"[[{t}]]"
    land_note = "Fußball Belgien" if land == "Belgien" else f"Fußball {land}"
    seasons = collections.OrderedDict()
    for g in gs:
        seasons.setdefault((g["liga"], g["saison"]), []).append(g)
    overview[land] = []
    for (liga, saison), sg in sorted(seasons.items()):
        title = f"{pre}{liga}. Liga {saison.replace('/', '-')}"
        has_c = sum(1 for g in sg if g["eckenH"] is not None)
        has_h = sum(1 for g in sg if g["htH"] is not None)
        has_q = sum(1 for g in sg if g["quote1"] is not None)
        po = sum(1 for g in sg if g["phase"] == "Play-offs")
        overview[land].append((liga, saison, len(sg), sg[0]["datum"], sg[-1]["datum"], has_h, has_c, has_q, po, title))
        teams = sorted({g["heim"] for g in sg} | {g["gast"] for g in sg})
        sums = sorted(((t, summary(team_rows(t, sg))) for t in teams), key=lambda x: -x[1]["pkt"])
        with open(os.path.join(base, "Saisons", title + ".md"), "w", encoding="utf-8") as fh:
            fh.write(f"---\ntags: [fussball, {SLUG(land)}, liga{liga}]\nland: {land}\nsaison: \"{saison}\"\n---\n\n")
            fh.write(f"# {land} – {liga}. Liga ({LIGANAMEN[land].get(liga, '')}) {saison}\n\nZurück: [[{land_note}]]\n\n")
            fh.write(f"**{len(sg)} Spiele** vom {d_de(sg[0]['datum'])} bis {d_de(sg[-1]['datum'])}"
                     + (f", davon {po} Play-off-Spiele" if po else "") + ". "
                     f"Ø Tore pro Spiel: {f1(avg([g['toreH'] + g['toreA'] for g in sg]))}, "
                     f"Ø Ecken: {f1(avg([None if g['eckenH'] is None else g['eckenH'] + g['eckenA'] for g in sg]))}, "
                     f"Ø Karten: {f1(avg([None if g['gelbH'] is None or g['rotH'] is None else g['gelbH'] + g['gelbA'] + g['rotH'] + g['rotA'] for g in sg]))}.\n\n")
            if not has_c:
                fh.write("> [!warning] Für diese Liga gibt es in der freien Quelle keine Ecken, Karten und Schüsse"
                         + (", keine Halbzeitstände" if not has_h else "") + (", keine Quoten" if not has_q else "") + ".\n\n")
            fh.write(SPIELTAG_HINWEIS)
            fh.write("## Durchschnittswerte pro Verein\n\nSortiert nach Punkten aus allen Spielen dieser Notiz (inkl. Play-offs, daher nicht unbedingt die offizielle Tabelle).\n\n")
            fh.write(HEAD_AVG.format(c="Verein"))
            for t, sm in sums:
                fh.write(avg_line(link(t), sm))
            fh.write("\n## Spiele nach Spieltag\n\n")
            md = collections.OrderedDict()
            for g in sorted(sg, key=lambda g: (g["phase"] != "Regulär", g["spieltag"], g["datum"])):
                md.setdefault((g["phase"], g["spieltag"]), []).append(g)
            for (ph, st), mg in md.items():
                lab = f"Spieltag {st}" if ph == "Regulär" else f"Play-off {st}"
                goals = f1(avg([g["toreH"] + g["toreA"] for g in mg]))
                corn = avg([None if g["eckenH"] is None else g["eckenH"] + g["eckenA"] for g in mg])
                fh.write(f"### {lab}\n\n{len(mg)} Spiele, Ø Tore {goals}" + (f", Ø Ecken {f1(corn)}" if corn is not None else "") + "\n\n" + HEAD_M)
                for g in mg:
                    fh.write(match_line(g, link))
                fh.write("\n")
    # Vereine
    all_teams = sorted({g["heim"] for g in gs} | {g["gast"] for g in gs})
    for t in all_teams:
        rows_all = team_rows(t, gs)
        with open(os.path.join(base, "Vereine", note_name(t, land) + ".md"), "w", encoding="utf-8") as fh:
            fh.write(f"---\ntags: [fussball, {SLUG(land)}, verein]\nland: {land}\n---\n\n# {t}\n\n{land}. Zurück: [[{land_note}]]\n\n")
            fh.write("## Durchschnitt pro Saison\n\n" + HEAD_AVG.format(c="Saison"))
            for (liga, saison), sg in sorted(seasons.items(), key=lambda x: (x[0][1], x[0][0])):
                rs = team_rows(t, sg)
                if rs:
                    fh.write(avg_line(f"[[{pre}{liga}. Liga {saison.replace('/', '-')}\\|{saison} ({liga}. Liga)]]", summary(rs)))
            fh.write(avg_line("**Gesamt**", summary(rows_all)))
            fh.write("\n### Heim / Auswärts (alle Saisons)\n\n" + HEAD_AVG.format(c="Ort"))
            fh.write(avg_line("Heim", summary([r for r in rows_all if r["heim"]])))
            fh.write(avg_line("Auswärts", summary([r for r in rows_all if not r["heim"]])))
            fh.write("\n## Letzte 10 Spiele\n\n" + HEAD_M)
            for r in rows_all[-10:][::-1]:
                fh.write(match_line(r["g"], link))
            fh.write("\n## Bilanz gegen jeden Gegner\n\n| Gegner | Spiele | S-U-N | Tore |\n|---|---|---|---|\n")
            opp = collections.defaultdict(list)
            for r in rows_all:
                opp[r["gegner"]].append(r)
            for o in sorted(opp):
                sm = summary(opp[o])
                fh.write(f"| {link(o)} | {sm['n']} | {sm['S']}-{sm['U']}-{sm['N']} | {sum(r['tore'] for r in opp[o])}:{sum(r['gegen'] for r in opp[o])} |\n")
    # Teamnamen
    tn = "Teamnamen" if land == "Belgien" else f"Teamnamen {land}"
    with open(os.path.join(base, tn + ".md"), "w", encoding="utf-8") as fh:
        fh.write(f"---\ntags: [fussball, {SLUG(land)}]\n---\n\n# {tn}\n\nZurück: [[{land_note}]]\n\n"
                 "Damit ein Verein über alle Saisons und Quellen gleich heißt, werden Namen aus der Quelle auf einen einheitlichen Namen umgestellt.\n\n"
                 "| Einheitlicher Name | Namen in der Quelle | Saisons |\n|---|---|---|\n")
        rev = collections.defaultdict(set)
        for src, dst in RENAME.get(land, {}).items():
            rev[dst].add(src)
        for t in all_teams:
            ss = sorted({f"{g['saison']} ({g['liga']}.)" for g in gs if t in (g["heim"], g["gast"])})
            fh.write(f"| {link(t)} | {', '.join(sorted(rev.get(t, {t})))} | {', '.join(ss)} |\n")

json.dump({l: v for l, v in overview.items()}, open(os.path.join(os.path.dirname(OF), "overview.json"), "w", encoding="utf-8"), ensure_ascii=False)
for l, v in overview.items():
    print(l, " | ".join(f"{x[0]}.L {x[1]}: {x[2]} (HZ {x[5]}, Ecken {x[6]}, Quoten {x[7]}, PO {x[8]})" for x in v))
print("Gesamt", len(games))

# ---------- Übersichtsnotizen je Land ----------
QUELLE = {
    "fd": "football-data.co.uk (über die GitHub-Kopie Char2mant/futbol-veri-aynasi, täglich aktuell)",
    "xg": "football-data.co.uk (über den GitHub-Datensatz xgabora/Club-Football-Match-Data, zuletzt aktualisiert 06.09.2026)",
    "of": "openfootball (GitHub, nur Ergebnisse und Halbzeit)",
    "fn": "football-data.co.uk (Zusatzligen, Datei new/…csv, täglich aktuell; nur Ergebnisse und Quoten)",
    "olg": "OpenLigaDB (api.openligadb.de, Lizenz ODbL; 2. Bundesliga ab Herbst 2026 und 3. Liga, Ergebnisse und Halbzeit)",
    "om": "open-matchday (GitHub oladeeayo/open-matchday, täglich aktualisiert, frei für nicht-kommerzielle Nutzung; Saison 2026/27) – geprüft, siehe Gemini-Import/PRUEFBERICHT",
    "tff": "Türkischer Fußballverband TFF (tff.org, nicht kommerzielle Nutzung mit Quellenangabe; 1. Lig 2021/22 bis 2025/26 und Beginn 2026/27, Datei importe/Tuerkei_2_TFF.csv, nur Ergebnisse)",
}
LAND_QUELLEN = {land: sorted({s for _, _, s in ligen}) for land, ligen in LAENDER.items()}
for land in ["Österreich", "Tschechien", "Slowakei", "Ukraine", "Aserbaidschan"]:
    LAND_QUELLEN[land] = ["of"]
LAND_QUELLEN["Norwegen"] = ["xg", "of"]
LAND_QUELLEN["Niederlande"] = ["fd", "of"]
LAND_QUELLEN["Portugal"] = ["fd", "of"]
LAND_QUELLEN["Deutschland"] = LAND_QUELLEN["Deutschland"] + ["olg", "of"]
for _l in ["Belgien", "Spanien", "Deutschland", "Italien", "Frankreich", "Niederlande", "Portugal", "Türkei", "Griechenland", "Österreich", "Norwegen", "Tschechien", "Slowakei", "Ukraine", "Schottland", "Russland"]:
    if IMPORT: LAND_QUELLEN[_l] = LAND_QUELLEN[_l] + ["om"]
if IMPORT: LAND_QUELLEN["Türkei"] = LAND_QUELLEN["Türkei"] + ["tff"]
FEHLT = {
    "Spanien": "2. Liga 2026/27: ab September nur Ergebnisse (open-matchday), ohne Halbzeit, Ecken, Karten und Quoten.",
    "Deutschland": "3. Liga: Ergebnisse und Halbzeit (OpenLigaDB, ergänzt und korrigiert mit openfootball), keine Quoten; Ecken und Karten erst für einzelne Spiele ab Dezember 2026 (open-matchday). 3. Liga 2021/22 ohne die annullierten Spiele von Türkgücü München.",
    "Italien": "2. Liga: Play-offs und Play-outs 2021/22 bis 2025/26 nur Ergebnisse (openfootball und Sportpresse), Stand nach 90 Minuten, 2025/26 meist ohne Halbzeit; zwei Play-out-Spiele wurden am grünen Tisch 0:3 gewertet (Brescia – Cosenza 01.06.2023, Salernitana – Sampdoria 22.06.2025).",
    "Frankreich": "2. Liga 2026/27: ab September nur Ergebnisse (open-matchday), ohne Halbzeit, Ecken, Karten und Quoten.",
    "Niederlande": "2. Liga (Eerste Divisie): 2021/22 bis 2024/25 Ergebnisse und Halbzeit (openfootball), 2024/25 ohne die letzten Spiele; 2025/26 fehlt; 2026/27 nur Ergebnisse (open-matchday).",
    "Portugal": "2. Liga (Liga Portugal 2): 2021/22 bis 2024/25 Ergebnisse und Halbzeit (openfootball), 2024/25 nur bis März 2025; 2025/26 fehlt; 2026/27 nur Ergebnisse (open-matchday).",
    "Türkei": "2. Liga (1. Lig): nur Ergebnisse (TFF und open-matchday), ohne Halbzeit, Ecken, Karten und Quoten; Play-offs mit Stand nach 90 Minuten; Göztepe – Altay vom 27.11.2022 (abgebrochen, für beide als Niederlage gewertet) ist nicht enthalten. 2022/23: 29 Spiele der 1. Liga ohne Halbzeit/Ecken/Karten (Saisonabbruch nach dem Erdbeben, Spiele kampflos gewertet).",
    "Griechenland": "2. Liga (Super League 2): nur 2026/27, nur Ergebnisse (open-matchday); 2021/22 bis 2025/26 fehlen.",
    "Belgien": "2. Liga (Challenger Pro League): nur 2026/27, nur Ergebnisse (open-matchday); 2021/22 bis 2025/26 fehlen. U23-Teams stehen als eigene Vereine darin.",
    "Österreich": "Keine Ecken, Karten, Schüsse und Quoten. 1. Liga 2026/27 ab Ende September aus open-matchday. 2. Liga 2025/26 nur teilweise (96 Spiele), 2026/27 fehlt.",
    "Norwegen": "2021 und 2022: Ergebnisse und Quoten, keine Halbzeit. 2023 und 2024: Ergebnisse und Halbzeit. 2025: nur die ersten Runden (44 Spiele). 2026: alle Spiele mit Ecken und Karten, ohne Halbzeit und Quoten (open-matchday). Ecken und Karten gibt es nur für 2026.",
    "Tschechien": "Nur 2023/24, 2024/25 und 2026/27 (ab Ende September aus open-matchday); 2021/22, 2022/23 und 2025/26 fehlen. 2. Liga nur 2024/25. Keine Ecken, Karten, Quoten.",
    "Slowakei": "Nur 2023/24, 2024/25 und 2026/27 (open-matchday, nur Ergebnisse); 2021/22, 2022/23, 2025/26 fehlen. Keine Ecken, Karten, Quoten. 2. Liga fehlt.",
    "Ukraine": "Nur 2023/24, 2024/25 und 2026/27 (open-matchday, nur Ergebnisse); 2021/22, 2022/23, 2025/26 fehlen. Keine Ecken, Karten, Quoten. 2. Liga fehlt.",
    "Aserbaidschan": "Nur 2023/24 und 2024/25. Keine Ecken, Karten, Quoten. 2. Liga fehlt.",
    "Schottland": "2. Liga (Championship) ab September 2026 nur Ergebnisse (open-matchday), ohne Quoten.",
}
for _l, _c in LAENDER.items():
    if _c and all(s == "fn" for _, _, s in _c):
        FEHLT[_l] = "Nur 1. Liga. Nur Ergebnisse und Wettquoten – keine Halbzeit, Ecken, Karten und Schüsse."
for land, rows in overview.items():
    base = OUT if land == "Belgien" else os.path.join(OUT, "Länder", land)
    title = "Fußball Belgien" if land == "Belgien" else f"Fußball {land}"
    pre = "" if land == "Belgien" else f"{land} "
    with open(os.path.join(base, title + ".md"), "w", encoding="utf-8") as fh:
        fh.write(f"---\ntags: [fussball, {SLUG(land)}, statistik]\nstand: {stamp}\n---\n\n# {title} – Statistik\n\n")
        if land == "Belgien":
            fh.write("Dies ist die Startseite der ganzen Fußball-Statistik. Belgien steht hier, die anderen Länder im Ordner `Länder`.\n\n"
                     "## So benutzt du es\n\n"
                     "1. **Team-Analyse:** Im Explorer den Ordner `02 Projeler/Fußball Belgien` öffnen und **Vergleich.html** doppelklicken. "
                     "Oben das Land wählen, dann zwei Vereine eintippen (Tippfehler sind okay) und auf „Vergleichen“ klicken. "
                     "Oben steht dann die **Rechentabelle** (Heimteam zu Hause, Gastteam auswärts, Ligaschnitt). Dazu gibt es die **Spieltag-Übersicht** (alle Spiele eines Spieltags plus Wettmärkte). Mit der **Suche** zählst du beliebige Kombinationen, z. B. „Türkei 2024: Halbzeit unentschieden, am Ende Auswärtssieg“ (Anzahl, Prozent, Liste, als CSV speicherbar). Mit **Zeitraum** stellst du ein: letzte 1–5 Jahre, Kalenderjahr, Monat oder Datum von/bis. In der Team-Analyse zeigt Abschnitt 5 die **Wettmärkte** (1X2, Über/Unter, Halbzeit, HZ/Endstand, Ergebnisse, Ecken, Karten, Quoten) für direkte Duelle und beide Vereine.\n"
                     "   Die Dateien `daten.js` und `daten_<land>.js` müssen im selben Ordner bleiben.\n"
                     "2. **Alle Spiele als Tabelle:** `STATİSTİKEN.csv` öffnet sich in Excel (alle Länder, Spalte „Land“).\n"
                     "3. **Daten aktualisieren:** Claude bitten, „die Fußball-Statistik zu aktualisieren“ (Skript `daten_aktualisieren.py`).\n"
                     "4. **Datenstand:** In [[Datenstand]] steht für jedes Land und jede Liga, bis wann die Daten reichen und welche Saisons fehlen.\n"
                     "5. **Gebrauchsanweisung (mit Bildern):** [[Anleitung DE]] · [[Anleitung EN]] · [[Anleitung FR]] · [[Anleitung ES]] · [[Anleitung TR]] · [[Anleitung IT]] – oder auf der Webseite oben auf „Anleitung“ klicken (Datei Anleitung.html).\n\n"
                     "## Alle Länder\n\n| Land | Spiele | Ecken/Karten |\n|---|---|---|\n")
            for l2, r2 in overview.items():
                t2 = "Fußball Belgien" if l2 == "Belgien" else f"Fußball {l2}"
                full = "ja" if any(x[6] for x in r2) else "nein"
                fh.write(f"| [[{t2}\|{l2}]] | {sum(x[2] for x in r2)} | {full} |\n")
            fh.write(f"| **Gesamt** | **{len(games)}** | |\n\n")
        fh.write(f"Zurück: [[Fußball Belgien]]\n\n" if land != "Belgien" else "")
        fh.write("## Spiele je Liga und Saison\n\n| Liga | Saison | Spiele | davon Play-offs | Zeitraum | Halbzeit | Ecken/Karten | Quoten |\n|---|---|---|---|---|---|---|---|\n")
        for liga, saison, n, von, bis, hh, hc, hq, po, t in rows:
            fh.write(f"| {liga}. Liga ({LIGANAMEN[land].get(liga, '')}) | [[{t}\|{saison}]] | {n} | {po} | {d_de(von)} – {d_de(bis)} | "
                     f"{pct(hh, n)} | {pct(hc, n)} | {pct(hq, n)} |\n")
        fh.write(f"\n**Fehlt oder lückenhaft:** {FEHLT.get(land, '–')}\n\n")
        fh.write("Prozentwerte = Anteil der Spiele, für die der Wert vorhanden ist. Die Webseite rechnet Durchschnitte nur mit Spielen, die Daten haben.\n\n")
        fh.write(SPIELTAG_HINWEIS)
        fh.write("## Quelle\n\n" + "".join(f"- {QUELLE[q]}\n" for q in LAND_QUELLEN[land]))
        fh.write("- Quoten: Durchschnitt mehrerer Buchmacher vor dem Spiel (bei xgabora: Bet365).\n\n")
        fh.write(f"## Notizen\n\n- [[{'Teamnamen' if land == 'Belgien' else 'Teamnamen ' + land}]]\n- Saisons: "
                 + ", ".join(f"[[{x[9]}\|{x[0]}. Liga {x[1]}]]" for x in rows) + "\n")
        if land == "Belgien":
            fh.write("\n> [!info] Ältere Notiz\n> Unter [[Belgien Statistiken]] im Ordner Fußballwetten gibt es eine frühere Übersicht, die nur Endstände enthält. Sie bleibt unverändert.\n")


# ---------- Datenstand (Tabelle für Obsidian und Webseite) ----------
# erwartete Saisons: ein neues Kalenderjahr zählt erst ab Mai, eine neue Saison erst ab September (vorher wird noch kaum gespielt)
_kj = _heute.year if _heute.month >= 5 else _heute.year - 1
_sj = _heute.year if _heute.month >= 9 else _heute.year - 1
SOLL = {"kj": [str(y) for y in range(2021, _kj + 1)], "sj": [f"{y}/{str(y + 1)[2:]}" for y in range(2021, _sj + 1)]}
ds_rows = []
for land in LAENDER:
    soll = SOLL["kj" if land in KALENDERJAHR else "sj"]
    for liga in (1, 2, 3):
        if liga not in LIGANAMEN.get(land, {}):
            continue
        gs = [g for g in games if g["land"] == land and g["liga"] == liga]
        name = LIGANAMEN.get(land, {}).get(liga, "")
        if not gs:
            ds_rows.append({"land": land, "liga": liga, "name": name, "erste": None, "letztes": None, "spiele": 0, "fehlt": "alle"})
            continue
        ss = sorted({g["saison"] for g in gs})
        fehlt = [x for x in soll if x not in ss]
        ds_rows.append({"land": land, "liga": liga, "name": name, "erste": ss[0], "letztes": max(g["datum"] for g in gs),
                        "spiele": len(gs), "fehlt": ", ".join(fehlt) if fehlt else "–"})
with open(os.path.join(OUT, "Datenstand.md"), "w", encoding="utf-8") as fh:
    fh.write(f"---\ntags: [fussball, statistik]\nstand: {stamp}\n---\n\n# Datenstand Fußball-Statistik\n\n"
             f"Stand der Aktualisierung: {d_de(stamp)}. Ziel: die letzten 5 Jahre (Saisons {SOLL['sj'][0]} bis {SOLL['sj'][-1]}, bei Norwegen {SOLL['kj'][0]} bis {SOLL['kj'][-1]}) bis heute.\n\n"
             "Zurück: [[Fußball Belgien]]\n\n| Land | Liga | Erste Saison | Letztes Spiel | Spiele | Fehlende Saisons |\n|---|---|---|---|---|---|\n")
    for r in ds_rows:
        fh.write(f"| {r['land']} | {r['liga']}. Liga ({r['name']}) | {r['erste'] or '–'} | {d_de(r['letztes']) if r['letztes'] else '–'} | {r['spiele']} | {r['fehlt']} |\n")
    fh.write(f"| **Gesamt** | | | | **{len(games)}** | |\n\n"
             "„alle“ = für diese Liga gibt es keine freie Quelle, die von diesem PC erreichbar ist. Einzelheiten je Land stehen in der Länder-Notiz unter „Fehlt oder lückenhaft“.\n")
with open(os.path.join(OUT, "daten.js"), "a", encoding="utf-8") as fh:
    fh.write("window.DATENSTAND = " + json.dumps({"stand": stamp, "zeilen": ds_rows}, ensure_ascii=False) + ";\n")
for r in ds_rows:
    print("DS", r["land"], r["liga"], r["erste"], r["letztes"], r["spiele"], r["fehlt"])

# ---------- Prüfbericht für Importe ----------
if IMPORT and PRUEF:
    with open(os.path.join(IMPORT, "PRUEFBERICHT.md"), "w", encoding="utf-8") as fh:
        fh.write(f"---\ntags: [fussball, statistik, pruefung]\nstand: {stamp}\n---\n\n# Prüfbericht der Import-Dateien\n\n"
                 f"Geprüft und übernommen von Claude am {d_de(stamp)}. Zurück: [[Datenstand]]\n\n"
                 "Prüfungen je Spiel: Datum gültig und in der Saison, Endstand vorhanden, Halbzeit nicht höher als Endstand, Heim ≠ Gast, "
                 "keine Doppelten (Spiele, die schon aus einer anderen Quelle da sind, werden nicht noch einmal übernommen), Teamnamen eindeutig zugeordnet.\n\n"
                 "| Land | Liga | Zeilen | neu übernommen | schon vorhanden | Fehler | unklare Namen | Spiele je Team (min–max) |\n|---|---|---|---|---|---|---|---|\n")
        for p in PRUEF:
            st = f"{p['spiele_je_team'][0]}–{p['spiele_je_team'][1]}" if p["spiele_je_team"] else "–"
            fh.write(f"| {p['land']} | {p['liga']}. Liga | {p['zeilen']} | {p['neu']} | {p['schon_da']} | {len(p['fehler'])} | {p['unklar']} | {st} |\n")
        fh.write("\n## Teamnamen-Zuordnung\n\nSo wurden die Namen der Quelle auf die Namen in der Statistik umgestellt.\n")
        for p in PRUEF:
            fh.write(f"\n### {p['land']} {p['liga']}. Liga\n\nDateien: {', '.join(p['dateien'])}\n\n| Name in der Quelle | Name in der Statistik | Wie zugeordnet |\n|---|---|---|\n")
            for n, (t, w) in sorted(p["namen"].items()):
                fh.write(f"| {n} | {t} | {w} |\n")
            if p["fehler"]:
                fh.write("\nNicht übernommen (Fehler):\n" + "".join(f"- {e}\n" for e in p["fehler"]))
    print("Prüfbericht geschrieben")
