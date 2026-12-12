"""Dixon-Coles-Modell (penaltyblog, MIT) für die deutschen Ligen 1–3: Wahrscheinlichkeiten für die noch offenen Spiele.
Das sind statistische Schätzungen aus vergangenen Toren, keine Vorhersagen.
Aufruf: python modell_bauen.py <olg.json> <modell.json>"""
import json, sys, datetime, math
import numpy as np
import penaltyblog as pb

SRC, OUT = sys.argv[1], sys.argv[2]
XI = 0.0018                                   # Zeitgewichtung: ältere Spiele zählen weniger
NAME = {"bl1": "1. Bundesliga", "bl2": "2. Bundesliga", "bl3": "3. Liga"}
sp = json.load(open(SRC, encoding="utf-8"))
heute = datetime.date.today()
ab = f"{(heute.year if heute.month >= 7 else heute.year - 1) - 1}-07-01"   # seit Sommer der Vorsaison
fertig = [s for s in sp if s["fertig"] and s["toreH"] is not None and s["datum"] >= ab]
offen = sorted([s for s in sp if not s["fertig"] and s["datum"] >= heute.isoformat()], key=lambda s: (s["datum"], s["zeit"], s["liga"]))
# doppelte Spiele (gleiche Paarung am gleichen Tag) nur einmal
seen, f2 = set(), []
for s in fertig:
    k = (s["datum"], s["heim"], s["gast"])
    if k not in seen: seen.add(k); f2.append(s)
fertig = f2
if len(fertig) < 200 or not offen:
    json.dump({"stand": heute.isoformat(), "spiele": [], "trainiert": len(fertig)}, open(OUT, "w", encoding="utf-8"))
    print("Modell: zu wenig Daten", len(fertig), len(offen)); sys.exit(0)
tage = np.array([(heute - datetime.date.fromisoformat(s["datum"])).days for s in fertig], dtype=float)
w = np.exp(-XI * tage)
m = pb.models.DixonColesGoalModel([s["toreH"] for s in fertig], [s["toreA"] for s in fertig],
                                  [s["heim"] for s in fertig], [s["gast"] for s in fertig], weights=w)
m.fit()
bekannt = {t for s in fertig for t in (s["heim"], s["gast"])}
aus = []
for s in offen:
    if s["heim"] not in bekannt or s["gast"] not in bekannt:
        continue
    p = m.predict(s["heim"], s["gast"])
    g = np.array(p.grid)
    i, j = np.unravel_index(np.argmax(g), g.shape)
    aus.append({"liga": NAME.get(s["liga"], s["liga"]), "datum": s["datum"], "zeit": s["zeit"], "spieltag": s["spieltag"],
                "heim": s["heim"], "gast": s["gast"],
                "xH": round(float(p.home_goal_expectation), 2), "xA": round(float(p.away_goal_expectation), 2),
                "p1": round(100 * float(p.home_win), 1), "pX": round(100 * float(p.draw), 1), "p2": round(100 * float(p.away_win), 1),
                "ue25": round(100 * float(p.total_goals("over", 2.5)), 1), "btts": round(100 * float(p.btts_yes), 1), "tipp": f"{i}:{j}"})
json.dump({"stand": heute.isoformat(), "trainiert": len(fertig), "xi": XI, "spiele": aus}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
print("Modell: trainiert auf", len(fertig), "Spielen,", len(aus), "offene Spiele berechnet")
