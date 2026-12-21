# Lädt Schiedsrichter je Spiel von football-data.org (Gratis-Tarif) nach <ziel>/<Wettbewerb>_<Saison>.json.
# Schlüssel kommt aus der Umgebungsvariable FOOTBALL_DATA_ORG (GitHub-Secret). Ohne Schlüssel: nichts tun.
# Abgeschlossene Saisons ändern sich nicht mehr: liegt ihre Datei schon im Ordner (GitHub-Zwischenspeicher), wird sie nicht neu geladen.
# Fehler hier brechen die Aktualisierung nie ab (Schiedsrichter sind nur ein Zusatz).
import datetime, json, os, sys, time, urllib.request, urllib.error

ziel = sys.argv[1]
key = os.environ.get("FOOTBALL_DATA_ORG", "").strip()
if not key:
    print("Kein Schlüssel FOOTBALL_DATA_ORG – Schiedsrichter werden übersprungen.")
    sys.exit(0)
os.makedirs(ziel, exist_ok=True)
WETTB = ["BL1", "PD", "SA", "FL1", "DED", "PPL", "BSA"]
heute = datetime.date.today()
AKT = heute.year if heute.month >= 7 else heute.year - 1  # Startjahr der laufenden Saison
# je Wettbewerb: (letzte Saison, ab hier immer neu laden). Brasilien spielt im Kalenderjahr; die Vorsaison wird nach dem Wechsel noch zwei Monate aufgefrischt.
def saisons(c):
    if c == "BSA":
        return heute.year, (heute - datetime.timedelta(days=60)).year
    return AKT, AKT - 1 if heute.month in (7, 8) else AKT
ok = 0
for c in WETTB:
    letzte, frisch_ab = saisons(c)
    for s in range(2021, letzte + 1):
        datei = os.path.join(ziel, f"{c}_{s}.json")
        if s < frisch_ab and os.path.exists(datei):
            print(c, s, "schon vorhanden"); continue
        url = f"https://api.football-data.org/v4/competitions/{c}/matches?season={s}&status=FINISHED"
        for versuch in range(3):
            try:
                req = urllib.request.Request(url, headers={"X-Auth-Token": key})
                with urllib.request.urlopen(req, timeout=60) as r:
                    daten = json.load(r)
                n = sum(1 for m in daten.get("matches", []) if m.get("referees"))
                json.dump(daten, open(datei, "w", encoding="utf-8"))
                print(c, s, len(daten.get("matches", [])), "Spiele,", n, "mit Schiedsrichter"); ok += 1
                break
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    time.sleep(65); continue
                print(c, s, "nicht verfügbar (HTTP", e.code, ")")
                if e.code in (403, 404) and s < frisch_ab:  # im Gratis-Tarif nicht enthalten: merken, nicht täglich neu fragen
                    json.dump({"matches": []}, open(datei, "w", encoding="utf-8"))
                break
            except Exception as e:
                print(c, s, "Fehler:", e); time.sleep(10)
        time.sleep(6.5)  # Gratis-Tarif: höchstens 10 Abrufe pro Minute
print(ok, "Dateien geladen")
