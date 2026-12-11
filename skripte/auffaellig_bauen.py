"""Sucht statistisch auffällige Spiele und Muster im Spielarchiv (für die Seite „Auffällige Spiele").
Aufruf: python auffaellig_bauen.py <archiv.json> <Matches.csv> <faelle.json> <ziel.json> [meldungen.json]

Wichtig: „auffällig" heißt nur, dass etwas seltener passiert ist, als die Schlussquoten erwarten ließen.
Das ist KEIN Beweis für Manipulation. Bei Tausenden Spielen, Vereinen und Schiedsrichtern weicht immer
jemand zufällig stark ab. Darum zeigen wir überall: Anzahl Spiele, erwartet, beobachtet und einen
z-Wert (wie viele Standardabweichungen über dem Erwarteten).

Grundlage je Spiel: Schlussquoten 1X2 → Wahrscheinlichkeiten (Buchmacher-Marge herausgerechnet).
"""
import collections, csv, datetime, json, math, os, sys

ARCHIV, MATCHES, FAELLE, ZIEL = sys.argv[1:5]
MELD = sys.argv[5] if len(sys.argv) > 5 else None

A = json.load(open(ARCHIV, encoding="utf-8"))
S, N = A["s"], A["n"]
VEREINE, LAENDER, SCHIRIS, LIG = A["vereine"], A["laender"], A["schiris"], A["lig"]

heute = datetime.date.today()
AB_5J = (heute - datetime.timedelta(days=5 * 365)).isoformat()
AB_1J = (heute - datetime.timedelta(days=365)).isoformat()


def liga_name(land, liga):
    return LIG.get(land, {}).get(str(liga), f"{liga}. Liga")


def wahrsch(q1, qx, q2):
    if not (q1 and qx and q2) or min(q1, qx, q2) <= 1.0:
        return None
    r = [1 / q1, 1 / qx, 1 / q2]
    s = sum(r)
    return [x / s for x in r]


# ---------- 1) alle Spiele mit Quoten einlesen ----------
spiele = []
for i in range(N):
    th, ta = S["toreH"][i], S["toreA"][i]
    p = wahrsch(S["quote1"][i], S["quoteX"][i], S["quote2"][i])
    if th is None or ta is None or p is None:
        continue
    g = dict(i=i, d=S["datum"][i], land=LAENDER[S["land"][i]] if S["land"][i] >= 0 else "?", liga=S["liga"][i],
             h=S["heim"][i], a=S["gast"][i], th=th, ta=ta, hh=S["htH"][i], ha=S["htA"][i], p=p,
             q=(S["quote1"][i], S["quoteX"][i], S["quote2"][i]), o25=S["o25"][i], u25=S["u25"][i], sr=S["schiri"][i],
             ec=[S["eckenH"][i], S["eckenA"][i]], ge=[S["gelbH"][i], S["gelbA"][i]], ro=[S["rotH"][i], S["rotA"][i]],
             sch=[S["schuesseH"][i], S["schuesseA"][i]], at=[S["aufsTorH"][i], S["aufsTorA"][i]])
    g["erg"] = 0 if th > ta else 1 if th == ta else 2
    spiele.append(g)
print("Spiele mit Quoten:", len(spiele))


def fav_info(g):
    """Favorit (0 = Heim, 2 = Gast) und seine Wahrscheinlichkeit."""
    f = 0 if g["p"][0] >= g["p"][2] else 2
    return f, g["p"][f]


def pause_hinten(g, f):
    if g["hh"] is None or g["ha"] is None:
        return None
    return g["hh"] < g["ha"] if f == 0 else g["ha"] < g["hh"]


# ---------- 2) Grundwerte: Favorit liegt zur Pause hinten ----------
STUFEN = [(0.50, 0.60), (0.60, 0.70), (0.70, 0.80), (0.80, 1.01)]
def stufe(pf):
    for k, (lo, hi) in enumerate(STUFEN):
        if lo <= pf < hi:
            return k
    return None


basis = [collections.Counter() for _ in STUFEN]  # n, hinten, hinten_gewinnt
for g in spiele:
    f, pf = fav_info(g)
    k = stufe(pf)
    if k is None:
        continue
    h = pause_hinten(g, f)
    if h is None:
        continue
    b = basis[k]
    b["n"] += 1
    if h:
        b["hinten"] += 1
        if g["erg"] == f:
            b["dreht"] += 1
        elif g["erg"] == 1:
            b["remis"] += 1
basis_tab = []
for (lo, hi), b in zip(STUFEN, basis):
    basis_tab.append(dict(von=round(lo * 100), bis=min(100, round(hi * 100)), n=b["n"],
                          hinten=b["hinten"], dreht=b["dreht"], remis=b["remis"]))
# Rate „Favorit liegt hinten und gewinnt noch" je Stufe (für erwartete Werte)
RATE_DREHT = [b["dreht"] / b["n"] if b["n"] else 0 for b in basis]


# ---------- 3) Muster je Verein / Schiedsrichter / Liga (letzte 5 Jahre) ----------
def z(beob, erw, var):
    return (beob - erw) / math.sqrt(var) if var > 0 else 0.0


# Karten je Liga (letzte 5 Jahre): Mittelwert und Streuung, um Vereine/Schiedsrichter zu vergleichen
def karten(g):
    if g["ge"][0] is None or g["ge"][1] is None:
        return None
    return g["ge"][0] + g["ge"][1] + (g["ro"][0] or 0) + (g["ro"][1] or 0)

_kl = collections.defaultdict(list)
for g in spiele:
    if g["d"] >= AB_5J and karten(g) is not None:
        _kl[(g["land"], g["liga"])].append(karten(g))
KARTEN_LIGA = {k: (sum(v) / len(v), max(1e-6, sum(x * x for x in v) / len(v) - (sum(v) / len(v)) ** 2))
               for k, v in _kl.items() if len(v) >= 200}


class Zaehler:
    __slots__ = ("n", "ue_b", "ue_e", "ue_v", "dr_b", "dr_e", "dr_v", "nh", "ka_b", "ka_e", "ka_v", "nk")

    def __init__(self):
        self.n = 0
        self.ue_b = self.ue_e = self.ue_v = 0.0   # Überraschungen: Ausgang mit < 20 % Wahrscheinlichkeit
        self.dr_b = self.dr_e = self.dr_v = 0.0   # Favorit hinten zur Pause und gewinnt noch
        self.nh = 0
        self.ka_b = self.ka_e = self.ka_v = 0.0   # Karten (gelb + rot) gegen den Liga-Schnitt
        self.nk = 0

    def add(self, g):
        self.n += 1
        for k in range(3):
            pk = g["p"][k]
            if pk < 0.20:
                self.ue_e += pk
                self.ue_v += pk * (1 - pk)
                if g["erg"] == k:
                    self.ue_b += 1
        f, pf = fav_info(g)
        s = stufe(pf)
        if s is not None and g["hh"] is not None:
            r = RATE_DREHT[s]
            self.nh += 1
            self.dr_e += r
            self.dr_v += r * (1 - r)
            if pause_hinten(g, f) and g["erg"] == f:
                self.dr_b += 1
        kl = KARTEN_LIGA.get((g["land"], g["liga"]))
        k = karten(g)
        if kl and k is not None:
            self.nk += 1
            self.ka_b += k
            self.ka_e += kl[0]
            self.ka_v += kl[1]

    def aus(self):
        return dict(n=self.n, ueB=int(self.ue_b), ueE=round(self.ue_e, 1), ueZ=round(z(self.ue_b, self.ue_e, self.ue_v), 2),
                    nh=self.nh, drB=int(self.dr_b), drE=round(self.dr_e, 1), drZ=round(z(self.dr_b, self.dr_e, self.dr_v), 2),
                    nk=self.nk, kaB=round(self.ka_b / self.nk, 2) if self.nk else None, kaE=round(self.ka_e / self.nk, 2) if self.nk else None,
                    kaZ=round(z(self.ka_b, self.ka_e, self.ka_v), 2))


verein, schiri, liga = collections.defaultdict(Zaehler), collections.defaultdict(Zaehler), collections.defaultdict(Zaehler)
for g in spiele:
    if g["d"] < AB_5J:
        continue
    verein[(g["h"], g["land"])].add(g)
    verein[(g["a"], g["land"])].add(g)
    if g["sr"] is not None and g["sr"] >= 0:
        schiri[g["sr"]].add(g)
    liga[(g["land"], g["liga"])].add(g)


def rangliste(d, name, min_n, feld_z, top=25):
    zeilen = []
    for k, c in d.items():
        if c.n < min_n:
            continue
        x = c.aus()
        x.update(name(k))
        zeilen.append(x)
    zeilen.sort(key=lambda x: -x[feld_z])
    return zeilen[:top], len(zeilen)


def v_name(k):
    return dict(name=VEREINE[k[0]] if k[0] >= 0 else "?", land=k[1])


def grenze(anzahl):
    """z-Wert, den bei so vielen Prüfungen der größte Zufallswert nur in 5 % der Fälle überschreitet."""
    a = 0.05 / max(anzahl, 1)
    lo, hi = 0.0, 10.0
    for _ in range(60):
        m = (lo + hi) / 2
        if 0.5 * math.erfc(m / math.sqrt(2)) > a:
            lo = m
        else:
            hi = m
    return round(hi, 2)


ranglisten = {}
for feld in ("ueZ", "drZ", "kaZ"):
    ranglisten["verein_" + feld], nv = rangliste(verein, v_name, 60, feld)
    ranglisten["schiri_" + feld], ns = rangliste(schiri, lambda k: dict(name=SCHIRIS[k]), 40, feld)
# Beobachtungsliste: Vereine/Schiedsrichter, bei denen mindestens ein Muster klar über dem Erwarteten liegt (z ≥ 2,5)
GRUND = {"ueZ": "ue", "drZ": "dr", "kaZ": "ka"}  # Texte stehen übersetzt in auffaellig.js
def beobachten(d, name, min_n, top):
    aus = []
    for k, c in d.items():
        if c.n < min_n:
            continue
        x = c.aus()
        gr = [[GRUND[f], x[f]] for f in ("ueZ", "drZ", "kaZ") if x[f] >= 2.5]
        if gr:
            x.update(name(k))
            x["gruende"] = sorted(gr, key=lambda y: -y[1])
            x["zmax"] = max(y[1] for y in gr)
            aus.append(x)
    aus.sort(key=lambda x: -x["zmax"])
    return aus[:top]
beob_vereine = beobachten(verein, v_name, 60, 25)
beob_schiris = beobachten(schiri, lambda k: dict(name=SCHIRIS[k]), 40, 10)

ligen = []
for (land, lg), c in liga.items():
    if c.n < 150:
        continue
    x = c.aus()
    x.update(land=land, liga=liga_name(land, lg))
    ligen.append(x)
ligen.sort(key=lambda x: -x["ueZ"])


# ---------- 4) „Lücken": wo lagen die Schlussquoten in den letzten 5 Jahren daneben? ----------
# Gewinn bei 1 Punkt Einsatz auf jeden Tipp einer Art (Schlussquote). Negativ = Buchmacher gewinnt.
def markt_pruefen(spiele_liste):
    m = collections.defaultdict(lambda: [0, 0, 0.0])  # n, treffer, gewinn
    for g in spiele_liste:
        f, pf = fav_info(g)
        u = 2 - f
        tipps = [("1", 0, g["q"][0]), ("X", 1, g["q"][1]), ("2", 2, g["q"][2]),
                 ("fav", f, g["q"][f]), ("out", u, g["q"][u])]
        for name, k, q in tipps:
            x = m[name]
            x[0] += 1
            if g["erg"] == k:
                x[1] += 1
                x[2] += q - 1
            else:
                x[2] -= 1
        if g["o25"] and g["u25"]:
            ue = g["th"] + g["ta"] > 2.5
            for name, tr, q in (("o25", ue, g["o25"]), ("u25", not ue, g["u25"])):
                x = m[name]
                x[0] += 1
                x[1] += tr
                x[2] += (q - 1) if tr else -1
    return m


# Quelle: Club-Football-Match-Data direkt (Ergebnis und Quoten stehen in derselben Zeile, also ohne Zuordnungsfehler)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ligen import DIV  # noqa: E402

def zahl(x):
    try:
        v = float(x)
        return v if v > 1.0 else None
    except (TypeError, ValueError):
        return None

proliga = collections.defaultdict(list)
for r in csv.DictReader(open(MATCHES, encoding="utf-8")):
    if r["Division"] not in DIV or r["MatchDate"] < AB_5J or r["FTHome"] == "":
        continue
    p = wahrsch(zahl(r["OddHome"]), zahl(r["OddDraw"]), zahl(r["OddAway"]))
    if p is None:
        continue
    th, ta = int(float(r["FTHome"])), int(float(r["FTAway"]))
    land, lg, _ = DIV[r["Division"]]
    proliga[(land, lg)].append(dict(p=p, q=(zahl(r["OddHome"]), zahl(r["OddDraw"]), zahl(r["OddAway"])),
                                    th=th, ta=ta, erg=0 if th > ta else 1 if th == ta else 2,
                                    o25=zahl(r["Over25"]), u25=zahl(r["Under25"])))
luecken = []
for (land, lg), lst in proliga.items():
    if len(lst) < 300:
        continue
    for name, (n, tr, gw) in markt_pruefen(lst).items():
        if n < 300:
            continue
        roi = gw / n
        qd = (gw + n) / tr if tr else 0  # mittlere Quote der Treffer
        se = math.sqrt(max(tr / n * (1 - tr / n), 1e-9)) * max(qd, 1) / math.sqrt(n)
        luecken.append(dict(land=land, liga=liga_name(land, lg), markt=name, n=n, treffer=round(100 * tr / n, 1),
                            quote=round(qd, 2), roi=round(100 * roi, 1), z=round(roi / se, 2) if se else 0))
luecken.sort(key=lambda x: -x["roi"])


# ---------- 5) einzelne auffällige Spiele der letzten 12 Monate: hohe Quote auf das, was wirklich kam ----------
# 1X2: echte Schlussquote. Halbzeit/Endstand und genaues Ergebnis: Quoten haben wir nicht, darum GESCHÄTZT
# aus der Häufigkeit bei ähnlich starken Favoriten seit 2000 (faire Quote = 1 / Häufigkeit, ohne Buchmacher-Marge).
def eimer(g):
    return max(-9, min(9, round((g["p"][0] - g["p"][2]) * 10)))

def htft(hh, ha, th, ta):
    z = lambda a, b: "1" if a > b else "X" if a == b else "2"
    return z(hh, ha) + "/" + z(th, ta)

def score_key(th, ta):
    return f"{min(th, 6)}:{min(ta, 6)}"

hf_n, hf_c = collections.Counter(), collections.Counter()
sc_n, sc_c = collections.Counter(), collections.Counter()
for g in spiele:
    e = eimer(g)
    sc_n[e] += 1
    sc_c[(e, score_key(g["th"], g["ta"]))] += 1
    if g["hh"] is not None and g["ha"] is not None:
        hf_n[e] += 1
        hf_c[(e, htft(g["hh"], g["ha"], g["th"], g["ta"]))] += 1

def fair(c, n, deckel):
    # sehr seltene Ausgänge: mindestens 5 Fälle annehmen, und nicht höher als ein Buchmacher-Höchstwert
    return min(round(n / max(c, 5), 1), deckel)

# Weitere Werte: Häufigkeit je Liga (letzte 5 Jahre) → „wie selten war das?" → geschätzte faire Quote.
def summe(x):
    return None if x[0] is None or x[1] is None else x[0] + x[1]

WERTE = {  # Name: Funktion, die eine Zahl liefert (oder None)
    "rot": lambda g: summe(g["ro"]),
    "karten": lambda g: None if summe(g["ge"]) is None else summe(g["ge"]) + (summe(g["ro"]) or 0),
    "ecken": lambda g: summe(g["ec"]),
    "tore2hz": lambda g: None if g["hh"] is None or g["ha"] is None else g["th"] + g["ta"] - g["hh"] - g["ha"],
    "tore": lambda g: g["th"] + g["ta"],
}
vert = collections.defaultdict(collections.Counter)  # (wert, land, liga) -> Counter(zahl)
for g in spiele:
    if g["d"] < AB_5J:
        continue
    for w, f in WERTE.items():
        v = f(g)
        if v is not None:
            vert[(w, g["land"], g["liga"])][v] += 1

def tail_quote(w, g, v, oben=True):
    c = vert[(w, g["land"], g["liga"])]
    n = sum(c.values())
    if n < 200:
        return None
    k = sum(x for z, x in c.items() if (z >= v if oben else z <= v))
    return min(round(n / max(k, 3), 1), 500)

# Gewinner mit viel weniger Torschüssen: wie oft gewinnt ein Team mit höchstens einem Drittel der Schüsse?
GRENZE_ERG = 30.0
einzel = []
for g in spiele:
    if g["d"] < AB_1J:
        continue
    ev = []  # [Kürzel, Text, Quote, geschätzt?]
    e = eimer(g)
    q_erg = g["q"][g["erg"]]
    if q_erg:
        ev.append(["1x2", ("1", "X", "2")[g["erg"]], q_erg, 0])
    if g["hh"] is not None and g["ha"] is not None and hf_n[e]:
        hf = htft(g["hh"], g["ha"], g["th"], g["ta"])
        ev.append(["htft", hf, fair(hf_c[(e, hf)], hf_n[e], 150), 1])
    ev.append(["erg", f"{g['th']}:{g['ta']}", fair(sc_c[(e, score_key(g["th"], g["ta"]))], sc_n[e], 250), 1])
    v = WERTE["rot"](g)
    if v:
        ev.append(["rot", v, tail_quote("rot", g, v), 1])
    v = WERTE["karten"](g)
    if v is not None:
        ev.append(["karten", v, tail_quote("karten", g, v), 1])
        ev.append(["karten", -v, tail_quote("karten", g, v, False), 1])  # negativ = „nur so wenige“
    v = WERTE["ecken"](g)
    if v is not None:
        ev.append(["ecken", v, tail_quote("ecken", g, v), 1])
        ev.append(["ecken", -v, tail_quote("ecken", g, v, False), 1])
    v = WERTE["tore2hz"](g)
    if v is not None and v >= 3:
        ev.append(["tore2hz", v, tail_quote("tore2hz", g, v), 1])
    v = WERTE["tore"](g)
    if v >= 5:
        ev.append(["tore", v, tail_quote("tore", g, v), 1])
    sh = g["sch"]
    if None not in sh and g["erg"] != 1:
        w, l = (0, 1) if g["erg"] == 0 else (1, 0)
        if sh[l] >= 10 and sh[w] * 3 <= sh[l]:
            ev.append(["schuesse", [sh[w], sh[w] + sh[l]], None, 1])
    # nur behalten, was eine Quote von mindestens 5 hätte (Ergebnis: ab 30, sonst ist fast jedes Spiel dabei)
    ev = [x for x in ev if (x[2] is None) or (x[2] >= (GRENZE_ERG if x[0] == "erg" else 5))]
    ev = [x for x in ev if x[2] is not None or x[0] == "schuesse"]
    if not ev:
        continue
    einzel.append(dict(d=g["d"], land=g["land"], liga=liga_name(g["land"], g["liga"]),
                       h=VEREINE[g["h"]], a=VEREINE[g["a"]], ht=[g["hh"], g["ha"]], ft=[g["th"], g["ta"]],
                       q=list(g["q"]), ev=ev, top=max((x[2] or 0) for x in ev),
                       sr=SCHIRIS[g["sr"]] if g["sr"] is not None and g["sr"] >= 0 else None))
einzel.sort(key=lambda x: -x["top"])
einzel = einzel[:4000]
grenzen = dict(erg=GRENZE_ERG)


# ---------- 5b) Quotenbewegung: frühe Quote gegen Schlussquote (football-data.co.uk, roh/fd) ----------
# football-data speichert pro Spiel zwei Stände: früh (meist Freitag bzw. Dienstag vor dem Spieltag) und kurz vor Anpfiff.
# Wird eine Quote deutlich kürzer (z. B. 3,50 → 2,00), kam viel Geld auf diesen Tipp. Das ist meist eine Nachricht
# (Aufstellung, Verletzung, Motivation), kann aber auch Insiderwissen sein. Wir zeigen beides neutral.
import glob
from ligen import DIV
FD = os.path.join(os.path.dirname(os.path.abspath(MATCHES)), "fd")
BEW_AB = 1.25          # Quote mindestens um 20 % gefallen (früh ÷ spät ≥ 1,25)
def fq(r, k):
    try:
        v = float(r.get(k) or "")
        return v if v > 1.0 else None
    except ValueError:
        return None
def fd_datum(x):
    try:
        d, m, y = x.split("/")
        return f"{int(y) + (2000 if len(y) == 2 else 0):04d}-{int(m):02d}-{int(d):02d}"
    except ValueError:
        return None
bew_spiele, bew_stufen = [], collections.defaultdict(lambda: [0, 0, 0.0, 0.0, 0.0, 0.0, 0.0])
bew_n = 0
import unicodedata
def norm_name(x):
    x = unicodedata.normalize("NFKD", x.replace("ı", "i")).encode("ascii", "ignore").decode().lower()
    return "".join(ch for ch in x if ch.isalnum())
VISIER = {(norm_name(v["name"]), v["land"]) for v in beob_vereine}
bew_gast = {}   # (Datum, Heim normiert) -> (frühe, späte Quote Auswärtssieg)
for fn in sorted(glob.glob(os.path.join(FD, "*.csv")) + glob.glob(FD + "_unten/*.csv")):
    div = os.path.basename(fn).split("_")[0]
    if div not in DIV:
        continue
    land, _, ligan = DIV[div]
    try:
        zeilen = list(csv.DictReader(open(fn, encoding="utf-8-sig", errors="ignore")))
    except Exception:
        continue
    for r in zeilen:
        d = fd_datum(r.get("Date", ""))
        if not d or r.get("FTR") not in ("H", "D", "A"):
            continue
        th, ta = int(r["FTHG"]), int(r["FTAG"])
        maerkte = []
        fr = [fq(r, k) for k in ("AvgH", "AvgD", "AvgA")]; sp = [fq(r, k) for k in ("AvgCH", "AvgCD", "AvgCA")]
        if None in fr or None in sp:
            fr = [fq(r, k) for k in ("B365H", "B365D", "B365A")]; sp = [fq(r, k) for k in ("B365CH", "B365CD", "B365CA")]
        if None not in fr and None not in sp:
            pf, ps = wahrsch(*fr), wahrsch(*sp)
            erg = "HDA".index(r["FTR"])
            bew_gast[(d, norm_name(r["HomeTeam"]))] = (fr[2], sp[2])
            maerkte += [("1x2", "1X2"[k], fr[k], sp[k], pf[k], ps[k], erg == k) for k in range(3)]
        fo, fu, so, su = fq(r, "Avg>2.5"), fq(r, "Avg<2.5"), fq(r, "AvgC>2.5"), fq(r, "AvgC<2.5")
        if fo and fu and so and su:
            ufr, usp = 1 / fo + 1 / fu, 1 / so + 1 / su
            maerkte += [("ou", "o", fo, so, 1 / fo / ufr, 1 / so / usp, th + ta > 2), ("ou", "u", fu, su, 1 / fu / ufr, 1 / su / usp, th + ta < 3)]
        if not maerkte:
            continue
        bew_n += 1
        for m in maerkte:
            v = m[2] / m[3]
            stufe_b = 3 if v >= 1.6 else 2 if v >= 1.4 else 1 if v >= BEW_AB else 0 if v >= 1.1 else None
            if stufe_b is not None:
                e = bew_stufen[(m[0], stufe_b)]
                e[0] += 1; e[1] += m[6]; e[2] += m[5]; e[3] += m[4]
                e[4] += (m[3] - 1) if m[6] else -1; e[5] += m[5] * (1 - m[5]); e[6] += (m[2] - 1) if m[6] else -1
        best = max(maerkte, key=lambda m: m[2] / m[3])
        if best[2] / best[3] >= BEW_AB:
            h, a = r["HomeTeam"], r["AwayTeam"]
            bew_spiele.append(dict(d=d, land=land, liga=ligan, h=h, a=a, ft=[th, ta],
                                   ht=[int(r["HTHG"]), int(r["HTAG"])] if (r.get("HTHG") or "").isdigit() and (r.get("HTAG") or "").isdigit() else [None, None],
                                   m=best[0], tipp=best[1], fr=round(best[2], 2), sp=round(best[3], 2), ok=bool(best[6]),
                                   vis=[(norm_name(h), land) in VISIER, (norm_name(a), land) in VISIER]))
bew_spiele.sort(key=lambda x: x["d"], reverse=True)
NAMEN_STUFE = {0: [1.1, 1.25], 1: [1.25, 1.4], 2: [1.4, 1.6], 3: [1.6, None]}
bewegung = dict(n=bew_n, spiele=bew_spiele[:3000], ab=BEW_AB, stufen=[
    dict(m=m, von=NAMEN_STUFE[b][0], bis=NAMEN_STUFE[b][1], n=e[0], treffer=round(100 * e[1] / e[0], 1),
         spaet=round(100 * e[2] / e[0], 1), frueh=round(100 * e[3] / e[0], 1), roi=round(100 * e[4] / e[0], 1), roiFrueh=round(100 * e[6] / e[0], 1),
         z=round((e[1] - e[2]) / math.sqrt(e[5]), 1) if e[5] > 0 else 0.0)
    for (m, b), e in sorted(bew_stufen.items()) if e[0]])
print(f"Quotenbewegung: {bew_n} Spiele mit früher und später Quote, {len(bew_spiele)} mit starker Bewegung")


# ---------- 5c) Muster aus dem öffentlichen Sportradar-Bericht (letzte 12 Monate) ----------
# Bericht „Integrity in Action 2025": häufigste Arten verdächtiger Fußballspiele sind kombinierte Ergebnis-Szenarien
# (41 %) und Tore „über" (26 %); 57 % der Fälle lagen in der 1. und 2. Liga. Wir markieren neutral:
#   fh = Favorit gewinnt mit 3+ Toren Vorsprung und es fallen 4+ Tore (geschätzte faire Quote je Favoritenstärke)
#   ag = Quote auf Auswärtssieg ist vor dem Spiel um mindestens 20 % gefallen (nur wo es frühe Quoten gibt)
FH_RAND, FH_TORE = 3, 4
def fav_hoch(g):
    f, _ = fav_info(g)
    d = (g["th"] - g["ta"]) if f == 0 else (g["ta"] - g["th"])
    return d >= FH_RAND and g["th"] + g["ta"] >= FH_TORE
fhn, fhc = collections.Counter(), collections.Counter()
for g in spiele:
    e = eimer(g)
    fhn[e] += 1
    fhc[e] += fav_hoch(g)
muster = []
for g in spiele:
    if g["d"] < AB_1J:
        continue
    fh = fav_hoch(g)
    ag = bew_gast.get((g["d"], norm_name(VEREINE[g["h"]] if g["h"] >= 0 else "")))
    ag_ok = ag is not None and ag[0] / ag[1] >= BEW_AB
    if not (fh or ag_ok):
        continue
    f, _ = fav_info(g)
    e = eimer(g)
    muster.append(dict(d=g["d"], land=g["land"], liga=liga_name(g["land"], g["liga"]), st=g["liga"],
                       h=VEREINE[g["h"]] if g["h"] >= 0 else "?", a=VEREINE[g["a"]] if g["a"] >= 0 else "?",
                       ht=[g["hh"], g["ha"]], ft=[g["th"], g["ta"]], q=list(g["q"]), fav=f,
                       fh=fair(fhc[e], fhn[e], 150) if fh else None,
                       ag=[round(ag[0], 2), round(ag[1], 2)] if ag_ok else None))
muster.sort(key=lambda x: x["d"], reverse=True)
print(f"Sportradar-Muster: {sum(1 for x in muster if x['fh'])} Favorit hoch + viele Tore, {sum(1 for x in muster if x['ag'])} Auswärtsquote stark gefallen")

# ---------- 6) öffentlich dokumentierte Fälle + aktuelle Meldungen ----------
faelle = json.load(open(FAELLE, encoding="utf-8"))
# genannte Spiele im Archiv suchen und Ergebnis + Schlussquoten anhängen
import unicodedata
def norm(x):
    x = unicodedata.normalize("NFKD", x.replace("ı", "i")).encode("ascii", "ignore").decode().lower()
    return "".join(ch for ch in x if ch.isalnum())
VNR = collections.defaultdict(set)
for k, v in enumerate(VEREINE):
    VNR[norm(v)].add(k)
for f in faelle.get("faelle", []):
    for sp in f.get("spiele", []):
        h, a = VNR.get(norm(sp["h"]), set()), VNR.get(norm(sp["a"]), set())
        for i in range(N):
            if S["heim"][i] in h and S["gast"][i] in a and sp["von"] <= S["datum"][i] <= sp["bis"]:
                sp.update(d=S["datum"][i], ht=[S["htH"][i], S["htA"][i]], ft=[S["toreH"][i], S["toreA"][i]],
                          q=[S["quote1"][i], S["quoteX"][i], S["quote2"][i]])
                break
meldungen = []
if MELD and os.path.exists(MELD):
    try:
        meldungen = json.load(open(MELD, encoding="utf-8"))
    except Exception as e:
        print("Meldungen nicht lesbar:", e)

out = dict(beobVereine=beob_vereine, beobSchiris=beob_schiris, grenzenEinzel=grenzen, grenzeVerein=grenze(nv), grenzeSchiri=grenze(ns), grenzeLiga=grenze(len(ligen)), grenzeMarkt=grenze(len(luecken)),
           stand=heute.isoformat(), ab5j=AB_5J, ab1j=AB_1J, nSpiele=len(spiele), basis=basis_tab,
           ranglisten=ranglisten, nVereine=nv, nSchiris=ns, ligen=ligen, luecken=luecken, einzel=einzel,
           faelle=faelle, meldungen=meldungen, bewegung=bewegung, muster=muster[:3000])
txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open(ZIEL, "w", encoding="utf-8").write(txt)
print(f"Auffällig: {len(einzel)} Einzelspiele, {len(luecken)} Markt-Werte, {len(faelle.get('faelle', []))} Fälle, "
      f"{len(meldungen)} Meldungen, {len(txt) / 1e3:.0f} kB")
