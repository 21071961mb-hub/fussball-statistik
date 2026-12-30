"""Prognosen für ALLE Länder mit kommenden Spielen + virtuelle Tipps (nur Spielpunkte) mit Bilanz.
Aufruf: python modell_welt.py <roh-ordner> <daten-ordner> <tipps.bin>
Liest daten/kommende.json (kommende_bauen.py) und daten/modell.json (modell_bauen.py, Deutschland Liga 1-3) und schreibt daten/modell.json neu.

- Je Land ein eigenes Dixon-Coles-Modell (penaltyblog) aus den Ergebnissen seit Sommer der Vorsaison, neuere Spiele zählen mehr.
- Quoten fließen NICHT in die Prognose ein; sie dienen nur zur Abrechnung und zum Vergleich mit dem Markt.
- Tipp = Ausgang (1, X oder 2) mit der höchsten Modell-Wahrscheinlichkeit, 10 Punkte. Ein Tipp wird vor dem Anstoß
  einmal festgeschrieben und danach nie mehr geändert, nur abgerechnet.
- tipps.bin ist mit dem Zugangscode (SEITEN_CODE) verschlüsselt, weil das Repo öffentlich ist. Lässt sie sich nicht öffnen,
  bricht das Skript ab und überschreibt nichts.
"""
import csv, datetime, glob, gzip, json, os, sys
import numpy as np

XI = 0.0018          # Zeitgewichtung wie in modell_bauen.py
MIN_SPIELE = 100     # so viele Ergebnisse braucht ein Land
MIN_TEAM = 6         # so viele Ergebnisse braucht jeder Verein
EINSATZ = 10
VERFALL = 10         # Tage ohne Ergebnis -> Tipp zählt nicht
DIV_LAND = {"B1": "Belgien", "D1": "Deutschland", "D2": "Deutschland", "E0": "England", "E1": "England", "E2": "England", "E3": "England",
            "EC": "England", "F1": "Frankreich", "F2": "Frankreich", "G1": "Griechenland", "I1": "Italien", "I2": "Italien",
            "N1": "Niederlande", "P1": "Portugal", "SC0": "Schottland", "SC1": "Schottland", "SC2": "Schottland", "SC3": "Schottland",
            "SP1": "Spanien", "SP2": "Spanien", "T1": "Türkei"}
NEU_LAND = {"ARG": "Argentinien", "AUT": "Österreich", "BRA": "Brasilien", "CHN": "China", "DNK": "Dänemark", "DEN": "Dänemark",
            "FIN": "Finnland", "IRL": "Irland", "JPN": "Japan", "JAP": "Japan", "MEX": "Mexiko", "NOR": "Norwegen", "POL": "Polen",
            "ROU": "Rumänien", "ROM": "Rumänien", "RUS": "Russland", "SWE": "Schweden", "SWZ": "Schweiz", "SUI": "Schweiz", "USA": "USA"}


def ganz(v):
    try:
        return int(float((v or "").strip()))
    except ValueError:
        return None


def iso(d):
    d = (d or "").strip()
    if "/" not in d:
        return d[:10]
    t, m, j = d.split("/")
    return f"{'20' + j if len(j) == 2 else j}-{int(m):02d}-{int(t):02d}"


def lies_csv(p):
    try:
        with open(p, encoding="utf-8-sig", errors="replace", newline="") as fh:
            yield from csv.DictReader(fh)
    except (OSError, csv.Error) as e:
        print("nicht lesbar:", p, e)


def ergebnisse(roh, ab, name=lambda land, n: n.strip()):
    """Alle Ergebnisse ab Datum: {land: [(datum, heim, gast, toreH, toreA)]}, ohne doppelte."""
    out = {}

    def dazu(land, d, h, a, th, ta):
        if land and h and a and th is not None and ta is not None and d >= ab:
            h, a = name(land, h), name(land, a)
            out.setdefault(land, {}).setdefault((d, h, a), (d, h, a, th, ta))

    for ordner in ("fd", "fd_unten", "kom"):
        for p in sorted(glob.glob(os.path.join(roh, ordner, "*.csv"))):
            n = os.path.basename(p)[:-4]
            if n.startswith("NEW_"):
                for r in lies_csv(p):
                    if r.get("Date"):
                        dazu(NEU_LAND.get(n[4:]), iso(r["Date"]), r.get("Home"), r.get("Away"), ganz(r.get("HG")), ganz(r.get("AG")))
            elif n.split("_")[0] in DIV_LAND:
                for r in lies_csv(p):
                    if r.get("Date"):
                        dazu(DIV_LAND[n.split("_")[0]], iso(r["Date"]), r.get("HomeTeam"), r.get("AwayTeam"), ganz(r.get("FTHG")), ganz(r.get("FTAG")))
    p = os.path.join(roh, "Matches.csv")
    if os.path.exists(p):
        for r in lies_csv(p):
            div = r.get("Division")
            if (r.get("MatchDate") or "") >= ab:
                dazu(DIV_LAND.get(div) or NEU_LAND.get(div), r["MatchDate"][:10], r.get("HomeTeam"), r.get("AwayTeam"), ganz(r.get("FTHome")), ganz(r.get("FTAway")))
    return {land: sorted(v.values()) for land, v in out.items()}


def anpassen(liste, heute):
    """Modell für ein Land. Rückgabe (modell, {verein: Anzahl Spiele})."""
    import penaltyblog as pb
    tage = np.array([(heute - datetime.date.fromisoformat(s[0])).days for s in liste], dtype=float)
    m = pb.models.DixonColesGoalModel([s[3] for s in liste], [s[4] for s in liste], [s[1] for s in liste], [s[2] for s in liste],
                                      weights=np.exp(-XI * tage))
    m.fit()
    n = {}
    for s in liste:
        for t in s[1:3]:
            n[t] = n.get(t, 0) + 1
    return m, n


def rechne(m, heim, gast):
    p = m.predict(heim, gast)
    g = np.array(p.grid)
    i, j = np.unravel_index(np.argmax(g), g.shape)
    w = lambda x: round(100 * float(x), 1)
    r = {"xH": round(float(p.home_goal_expectation), 2), "xA": round(float(p.away_goal_expectation), 2),
         "p1": w(p.home_win), "pX": w(p.draw), "p2": w(p.away_win), "ue25": w(p.total_goals("over", 2.5)), "btts": w(p.btts_yes), "tipp": f"{i}:{j}"}
    if not all(np.isfinite([r["p1"], r["pX"], r["p2"]])) or abs(r["p1"] + r["pX"] + r["p2"] - 100) > 1:
        raise ValueError("unplausible Wahrscheinlichkeiten")
    return r


# ---------- Tipps ----------
def bester(w1, wx, w2):
    return max((("1", w1), ("X", wx), ("2", w2)), key=lambda t: t[1])[0]


def vor_anstoss(g, jetzt):
    """Nur echte Vorhersagen: Anstoß muss in der Zukunft liegen; ohne Uhrzeit frühestens morgen."""
    if g.get("zeit"):
        return datetime.datetime.fromisoformat(g["zeit"].replace("Z", "+00:00")) > jetzt
    return g["datum"] > jetzt.date().isoformat()


def festschreiben(tipps, prognosen, jetzt):
    neu = 0
    offen = {(t["land"], t["heim"], t["gast"]) for t in tipps.values() if "aus" not in t}
    for g in prognosen:
        k = (g["land"], g["heim"], g["gast"])
        if g["id"] in tipps or k in offen or not all(g.get(q) for q in ("q1", "qX", "q2")) or not vor_anstoss(g, jetzt):
            continue
        tip = bester(g["p1"], g["pX"], g["p2"])
        markt = bester(1 / g["q1"], 1 / g["qX"], 1 / g["q2"])
        tipps[g["id"]] = {"land": g["land"], "liga": g["liga"], "datum": g["datum"], "zeit": g.get("zeit"), "heim": g["heim"], "gast": g["gast"],
                          "tip": tip, "p": g["p" + tip], "q": g["q" + tip], "markt": markt, "qm": g["q" + markt],
                          "fest": jetzt.strftime("%Y-%m-%dT%H:%MZ")}
        offen.add(k)
        neu += 1
    return neu


def abrechnen(tipps, erg, heute):
    n = 0
    for t in tipps.values():
        if "aus" in t:
            continue
        d0 = datetime.date.fromisoformat(t["datum"])
        for e in erg.get(f'{t["land"]}|{t["heim"]}|{t["gast"]}', []):
            if -1 <= (datetime.date.fromisoformat(e[0]) - d0).days <= VERFALL:
                t["erg"] = f"{e[1]}:{e[2]}"
                t["aus"] = "1" if e[1] > e[2] else "2" if e[1] < e[2] else "X"
                n += 1
                break
        else:
            if (heute - d0).days > VERFALL:
                t["aus"] = "-"
    return n


def bilanz(tipps):
    def leer():
        return {"n": 0, "ok": 0, "einsatz": 0, "zurueck": 0.0, "mOk": 0, "mZurueck": 0.0, "offen": 0}
    ges, land = leer(), {}
    for t in tipps.values():
        if t.get("aus") == "-":
            continue
        for b in (ges, land.setdefault(t["land"], leer())):
            if "aus" not in t:
                b["offen"] += 1
                continue
            b["n"] += 1
            b["einsatz"] += EINSATZ
            if t["aus"] == t["tip"]:
                b["ok"] += 1
                b["zurueck"] += EINSATZ * t["q"]
            if t["aus"] == t["markt"]:
                b["mOk"] += 1
                b["mZurueck"] += EINSATZ * t["qm"]
    for b in [ges, *land.values()]:
        b["zurueck"], b["mZurueck"] = round(b["zurueck"], 1), round(b["mZurueck"], 1)
    fertig = sorted((t for t in tipps.values() if t.get("aus") in ("1", "X", "2")), key=lambda t: (t.get("zeit") or t["datum"]), reverse=True)
    return {"gesamt": ges, "laender": [{"land": k, **land[k]} for k in sorted(land)], "letzte": fertig[:60]}


def schluessel(code, salt):
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=600_000).derive(code.encode("utf-8"))


def tipps_lesen(p, code):
    if not os.path.exists(p):
        return {}
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    b = open(p, "rb").read()
    try:
        return json.loads(gzip.decompress(AESGCM(schluessel(code, b[3:19])).decrypt(b[19:31], b[31:], None)))
    except Exception:
        raise SystemExit("tipps.bin lässt sich mit diesem Zugangscode nicht öffnen - nichts überschrieben")


def tipps_schreiben(p, code, tipps):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    salt, iv = os.urandom(16), os.urandom(12)
    roh = gzip.compress(json.dumps(tipps, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9)
    os.makedirs(os.path.dirname(os.path.abspath(p)), exist_ok=True)
    with open(p + ".neu", "wb") as fh:
        fh.write(b"FB1" + salt + iv + AESGCM(schluessel(code, salt)).encrypt(iv, roh, None))
    os.replace(p + ".neu", p)


def main(roh, daten, tippdatei):
    jetzt = datetime.datetime.now(datetime.timezone.utc)
    heute = jetzt.date()
    saison = heute.year if heute.month >= 7 else heute.year - 1
    ab = f"{saison - 1}-07-01"
    kom = json.load(open(os.path.join(daten, "kommende.json"), encoding="utf-8"))
    mp = os.path.join(daten, "modell.json")
    alt = json.load(open(mp, encoding="utf-8")) if os.path.exists(mp) else {"spiele": [], "trainiert": 0}
    for s in alt["spiele"]:
        s["land"] = "Deutschland"

    os.environ.setdefault("OHNE_LADEN", "1")
    import ast
    baum = ast.parse(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten_aktualisieren.py"), encoding="utf-8").read())
    rename = next((ast.literal_eval(k.value) for k in baum.body if isinstance(k, ast.Assign) and getattr(k.targets[0], "id", "") == "RENAME"), {})
    erg = ergebnisse(roh, ab, lambda land, n: rename.get(land, {}).get(n.strip(), n.strip()))

    prognosen, laender, gerechnet = [], {}, 0
    for land in sorted({g["land"] for g in kom["spiele"]}):
        liste, spiele = erg.get(land, []), [g for g in kom["spiele"] if g["land"] == land and vor_anstoss(g, jetzt)]
        info = laender[land] = {"trainiert": len(liste), "kommend": len(spiele), "prognosen": 0}
        if len(liste) < MIN_SPIELE or not spiele:
            continue
        try:
            m, n = anpassen(liste, heute)
        except Exception as e:                       # ein Land darf die anderen nicht aufhalten
            print("Modell", land, "fehlgeschlagen:", e)
            continue
        gerechnet += len(liste)
        for g in spiele:
            if min(n.get(g["heim"], 0), n.get(g["gast"], 0)) < MIN_TEAM:
                print("  zu wenig Daten:", land, g["heim"], "-", g["gast"])
                continue
            try:
                r = rechne(m, g["heim"], g["gast"])
            except Exception as e:
                print("  nicht berechnet:", g["id"], e)
                continue
            prognosen.append({"id": g["id"], "land": land, "liga": g["ligaName"], "datum": g["datum"], "zeit": g.get("zeit"), "heim": g["heim"], "gast": g["gast"],
                              **r, **{q: g[q] for q in ("q1", "qX", "q2") if g.get(q)}})
            info["prognosen"] += 1

    code = os.environ.get("SEITEN_CODE", "")
    aus = {"stand": heute.isoformat(), "xi": XI, "laender": laender}
    if code:
        tipps = tipps_lesen(tippdatei, code)
        neu, fertig = festschreiben(tipps, prognosen, jetzt), abrechnen(tipps, kom.get("erg", {}), heute)
        if neu or fertig or not os.path.exists(tippdatei):
            tipps_schreiben(tippdatei, code, tipps)
        for g in prognosen:
            if g["id"] in tipps:
                g["fest"] = tipps[g["id"]]["tip"]
        aus["bilanz"] = bilanz(tipps)
        print(f"Tipps: {neu} neu festgeschrieben, {fertig} abgerechnet, {len(tipps)} gesamt")
    else:
        print("SEITEN_CODE fehlt: keine Tipps")

    # Deutschland: Tage, die schon aus der Liste mit Quoten kommen, nicht doppelt zeigen
    de = {(g["liga"].replace("1. ", ""), g["datum"]) for g in prognosen if g["land"] == "Deutschland"}
    rest = [s for s in alt["spiele"] if (s["liga"].replace("1. ", ""), s["datum"]) not in de]
    aus["spiele"] = sorted(prognosen + rest, key=lambda s: (s["datum"], str(s.get("zeit") or ""), s["land"], s["heim"]))
    aus["trainiert"] = gerechnet + (alt.get("trainiert") or 0)
    with open(mp, "w", encoding="utf-8") as fh:
        json.dump(aus, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"Modell Welt: {len(prognosen)} Prognosen in {sum(1 for v in laender.values() if v['prognosen'])} Ländern, dazu {len(rest)} aus Deutschland")
    for k, v in laender.items():
        print("  ", k, v)


if __name__ == "__main__":
    main(*sys.argv[1:4])
