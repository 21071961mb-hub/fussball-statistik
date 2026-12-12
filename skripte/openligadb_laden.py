"""Lädt Spiele der 1., 2. und 3. Liga Deutschland seit 2021/22 von OpenLigaDB (api.openligadb.de, Lizenz ODbL – Quelle wird auf der Seite genannt).
Verwendet für: 2. Bundesliga der laufenden Saison (die andere Quelle endet im September 2026), 3. Liga und das Dixon-Coles-Modell.
Aufruf: python openligadb_laden.py <olg.json>
Bricht nie ab: bei Fehlern fehlen die Daten einfach."""
import json, sys, time, datetime, urllib.request

OUT = sys.argv[1]
heute = datetime.date.today()
akt = heute.year if heute.month >= 7 else heute.year - 1          # Startjahr der laufenden Saison

def holen(liga, jahr):
    url = f"https://api.openligadb.de/getmatchdata/{liga}/{jahr}"
    for v in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "fussball-statistik"}), timeout=60) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            print("OpenLigaDB", liga, jahr, "Versuch", v + 1, "fehlgeschlagen:", e)
            time.sleep(5)
    return []

def ergebnis(m, typ):
    for r in m.get("matchResults") or []:
        if r.get("resultTypeID") == typ:
            return r["pointsTeam1"], r["pointsTeam2"]
    return None, None

alle = []
for liga in ["bl1", "bl2", "bl3"]:
    for jahr in range(2021, akt + 1):
        n = 0
        for m in holen(liga, jahr):
            t1, t2 = (m.get("team1") or {}).get("teamName"), (m.get("team2") or {}).get("teamName")
            if not t1 or not t2:
                continue                                  # kaputter Datensatz (Team ohne Namen)
            dt = (m.get("matchDateTime") or "")[:16]
            eh, ea = ergebnis(m, 2)
            hh, ha = ergebnis(m, 1)
            alle.append({"liga": liga, "saison": f"{jahr}/{str(jahr + 1)[2:]}", "datum": dt[:10], "zeit": dt[11:16],
                         "spieltag": (m.get("group") or {}).get("groupOrderID"), "heim": t1, "gast": t2,
                         "fertig": bool(m.get("matchIsFinished")) and eh is not None, "toreH": eh, "toreA": ea, "htH": hh, "htA": ha})
            n += 1
        print("OpenLigaDB", liga, jahr, ":", n, "Spiele")
        time.sleep(0.5)
json.dump(alle, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
print("OpenLigaDB gesamt:", len(alle), "Spiele,", sum(not s["fertig"] for s in alle), "noch offen")
