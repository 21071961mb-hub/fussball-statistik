"""Teil 2: aktuelle Quoten für wenige ausgewählte Ligen von The Odds API (kostenloser Plan, 500 Abfragen im Monat).
Aufruf: python oddsapi_laden.py <ordner>
Der Schlüssel kommt aus der Umgebungsvariable ODDS_API_KEY (bei GitHub als Secret hinterlegt). Ohne Schlüssel passiert nichts.

Verbrauch (laut Anbieter: Kosten = Wettarten × Regionen; leere Antworten kosten nichts):
- Quoten: 3 Wettarten (1X2, Über/Unter, Handicap) × 1 Region = 3 pro Liga, bei 4 Ligen 12 pro Lauf.
- Ergebnisse (nur Champions League, die steht nicht in unseren eigenen Daten): 2 pro Lauf, nur wenn in den letzten 3 Tagen gespielt wurde.
- Unterwette „Beide Teams treffen“: 1 pro Spiel, nur mit Abfragen, die im Monat sicher übrig sind (siehe unten).
- Höchstens ein Abruf alle 20 Stunden: Läufe dazwischen (z. B. nach einer Änderung an der Seite) benutzen die gespeicherte Antwort.
=> etwa 12–14 pro Tag, rund 370–430 im Monat.
Ergebnis: <ordner>/odds.json  {"stand": ..., "rest": ..., "ligen": {sport_key: [Spiele]}, "scores": [...]}
"""
import datetime, json, os, sys, urllib.parse, urllib.request

ORDNER = sys.argv[1]
DATEI = os.path.join(ORDNER, "odds.json")
KEY = os.environ.get("ODDS_API_KEY", "").strip()
BASIS = "https://api.the-odds-api.com/v4/sports"
# Liga-Schlüssel bei The Odds API -> (Land, Liga, Name) wie auf unserer Seite
LIGEN = {
    "soccer_turkey_super_league": ("Türkei", 1, "Süper Lig"),
    "soccer_germany_bundesliga": ("Deutschland", 1, "Bundesliga"),
    "soccer_spain_la_liga": ("Spanien", 1, "LaLiga"),
    "soccer_uefa_champs_league": ("Europa", 1, "Champions League"),
}
OHNE_EIGENE_ERGEBNISSE = {"soccer_uefa_champs_league"}
WARTEN = datetime.timedelta(hours=20)
jetzt = datetime.datetime.now(datetime.timezone.utc)

if not KEY:
    print("Odds API: kein Schlüssel (Secret ODDS_API_KEY) – übersprungen")
    sys.exit(0)
os.makedirs(ORDNER, exist_ok=True)
alt = None
if os.path.exists(DATEI):
    try:
        alt = json.load(open(DATEI, encoding="utf-8"))
        if jetzt - datetime.datetime.fromisoformat(alt["stand"]) < WARTEN:
            print("Odds API: letzte Abfrage", alt["stand"], "ist jünger als 20 Stunden – benutze gespeicherte Quoten, Rest", alt.get("rest"))
            sys.exit(0)
    except Exception:
        alt = None

rest = None


def hole(pfad, **param):
    global rest
    param["apiKey"] = KEY
    url = f"{BASIS}{pfad}?{urllib.parse.urlencode(param)}"
    req = urllib.request.Request(url, headers={"User-Agent": "statistik-update"})
    with urllib.request.urlopen(req, timeout=60) as r:
        rest = r.headers.get("x-requests-remaining", rest)
        print(f"  {pfad}: verbraucht {r.headers.get('x-requests-last')}, übrig {rest}")
        return json.loads(r.read().decode("utf-8"))


out = {"stand": jetzt.isoformat(timespec="minutes"), "ligen": {}, "scores": []}
try:
    aktiv = {s["key"] for s in hole("/")}  # Liste der Ligen kostet nichts
except Exception as e:
    print("Odds API nicht erreichbar:", e)
    sys.exit(0)
for key in LIGEN:
    if key not in aktiv:
        print("Odds API: Liga gerade nicht im Angebot (Pause/Saisonende):", key)
        continue
    try:
        out["ligen"][key] = hole(f"/{key}/odds", regions="eu", markets="h2h,totals,spreads", oddsFormat="decimal", dateFormat="iso")
    except Exception as e:
        print("Odds API Fehler", key, e)
        if alt and key in alt.get("ligen", {}):
            out["ligen"][key] = alt["ligen"][key]
# Ergebnisse nur für Ligen ohne eigene Daten, und nur wenn kürzlich gespielt wurde
for key in OHNE_EIGENE_ERGEBNISSE & aktiv:
    vorher = (alt or {}).get("ligen", {}).get(key, []) + out["ligen"].get(key, [])
    kuerzlich = any(jetzt - datetime.timedelta(days=3) <= datetime.datetime.fromisoformat(e["commence_time"].replace("Z", "+00:00")) <= jetzt
                    for e in vorher)
    if kuerzlich:
        try:
            out["scores"] += [dict(s, sport_key=key) for s in hole(f"/{key}/scores", daysFrom=3, dateFormat="iso") if s.get("completed")]
        except Exception as e:
            print("Odds API Ergebnisse Fehler", key, e)
# Unterwetten „Beide Teams treffen“ (btts): nur einzeln pro Spiel abrufbar (1 Abfrage je Spiel). Nur mit Abfragen, die im
# Monat sicher übrig sind: pro restlichem Tag werden 15 für die Hauptquoten zurückgehalten. Spiele der nächsten 3 Tage zuerst.
extras = {k: v for k, v in (alt or {}).get("extras", {}).items() if v.get("bis", "") >= jetzt.isoformat()}
try:
    import calendar
    tage = calendar.monthrange(jetzt.year, jetzt.month)[1] - jetzt.day + 1
    frei = int(rest or 0) - 15 * tage
except ValueError:
    frei = 0
kandidaten = sorted((e["commence_time"], key, e["id"]) for key, evs in out["ligen"].items() for e in evs
                    if e["id"] not in extras and jetzt.isoformat() < e["commence_time"].replace("Z", "+00:00") <= (jetzt + datetime.timedelta(days=3)).isoformat())
print(f"Odds API: {frei} Abfragen frei für Unterwetten, {len(kandidaten)} Spiele in den nächsten 3 Tagen ohne Unterwetten")
for zeit, key, eid in kandidaten:
    if frei < 1:
        break
    try:
        d = hole(f"/{key}/events/{eid}/odds", regions="eu", markets="btts", oddsFormat="decimal", dateFormat="iso")
        extras[eid] = {"bis": zeit.replace("Z", "+00:00"), "bookmakers": d.get("bookmakers", [])}
        frei -= 1
    except Exception as e:
        print("Odds API Unterwetten Fehler", eid, e)
        break
out["extras"] = extras

# alte Ergebnisse behalten (für Scheine, die erst später ausgewertet werden)
grenze = (jetzt - datetime.timedelta(days=75)).isoformat()
ids = {s["id"] for s in out["scores"]}
out["scores"] += [s for s in (alt or {}).get("scores", []) if s["id"] not in ids and s.get("commence_time", "") >= grenze]
out["rest"] = rest
json.dump(out, open(DATEI, "w", encoding="utf-8"), ensure_ascii=False)
print("Odds API fertig:", {k: len(v) for k, v in out["ligen"].items()}, "Ergebnisse:", len(out["scores"]), "übrig:", rest)
