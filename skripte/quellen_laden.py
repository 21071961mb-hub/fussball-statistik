"""Lädt alle Rohdaten für die Fußball-Statistik aus öffentlichen GitHub-Quellen.
Aufruf: python quellen_laden.py <zielordner>
Legt an: fd/ (football-data), Matches.csv (xgabora), of/ (openfootball), ofmap/ (nur Namenszuordnung), om/ (open-matchday).
Fehlende Dateien (z. B. eine Saison, die es noch nicht gibt) werden übersprungen.
"""
import glob, os, shutil, sys, time, urllib.request, urllib.error, datetime

ZIEL = sys.argv[1]
RAW = "https://raw.githubusercontent.com/"


def laden(url, datei, pflicht=False):
    os.makedirs(os.path.dirname(datei), exist_ok=True)
    for versuch in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "statistik-update"})
            with urllib.request.urlopen(req, timeout=300) as r:
                daten = r.read()
            with open(datei, "wb") as fh:
                fh.write(daten)
            return True
        except urllib.error.HTTPError as e:
            if e.code == 404:
                if pflicht:
                    raise SystemExit(f"FEHLT (Pflicht): {url}")
                return False
            fehler = e
        except Exception as e:  # Netzwerkfehler: kurz warten, nochmal
            fehler = e
        time.sleep(5 * (versuch + 1))
    if pflicht:
        raise SystemExit(f"FEHLER beim Laden: {url} ({fehler})")
    print("übersprungen (Fehler):", url, fehler)
    return False


# Saisons ab 2021/22 bis zur aktuellen (+1, damit eine neue Saison automatisch dazukommt)
jahr = datetime.date.today().year
AKT = jahr if datetime.date.today().month >= 7 else jahr - 1            # Startjahr der laufenden Saison
SAISONS = [f"{y}-{str(y + 1)[2:]}" for y in range(2021, jahr + 1)]      # 2021-22 ...
KURZ = [f"{str(y)[2:]}{str(y + 1)[2:]}" for y in range(2021, jahr + 1)]  # 2122 ...
JAHRE = [str(y) for y in range(2023, jahr + 2)]                          # Norwegen: Kalenderjahre (2021/22 kommen aus xgabora)

n = 0
# 1) football-data.co.uk über die tägliche GitHub-Kopie
for s in KURZ:
    for liga in ["B1", "D1", "E0", "E1", "F1", "G1", "I1", "N1", "P1", "SC0", "SP1", "T1"]:
        n += laden(f"{RAW}Char2mant/futbol-veri-aynasi/main/data/fd/{s}/{liga}.csv", f"{ZIEL}/fd/{liga}_{s}.csv")

# 1b) football-data.co.uk Zusatzligen (direkt; im Heimnetz gesperrt, in der Cloud erreichbar). Pflicht:
#     fehlt eine Datei, bricht der Lauf ab und die alte Seite bleibt online.
if os.environ.get("OHNE_ZUSATZLIGEN") != "1":
    for c in ["ARG", "BRA", "CHN", "DNK", "FIN", "IRL", "JPN", "MEX", "POL", "ROU", "RUS", "SWZ", "SWE", "USA"]:
        laden(f"https://www.football-data.co.uk/new/{c}.csv", f"{ZIEL}/fd/NEW_{c}.csv", pflicht=True)
        n += 1

    # 2. Bundesliga ab 2026/27 mit Quoten, Ecken und Karten (freiwillig: fehlt die Datei, liefert OpenLigaDB die Ergebnisse)
    for s in KURZ:
        if s >= "2627":
            n += laden(f"https://www.football-data.co.uk/mmz4281/{s}/D2.csv", f"{ZIEL}/fd/D2_{s}.csv")

# 1c) Untere Ligen mit früher Quote (nur für „Quotenbewegung" auf der Seite „Auffällige Spiele"). Freiwillig:
#     eigener Ordner fd_unten/, damit die übrige Statistik unverändert bleibt; fehlt eine Datei, läuft alles weiter.
if os.environ.get("OHNE_ZUSATZLIGEN") != "1":
    for s in KURZ[-3:]:
        for liga in ["E2", "E3", "EC", "SC1", "SC2", "SC3"]:
            laden(f"https://www.football-data.co.uk/mmz4281/{s}/{liga}.csv", f"{ZIEL}/fd_unten/{liga}_{s}.csv")

# 1d) Serie B (Italien) ab 2026/27 direkt: Halbzeit, Schüsse, Ecken, Karten und Quoten. Freiwillig:
#     fehlt die Datei, bleiben xgabora und open-matchday (nur Ergebnisse, Ecken, Karten) wie bisher.
if os.environ.get("OHNE_ZUSATZLIGEN") != "1":
    for s in [k for k in KURZ if k >= "2627"]:
        n += laden(f"https://www.football-data.co.uk/mmz4281/{s}/I2.csv", f"{ZIEL}/fd/I2_{s}.csv")

# 2) xgabora (2. Ligen, Norwegen) – großer Datensatz, Pflicht
laden(f"{RAW}xgabora/Club-Football-Match-Data/main/data/Matches.csv", f"{ZIEL}/Matches.csv", pflicht=True)
n += 1

# 3) openfootball (nur Ergebnisse + Halbzeit)
OF = f"{RAW}openfootball/"
for s in SAISONS:
    for f in ["1-bundesliga", "2-liga2"]:
        n += laden(f"{OF}austria/master/{s}/{f}.txt", f"{ZIEL}/of/at_{s}_{f}.txt")
    for land, kurz in [("azerbaijan", "az1"), ("czech-republic", "cz1"), ("czech-republic", "cz2"),
                       ("slovakia", "sk1"), ("ukraine", "ua1"), ("netherlands", "nl2"), ("portugal", "pt2")]:
        n += laden(f"{OF}europe/master/{land}/{s}_{kurz}.txt", f"{ZIEL}/of/{land}_{s}_{kurz}.txt")
    for land, kurz in [("netherlands", "nl1"), ("portugal", "pt1")]:
        n += laden(f"{OF}europe/master/{land}/{s}_{kurz}.txt", f"{ZIEL}/ofmap/{land}_{s}_{kurz}.txt")
for j in JAHRE:
    for kurz in ["no1", "no2"]:
        n += laden(f"{OF}europe/master/norway/{j}_{kurz}.txt", f"{ZIEL}/of/norway_{j}_{kurz}.txt")
n += laden(f"{OF}deutschland/master/openliga/2025-26_de.2.txt", f"{ZIEL}/ofmap/de2_2025-26_de2.txt")

# 3b) 3. Liga Deutschland (openfootball): ergänzt und korrigiert OpenLigaDB (dort fehlen 2022/23 rund 240 Spiele)
for s in SAISONS:
    n += laden(f"{OF}deutschland/master/{s}/3-liga3.txt", f"{ZIEL}/ofde/de3_{s}_3.txt")

# 4) open-matchday (Saisons ab 2026/27 der Ligen, die sonst fehlen)
OM = f"{RAW}oladeeayo/open-matchday/master/data/"
for f in ["BEL_1_pro-league", "BEL_2_challenger-pro-league", "ESP_2_segunda-division", "FRA_2_ligue-2",
          "GER_2_2-bundesliga", "GER_3_3-liga", "ITA_2_serie-b", "NED_2_eerste-divisie", "POR_2_liga-portugal-2", "TUR_2_1-lig",
          "GRE_2_super-league-2", "AUT_1_bundesliga", "CZE_1_chance-liga", "NOR_1_eliteserien", "SVK_1_nike-liga",
          "UKR_1_premier-league", "SCO_2_championship", "RUS_1_premier-liga"]:
    for y in range(2026, AKT + 1):  # open-matchday gibt es ab 2026/27; ältere Saisons bleiben dabei, neue kommen automatisch dazu
        k = f"{str(y)[2:]}{str(y + 1)[2:]}"
        n += laden(f"{OM}{f}/results_{k}.csv", f"{ZIEL}/om/{f}__{k}.csv")

# 5) Einmalig übernommene Ergebnisse aus diesem Projekt (importe/*.csv, z. B. türkische 1. Lig von tff.org)
for datei in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "importe", "*.csv"))):
    os.makedirs(f"{ZIEL}/imp/TFF", exist_ok=True)
    shutil.copy(datei, f"{ZIEL}/imp/TFF/")
    n += 1

print("Geladen:", n, "Dateien")
