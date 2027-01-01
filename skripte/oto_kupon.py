"""Oto-Kupon: automatische Übungs-Scheine (nur Spielgeld) für Europa. Zweck: messen, wie gut unsere Statistik Spiele vorhersagt.
Aufruf: python oto_kupon.py <roh-ordner> <daten-ordner> <oto.bin>
Liest daten/kommende.json (kommende_bauen.py) und die CSV-Dateien in <roh>, schreibt daten/oto.json.

Regeln (Boylu, 31.12.2026, ab 02.01.2027): jeden Abend 10 Scheine zu 100 Lira für den nächsten Tag (00:00 bis 24:00 türkischer Zeit), nur Europa.
- Drei bis sechs Kernspiele, die ersten beiden sind die Bankos: Jeder Favorit bekommt eine Bewertung b = Chance auf den Sieg + SIG_PLUS bei großem Verein gegen kleineren (sig 2; 1 = groß gegen groß, 0 = andere).
  Die drei besten sind immer dabei, das vierte bis sechste nur ab KERN_AB. Fehlen Spiele mit passender Quote, füllen die nächstbesten Favoriten auf drei auf (schwach = 1,
  Boylu: jeden Tag 1.000 Lira). Gibt es keine drei Spiele, gibt es keine Scheine. Geprüfte Signale (8.964 Favoriten mit Quote 1,45-2,20, 7/2022-12/2026): Groß gegen klein gewann 4,7 Punkte öfter, als die Quoten
  sagen (2.090 Spiele). Form, Halbzeit-Bilanz, Ecken, Ruhetage und Schiedsrichter halfen nicht. Quotenbewegung bis zum Anstoß hilft, ist am Vorabend aber noch nicht bekannt.
- Scheine mit 2, 3, 4, 5 und 6 Spielen: Fast jeder enthält beide Bankos, einzelne nur einen, damit nicht der ganze Tag an einem Spiel hängt (Boylu, 01.01.2027).
- Je Kernspiel drei Tipps: G = Sieg des Favoriten, X = Unentschieden (beide echte Quoten), U = Überraschung bei Halbzeit/Ende, die wahrscheinlichste
  aus Favorit führt zur Pause und Ende remis, Pause remis und Gegner gewinnt, Gegner führt zur Pause und Favorit gewinnt (geschätzte Quote).
- Dazu je Kernspiel Unterwetten (Boylu, 01.01.2027), alle Wettarten werden je Kernspiel durchgerechnet (alle_wetten), auf Scheine der Rolle N kommen drei: T = Tore über/unter 2,5 (echte Quote), E = Ecken, H = Favorit führt zur Pause (beide geschätzt).
  Bei Toren und Halbzeiten zählt nur der Vergleichswert aus den Quoten, unsere Statistik half dort nicht (9.281 + 7.514 geprüfte Spiele). Bei Ecken half sie zu 40 % (EC_VERTRAUEN).
- Festes Schema (SCHEMA), kein Zufall: sichere Scheine nur mit G, ein großer (L) mit 4 mal G, Scheine mit Unterwetten (N, 3 bis 6 Spiele), mittlere mit einmal X, riskante mit einmal U, ein Joker mit J:
  Gegner führt zur Pause, am Ende remis (geschätzte Quote um 17). Beste von 5 geprüften Joker-Arten; echte Siegquoten von 10 bis 20 brachten nur 55 je 100 Lira zurück.
- Diese Regel läuft vom 02.01. bis 01.02.2027 unverändert (Boylu). varianten() rechnet andere Einstellungen im Hintergrund mit.
- Drei Spiele haben 9 x 9 x 9 = 729 mögliche Halbzeit/Ende-Ausgänge, sechs 531.441. chancen() rechnet alle durch.
- Die Scheine für den 01.01.2027 stammen aus der ersten Regel (2 bis 11 Spiele, Quoten 2,50 bis 3,00).
- Hat der Abendlauf noch keine Spiele, holt es der nächste Lauf nach, nur mit Spielen, die noch nicht begonnen haben.
- Zum Vergleich, nicht in der Kasse: schema() rechnet dieselben Tipps als Einzel, 2er-, 3er- und 4er-System.
- Dazu Einzelwetten nach der Wert-Formel (WERT_*): nur Sieg/Unentschieden/Niederlage, wenn Wahrscheinlichkeit x beste Quote aller verglichenen
  Buchmacher mindestens 1,01 ergibt. Nur Vergleich mit eigener Kasse. Beste von 1.908 geprüften Regeln, die auch auf späteren Spielen im Plus blieb.
- Dazu im Hintergrund mit eigener Kasse die Formel "Wert mit zweitem Zeugen" (ZEUGE_*, Boylu, 01.01.2027): Tipps der Wert-Formel, bei denen auch die Wettbörse
  Betfair die beste Quote für zu hoch hält. Nur die zwölf geprüften Ligen. Rückwärtstest 2021 bis 2026: 2.500 Tipps, 107 zurück je 100 Lira (±5), gegen die Schlussquoten 102.
  Rund 110 Regeln waren ausprobiert, deshalb noch nicht bewiesen. Steht in tag["z"], nie auf einem Schein.
- Tipps werden vor dem Anstoß einmal festgeschrieben und nie mehr geändert, nur abgerechnet (<oto.bin>, verschlüsselt, jede Änderung mit Zeitstempel in Git).

Zwei Wahrscheinlichkeiten je Tipp:
  p  = unsere Statistik: Angriffs- und Abwehrwerte jedes Vereins für Tore je Halbzeit und Ecken, nur aus Spielen VOR dem Tag, ohne Quoten,
       (Ausnahme Sieg/Unentschieden/Niederlage: korrigierte Quoten + Form, Werte.ausgang),
       danach mit der Lern-Matrix (Klasse Matrix) in Richtung Vergleichswert korrigiert.
  pm = Vergleichswert ohne unsere Statistik: aus den Quoten der Buchmacher (Tore) oder dem Liga-Durchschnitt (Ecken).
Quoten: Sieg/Unentschieden/Niederlage und Über/Unter 2,5 sind echt, wenn die Quelle sie liefert. Für Halbzeiten, Ecken usw. gibt es keine
freien Quoten; sie werden geschätzt: 1 / max(p, pm), abzüglich 8 % Buchmacher-Anteil. Die höhere der beiden Wahrscheinlichkeiten zu nehmen
verhindert, dass sich die Statistik über zu hoch geschätzte Quoten selbst reich rechnet. Halbzeit/Ende: 1 / p abzüglich 15 %, denn dort behalten Buchmacher
meist mehr (eigene vorsichtige Annahme, keine Messung).
"""
import ast, collections, datetime, glob, itertools, json, math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modell_welt import DIV_LAND, NEU_LAND, ganz, iso, lies_csv, tipps_lesen, tipps_schreiben, vor_anstoss  # noqa: E402

TR = "Europe/Istanbul"     # ein Spieltag ist ein Kalendertag in der Türkei
START, ENDE = "2027-01-01", "2027-03-31"      # Beobachtung über 3 Monate, Kasse beginnt bei null
# Jede Regeländerung mit Datum eintragen, sonst ist die Auswertung nicht ehrlich. Alte Einträge nie ändern.
REGELN = [{"d": "2027-01-01", "t": "Start: jeden Abend 10 Kombi-Scheine zu 100 Lira mit 2 bis 11 Spielen, Quoten 2,50 bis 3,00."},
          {"d": "2027-01-02", "t": "Neu: jeden Tag 2 Bankos und bis zu 4 weitere Kernspiele nach Bewertung in Prozent, 10 Scheine mit 2 bis 6 Spielen: sichere, große, mittlere, riskante, mit Unterwetten (Tore, Ecken, Halbzeit) und ein Joker. Läuft einen Monat unverändert."},
          {"d": "2027-01-02", "t": "Quoten: Sieg, Unentschieden und Über/Unter 2,5 Tore rechnen mit dem Schnitt englischer und europäischer Buchmacher. Daneben steht, was iddaa ungefähr zahlen würde (rund 15 % Abzug, geschätzt). Auswahl und Schema bleiben gleich."}]
STRATEGIE = "S3"             # steht auf jedem neuen Schein. Jede Strategie ist mit Regeln und ganzem Programm in strategien/ gespeichert und wird dort nie geändert
EINSATZ = 100
KERN_QUOTE = (1.45, 2.20)      # Siegquote des Favoriten in einem Kernspiel. Darunter wäre selbst ein Tag mit drei richtigen Favoriten meist im Minus
SIG_PLUS = 0.025               # so viel öfter als berechnet gewannen große Vereine gegen kleinere (2022-24: 2,6 Punkte, 2025-26: 2,0)
KERN_AB = 0.50                 # Mindest-Bewertung für das vierte bis sechste Kernspiel: Der Favorit gewinnt mindestens so oft wie nicht
GROSS = {"Bayern München", "Borussia Dortmund", "Bayer Leverkusen", "RB Leipzig", "Arsenal", "Chelsea", "Liverpool", "Manchester City", "Manchester United", "Tottenham",
         "Paris Saint-Germain", "Marseille", "Lyon", "Monaco", "AC Milan", "Inter Mailand", "Juventus", "Napoli", "Roma", "Atlético Madrid", "Barcelona", "Real Madrid",
         "Beşiktaş", "Fenerbahçe", "Galatasaray", "Trabzonspor", "Benfica", "Porto", "Sporting CP", "Ajax", "PSV Eindhoven", "Feyenoord", "Celtic", "Rangers",
         "Club Brugge", "Anderlecht"}
HF = tuple(a + "/" + b for a in "1X2" for b in "1X2")      # Halbzeit/Ende
HF_FAKTOR = (1.011, 1.259, 1.328, 0.985, 1.006, 0.872, 1.380, 1.082, 0.851)      # Korrektur (1 = Favorit), gelernt aus 7/2021-12/2024, an 2025-26 geprüft
HF_GROSS = (1.05, 1.06, 1.22, 1.06, 0.90, 0.87, 0.98, 0.86, 0.95)        # dazu bei großen Vereinen als Favorit: nach einem Remis zur Pause gewinnen sie öfter (gleiche Zeiträume)
HF_MARGE = 0.15
EC_VERTRAUEN = 0.4             # so viel zählt unsere Ecken-Statistik gegenüber dem Liga-Durchschnitt (Lern-Matrix 7/2021-12/2026)
# Bester Tipp je Wettart in den Kernspielen, zurück je 100 Lira: a = 7/2022-12/2024, b = 2025-2026. s = 1: steht auf Scheinen, 0: wird nur gerechnet
WETTARTEN = [{"m": "1X2", "s": 1, "a": 100.7, "b": 98.1},
             {"m": "HF", "s": 1, "a": 88.7, "b": 87.4},
             {"m": "HR", "s": 1, "a": 96.9, "b": 94.0},
             {"m": "OU", "s": 1, "a": 97.4, "b": 93.4},
             {"m": "EC", "s": 1, "a": 91.6, "b": 91.8},
             {"m": "H1", "s": 0, "a": 92.2, "b": 91.7},
             {"m": "H2", "s": 0, "a": 94.0, "b": 94.7},
             {"m": "BTTS", "s": 0, "a": 92.9, "b": 93.5}]
LERN_AB = "2021-07-01"
MARGE = 0.08
IDDAA = 0.15                # so viel behält iddaa ungefähr (19 Tipps und 7 nachgerechnete Wetten vom 01.01.2027). Nur zum Vergleich, ändert keinen Schein
WERT_QUOTE, WERT_AB, WERT_EINSATZ, WERT_MAX = (1.60, 3.70), 1.01, 20, 10    # Einzelwetten nach der Wert-Formel: höchstens 10 je Tag zu 20 Lira
ZEUGE_AB, ZEUGE_EINSATZ = 1.00, 100      # zweiter Zeuge: Chance nach der Wettbörse x beste Quote, Einsatz je Tipp
ZEUGE_LIGEN = {"B1", "D1", "E0", "E1", "F1", "G1", "I1", "N1", "P1", "SC0", "SP1", "T1"}      # nur hier geprüft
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


def halbzeit_ende(mh, ma, teil, w, p, gross=False):
    """Chancen der 9 Ausgänge Halbzeit/Ende (Reihenfolge HF): erwartete Tore (Heim, Gast), Anteil der 1. Halbzeit, w = Chancen nach den Quoten, p = unsere Chancen auf 1/X/2.
    Beide Halbzeiten getrennt, mit HF_FAKTOR korrigiert und so angepasst, dass die Summen je Endergebnis genau p ergeben."""
    n = 11
    da, db = ([float(np.trace(g, -k)) for k in range(1 - n, n)] for g in (gitter(mh * teil, ma * teil), gitter(mh * (1 - teil), ma * (1 - teil), 0)))    # Heim minus Gast
    r, platz = np.zeros((3, 3)), lambda d: 0 if d > 0 else 1 if d == 0 else 2
    for i, x in enumerate(da):
        for j, y in enumerate(db):
            r[platz(i - n + 1), platz(i + j - 2 * n + 2)] += x * y
    f = np.array(HF_FAKTOR) * (HF_GROSS if gross else 1)
    r *= (f if w[0] >= w[2] else f[::-1]).reshape(3, 3)
    return (r / r.sum(axis=0) * np.array(p)).ravel()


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
        self.letzte = {}         # je Verein die letzten 20 Spiele: (Vorsprung zur Pause oder None, Vorsprung am Ende)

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
        for t, v in ((s["heim"], 1), (s["gast"], -1)):
            self.letzte.setdefault((s["land"], t), collections.deque(maxlen=20)).append((None if s["hh"] is None else v * (s["hh"] - s["ha"]), v * (s["th"] - s["ta"])))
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


def verein_kurz(W, land, t):
    """Was wir über einen Verein zeigen: letzte 5 Ergebnisse und die Halbzeiten der letzten 20 Spiele"""
    l = list(W.letzte.get((land, t), []))
    hz = [(h, e) for h, e in l if h is not None]
    return {"f": "".join("S" if e > 0 else "U" if e == 0 else "N" for _, e in l[-5:]), "n": len(hz), "x": sum(h == 0 for h, _ in hz), "z": sum(h < 0 for h, _ in hz),
            "d": sum(h < 0 < e for h, e in hz)}      # x = remis zur Pause, z = zurück zur Pause, d = davon noch gewonnen


def alle_wetten(W, g, fav, hf):
    """Alle Wettarten eines Kernspiels durchrechnen, je Art und Linie der beste Tipp: [{m, l, t, p, pm, q, echt}]. "Bester" = wahrscheinlichster Tipp mit brauchbarer Quote (1,45 bis 2,30).
    Tore und Halbzeiten nach den Quoten der Buchmacher, Ecken mit EC_VERTRAUEN für unsere Statistik. Ohne echte Quote wird sie geschätzt."""
    je, passt = {}, lambda q: 1.45 <= q <= 2.30
    for m, l, t, p, pm, q in maerkte(W, g):
        if m == "HR":                # passend zu Halbzeit/Ende: Favoriten führen zur Pause öfter, als die Tor-Rechnung sagt
            p = pm = sum(hf[3 * "1X2".index(t):][:3])
        else:
            p = p if m == "1X2" else pm + EC_VERTRAUEN * (p - pm) if m == "EC" else pm
        x = {"m": m, "l": l, "t": t, "p": round(float(p), 4), "pm": round(float(pm), 4), "q": round(float(q or (1 - MARGE) / max(p, pm)), 2), "echt": bool(q)}
        if m in ("1X2", "HR"):
            rang = (t == fav,)
        else:
            rang = (passt(x["q"]), bool(q), p - pm, p)       # echte Quote vor geschätzter, dann Vorteil unserer Statistik, dann Chance
        if m not in je or rang > je[m][0]:
            je[m] = rang, x
    p = max(hf)
    je["HF"] = 0, {"m": "HF", "l": None, "t": HF[hf.index(p)], "p": p, "pm": p, "q": round((1 - HF_MARGE) / p, 2), "echt": False}
    return [je[m][1] for m in ("1X2", "HR", "H1", "H2", "HF", "OU", "BTTS", "EC") if m in je]


def unterwetten(alle):
    """Je Kernspiel drei Unterwetten für die Scheine der Rolle N: T = Tore, E = Ecken, H = Favorit führt zur Pause. Fehlen Daten, springt die nächste ein."""
    je = {x["m"]: x for x in alle}
    t = je["OU"]
    h = je.get("HR", t)
    return {"T": t, "H": h, "E": je.get("EC", h)}


def kernspiele(W, spiele, ab=KERN_AB):
    """Die drei bis sechs Kernspiele des Tages mit allen Zahlen, aus denen die Tipps entstehen, die besten zuerst. Leer, wenn es keine drei gibt."""
    out, roh, dabei = [], {}, set()
    for g in spiele:
        q = [g.get("q" + t) for t in "1X2"]
        if not all(q) or W.spiele("tg", g["land"], g["heim"], g["gast"]) < MIN_TEAM:
            continue
        f = 0 if q[0] <= q[2] else 2
        fav, geg = (g["heim"], g["gast"]) if f == 0 else (g["gast"], g["heim"])
        mh, ma, w = tore_aus_quoten(*q, g.get("o25"), g.get("u25"))
        p = W.ausgang(w, g["land"], g["heim"], g["gast"])
        m1, m2 = sum(W._mittel("t1", g["div"])), sum(W._mittel("t2", g["div"]))
        hf = halbzeit_ende(mh, ma, m1 / (m1 + m2), w, p, fav in GROSS)
        sig = 0 if fav not in GROSS else 1 if geg in GROSS else 2
        roh[(g["land"], g["heim"], g["gast"])] = g
        out.append({"land": g["land"], "liga": g.get("ligaName") or g["div"], "datum": g["datum"], "zeit": g.get("zeit"), "heim": g["heim"], "gast": g["gast"],
                    "fav": "1X2"[f], "sig": sig, "b": round(float(p[f]) + SIG_PLUS * (sig == 2), 3), **({} if KERN_QUOTE[0] <= q[f] <= KERN_QUOTE[1] else {"schwach": 1}), "q": [round(float(x), 2) for x in q], "p": [round(float(x), 4) for x in p],
                    "pm": [round(float(x), 4) for x in w], "hf": [round(float(x), 4) for x in hf], "tore": [round(mh, 1), round(ma, 1)],
                    "v": [verein_kurz(W, g["land"], g["heim"]), verein_kurz(W, g["land"], g["gast"])]})
    # erst Spiele mit passender Quote, dann knappere Favoriten, zuletzt solche mit sehr kleiner Quote; je Gruppe nach Bewertung
    out.sort(key=lambda k: (("schwach" in k) + ("schwach" in k and min(k["q"]) < KERN_QUOTE[0]), -k["b"], k["heim"]))
    kern = []
    for k in out:                       # jeder Verein nur einmal am Tag
        if not {(k["land"], k["heim"]), (k["land"], k["gast"])} & dabei:
            kern.append(k)
            dabei |= {(k["land"], k["heim"]), (k["land"], k["gast"])}
    if len(kern) < 3:
        return []
    kern = kern[:3] + [k for k in kern[3:6] if "schwach" not in k and k["b"] >= ab]
    for k in kern:
        k["w"] = alle_wetten(W, roh[(k["land"], k["heim"], k["gast"])], k["fav"], k["hf"])
        k["n"] = unterwetten(k["w"])
    return kern


# Das feste Schema je Anzahl Kernspiele, G/X/U/J/T/E/H wie oben. S = sicher, L = viele Favoriten, N = mit Unterwetten, M = mittel, R = riskant, J = Joker. Spalte 1 und 2 sind die Bankos.
SCHEMA = {3: (("S", "GG- G-G -GG GGG"), ("N", "GGT GGE"), ("M", "GXG GGX"), ("R", "GGU"), ("J", "GGJ")),
          4: (("S", "GG-- G-G- -G-G GGG-"), ("L", "GGGG"), ("N", "GGTE GGHE"), ("M", "GGX-"), ("R", "GGU-"), ("J", "GG-J")),
          5: (("S", "GG--- G-G-- -G-G- GGG--"), ("L", "GGGG-"), ("N", "GGTE- GGTEH"), ("M", "GGX--"), ("R", "GG-U-"), ("J", "GG--J")),
          6: (("S", "GG---- G-G--- -G-G-- GGG---"), ("L", "GGGG--"), ("N", "GGTE-- GGTEHG"), ("M", "GGX---"), ("R", "GG-U--"), ("J", "GG---J"))}


def scheine(kern, tausch={}):
    """10 Scheine aus drei bis sechs Kernspielen nach SCHEMA. r = Rolle des Scheins (S, L, N, M, R, J), r je Tipp: G, X, U, J, T, E oder H. tausch: andere Rolle und Tippart, z. B. {"J": ("R", "U")} (nur zum Vergleich)."""
    if len(kern) < 3:
        return []

    def tipp(k, r):
        f, g = k["fav"], "2" if k["fav"] == "1" else "1"
        if r in "TEH":
            return {**{x: k[x] for x in ("land", "liga", "datum", "zeit", "heim", "gast")}, **k["n"][r], "r": r}
        if r in "UJ":
            t = g + "/X" if r == "J" else max((f + "/X", "X/" + g, g + "/" + f), key=lambda t: k["hf"][HF.index(t)])
            p = pm = k["hf"][HF.index(t)]
            m, q = "HF", round((1 - HF_MARGE) / p, 2)
        else:
            m, t = "1X2", f if r == "G" else "X"
            i = "1X2".index(t)
            p, pm, q = k["p"][i], k["pm"][i], k["q"][i]
        return {**{x: k[x] for x in ("land", "liga", "datum", "zeit", "heim", "gast")}, "m": m, "l": None, "t": t, "p": p, "pm": pm, "q": q, "echt": m == "1X2", "r": r}
    ersatz = lambda r, x: (r, x) if r not in tausch else (tausch[r][0], "".join(tausch[r][1] if c in {"R": "U", "J": "J", "N": "TEH"}[r] else c for c in x))
    plan = [ersatz(rolle, x) for rolle, muster in SCHEMA[len(kern)] for x in muster.split()]
    out = []
    for rolle, muster in plan:
        legs = [tipp(k, r) for k, r in zip(kern, muster) if r != "-"]
        n = len(legs)
        out.append({"n": n, "e": EINSATZ, "sys": [n], "kol": 1, "str": STRATEGIE, "r": rolle, "ch": float(f"{math.prod(x['p'] for x in legs):.3g}"),      # ch = Chance, dass alles stimmt
                    "max": auszahlung(EINSATZ, [n], [x["q"] for x in legs]), "legs": legs})
    return out


def chancen(kern, liste):
    """Alle 9 hoch n Halbzeit/Ende-Ausgänge der Kernspiele (n), dazu Tore und Ecken als eigene Achsen mit zwei Ausgängen (näherungsweise unabhängig vom Spielausgang).
    null = Chance, dass nichts zurückkommt, plus = dass mehr als der Einsatz zurückkommt, dazu Schnitt je 100 Lira und bester Fall"""
    platz = {(k["land"], k["heim"]): i for i, k in enumerate(kern)}
    seite = sorted({(platz[(x["land"], x["heim"])], x["m"], x["l"], x["t"], x["p"]) for s in liste for x in s["legs"] if x["m"] in ("OU", "EC")})
    achsen = [9] * len(kern) + [2] * len(seite)
    form = lambda v, i: np.array(v, dtype=float).reshape([achsen[i] if j == i else 1 for j in range(len(achsen))])
    p, z = np.ones(achsen), np.zeros(achsen)
    for i, k in enumerate(kern):
        p *= form(k["hf"], i)
    for i, x in enumerate(seite):
        p *= form([x[4], 1 - x[4]], len(kern) + i)
    for s in liste:
        w = np.full([1] * len(achsen), float(s["e"]))
        for x in s["legs"]:
            i = platz[(x["land"], x["heim"])]
            if x["m"] in ("OU", "EC"):
                w = w * form([x["q"], 0], len(kern) + seite.index((i, x["m"], x["l"], x["t"], x["p"])))
            else:
                w = w * form([x["q"] * ({"HF": a, "HR": a[0]}.get(x["m"], a[2]) == x["t"]) for a in HF], i)
        z += w
    p, e = p / p.sum(), sum(s["e"] for s in liste)
    return {"n": 9 ** len(kern), "null": round(float(p[z < 0.01].sum()), 3), "plus": round(float(p[z > e].sum()), 3), "je100": round(float(100 * (p * z).sum() / e), 1), "beste": round(float(z.max()))}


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


def ohne_marge(q):
    """Chancen aus Quoten: (1/q)^k mit dem k, bei dem die Summe 1 ergibt. None, wenn eine Quote fehlt."""
    if not all(x and x > 1 for x in q):
        return None
    lo, hi = 0.5, 2.5
    for _ in range(45):
        k = (lo + hi) / 2
        lo, hi = (k, hi) if sum(x ** -k for x in q) > 1 else (lo, k)
    return [x ** -((lo + hi) / 2) for x in q]


def zeugenwetten(W, spiele):
    """Tipps der Wert-Formel, denen auch die Wettbörse Betfair zustimmt. Ohne Börsenquote kein Tipp."""
    boerse = {(g["land"], g["heim"], g["gast"]): ohne_marge([g.get("b" + t) for t in "1X2"]) for g in spiele}
    out = []
    for x in wertwetten(W, [g for g in spiele if g["div"] in ZEUGE_LIGEN]):
        b = boerse[(x["land"], x["heim"], x["gast"])]
        if b and b["1X2".index(x["t"])] * x["q"] >= ZEUGE_AB:
            out.append({**x, "pb": round(b["1X2".index(x["t"])], 4), "e": ZEUGE_EINSATZ})
    return out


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
    elif m == "HF":
        return int(aus(e["hh"], e["ha"]) + "/" + aus(e["th"], e["ta"]) == t)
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
    elif m == "HF" and treffer({"m": "HR", "l": None, "t": t[0]}, e):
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
                if "pb" in x and (s := ohne_marge([(e.get("zu") or {}).get(t) for t in "1X2"])):
                    x["ps"] = round(s["1X2".index(x["t"])], 4)       # Chance nach den Schlussquoten: zeigt viel früher als die Kasse, ob die Formel trägt
            break
    if "ok" not in x and (heute - d0).days > VERFALL:
        x["ok"] = -1
    return int("ok" in x)


def abrechnen(tage, erg, heute):
    """erg: {(land, heim, gast): [Spiel, ...]}. Schon abgerechnete Tipps bleiben, wie sie sind."""
    neu = 0
    for tag in tage.values():
        neu += sum(tipp_abrechnen(x, erg, heute) for x in tag.get("w", []) + tag.get("z", []))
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


def iddaa_quote(x):
    """Was iddaa für diesen Tipp ungefähr zahlen würde: faire Quote der Buchmacher minus IDDAA. Geschätzte Quoten haben schon MARGE (Halbzeit/Ende HF_MARGE) Abzug."""
    q = (1 - IDDAA) / x["pm"] if x["echt"] else x["q"] * (1 - IDDAA) / (1 - (HF_MARGE if x["m"] == "HF" else MARGE))
    return max(1.01, min(x["q"], round(q, 2)))


def iddaa_schein(s):
    """Derselbe Schein mit iddaa-Quoten: Höchstgewinn und, wenn abgerechnet, Auszahlung. Wird nur berechnet, nie in den festgeschriebenen Schein geschrieben."""
    aus = {"max": auszahlung(s["e"], s["sys"], [iddaa_quote(x) for x in s["legs"]])}
    if "st" in s:
        aus["aus"] = 0 if s["st"] == "v" else auszahlung(s["e"], s["sys"], [{1: iddaa_quote(x), 0: 0, -1: 1}[x["ok"]] for x in s["legs"]])
    return aus


def bilanz(tage):
    """Kasse (Scheine) und Beweis (Einzeltipps; derselbe Tipp auf mehreren Scheinen zählt nur einmal)."""
    k = {"tage": sum(bool(t["s"]) for t in tage.values()), "scheine": 0, "offen": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0, "iddaa": 0.0}
    gr, mo, ro, st, tipps = {}, {}, {}, {}, {}
    for d in sorted(tage):
        for s in tage[d]["s"]:
            for x in s["legs"]:
                tipps[(x["datum"], x["land"], x["heim"], x["gast"], x["m"], x["l"], x["t"])] = x
            if "st" not in s:
                k["offen"] += 1
                continue
            i_aus = iddaa_schein(s)["aus"]
            g = gr.setdefault(s["n"], {"n": s["n"], "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0, "iddaa": 0.0})
            b_mo = mo.setdefault(d[:7], {"m": d[:7], "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0, "iddaa": 0.0})
            b_ro = ro.setdefault(s.get("r", "alt"), {"r": s.get("r", "alt"), "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0, "iddaa": 0.0})
            b_st = st.setdefault(s.get("str", "S1"), {"k": s.get("str", "S1"), "scheine": 0, "gew": 0, "einsatz": 0, "zurueck": 0.0, "iddaa": 0.0})
            for b in (k, g, b_mo, b_ro, b_st):
                b["scheine"] += 1
                b["einsatz"] += s["e"]
                b["zurueck"] = round(b["zurueck"] + s["aus"], 2)
                b["iddaa"] = round(b["iddaa"] + i_aus, 2)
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
    beweis["markt"] = [zeile(m, l) for m in ("1X2", "OU", "BTTS", "H1", "H2", "HR", "HF", "EC") if (l := [x for x in fertige if x["m"] == m])]
    echt = [x for x in fertige if x["echt"]]
    beweis["echt"] = {"n": len(echt), "zurueck": round(sum(x["q"] for x in echt if x["ok"]), 2)}
    return {"kasse": k, "groessen": [gr[n] for n in sorted(gr)], "rollen": [ro[x] for x in ("S", "L", "N", "M", "R", "J", "alt") if x in ro], "strategien": [st[x] for x in sorted(st)], "beweis": beweis, "monate": [mo[m] for m in sorted(mo, reverse=True)]}


def wert_bilanz(tage, art="w"):
    """Kasse der Einzelwetten (w = Wert-Formel, z = mit zweitem Zeugen). pm = Schwankungsbreite (95 %) des Ertrags in Prozent."""
    def summe(l):
        r = [{1: x["q"], 0: 0, -1: 1}[x["ok"]] * x["e"] for x in l]
        return {"scheine": len(l), "gew": sum(x["ok"] == 1 for x in l), "einsatz": sum(x["e"] for x in l), "zurueck": round(sum(r), 2)}
    alle = [(d, x) for d in sorted(tage) for x in tage[d].get(art, [])]
    fertig = [(d, x) for d, x in alle if "ok" in x]
    aus = {**summe([x for _, x in fertig]), "offen": len(alle) - len(fertig),
           "monate": [{"m": m, **summe([x for d, x in fertig if d[:7] == m])} for m in sorted({d[:7] for d, _ in fertig}, reverse=True)]}
    if len(fertig) > 1:
        aus["pm"] = round(196 * float(np.std([x["q"] if x["ok"] == 1 else 0 if x["ok"] == 0 else 1 for _, x in fertig])) / math.sqrt(len(fertig)), 1)
    if schluss := [100 * x["q"] * x["ps"] for _, x in fertig if x.get("ps")]:
        aus["schluss"] = [len(schluss), round(sum(schluss) / len(schluss), 1)]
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
    return {"s": {i: k[i] for i in ("scheine", "gew", "offen", "einsatz", "zurueck", "iddaa")}, "w": {i: w[i] for i in ("scheine", "gew", "offen", "einsatz", "zurueck")},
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
                    "b1": kommazahl(r, "BFEH"), "bX": kommazahl(r, "BFED"), "b2": kommazahl(r, "BFEA"),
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
            s, w = scheine(kernspiele(W, l)), wertwetten(W, l)
            if s or w:
                tage[d] = {"s": s, "w": w}
        tag_lernen(W, M, l)
    return tage


def strategie_laden(name):
    """Das vollständige Programm einer gespeicherten Strategie (strategien/)"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("strategie_" + name, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "strategien", name + "_oto_kupon.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def varianten(spiele, von, bis):
    """Andere Einstellungen auf denselben Spieltagen, nur zum Vergleich: Jeder Tag kennt nur die Spiele davor. Quoten aus den Ergebnis-Dateien, also etwas anders als auf den Scheinen."""
    s2 = strategie_laden("S2")
    neu = lambda **x: lambda W, l: scheine(kernspiele(W, l), **x)
    W, arten = Werte(), {"regel": neu(), "s2": lambda W, l: s2.scheine(s2.kernspiele(W, l)), "ohne": neu(tausch={"J": ("R", "U")}), "remis": neu(tausch={"R": ("M", "X")}), "favoriten": neu(tausch={"N": ("S", "G")})}
    tage = {a: {} for a in arten}
    for d, l in nach_tag(spiele).items():
        if von <= d <= bis:
            for a, f in arten.items():
                if s := f(W, l):
                    tage[a][d] = {"s": s}
        for x in l:
            W.lernen(x)
    erg, aus = nach_paarung(spiele), []
    for a, t in tage.items():
        abrechnen(t, erg, datetime.date.max)
        z = [sum(s["aus"] for s in v["s"]) for v in t.values()]
        aus.append({"k": a, "tage": len(z), "zurueck": round(sum(z), 2), "einsatz": 10 * EINSATZ * len(z), "plus": sum(x > 10 * EINSATZ for x in z), "max": round(max(z, default=0))})
    return aus


def groessen_vergleich(spiele, von, bis):
    """Scheine mit 2, 3, 4 oder 5 Favoriten aus denselben fünf Kernspielen, nur zum Vergleich: alle möglichen Scheine jeder Größe an Tagen mit fünf Kernspielen, nur echte Quoten."""
    W, aus = Werte(), {n: [] for n in (2, 3, 4, 5)}
    for d, l in nach_tag(spiele).items():
        if von <= d <= bis and len(kern := kernspiele(W, l, 0)[:5]) == 5:
            erg = {(x["land"], x["heim"], x["gast"]): x for x in l}
            w = [k["q"]["1X2".index(k["fav"])] * treffer({"m": "1X2", "l": None, "t": k["fav"]}, erg[(k["land"], k["heim"], k["gast"])]) for k in kern]
            for n, z in aus.items():
                z += [math.prod(c) * EINSATZ for c in itertools.combinations(w, n)]
        for x in l:
            W.lernen(x)
    return [{"n": n, "scheine": len(z), "gew": sum(x > 0 for x in z), "einsatz": EINSATZ * len(z), "zurueck": round(sum(z), 2), "max": round(max(z, default=0))} for n, z in aus.items()]


def nach_paarung(spiele):
    e = {}
    for s in spiele:
        e.setdefault((s["land"], s["heim"], s["gast"]), []).append(s)
    return e


def festschreiben(tage, W, kommend, jetzt):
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
        kern = [] if tag.get("s") else kernspiele(W, offen)
        for art, f in (("s", lambda: scheine(kern)), ("w", lambda: wertwetten(W, offen)), ("z", lambda: zeugenwetten(W, offen))):
            if not tag.get(art) and (l := f()):
                if art == "s":
                    tag["k"], tag["c"] = kern, chancen(kern, l)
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
    aus = {"stand": jetzt.strftime("%Y-%m-%dT%H:%MZ"), "start": START, "ende": ENDE, "regeln": REGELN, "matrix": M.tabelle(), "arten": WETTARTEN}
    code = os.environ.get("SEITEN_CODE", "")
    if code:
        tage = tipps_lesen(datei, code)
        with open(os.path.join(daten, "kommende.json"), encoding="utf-8") as fh:
            kommend = von_hand(json.load(fh)["spiele"], os.path.join(os.path.dirname(os.path.abspath(datei)), "spiele_von_hand.json"))
        fertig, neu = abrechnen(tage, erg, heute), festschreiben(tage, W, kommend, jetzt)
        if neu or fertig:
            tipps_schreiben(datei, code, tage)
        aus["live"], aus["wLive"] = bilanz(tage), wert_bilanz(tage)
        aus["zLive"] = wert_bilanz(tage, "z")
        aus["zTipps"] = [x for d in sorted(tage, reverse=True) for x in tage[d].get("z", [])][:30]
        aus["berichte"], aus["schema"] = berichte(tage), schema(tage)
        aus["var"] = varianten(spiele, REGELN[-1]["d"], ENDE)
        aus["gr"] = groessen_vergleich(spiele, REGELN[-1]["d"], ENDE)
        aus["tage"] = [{"d": d, **tage[d], "s": [{**s, "i": iddaa_schein(s)} for s in tage[d]["s"]]} for d in sorted(tage, reverse=True)[:30]]
        print(f"Oto-Kupon: {neu} Scheine und Einzelwetten neu festgeschrieben, {fertig} Tipps abgerechnet, {len(tage)} Tage gesamt")
        print("BERICHT", json.dumps({"stand": aus["stand"], "woche": aus["berichte"]["wochen"][:2], "monat": aus["berichte"]["monate"][:2],
                                     "gesamt": aus["berichte"]["gesamt"], "schema": aus["schema"], "rollen": aus["live"]["rollen"], "strategien": aus["live"]["strategien"], "varianten": aus["var"], "groessen": aus["gr"], "zeuge": aus["zLive"]}, ensure_ascii=False))      # nur Summen: Das Protokoll ist öffentlich
    else:
        print("SEITEN_CODE fehlt: keine Oto-Kupons")
    with open(os.path.join(daten, "oto.json"), "w", encoding="utf-8") as fh:
        json.dump(aus, fh, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:4])
