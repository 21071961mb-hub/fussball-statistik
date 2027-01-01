"""Kommende Spiele mit aktuellen Quoten + Ergebnisse der letzten Wochen (für die Auswertung der Übungs-Spielscheine).
Aufruf: python kommende_bauen.py <roh-ordner> <ziel.json> [archiv.json]
(Teil 2: liegt <roh>/api/odds.json von oddsapi_laden.py vor, werden diese Quoten eingemischt; archiv.json hilft bei den Vereinsnamen.)
Umgebung: OHNE_LADEN=1 -> nichts herunterladen, nur vorhandene Dateien in <roh>/kom/ benutzen (zum Testen).

Quelle: football-data.co.uk (kostenlos, nicht kommerziell):
- fixtures.csv              kommende Spiele der Hauptligen (1X2, Über/Unter 2,5, Asian Handicap, Schiedsrichter falls bekannt)
- new_league_fixtures.csv   kommende Spiele der Zusatzligen (nur 1X2)
- mmz4281/<saison>/<liga>.csv und new/<land>.csv: Ergebnisse, falls nicht schon in <roh>/fd/ vorhanden
Fehlt eine Datei, wird sie übersprungen. Der Lauf bricht nie ab: im schlimmsten Fall ist die Liste leer.
"""
import ast, csv, datetime, glob, json, os, sys, time, urllib.error, urllib.request, warnings
from zoneinfo import ZoneInfo

ROH, ZIEL = sys.argv[1:3]
KOM = os.path.join(ROH, "kom")
FD = os.path.join(ROH, "fd")
os.makedirs(KOM, exist_ok=True)
BASIS = "https://www.football-data.co.uk/"
UK = ZoneInfo("Europe/London")
HEUTE = datetime.date.today()
ERG_TAGE = 75  # so weit zurück werden Ergebnisse mitgeliefert

# Liga-Kürzel -> (Land, Liga-Nummer, Name) wie im Spielarchiv
DIV = {
    "B1": ("Belgien", 1, "Pro League"), "D1": ("Deutschland", 1, "Bundesliga"), "D2": ("Deutschland", 2, "2. Bundesliga"),
    "E0": ("England", 1, "Premier League"), "E1": ("England", 2, "Championship"), "E2": ("England", 3, "League One"),
    "E3": ("England", 4, "League Two"), "EC": ("England", 5, "National League"),
    "F1": ("Frankreich", 1, "Ligue 1"), "F2": ("Frankreich", 2, "Ligue 2"), "G1": ("Griechenland", 1, "Super League"),
    "I1": ("Italien", 1, "Serie A"), "I2": ("Italien", 2, "Serie B"), "N1": ("Niederlande", 1, "Eredivisie"),
    "P1": ("Portugal", 1, "Liga Portugal"), "SC0": ("Schottland", 1, "Premiership"), "SC1": ("Schottland", 2, "Championship"),
    "SC2": ("Schottland", 3, "League One"), "SC3": ("Schottland", 4, "League Two"),
    "SP1": ("Spanien", 1, "LaLiga"), "SP2": ("Spanien", 2, "LaLiga 2"), "T1": ("Türkei", 1, "Süper Lig"),
}
# Zusatzligen: Land (englisch, wie in der Datei) -> (Land, Kürzel der Ergebnisdatei)
NEU = {"Argentina": ("Argentinien", "ARG"), "Austria": ("Österreich", "AUT"), "Brazil": ("Brasilien", "BRA"), "China": ("China", "CHN"),
       "Denmark": ("Dänemark", "DNK"), "Finland": ("Finnland", "FIN"), "Ireland": ("Irland", "IRL"), "Japan": ("Japan", "JPN"),
       "Mexico": ("Mexiko", "MEX"), "Norway": ("Norwegen", "NOR"), "Poland": ("Polen", "POL"), "Romania": ("Rumänien", "ROU"),
       "Russia": ("Russland", "RUS"), "Sweden": ("Schweden", "SWE"), "Switzerland": ("Schweiz", "SWZ"), "USA": ("USA", "USA")}
NEU_NAME = {"Argentinien": "Liga Profesional", "Österreich": "Bundesliga", "Brasilien": "Série A", "China": "Super League",
            "Dänemark": "Superliga", "Finnland": "Veikkausliiga", "Irland": "Premier Division", "Japan": "J1 League", "Mexiko": "Liga MX",
            "Norwegen": "Eliteserien", "Polen": "Ekstraklasa", "Rumänien": "Liga 1", "Russland": "Premier Liga", "Schweden": "Allsvenskan",
            "Schweiz": "Super League", "USA": "MLS"}


def rename_tabelle():
    """Vereinsnamen genauso umbenennen wie daten_aktualisieren.py (dort steht die Liste RENAME)."""
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten_aktualisieren.py")
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        baum = ast.parse(open(p, encoding="utf-8").read())
    for knoten in baum.body:
        if isinstance(knoten, ast.Assign) and getattr(knoten.targets[0], "id", "") == "RENAME":
            return ast.literal_eval(knoten.value)
    return {}


RENAME = rename_tabelle()
name = lambda land, n: RENAME.get(land, {}).get(n.strip(), n.strip())


def laden(url, datei):
    if os.environ.get("OHNE_LADEN") == "1":
        return os.path.exists(datei)
    for versuch in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "statistik-update"})
            with urllib.request.urlopen(req, timeout=120) as r:
                daten = r.read()
            open(datei, "wb").write(daten)
            return True
        except urllib.error.HTTPError as e:
            if e.code == 404:
                break
        except Exception:
            pass
        time.sleep(4 * (versuch + 1))
    print("übersprungen:", url)
    return os.path.exists(datei)  # alte Datei (falls vorhanden) weiter benutzen


def zahl(r, *keys):
    for k in keys:
        try:
            v = float((r.get(k) or "").strip())
            if v > 0:
                return round(v, 2)
        except ValueError:
            pass
    return None


def datum(d):
    d, m, y = d.strip().split("/")
    return f"{'20' + y if len(y) == 2 else y}-{int(m):02d}-{int(d):02d}"


def anstoss(d, t):
    """Datum + Uhrzeit (britische Zeit) -> UTC im ISO-Format; ohne Uhrzeit nur das Datum."""
    t = (t or "").strip()
    if not t:
        return None
    try:
        h, mi = t.split(":")[:2]
        lokal = datetime.datetime.fromisoformat(d).replace(hour=int(h), minute=int(mi), tzinfo=UK)
        return lokal.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    except ValueError:
        return None


def lies_csv(p):
    try:
        return list(csv.DictReader(open(p, encoding="utf-8-sig", errors="replace")))
    except Exception as e:
        print("nicht lesbar:", p, e)
        return []


saison = HEUTE.year if HEUTE.month >= 7 else HEUTE.year - 1
SAISON = f"{str(saison)[2:]}{str(saison + 1)[2:]}"

# ---------- 1) kommende Spiele ----------
spiele = []
if laden(BASIS + "fixtures.csv", os.path.join(KOM, "fixtures.csv")):
    for r in lies_csv(os.path.join(KOM, "fixtures.csv")):
        div = (r.get("Div") or "").strip()
        if div not in DIV or not r.get("HomeTeam") or not r.get("Date"):
            continue
        land, liga, lname = DIV[div]
        d = datum(r["Date"])
        g = {"datum": d, "zeit": anstoss(d, r.get("Time")), "land": land, "liga": liga, "ligaName": lname, "div": div,
             "heim": name(land, r["HomeTeam"]), "gast": name(land, r["AwayTeam"]),
             "q1": zahl(r, "AvgH", "B365H", "PSH", "MaxH"), "qX": zahl(r, "AvgD", "B365D", "PSD", "MaxD"),
             "q2": zahl(r, "AvgA", "B365A", "PSA", "MaxA"),
             "o25": zahl(r, "Avg>2.5", "B365>2.5", "P>2.5"), "u25": zahl(r, "Avg<2.5", "B365<2.5", "P<2.5"),
             "m1": zahl(r, "MaxH"), "mX": zahl(r, "MaxD"), "m2": zahl(r, "MaxA"),     # beste Quote aller verglichenen Buchmacher (Oto-Kupon)
             "b1": zahl(r, "BFEH"), "bX": zahl(r, "BFED"), "b2": zahl(r, "BFEA"),     # Wettbörse Betfair (Oto-Kupon: zweiter Zeuge)
             "ah": None, "ahH": zahl(r, "AvgAHH", "B365AHH", "PAHH"), "ahA": zahl(r, "AvgAHA", "B365AHA", "PAHA"),
             "schiri": (r.get("Referee") or "").strip() or None}
        try:  # Handicap-Linie kann 0 oder negativ sein (zahl() nimmt nur positive Werte)
            g["ah"] = round(float(r["AHh"]), 2) if (r.get("AHh") or "").strip() and g["ahH"] and g["ahA"] else None
        except ValueError:
            g["ah"] = None
        spiele.append(g)

if laden(BASIS + "new_league_fixtures.csv", os.path.join(KOM, "new_league_fixtures.csv")):
    for r in lies_csv(os.path.join(KOM, "new_league_fixtures.csv")):
        c = (r.get("Country") or "").strip()
        if c not in NEU or not r.get("Home") or not r.get("Date"):
            continue
        land, kz = NEU[c]
        d = datum(r["Date"])
        spiele.append({"datum": d, "zeit": anstoss(d, r.get("Time")), "land": land, "liga": 1,
                       "ligaName": (r.get("League") or "").strip() or NEU_NAME.get(land, ""), "div": kz,
                       "heim": name(land, r["Home"]), "gast": name(land, r["Away"]),
                       "q1": zahl(r, "AvgH", "AvgCH", "PSH", "PSCH", "B365H", "B365CH", "MaxH"),
                       "qX": zahl(r, "AvgD", "AvgCD", "PSD", "PSCD", "B365D", "B365CD", "MaxD"),
                       "q2": zahl(r, "AvgA", "AvgCA", "PSA", "PSCA", "B365A", "B365CA", "MaxA"),
                       "m1": zahl(r, "MaxH", "MaxCH"), "mX": zahl(r, "MaxD", "MaxCD"), "m2": zahl(r, "MaxA", "MaxCA"),
                       "o25": None, "u25": None, "ah": None, "ahH": None, "ahA": None, "schiri": None})

# ---------- 1b) Teil 2: Quoten von The Odds API (nur wenn vorhanden, siehe oddsapi_laden.py) ----------
API = os.path.join(ROH, "api", "odds.json")
ARCHIV = sys.argv[3] if len(sys.argv) > 3 else None
STOP = {"fc", "cf", "sc", "sk", "ac", "as", "afc", "ssc", "sv", "vfb", "vfl", "tsg", "fk", "club", "de", "cd", "ud", "rc", "rcd", "sd", "aj",
        "us", "ss", "1", "04", "05", "07", "1899", "1846", "1848", "1900", "1907", "1909", "1910", "1913", "kv", "krc", "jk", "spor", "kulubu"}
ALIAS = {"bayern munich": "Bayern München", "borussia monchengladbach": "Mönchengladbach", "fc koln": "1. FC Köln", "1 fc koln": "1. FC Köln",
         "atletico madrid": "Atlético Madrid", "inter milan": "Inter Mailand", "internazionale": "Inter Mailand", "paris saint germain": "Paris Saint-Germain",
         "sporting lisbon": "Sporting CP", "sporting cp": "Sporting CP", "istanbul basaksehir": "Başakşehir", "basaksehir": "Başakşehir",
         "fc porto": "Porto", "sl benfica": "Benfica", "olympiacos": "Olympiakos Piräus", "olympiakos": "Olympiakos Piräus",
         "psv eindhoven": "PSV Eindhoven", "club brugge": "Club Brugge", "red bull salzburg": "RB Salzburg", "rb leipzig": "RB Leipzig",
         "bayer leverkusen": "Bayer Leverkusen", "borussia dortmund": "Borussia Dortmund", "eintracht frankfurt": "Eintracht Frankfurt",
         "athletic bilbao": "Athletic Bilbao", "real betis": "Real Betis", "celta vigo": "Celta Vigo", "manchester city": "Manchester City",
         "manchester united": "Manchester United", "tottenham hotspur": "Tottenham", "newcastle united": "Newcastle"}


def nrm(n):
    import unicodedata
    n = unicodedata.normalize("NFKD", n.replace("ı", "i").replace("ß", "ss")).encode("ascii", "ignore").decode().lower()
    return " ".join(w for w in "".join(c if c.isalnum() else " " for c in n).split())


def kern(n):
    return set(w for w in nrm(n).split() if w not in STOP)


SCHOEN = {v for t in RENAME.values() for v in t.values()}


def zuordnen(api_name, kandidaten):
    """API-Vereinsname -> unser Name (gleicher Name, Liste ALIAS oder größte Wort-Übereinstimmung)."""
    a = nrm(api_name)
    if a in ALIAS:
        return ALIAS[a]
    gleich = [k for k in kandidaten if nrm(k) == a]
    if gleich:  # gibt es mehrere Schreibweisen, die schöne aus RENAME nehmen (z. B. Fenerbahçe statt Fenerbahce)
        return next((k for k in gleich if k in SCHOEN), gleich[0])
    besten, wert = None, 0.0
    for k in kandidaten:
        ka, kb = kern(api_name), kern(k)
        if not ka or not kb:
            continue
        w = len(ka & kb) / len(ka | kb)
        if ka <= kb or kb <= ka:
            w = max(w, 0.8)
        if w > wert:
            besten, wert = k, w
    return besten if wert >= 0.5 else api_name


def mittel(werte):
    werte = [w for w in werte if w]
    return round(sum(werte) / len(werte), 2) if werte else None


def api_quoten(e):
    h, a = e["home_team"], e["away_team"]
    q = {"1": [], "X": [], "2": [], "O": [], "U": []}
    linien = {}
    for bm in e.get("bookmakers", []):
        for m in bm.get("markets", []):
            for o in m.get("outcomes", []):
                if m["key"] == "h2h":
                    q["1" if o["name"] == h else "2" if o["name"] == a else "X"].append(o.get("price"))
                elif m["key"] == "totals" and o.get("point") == 2.5:
                    q["O" if o["name"] == "Over" else "U"].append(o.get("price"))
                elif m["key"] == "spreads" and o["name"] == h and o.get("point") is not None:
                    linien.setdefault(o["point"], {"H": [], "A": []})["H"].append(o.get("price"))
                elif m["key"] == "spreads" and o["name"] == a and o.get("point") is not None:
                    linien.setdefault(-o["point"], {"H": [], "A": []})["A"].append(o.get("price"))
    r = {"q1": mittel(q["1"]), "qX": mittel(q["X"]), "q2": mittel(q["2"]), "o25": mittel(q["O"]), "u25": mittel(q["U"])}
    gut = [(len(v["H"]) + len(v["A"]), ln) for ln, v in linien.items() if v["H"] and v["A"]]
    if gut:
        ln = max(gut)[1]
        r.update(ah=round(ln, 2), ahH=mittel(linien[ln]["H"]), ahA=mittel(linien[ln]["A"]))
    return {k: v for k, v in r.items() if v is not None}


API_LIGEN = {"soccer_turkey_super_league": ("Türkei", 1, "Süper Lig", "T1"), "soccer_germany_bundesliga": ("Deutschland", 1, "Bundesliga", "D1"),
             "soccer_spain_la_liga": ("Spanien", 1, "LaLiga", "SP1"), "soccer_uefa_champs_league": ("Europa", 1, "Champions League", "UCL")}
api_daten = None
if os.path.exists(API):
    try:
        api_daten = json.load(open(API, encoding="utf-8"))
    except Exception as e:
        print("odds.json nicht lesbar:", e)
alle_vereine = []
if api_daten and ARCHIV and os.path.exists(ARCHIV):
    alle_vereine = json.load(open(ARCHIV, encoding="utf-8")).get("vereine", [])
if api_daten:
    print("Odds API Stand", api_daten.get("stand"), "übrig", api_daten.get("rest"))
    for key, events in api_daten.get("ligen", {}).items():
        if key not in API_LIGEN:
            continue
        land, liga, lname, div = API_LIGEN[key]
        eigene = [g for g in spiele if g["land"] == land and g["liga"] == liga]
        kand = sorted({n for g in eigene for n in (g["heim"], g["gast"])}) or alle_vereine
        if land == "Europa":
            kand = alle_vereine
        neu_n = upd = 0
        for e in events:
            zeit = e["commence_time"].replace("Z", "+00:00")
            t = datetime.datetime.fromisoformat(zeit).astimezone(datetime.timezone.utc)
            d = t.astimezone(ZoneInfo("Europe/Brussels")).date().isoformat()
            h, a = zuordnen(e["home_team"], kand), zuordnen(e["away_team"], kand)
            qu = api_quoten(e)
            ex = (api_daten.get("extras") or {}).get(e["id"])
            if ex:  # Unterwette „Beide Teams treffen“
                ja, nein = [], []
                for bm in ex.get("bookmakers", []):
                    for m in bm.get("markets", []):
                        if m["key"] == "btts":
                            for o in m.get("outcomes", []):
                                (ja if o["name"] == "Yes" else nein).append(o.get("price"))
                if mittel(ja) and mittel(nein):
                    qu.update(bttsJ=mittel(ja), bttsN=mittel(nein))
            if not qu.get("q1"):
                continue
            treffer = [g for g in eigene if g["heim"] == h and g["gast"] == a and abs((datetime.date.fromisoformat(g["datum"]) - t.date()).days) <= 1]
            if treffer:
                g = treffer[0]
                g.update(qu)
                g["m1"] = g["mX"] = g["m2"] = None          # die besten Quoten gehören zu den alten Durchschnittsquoten
                g["zeit"] = t.strftime("%Y-%m-%dT%H:%MZ")
                g["quelle"] = "oddsapi"
                upd += 1
            else:
                g = {"datum": d, "zeit": t.strftime("%Y-%m-%dT%H:%MZ"), "land": land, "liga": liga, "ligaName": lname, "div": div,
                     "heim": h, "gast": a, "quelle": "oddsapi"}
                g.update(qu)
                spiele.append(g)
                neu_n += 1
            for n in (h, a):
                if n not in kand:
                    print("  Name nicht zugeordnet (bleibt so):", n)
        print(f"  {lname}: {upd} Spiele mit neueren Quoten, {neu_n} zusätzlich")

# nur ab gestern, ohne doppelte Einträge
grenze = (HEUTE - datetime.timedelta(days=1)).isoformat()
gesehen, kommend = set(), []
for g in sorted(spiele, key=lambda g: (g["zeit"] or g["datum"], g["land"], g["heim"])):
    g["id"] = f'{g["datum"]}|{g["land"]}|{g["heim"]}|{g["gast"]}'
    if g["datum"] < grenze or g["id"] in gesehen or g["q1"] is None:
        continue
    gesehen.add(g["id"])
    kommend.append({k: v for k, v in g.items() if v is not None})

# ---------- 2) Ergebnisse der letzten Wochen (für die Auswertung) ----------
ab = (HEUTE - datetime.timedelta(days=ERG_TAGE)).isoformat()
erg = {}  # "Land|Heim|Gast" -> [[Datum, Tore Heim, Tore Gast, HZ Heim, HZ Gast], ...]


def ergebnis(land, d, h, a, th, ta, hh=None, ha=None):
    if d < ab or th is None or ta is None:
        return
    k = f"{land}|{name(land, h)}|{name(land, a)}"
    e = [d, th, ta] + ([hh, ha] if hh is not None and ha is not None else [])
    if e not in erg.setdefault(k, []):
        erg[k].append(e)


def ganz(r, k):
    try:
        return int(float((r.get(k) or "").strip()))
    except ValueError:
        return None


divs = {g["div"] for g in kommend if g["div"] in DIV} | {"B1", "D1", "E0", "E1", "F1", "G1", "I1", "N1", "P1", "SC0", "SP1", "T1"}
for div in sorted(divs):
    p = os.path.join(FD, f"{div}_{SAISON}.csv")
    if not os.path.exists(p):
        p = os.path.join(KOM, f"{div}_{SAISON}.csv")
        if not laden(f"{BASIS}mmz4281/{SAISON}/{div}.csv", p):
            continue
    land = DIV[div][0]
    for r in lies_csv(p):
        if r.get("HomeTeam") and r.get("Date"):
            ergebnis(land, datum(r["Date"]), r["HomeTeam"], r["AwayTeam"], ganz(r, "FTHG"), ganz(r, "FTAG"), ganz(r, "HTHG"), ganz(r, "HTAG"))

for c, (land, kz) in NEU.items():
    if not any(g["land"] == land and g["div"] == kz for g in kommend) and not os.path.exists(os.path.join(FD, f"NEW_{kz}.csv")):
        continue
    p = os.path.join(FD, f"NEW_{kz}.csv")
    if not os.path.exists(p):
        p = os.path.join(KOM, f"NEW_{kz}.csv")
        if not laden(f"{BASIS}new/{kz}.csv", p):
            continue
    for r in lies_csv(p):
        if r.get("Home") and r.get("Date"):
            ergebnis(land, datum(r["Date"]), r["Home"], r["Away"], ganz(r, "HG"), ganz(r, "AG"))

# Ergebnisse der Champions League (stehen nicht in unseren eigenen Daten) von The Odds API
if api_daten:
    for sc in api_daten.get("scores", []):
        if sc.get("sport_key") not in API_LIGEN or not sc.get("scores"):
            continue
        land = API_LIGEN[sc["sport_key"]][0]
        tore = {x["name"]: x["score"] for x in sc["scores"]}
        try:
            th, ta = int(tore[sc["home_team"]]), int(tore[sc["away_team"]])
        except (KeyError, ValueError, TypeError):
            continue
        kand = alle_vereine if land == "Europa" else sorted({n for g in kommend if g["land"] == land for n in (g["heim"], g["gast"])})
        h, a = zuordnen(sc["home_team"], kand), zuordnen(sc["away_team"], kand)
        d = datetime.datetime.fromisoformat(sc["commence_time"].replace("Z", "+00:00")).astimezone(ZoneInfo("Europe/Brussels")).date().isoformat()
        e = [d, th, ta]
        if d >= ab and e not in erg.setdefault(f"{land}|{h}|{a}", []):
            erg[f"{land}|{h}|{a}"].append(e)

out = {"stand": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "spiele": kommend, "erg": erg}
os.makedirs(os.path.dirname(os.path.abspath(ZIEL)), exist_ok=True)
open(ZIEL, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(f"Kommende Spiele: {len(kommend)} (Ligen: {len({(g['land'], g['liga']) for g in kommend})}), "
      f"Ergebnisse: {sum(len(v) for v in erg.values())} seit {ab}")
