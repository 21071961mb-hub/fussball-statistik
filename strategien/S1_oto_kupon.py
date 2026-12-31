"""Oto-Kupon: automatische Übungs-Scheine (nur Spielgeld) für Europa. Zweck: messen, wie gut unsere Statistik Spiele vorhersagt.
Aufruf: python oto_kupon.py <roh-ordner> <daten-ordner> <oto.bin>
Liest daten/kommende.json (kommende_bauen.py) und die CSV-Dateien in <roh>, schreibt daten/oto.json.

Regeln (Boylu, 31.12.2026): jeden Abend 10 Scheine zu 100 Lira für den nächsten Tag (00:00 bis 24:00 türkischer Zeit), nur Europa.
- Je ein Schein mit 2, 3, 4 ... bis 11 Spielen, alle als Kombi (alles muss stimmen). Gibt es weniger Spiele, entfallen die großen Scheine.
- Jeder Tipp hat eine Quote von 2,50 bis 3,00. Die Anstoßzeiten eines Scheins liegen möglichst nah beieinander.
- Hat der Abendlauf noch keine Spiele, holt es der nächste Lauf nach, nur mit Spielen, die noch nicht begonnen haben.
- Zum Vergleich, nicht in der Kasse: schema() rechnet dieselben Tipps als Einzel, 2er-, 3er- und 4er-System.
- Auswahl: Sieg/Unentschieden/Niederlage nach Werte.ausgang() und echter Quote. Tipps mit geschätzter Quote sorgen für Abwechslung.
- Dazu Einzelwetten nach der Wert-Formel (WERT_*): nur Sieg/Unentschieden/Niederlage, wenn Wahrscheinlichkeit x beste Quote aller verglichenen
  Buchmacher mindestens 1,01 ergibt. Nur Vergleich mit eigener Kasse. Beste von 1.908 geprüften Regeln, die auch auf späteren Spielen im Plus blieb.
- Tipps werden vor dem Anstoß einmal festgeschrieben und nie mehr geändert, nur abgerechnet (<oto.bin>, verschlüsselt, jede Änderung mit Zeitstempel in Git).

Zwei Wahrscheinlichkeiten je Tipp:
  p  = unsere Statistik: Angriffs- und Abwehrwerte jedes Vereins für Tore je Halbzeit und Ecken, nur aus Spielen VOR dem Tag, ohne Quoten,
       (Ausnahme Sieg/Unentschieden/Niederlage: korrigierte Quoten + Form, Werte.ausgang),
       danach mit der Lern-Matrix (Klasse Matrix) in Richtung Vergleichswert korrigiert.
  pm = Vergleichswert ohne unsere Statistik: aus den Quoten der Buchmacher (Tore) oder dem Liga-Durchschnitt (Ecken).
Quoten: Sieg/Unentschieden/Niederlage und Über/Unter 2,5 sind echt, wenn die Quelle sie liefert. Für Halbzeiten, Ecken usw. gibt es keine
freien Quoten; sie werden geschätzt: 1 / max(p, pm), abzüglich 8 % Buchmacher-Anteil. Die höhere der beiden Wahrscheinlichkeiten zu nehmen
verhindert, dass sich die Statistik über zu hoch geschätzte Quoten selbst reich rechnet.
"""
import ast, datetime, glob, json, math, os, random, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modell_welt import DIV_LAND, NEU_LAND, ganz, iso, lies_csv, tipps_lesen, tipps_schreiben, vor_anstoss  # noqa: E402

TR = "Europe/Istanbul"     # ein Spieltag ist ein Kalendertag in der Türkei
START, ENDE = "2027-01-01", "2027-03-31"      # Beobachtung über 3 Monate, Kasse beginnt bei null
# Jede Regeländerung mit Datum eintragen, sonst ist die Auswertung nicht ehrlich. Alte Einträge nie ändern.
REGELN = [{"d": "2027-01-01", "t": "Start: jeden Abend 10 Kombi-Scheine zu 100 Lira mit 2 bis 11 Spielen, Quoten 2,50 bis 3,00."}]
EINSATZ = 100
GROESSEN = tuple(range(2, 12))
QUOTE = (2.50, 3.00)
LERN_AB = "2021-07-01"
MARGE = 0.08
GESCHAETZT = 0.08         # ein Vorsprung bei geschätzter Quote zählt nur wenig: Ob ein echter Buchmacher so viel zahlt, wissen wir nicht
WERT_QUOTE, WERT_AB, WERT_EINSATZ, WERT_MAX = (1.60, 3.70), 1.01, 20, 10    # Einzelwetten nach der Wert-Formel: höchstens 10 je Tag zu 20 Lira
VERFALL = 10              # Tage ohne Ergebnis -> Tipp zählt mit Quote 1,00 (wie beim Buchmacher)
MIN_TEAM = 15
NICHT_EUROPA = {"Argentinien", "Brasilien", "China", "Japan", "Mexiko", "USA", "Europa"}
RATE = {"t1": 0.035, "t2": 0.035, "tg": 0.035, "ec": 0.02}   # Lerngeschwindigkeit der Vereinswerte
AUSGANG = ((-0.0810, (1.2269, 0.1189, -0.0088, -0.1541)),    # Heimsieg gegen Unentschieden
           (-0.0687, (0.1216, 1.2244, 0.0573, 0.0886)))       # Gastsieg gegen Unentschieden
STREU_EC = 1.15           # Ecken streuen etwas stärker als Poisson


# ---------- Verteilungen ----------
def pois(lam, n=11):
    p = np.empty(n)
    p[0] = math.exp(-lam)
    for k in range(1, n):
        p[k] = p[k - 1] * lam / k
    return p


def gitter(lh, la, rho=-0.06):
    g = np.outer(pois(lh), pois(la))
    if rho:
        g[0, 0] *= 1 - lh * la * rho
        g[0, 1] *= 1 + lh * rho
        g[1, 0] *= 1 + la * rho
        g[1, 1] *= 1 - rho
    return g / g.sum()


SUMME = np.add.outer(np.arange(11), np.arange(11))


def ausgang(g):
    return float(np.tril(g, -1).sum()), float(np.trace(g)), float(np.triu(g, 1).sum())


def ecken_ueber(mu, linie):
    """Negative Binomialverteilung mit Varianz = STREU_EC * Mittel."""
    r = mu / (STREU_EC - 1)
    s = 0.0
    for k in range(int(linie) + 1):
        s += math.exp(math.lgamma(k + r) - math.lgamma(r) - math.lgamma(k + 1) - r * math.log(STREU_EC) + k * math.log(1 - 1 / STREU_EC))
    return 1 - s


_ACHSE = np.round(np.arange(0.2, 4.31, 0.05), 2)
_TAB = None


def tore_aus_quoten(q1, qx, q2, o=None, u=None):
    """Erwartete Tore (Heim, Gast), die am besten zu den Quoten passen."""
    global _TAB
    if _TAB is None:
        _TAB = np.array([[(*ausgang(g), float(g[SUMME > 2].sum())) for g in (gitter(h, a) for a in _ACHSE)] for h in _ACHSE])
    w = np.array([1 / q1, 1 / qx, 1 / q2])
    w /= w.sum()
    f = ((_TAB[:, :, :3] - w) ** 2).sum(axis=2)
    if o and u:
        f = f + (_TAB[:, :, 3] - (1 / o) / (1 / o + 1 / u)) ** 2
    i, j = np.unravel_index(np.argmin(f), f.shape)
    return float(_ACHSE[i]), float(_ACHSE[j]), w


# ---------- Unsere Statistik ----------
class Werte:
    """Läuft Spiel für Spiel mit. Je Verein ein Angriffs- und ein Abwehrwert für Tore 1./2. Halbzeit, Tore gesamt und Ecken."""

    def __init__(self):
        self.a, self.d, self.n, self.liga = {}, {}, {}, {}
        self.kurz, self.lang = {}, {}

    def _mittel(self, art, liga):
        start = {"t1": (0.65, 0.52), "t2": (0.82, 0.68), "tg": (1.5, 1.22), "ec": (5.4, 4.5)}[art]
        s = self.liga.get((art, liga), (0.0, 0.0, 0))
        return tuple((s[i] + 40 * start[i]) / (s[2] + 40) for i in (0, 1))

    def erwartet(self, art, liga, land, h, g):
        m = self._mittel(art, liga)
        return (m[0] * math.exp(self.a.get((art, land, h), 0) + self.d.get((art, land, g), 0)),
                m[1] * math.exp(self.a.get((art, land, g), 0) + self.d.get((art, land, h), 0)))

    def spiele(self, art, land, h, g):
        return min(self.n.get((art, land, h), 0), self.n.get((art, land, g), 0))

    def _dazu(self, art, liga, land, h, g, x, y):
        ex, ey = self.erwartet(art, liga, land, h, g)
        k = RATE[art]
        for s, t, ist, soll in ((h, g, x, ex), (g, h, y, ey)):
            schritt = k * (ist - soll) / (1 if art != "ec" else 2)
            self.a[(art, land, s)] = 0.998 * self.a.get((art, land, s), 0) + schritt
            self.d[(art, land, t)] = 0.998 * self.d.get((art, land, t), 0) + schritt
            self.n[(art, land, s)] = self.n.get((art, land, s), 0) + 1
        l = self.liga.get((art, liga), (0.0, 0.0, 0))
        self.liga[(art, liga)] = (l[0] + x, l[1] + y, l[2] + 1)

    def ausgang(self, w, land, h, g):
        """Chancen auf Sieg/Unentschieden/Niederlage: Quoten der Buchmacher (w, ohne Marge), korrigiert um ihre bekannte Verzerrung
        (Favoriten gewinnen etwas öfter, als die Quote sagt) und die Form der Vereine gegenüber den Quoten. Die festen Gewichte sind aus europäischen Spielen 2003-2018 gelernt und an 2018-2026 geprüft."""
        h, g = (land, h), (land, g)
        d = lambda t: t.get(h, 0.0) - t.get(g, 0.0)
        x = (math.log(w[0] / w[1]), math.log(w[2] / w[1]), d(self.kurz), d(self.lang))
        e = [math.exp(c0 + sum(c * v for c, v in zip(cs, x))) for c0, cs in AUSGANG]
        n = 1 + sum(e)
        return e[0] / n, 1 / n, e[1] / n

    def _form(self, s):
        """Form = besser oder schlechter als nach den Quoten erwartet"""
        if s.get("q1") and s.get("qX") and s.get("q2"):
            w = [1 / s["q1"], 1 / s["qX"], 1 / s["q2"]]
            y = (s["th"] > s["ta"]) - (s["th"] < s["ta"]) - (w[0] - w[2]) / sum(w)
            for t, v in (((s["land"], s["heim"]), y), ((s["land"], s["gast"]), -y)):
                self.kurz[t] = 0.85 * self.kurz.get(t, 0.0) + 0.15 * v
                self.lang[t] = 0.97 * self.lang.get(t, 0.0) + 0.03 * v

    def lernen(self, s):
        self._form(s)
        b = (s["div"], s["land"], s["heim"], s["gast"])
        self._dazu("tg", *b, s["th"], s["ta"])
        if s["hh"] is not None:
            self._dazu("t1", *b, s["hh"], s["ha"])
            self._dazu("t2", *b, s["th"] - s["hh"], s["ta"] - s["ha"])
        if s["eh"] is not None:
            self._dazu("ec", *b, s["eh"], s["ea"])


def sorte_von(pm):
    return "s" if pm >= 0.36 else "r"        # s = normale Quote, r = mittlere und hohe Quote


class Matrix:
    """Lern-Matrix: je Wettart und Sorte (sicher/riskant) ein Vertrauen v von 0 bis 1 in unsere Statistik.
    Nach jedem Spiel werden alle Tipps geprüft, die unsere Statistik besser fand als der Vergleichswert, nicht nur die gespielten.
    v = Steigung der Regression (Ergebnis - pm) auf (p - pm), mit Startwert 0,5. v = 1: Statistik voll glauben; v = 0: Statistik half dort nicht."""
    START_V, K = 0.5, 2.0

    def __init__(self):
        self.z = {}

    def lernen(self, moegliche, spiel):
        for m, l, t, p, pm, _ in moegliche:
            if p <= pm or not 0.12 <= pm <= 0.65:
                continue
            ok = treffer({"m": m, "l": l, "t": t}, spiel)
            if ok is None:
                continue
            z = self.z.setdefault((m, sorte_von(pm)), [0, 0, 0.0, 0.0, 0.0])
            z[0] += 1
            z[1] += ok
            z[2] += pm
            z[3] += (ok - pm) * (p - pm)
            z[4] += (p - pm) ** 2

    def vertrauen(self, m, pm):
        z = self.z.get((m, sorte_von(pm)), (0, 0, 0, 0.0, 0.0))
        return min(1.0, max(0.0, (z[3] + self.K * self.START_V) / (z[4] + self.K)))

    def tabelle(self):
        return [{"m": m, "s": s, "n": z[0], "ok": z[1], "pm": round(float(z[2]), 1), "v": round(float(self.vertrauen(m, 1.0 if s == "s" else 0.0)), 2)}
                for (m, s), z in sorted(self.z.items())]


def maerkte(W, g):
    """Alle möglichen Tipps eines Spiels: [(Markt, Linie, Tipp, p, pm, echte Quote oder None)]"""
    b = (g["div"], g["land"], g["heim"], g["gast"])
    if W.spiele("tg", *b[1:]) < MIN_TEAM or not (g.get("q1") and g.get("qX") and g.get("q2")):
        return []
    mh, ma, w = tore_aus_quoten(g["q1"], g["qX"], g["q2"], g.get("o25"), g.get("u25"))
    S, M = gitter(*W.erwartet("tg", *b)), gitter(mh, ma)
    out = []

    def beide(markt, linie, ja, nein, p, pm, qj=None, qn=None):
        out.append((markt, linie, ja, p, pm, qj))
        out.append((markt, linie, nein, 1 - p, 1 - pm, qn))

    for t, p, pm in zip("1X2", W.ausgang(w, *b[1:]), w):
        out.append(("1X2", None, t, p, float(pm), g["q" + t]))
    for l in (1.5, 2.5, 3.5):
        beide("OU", l, "O", "U", float(S[SUMME > l].sum()), float(M[SUMME > l].sum()), *((g.get("o25"), g.get("u25")) if l == 2.5 else ()))
    beide("BTTS", None, "J", "N", float(S[1:, 1:].sum()), float(M[1:, 1:].sum()))
    if W.spiele("t1", *b[1:]) >= MIN_TEAM:
        m1, m2 = W._mittel("t1", g["div"]), W._mittel("t2", g["div"])
        teil = sum(m1) / (sum(m1) + sum(m2))
        for markt, art, x in (("H1", "t1", teil), ("H2", "t2", 1 - teil)):
            lam, lm = sum(W.erwartet(art, *b)), (mh + ma) * x
            for l in (0.5, 1.5):
                f = lambda v: 1 - sum(pois(v, 3)[:int(l) + 1])
                beide(markt, l, "O", "U", f(lam), f(lm))
        for t, p, pm in zip("1X2", ausgang(gitter(*W.erwartet("t1", *b))), ausgang(gitter(mh * teil, ma * teil))):
            out.append(("HR", None, t, p, pm, None))
    if W.spiele("ec", *b[1:]) >= MIN_TEAM:
        mu, mm = sum(W.erwartet("ec", *b)), sum(W._mittel("ec", g["div"]))
        for l in (7.5, 8.5, 9.5, 10.5, 11.5):
            beide("EC", l, "O", "U", ecken_ueber(mu, l), ecken_ueber(mm, l))
    return out


# ---------- Scheine ----------
def auszahlung(e, sys_, werte):
    """Einsatz e gleich auf alle Kolonnen verteilt. werte: Quote (richtig), 1 (ausgefallen) oder 0 (falsch) je Spiel."""
    s = [1.0] + [0.0] * len(werte)
    for w in werte:                      # Summe der Produkte über alle k-er Kombinationen
        for k in range(len(werte), 0, -1):
            s[k] += s[k - 1] * w
    return round(e * sum(s[k] for k in sys_) / sum(math.comb(len(werte), k) for k in sys_), 2)


def tr_tag(g):
    """Kalendertag des Anstoßes in der Türkei"""
    from zoneinfo import ZoneInfo
    if not g.get("zeit"):
        return g["datum"]
    return datetime.datetime.fromisoformat(g["zeit"].replace("Z", "+00:00")).astimezone(ZoneInfo(TR)).date().isoformat()


def kandidaten(W, M, spiele):
    """Alle Tipps mit passender Quote, die unsere Statistik mindestens so wahrscheinlich findet wie der Vergleichswert."""
    out = []
    for g in spiele:
        for m, l, t, p, pm, q in maerkte(W, g):
            p = pm + M.vertrauen(m, pm) * (p - pm)
            echt = bool(q)
            if not echt:
                q = round((1 - MARGE) / max(p, pm, 0.02), 2)
            if p >= pm and QUOTE[0] <= q <= QUOTE[1]:
                out.append({"g": g, "m": m, "l": l, "t": t, "p": round(float(p), 4), "pm": round(float(pm), 4), "q": round(float(q), 2), "echt": echt,
                            "wert": p * q / (1 - MARGE) - 1 if echt else min(p / pm - 1, 0.20) * GESCHAETZT})
    return out


def stunde(g):
    return datetime.datetime.fromisoformat(g["zeit"].replace("Z", "+00:00")).timestamp() / 3600 if g.get("zeit") else 0


def scheine(W, M, spiele, tag):
    alle = kandidaten(W, M, spiele)
    da = {c["g"]["id"] for c in alle}
    rnd, je_spiel, je_tipp, out = random.Random(tag), {}, {}, []
    for n in GROESSEN:
        if n > len(da):
            break
        legs, dabei, art, zeiten = [], set(), {}, []

        def punkte(c):
            k = (c["g"]["id"], c["m"], c["l"], c["t"])
            fern = abs(stunde(c["g"]) - sum(zeiten) / len(zeiten)) if zeiten else 0
            return (c["wert"] - 0.04 * je_tipp.get(k, 0) - 0.01 * je_spiel.get(c["g"]["id"], 0) - 0.02 * art.get(c["m"], 0) - 0.005 * min(fern, 12)
                    + 0.01 * rnd.random())
        for _ in range(n):
            c = max((c for c in alle if c["g"]["id"] not in dabei), key=punkte)
            g, k = c["g"], (c["g"]["id"], c["m"], c["l"], c["t"])
            je_tipp[k] = je_tipp.get(k, 0) + 1
            je_spiel[g["id"]] = je_spiel.get(g["id"], 0) + 1
            art[c["m"]] = art.get(c["m"], 0) + 1
            dabei.add(g["id"])
            zeiten.append(stunde(g))
            legs.append({"land": g["land"], "liga": g.get("ligaName") or g["div"], "datum": g["datum"], "zeit": g.get("zeit"), "heim": g["heim"], "gast": g["gast"],
                         "m": c["m"], "l": c["l"], "t": c["t"], "p": c["p"], "pm": c["pm"], "q": c["q"], "echt": c["echt"]})
        legs.sort(key=lambda x: (x["zeit"] or x["datum"], x["heim"]))
        out.append({"n": n, "e": EINSATZ, "sys": [n], "kol": 1, "ch": float(f"{math.prod(x['p'] for x in legs):.3g}"),      # ch = Chance, dass alles stimmt
                    "max": auszahlung(EINSATZ, [n], [x["q"] for x in legs]), "legs": legs})
    return out


def wertwetten(W, spiele):
    """Einzelwetten nach der Wert-Formel, je Spiel höchstens eine, die besten zuerst."""
    out = []
    for g in spiele:
        q, best = [g.get("q" + t) for t in "1X2"], [g.get("m" + t) for t in "1X2"]
        if W.spiele("tg", g["land"], g["heim"], g["gast"]) < MIN_TEAM or not all(q) or not all(best):
            continue
        w = [1 / x for x in q]
        w = [x / sum(w) for x in w]
        c = [(p * b, t, p, pm, b) for t, p, pm, a, b in zip("1X2", W.ausgang(w, g["land"], g["heim"], g["gast"]), w, q, best)
             if WERT_QUOTE[0] <= b <= WERT_QUOTE[1] and a <= b < 1.5 * a and p * b >= WERT_AB]        # viel höher als der Schnitt = wohl Tippfehler
        if c:
            ev, t, p, pm, b = max(c)
            out.append((ev, {"land": g["land"], "liga": g.get("ligaName") or g["div"], "datum": g["datum"], "zeit": g.get("zeit"), "heim": g["heim"], "gast": g["gast"],
                             "m": "1X2", "l": None, "t": t, "p": round(p, 4), "pm": round(pm, 4), "q": b, "e": WERT_EINSATZ}))
    return [x for _, x in sorted(out, key=lambda z: -z[0])[:WERT_MAX]]


# ---------- Abrechnung ----------
def treffer(x, e):
    """1 = richtig, 0 = falsch, None = Angabe fehlt noch"""
    m, l, t = x["m"], x["l"], x["t"]
    aus = lambda a, b: "1" if a > b else "2" if a < b else "X"
    if m == "1X2":
        return int(aus(e["th"], e["ta"]) == t)
    if m == "BTTS":
        return int((e["th"] > 0 and e["ta"] > 0) == (t == "J"))
    if m == "OU":
        z = e["th"] + e["ta"]
    elif m == "EC":
        z = None if e["eh"] is None else e["eh"] + e["ea"]
    elif e["hh"] is None:
        return None
    elif m == "HR":
        return int(aus(e["hh"], e["ha"]) == t)
    else:
        z = e["hh"] + e["ha"] if m == "H1" else e["th"] + e["ta"] - e["hh"] - e["ha"]
    return None if z is None else int((z > l) == (t == "O"))


def nachher(x, e):
    """Analyse nach dem Spiel, bleibt dauerhaft beim Tipp: zu = Schlussquote (nur echte Quoten), g = wahrscheinlichster Grund, wenn der Tipp falsch war.
    markt  Schlussquote mindestens 7 % höher als die frühe Quote: Der Markt wusste vor dem Anstoß mehr als wir (Aufstellung, Verletzung ...)
    rot    Rote Karte für den getippten Verein       spaet  zur Pause richtig, danach gedreht
    knapp  ein Tor bzw. eine Ecke hat gefehlt        pech   Schüsse aufs Tor sprachen für den Tipp
    favorit  der Tipp war wahrscheinlicher als 50 %  risiko  normales Risiko einer höheren Quote"""
    m, t = x["m"], x["t"]
    frueh, zu = None, None
    if m == "1X2" or (m == "OU" and x["l"] == 2.5):
        frueh, zu = e.get({"O": "o25", "U": "u25"}.get(t, "q" + t)), (e.get("zu") or {}).get(t)
        if zu:
            x["zu"] = round(zu, 2)
    if x["ok"] != 0:
        return
    seite = {"1": 0, "2": 1}.get(t) if m == "1X2" else None
    schuss, rot = e.get("st") or [None, None], e.get("rot") or [None, None]
    linie = {"OU": e["th"] + e["ta"], "EC": None if e["eh"] is None else e["eh"] + e["ea"]}.get(m)
    if m in ("H1", "H2"):
        linie = e["hh"] + e["ha"] if m == "H1" else e["th"] + e["ta"] - e["hh"] - e["ha"]
    if frueh and zu and zu / frueh >= 1.07:
        g = "markt"
    elif seite is not None and (rot[seite] or 0) > (rot[1 - seite] or 0):
        g = "rot"
    elif m == "1X2" and e["hh"] is not None and treffer({"m": "HR", "l": None, "t": t}, e) and t != "X":
        g = "spaet"
    elif linie is not None and abs(linie - x["l"]) < 1:
        g = "knapp"
    elif None not in schuss and ((seite is not None and schuss[seite] - schuss[1 - seite] >= 3)
                                 or (m == "OU" and (sum(schuss) >= 10 if t == "O" else sum(schuss) <= 6))):
        g = "pech"
    else:
        g = "favorit" if x["pm"] >= 0.5 else "risiko"
    x["g"] = g


def tipp_abrechnen(x, erg, heute):
    """Trägt Ergebnis und ok ein: 1 = richtig, 0 = falsch, -1 = ausgefallen. Rückgabe: 1, wenn neu entschieden."""
    if "ok" in x:
        return 0
    d0 = datetime.date.fromisoformat(x["datum"])
    for e in erg.get((x["land"], x["heim"], x["gast"]), []):
        if -1 <= (datetime.date.fromisoformat(e["datum"]) - d0).days <= VERFALL:
            ok = treffer(x, e)
            x["erg"] = [e["th"], e["ta"], e["hh"], e["ha"], None if e["eh"] is None else e["eh"] + e["ea"]]
            if ok is not None:
                x["ok"] = ok
                nachher(x, e)
            break
    if "ok" not in x and (heute - d0).days > VERFALL:
        x["ok"] = -1
    return int("ok" in x)


def abrechnen(tage, erg, heute):
    """erg: {(land, heim, gast): [Spiel, ...]}. Schon abgerechnete Tipps bleiben, wie sie sind."""
    neu = 0
    for tag in tage.values():
        neu += sum(tipp_abrechnen(x, erg, heute) for x in tag.get("w", []))
        for s in tag["s"]:
            neu += sum(tipp_abrechnen(x, erg, heute) for x in s["legs"])
            if "st" in s:
                continue
            if sum(x.get("ok") == 0 for x in s["legs"]) > s["n"] - min(s["sys"]):    # keine Kolonne kann mehr stimmen
                s["st"], s["aus"] = "v", 0
            elif all("ok" in x for x in s["legs"]):
                s["aus"] = auszahlung(s["e"], s["sys"], [{1: x["q"], 0: 0, -1: 1}[x["ok"]] for x in s["legs"]])
                s["st"] = "g" if s["aus"] > s["e"] else "t"      # t = nur ein Teil des Einsatzes kam zurück
    return neu


def bilanz(tage):
    """Kasse (Scheine) und Beweis (Einzeltipps; derselbe Tipp auf mehreren Scheinen zählt nur einmal)."""
    k = {"tage": sum(bool(t["s"]) for t in tage.values()), "scheine": 0, "offen": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0}
    gr, mo, tipps = {}, {}, {}
    for d in sorted(tage):
        for s in tage[d]["s"]:
            for x in s["legs"]:
                tipps[(x["datum"], x["land"], x["heim"], x["gast"], x["m"], x["l"], x["t"])] = x
            if "st" not in s:
                k["offen"] += 1
                continue
            g = gr.setdefault(s["n"], {"n": s["n"], "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0})
            b_mo = mo.setdefault(d[:7], {"m": d[:7], "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0})
            for b in (k, g, b_mo):
                b["scheine"] += 1
                b["einsatz"] += s["e"]
                b["zurueck"] = round(b["zurueck"] + s["aus"], 2)
                b["gew"] += s["st"] == "g"
    fertige = [x for x in tipps.values() if x.get("ok") in (0, 1)]

    def zeile(name, l):
        je = {}                          # Tipps auf dasselbe Spiel hängen zusammen: die Streuung wird je Spiel gemessen
        for x in l:
            j = (x["datum"], x["land"], x["heim"])
            je[j] = je.get(j, 0) + x["ok"] - x["pm"]
        var = sum(v * v for v in je.values())
        ok = sum(x["ok"] for x in l)
        return {"k": name, "n": len(l), "ok": ok, "p": round(sum(x["p"] for x in l), 1), "pm": round(sum(x["pm"] for x in l), 1),
                "zurueck": round(sum(x["q"] for x in l if x["ok"]), 1),
                "z": round((ok - sum(x["pm"] for x in l)) / math.sqrt(var), 2) if var else 0}
    beweis = {"gesamt": zeile("gesamt", fertige), "tore": zeile("tore", [x for x in fertige if x["m"] != "EC"])}   # Ecken extra: Vergleich nur mit dem Liga-Durchschnitt
    beweis["markt"] = [zeile(m, l) for m in ("1X2", "OU", "BTTS", "H1", "H2", "HR", "EC") if (l := [x for x in fertige if x["m"] == m])]
    echt = [x for x in fertige if x["echt"]]
    beweis["echt"] = {"n": len(echt), "zurueck": round(sum(x["q"] for x in echt if x["ok"]), 2)}
    return {"kasse": k, "groessen": [gr[n] for n in sorted(gr)], "beweis": beweis, "monate": [mo[m] for m in sorted(mo, reverse=True)]}


def wert_bilanz(tage):
    """Kasse der Einzelwetten. pm = Schwankungsbreite (95 %) des Ertrags in Prozent."""
    def summe(l):
        r = [{1: x["q"], 0: 0, -1: 1}[x["ok"]] * x["e"] for x in l]
        return {"scheine": len(l), "gew": sum(x["ok"] == 1 for x in l), "einsatz": sum(x["e"] for x in l), "zurueck": round(sum(r), 2)}
    alle = [(d, x) for d in sorted(tage) for x in tage[d].get("w", [])]
    fertig = [(d, x) for d, x in alle if "ok" in x]
    aus = {**summe([x for _, x in fertig]), "offen": len(alle) - len(fertig),
           "monate": [{"m": m, **summe([x for d, x in fertig if d[:7] == m])} for m in sorted({d[:7] for d, _ in fertig}, reverse=True)]}
    if len(fertig) > 1:
        aus["pm"] = round(196 * float(np.std([x["q"] if x["ok"] == 1 else 0 if x["ok"] == 0 else 1 for _, x in fertig])) / math.sqrt(len(fertig)), 1)
    return aus


def bericht(tage):
    """Kasse und Verlustgründe über einen Zeitraum, für Wochen- und Monatsberichte. Nur Summen, keine Tipps."""
    b, w = bilanz(tage), wert_bilanz(tage)
    k = b["kasse"]
    legs = {(x["datum"], x["land"], x["heim"], x["m"], x["l"], x["t"]): x for t in tage.values() for l in [t.get("w", [])] + [s["legs"] for s in t["s"]] for x in l}
    fertig = [x for x in legs.values() if x.get("ok") in (0, 1)]
    zu = [x["q"] / x["zu"] - 1 for x in fertig if x.get("zu") and x.get("echt", True)]
    gruende = {}
    for x in fertig:
        if x["ok"] == 0 and x.get("g"):
            z = gruende.setdefault(x["m"], {})
            z[x["g"]] = z.get(x["g"], 0) + 1
    return {"s": {i: k[i] for i in ("scheine", "gew", "offen", "einsatz", "zurueck")}, "w": {i: w[i] for i in ("scheine", "gew", "offen", "einsatz", "zurueck")},
            "n": len(fertig), "ok": sum(x["ok"] for x in fertig), "pm": round(sum(x["pm"] for x in fertig), 1),
            "zu": [len(zu), round(100 * sum(zu) / len(zu), 1)] if zu else None, "gruende": gruende}


def berichte(tage):
    """Alle Wochen (Montag bis Sonntag) und Monate mit Tipps, neueste zuerst."""
    woche = lambda d: (datetime.date.fromisoformat(d) - datetime.timedelta(datetime.date.fromisoformat(d).weekday())).isoformat()
    aus = {}
    for name, f in (("wochen", woche), ("monate", lambda d: d[:7])):
        gr = {}
        for d in tage:
            gr.setdefault(f(d), {})[d] = tage[d]
        aus[name] = [{"k": k, **bericht(gr[k])} for k in sorted(gr, reverse=True)]
    aus["gesamt"] = bericht(tage)
    return aus


def schema(tage):
    """Spielschema: dieselben Tipps der fertigen Scheine, aber als Einzel, 2er, 3er ... oder Kombi gespielt (Scheine mit zu wenig Spielen zählen nicht mit). So sehen wir, welche Spielweise besser wäre."""
    fertig = [s for t in tage.values() for s in t["s"] if all("ok" in x for x in s["legs"])]
    aus = []
    for k in (1, 2, 3, 4, 0):            # 0 = Kombi: alles muss stimmen
        a = [auszahlung(EINSATZ, [k or s["n"]], [{1: x["q"], 0: 0, -1: 1}[x["ok"]] for x in s["legs"]]) for s in fertig if k <= s["n"]]
        aus.append({"k": k, "n": len(a), "zurueck": round(sum(a), 2), "plus": sum(x > EINSATZ for x in a), "g300": sum(x >= 4 * EINSATZ for x in a), "max": max(a, default=0)})
    return aus


# ---------- Daten ----------
def rename_tabelle():
    baum = ast.parse(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten_aktualisieren.py"), encoding="utf-8").read())
    return next((ast.literal_eval(k.value) for k in baum.body if isinstance(k, ast.Assign) and getattr(k.targets[0], "id", "") == "RENAME"), {})


def kommazahl(r, *keys):
    for k in keys:
        try:
            v = float((r.get(k) or "").strip())
            if v > 1:
                return v
        except ValueError:
            pass
    return None


def alle_spiele(roh, ab, rename):
    """Alle europäischen Ergebnisse ab Datum aus den football-data-Dateien, nach Datum sortiert, ohne doppelte."""
    out = {}
    for ordner in ("fd", "fd_unten", "kom"):
        for p in sorted(glob.glob(os.path.join(roh, ordner, "*.csv"))):
            n = os.path.basename(p)[:-4]
            div = n[4:] if n.startswith("NEW_") else n.split("_")[0]
            land = NEU_LAND.get(div) if n.startswith("NEW_") else DIV_LAND.get(div)
            if not land or land in NICHT_EUROPA:
                continue
            for r in lies_csv(p):
                h, a = (r.get("HomeTeam") or r.get("Home") or "").strip(), (r.get("AwayTeam") or r.get("Away") or "").strip()
                if not h or not a or not r.get("Date"):
                    continue
                d = iso(r["Date"])
                th, ta = ganz(r.get("FTHG") or r.get("HG")), ganz(r.get("FTAG") or r.get("AG"))
                if d < ab or th is None or ta is None:
                    continue
                h, a = (rename.get(land, {}).get(x, x) for x in (h, a))
                hh, ha, eh, ea = (ganz(r.get(k)) for k in ("HTHG", "HTAG", "HC", "AC"))
                if hh is None or ha is None or hh > th or ha > ta:
                    hh = ha = None
                if eh is None or ea is None or eh + ea == 0:
                    eh = ea = None
                out.setdefault((d, land, h, a), {
                    "id": f"{d}|{land}|{h}|{a}", "datum": d, "land": land, "div": div, "heim": h, "gast": a, "th": th, "ta": ta, "hh": hh, "ha": ha, "eh": eh, "ea": ea,
                    "q1": kommazahl(r, "AvgH", "B365H", "AvgCH"), "qX": kommazahl(r, "AvgD", "B365D", "AvgCD"), "q2": kommazahl(r, "AvgA", "B365A", "AvgCA"),
                    "m1": kommazahl(r, "MaxH"), "mX": kommazahl(r, "MaxD"), "m2": kommazahl(r, "MaxA"),
                    "st": [ganz(r.get("HST")), ganz(r.get("AST"))], "rot": [ganz(r.get("HR")), ganz(r.get("AR"))],     # für die Fehleranalyse
                    "zu": {k: kommazahl(r, v) for k, v in (("1", "AvgCH"), ("X", "AvgCD"), ("2", "AvgCA"), ("O", "AvgC>2.5"), ("U", "AvgC<2.5"))},
                    "o25": kommazahl(r, "Avg>2.5", "B365>2.5"), "u25": kommazahl(r, "Avg<2.5", "B365<2.5")})
    return [out[k] for k in sorted(out)]


def nach_tag(liste):
    t = {}
    for s in liste:
        t.setdefault(s["datum"], []).append(s)
    return t


def tag_lernen(W, M, liste):
    for x in liste:            # erst prüfen, dann lernen: Die Matrix sieht nur echte Vorhersagen
        M.lernen(maerkte(W, x), x)
    for x in liste:
        W.lernen(x)


def rueckpruefung(spiele, von, bis):
    """Nur zum Prüfen neuer Regeln, nicht für die Webseite. Gleiche Regeln auf vergangene Tage: Jeder Tag kennt nur die Spiele davor."""
    W, M, tage = Werte(), Matrix(), {}
    for d, l in nach_tag(spiele).items():
        if d >= bis:
            break
        if d >= von:
            s, w = scheine(W, M, l, d), wertwetten(W, l)
            if s or w:
                tage[d] = {"s": s, "w": w}
        tag_lernen(W, M, l)
    return tage


def nach_paarung(spiele):
    e = {}
    for s in spiele:
        e.setdefault((s["land"], s["heim"], s["gast"]), []).append(s)
    return e


def festschreiben(tage, W, M, kommend, jetzt):
    """Abends (ab 18 Uhr UTC = 21 Uhr in der Türkei) den nächsten türkischen Tag, sonst den laufenden Tag nachholen. Nur Spiele mit mindestens 30 Minuten Vorlauf.
    Was feststeht, wird nie geändert. Rückgabe: Anzahl neuer Scheine und Vergleichswetten."""
    from zoneinfo import ZoneInfo
    heute = jetzt.astimezone(ZoneInfo(TR)).date()
    neu = 0
    for d in [heute] + ([heute + datetime.timedelta(1)] if jetzt.hour >= 18 and jetzt.astimezone(ZoneInfo(TR)).hour >= 21 else []):
        d = d.isoformat()
        if not START <= d <= ENDE:
            continue
        tag, frist = tage.get(d, {"s": []}), jetzt + datetime.timedelta(minutes=30)
        offen = [g for g in kommend if g.get("zeit") and tr_tag(g) == d and g["land"] not in NICHT_EUROPA and vor_anstoss(g, frist)]
        for art, f in (("s", lambda: scheine(W, M, offen, d)), ("w", lambda: wertwetten(W, offen))):
            if not tag.get(art) and (l := f()):
                tag[art], neu = l, neu + len(l)
                tag.setdefault("fest", jetzt.strftime("%Y-%m-%dT%H:%MZ"))
                tage[d] = tag
    return neu


def von_hand(kommend, datei):
    """Spiele, die in der täglichen Quelle fehlen, einmalig von Hand nachgetragen (mit Quellenangabe in der Datei)."""
    if not os.path.exists(datei):
        return kommend
    da = {(g["land"], g["heim"], g["gast"]) for g in kommend}
    with open(datei, encoding="utf-8") as fh:
        return kommend + [g for g in json.load(fh)["spiele"] if (g["land"], g["heim"], g["gast"]) not in da]


def main(roh, daten, datei):
    jetzt = datetime.datetime.now(datetime.timezone.utc)
    heute = jetzt.date()
    spiele = alle_spiele(roh, LERN_AB, rename_tabelle())
    erg = nach_paarung(spiele)
    W, M = Werte(), Matrix()
    for l in nach_tag(spiele).values():
        tag_lernen(W, M, l)
    aus = {"stand": jetzt.strftime("%Y-%m-%dT%H:%MZ"), "start": START, "ende": ENDE, "regeln": REGELN, "matrix": M.tabelle()}
    code = os.environ.get("SEITEN_CODE", "")
    if code:
        tage = tipps_lesen(datei, code)
        with open(os.path.join(daten, "kommende.json"), encoding="utf-8") as fh:
            kommend = von_hand(json.load(fh)["spiele"], os.path.join(os.path.dirname(os.path.abspath(datei)), "spiele_von_hand.json"))
        fertig, neu = abrechnen(tage, erg, heute), festschreiben(tage, W, M, kommend, jetzt)
        if neu or fertig:
            tipps_schreiben(datei, code, tage)
        aus["live"], aus["wLive"] = bilanz(tage), wert_bilanz(tage)
        aus["berichte"], aus["schema"] = berichte(tage), schema(tage)
        aus["tage"] = [{"d": d, **tage[d]} for d in sorted(tage, reverse=True)[:30]]
        print(f"Oto-Kupon: {neu} Scheine und Einzelwetten neu festgeschrieben, {fertig} Tipps abgerechnet, {len(tage)} Tage gesamt")
        print("BERICHT", json.dumps({"stand": aus["stand"], "woche": aus["berichte"]["wochen"][:2], "monat": aus["berichte"]["monate"][:2],
                                     "gesamt": aus["berichte"]["gesamt"], "schema": aus["schema"]}, ensure_ascii=False))      # nur Summen: Das Protokoll ist öffentlich
    else:
        print("SEITEN_CODE fehlt: keine Oto-Kupons")
    with open(os.path.join(daten, "oto.json"), "w", encoding="utf-8") as fh:
        json.dump(aus, fh, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:4])
