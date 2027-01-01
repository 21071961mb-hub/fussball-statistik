"""Tests mit erfundenen Daten. Aufruf: python -m unittest discover -s tests"""
import datetime, os, random, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "skripte"))
import oto_kupon as O

UTC = datetime.timezone.utc


def welt(n=14):
    """Zwei Ligen-Runden mit n Vereinen, damit jeder Verein genug Spiele hat."""
    r, W, M = random.Random(1), O.Werte(), O.Matrix()
    for runde in range(20):
        l = []
        for i in range(0, n, 2):
            th, ta = r.randint(0, 3), r.randint(0, 2)
            l.append({"div": "T1", "land": "Türkei", "heim": f"V{(i + runde) % n}", "gast": f"V{(i + 1 + runde) % n}", "th": th, "ta": ta, "hh": min(th, 1), "ha": 0,
                      "eh": r.randint(2, 9), "ea": r.randint(1, 8), "q1": 2.1, "qX": 3.3, "q2": 3.4, "o25": 1.9, "u25": 1.9})
        O.tag_lernen(W, M, l)
    return W, M


def kommend(n=14, zeit="2027-01-02T17:00Z", land="Türkei"):
    return [{"id": f"{zeit}|{i}", "datum": zeit[:10], "zeit": zeit, "land": land, "liga": 1, "ligaName": "Süper Lig", "div": "T1", "heim": f"V{i}", "gast": f"V{i + 1}",
             "q1": 2.1, "qX": 3.3, "q2": 3.4, "o25": 1.9, "u25": 1.9} for i in range(0, n, 2)]


FRUEH, ABEND = datetime.datetime(2027, 1, 2, 4, 0, tzinfo=UTC), datetime.datetime(2027, 1, 1, 20, 11, tzinfo=UTC)


class Scheine(unittest.TestCase):
    def setUp(self):
        self.W, self.M = welt()

    def test_scheine_fest(self):
        """Abends für den nächsten Tag: 10 Scheine nach dem Schema, danach nie wieder geändert"""
        tage = {}
        self.assertEqual(O.festschreiben(tage, self.W, kommend(6), ABEND), 10)
        t = tage["2027-01-02"]
        self.assertEqual(["".join(x["r"] for x in s["legs"]) for s in t["s"]], ["GG"] * 3 + ["GGG", "GGT", "GGE", "GXG", "GGX", "GGU", "GGJ"])
        self.assertEqual("".join(s["r"] for s in t["s"]), "SSSSNNMMRJ")
        for s in t["s"]:
            self.assertEqual((s["e"], s["sys"], len({x["heim"] for x in s["legs"]})), (100, [s["n"]], s["n"]))
            self.assertTrue(all(x["echt"] == (x["m"] in ("1X2", "OU")) for x in s["legs"]))
        self.assertTrue(0 < t["c"]["null"] < 1 and 0 < t["c"]["plus"] < 1 - t["c"]["null"] + 1e-9)
        self.assertEqual(O.festschreiben(tage, self.W, kommend(6), FRUEH), 0)
        for n in (4, 5, 6):                                # mit 4 bis 6 Kernspielen: wieder 10 Scheine, jedes Spiel kommt vor
            k = O.kernspiele(self.W, kommend(2 * n), 0)
            self.assertEqual({len(p) for _, m in O.SCHEMA[n] for p in m.split()}, {n})
            s = O.scheine(k)
            self.assertEqual((len(k), len(s), len({x["heim"] for y in s for x in y["legs"]}), O.chancen(k, s)["n"]), (n, 10, n, 9 ** n))

    def test_kernspiele(self):
        l = kommend()
        l[3] = {**l[3], "q1": 1.5, "qX": 4.2, "q2": 6.5}
        l[4] = {**l[4], "q1": 1.2, "qX": 7.0, "q2": 15.0}                        # zu kleine Quote, nur zum Auffüllen
        self.W.n.update({(a, "Türkei", x): 20 for a in ("tg", "t1", "ec") for x in ("Fenerbahçe", "Klein")})
        l.append({**l[0], "id": "x", "heim": "Klein", "gast": "Fenerbahçe", "q1": 3.4, "q2": 2.1})
        k = O.kernspiele(self.W, l, 0)
        self.assertEqual((k[0]["heim"], k[0]["fav"], k[1]["heim"], len(k)), ("V6", "1", "Klein", 6))       # nach Bewertung, großer Verein mit Zuschlag
        for x in k:
            self.assertAlmostEqual(sum(x["hf"]), 1, 2)
            self.assertAlmostEqual(x["hf"][0] + x["hf"][3] + x["hf"][6], x["p"][0], 2)      # .../1 zusammen = Heimsieg
        self.assertNotIn("V8", [x["heim"] for x in k])
        self.assertEqual(len(O.kernspiele(self.W, l)), 3)                        # weitere Spiele nur ab KERN_AB
        k = O.kernspiele(self.W, [l[4], l[0], l[1]])                             # nur zwei passende: mit dem nächstbesten auffüllen
        self.assertEqual([x.get("schwach") for x in k], [None, None, 1])
        self.assertEqual(len(O.scheine(k)), 10)

    def test_kein_schein(self):
        self.assertEqual(O.festschreiben({}, self.W, kommend(4), FRUEH), 0)                      # nur 2 Spiele
        self.assertEqual(O.festschreiben({}, self.W, kommend(land="Brasilien"), FRUEH), 0)       # nicht Europa
        self.assertEqual(O.festschreiben({}, self.W, kommend(), FRUEH.replace(hour=16, minute=45)), 0)  # zu kurz vor dem Anstoß
        self.assertEqual(O.festschreiben({}, self.W, kommend(), ABEND.replace(hour=15)), 0)      # nachmittags noch nicht für morgen
        self.assertEqual(O.festschreiben({}, self.W, kommend(zeit="2027-04-01T17:00Z"), datetime.datetime(2027, 4, 1, 4, tzinfo=UTC)), 0)  # Zeitraum vorbei

    def test_tuerkischer_tag(self):
        self.assertEqual(O.tr_tag({"zeit": "2027-01-02T20:59Z", "datum": "x"}), "2027-01-02")
        self.assertEqual(O.tr_tag({"zeit": "2027-01-02T21:00Z", "datum": "x"}), "2027-01-03")

    def test_wertwetten(self):
        ohne, mit = kommend(), [{**g, "m1": 2.2, "mX": 3.4, "m2": 3.5} for g in kommend()]
        self.assertEqual(O.wertwetten(self.W, ohne), [])                                                    # ohne beste Quote keine Wette
        gut = O.wertwetten(self.W, [{**g, "m1": 2.6} for g in mit])
        self.assertEqual({x["t"] for x in gut}, {"1"})
        self.assertTrue(all(x["p"] * x["q"] >= O.WERT_AB for x in gut) and len(gut) <= O.WERT_MAX)
        self.assertNotIn(9.0, [x["q"] for x in O.wertwetten(self.W, [{**g, "m1": 9.0} for g in mit])])     # Ausreißer
        tage = {"2027-01-02": {"s": [], "w": gut}}
        O.abrechnen(tage, {("Türkei", x["heim"], x["gast"]): [Abrechnung.E] for x in gut[:1]}, datetime.date(2027, 1, 3))
        b = O.wert_bilanz(tage)
        self.assertEqual((b["scheine"], b["gew"], b["einsatz"], b["zurueck"], b["offen"]), (1, 1, 20, 52.0, len(gut) - 1))

    def test_zeugenwetten(self):
        """Nur Tipps der Wert-Formel, denen auch die Wettbörse zustimmt. Scheine und Wert-Formel bleiben davon unberührt"""
        mit = [{**g, "m1": 2.6, "mX": 3.4, "m2": 3.5} for g in kommend()]
        self.assertEqual(O.zeugenwetten(self.W, mit), [])                                                   # ohne Börsenquote kein Tipp
        ja, nein = [{**g, "b1": 2.2, "bX": 3.5, "b2": 3.6} for g in mit], [{**g, "b1": 3.2, "bX": 3.4, "b2": 2.4} for g in mit]
        self.assertEqual(O.zeugenwetten(self.W, nein), [])
        self.assertEqual(O.zeugenwetten(self.W, [{**g, "div": "T2"} for g in ja]), [])                      # nicht geprüfte Liga
        gut = O.zeugenwetten(self.W, ja)
        self.assertEqual([(x["heim"], x["t"], x["q"]) for x in gut], [(x["heim"], x["t"], x["q"]) for x in O.wertwetten(self.W, ja)])
        a, b = {}, {}
        n = O.festschreiben(a, self.W, mit, ABEND)
        self.assertEqual(O.festschreiben(b, self.W, ja, ABEND), n + len(gut))
        self.assertEqual({k: v for k, v in b["2027-01-02"].items() if k != "z"}, a["2027-01-02"])
        self.assertEqual(O.bilanz(a), O.bilanz(b))
        e = {**Abrechnung.E, "zu": {"1": 2.0, "X": 3.5, "2": 4.0}}
        O.abrechnen(b, {("Türkei", gut[0]["heim"], gut[0]["gast"]): [e]}, datetime.date(2027, 1, 3))
        z = O.wert_bilanz(b, "z")
        self.assertEqual((z["scheine"], z["gew"], z["einsatz"], z["zurueck"], z["offen"]), (1, 1, 100, 260.0, len(gut) - 1))
        self.assertTrue(120 < z["schluss"][1] < 130)
        self.assertAlmostEqual(sum(O.ohne_marge([2.0, 3.5, 4.0])), 1)

    def test_ausgang(self):
        p = O.Werte().ausgang([0.6, 0.25, 0.15], "Türkei", "A", "B")
        self.assertAlmostEqual(sum(p), 1)
        self.assertGreater(p[0], 0.6)        # Favoriten gewinnen etwas öfter, als die Quote sagt


class Archiv(unittest.TestCase):
    def test_strategien(self):
        """Gespeicherte Strategien sind unverändert, lassen sich laden und geben Scheine. Die laufende ist genau das aktuelle Programm."""
        import hashlib, importlib.util, json
        ordner = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "strategien")
        with open(os.path.join(ordner, "strategien.json"), encoding="utf-8") as fh:
            liste = json.load(fh)["strategien"]
        W, M = welt()
        for s in liste:
            pfad = os.path.join(ordner, s["programm"])
            with open(pfad, "rb") as fh:
                self.assertEqual(hashlib.sha256(fh.read().replace(b"\r\n", b"\n")).hexdigest(), s["sha256"])
            spec = importlib.util.spec_from_file_location("alt_" + s["id"], pfad)
            alt = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(alt)
            tage = {}
            args = (W,) if s["id"] != "S1" else (W, M)
            self.assertGreater(alt.festschreiben(tage, *args, kommend(14), ABEND), 0)
            for k, v in s["einstellungen"].items():
                self.assertEqual(json.loads(json.dumps(getattr(alt, k), default=sorted)), v)
            if s["id"] == O.STRATEGIE:
                neu = {}
                O.festschreiben(neu, W, kommend(14), ABEND)
                self.assertEqual(neu, tage)


class Abrechnung(unittest.TestCase):
    E = {"datum": "2027-01-02", "th": 2, "ta": 1, "hh": 0, "ha": 0, "eh": 6, "ea": 4}

    def test_treffer(self):
        for m, l, t, soll in (("1X2", None, "1", 1), ("OU", 2.5, "O", 1), ("OU", 3.5, "O", 0), ("BTTS", None, "J", 1), ("H1", 0.5, "U", 1), ("H2", 1.5, "O", 1),
                              ("HR", None, "X", 1), ("HF", None, "X/1", 1), ("HF", None, "1/1", 0), ("EC", 9.5, "O", 1), ("EC", 10.5, "O", 0)):
            self.assertEqual(O.treffer({"m": m, "l": l, "t": t}, self.E), soll, (m, l, t))
        self.assertIsNone(O.treffer({"m": "EC", "l": 9.5, "t": "O"}, {**self.E, "eh": None}))

    def tag(self, *legs):
        return {"2027-01-02": {"s": [{"n": len(legs), "e": 100, "sys": [len(legs)], "legs": [
            {"land": "Türkei", "heim": h, "gast": "B", "datum": "2027-01-02", "m": "1X2", "l": None, "t": t, "p": 0.5, "pm": 0.5, "q": 2.0, "echt": True, "r": True} for h, t in legs]}]}}

    def test_grund(self):
        e = {**self.E, "q1": 2.0, "o25": 1.9, "zu": {"2": 3.0, "1": 2.2}, "q2": 2.9, "st": [6, 2], "rot": [0, 0]}
        def g(m, l, t, pm=0.4, **neu):
            x = {"m": m, "l": l, "t": t, "pm": pm, "ok": O.treffer({"m": m, "l": l, "t": t}, {**e, **neu})}
            O.nachher(x, {**e, **neu})
            return x.get("g")
        self.assertIsNone(g("1X2", None, "1"))                                       # richtig: kein Grund
        self.assertEqual(g("1X2", None, "2"), "risiko")
        self.assertEqual(g("1X2", None, "2", zu={"2": 3.4}), "markt")
        self.assertEqual(g("1X2", None, "2", rot=[0, 1]), "rot")
        self.assertEqual(g("1X2", None, "2", hh=0, ha=1), "spaet")
        self.assertEqual(g("1X2", None, "2", st=[1, 5]), "pech")
        self.assertEqual(g("1X2", None, "2", pm=0.6), "favorit")
        self.assertEqual((g("OU", 3.5, "O"), g("EC", 10.5, "O"), g("H2", 2.5, "U")), ("knapp",) * 3)

    def test_berichte(self):
        t = self.tag(("A", "1"), ("A", "2"))
        O.abrechnen(t, {("Türkei", "A", "B"): [self.E]}, datetime.date(2027, 1, 3))
        b = O.berichte(t)
        self.assertEqual((b["wochen"][0]["k"], b["monate"][0]["k"]), ("2026-12-28", "2027-01"))
        self.assertEqual((b["gesamt"]["n"], b["gesamt"]["ok"], b["gesamt"]["gruende"]), (2, 1, {"1X2": {"favorit": 1}}))
        self.assertEqual([(x["k"], x["zurueck"]) for x in O.schema(t)][:2], [(1, 100.0), (2, 0.0)])

    def test_iddaa(self):
        """iddaa zahlt nie mehr als unsere Quote, und der festgeschriebene Schein bleibt unverändert."""
        x = lambda m, echt, q, pm: {"m": m, "echt": echt, "q": q, "pm": pm}
        self.assertEqual([O.iddaa_quote(x(*a)) for a in (("1X2", True, 1.85, 0.5), ("EC", False, 1.84, 0.5), ("HF", False, 8.5, 0.1), ("1X2", True, 1.02, 0.95))], [1.7, 1.7, 8.5, 1.01])
        t = self.tag(("A", "1"))
        O.abrechnen(t, {("Türkei", "A", "B"): [self.E]}, datetime.date(2027, 1, 3))
        s = t["2027-01-02"]["s"][0]
        vorher, i = repr(s), O.iddaa_schein(s)
        self.assertEqual((repr(s), i["max"]), (vorher, i["aus"]))
        self.assertLessEqual(i["aus"], s["aus"])
        self.assertEqual(O.bilanz(t)["kasse"]["iddaa"], i["aus"])

    def test_system(self):
        self.assertEqual(O.auszahlung(100, [2], [2, 3, 0]), 200.0)             # 3 Kolonnen, nur 2*3 stimmt: 100/3*6
        self.assertEqual(O.auszahlung(100, [2, 3], [2, 3, 4]), 1250.0)         # (6+8+12+24)*25
        l = [("A", "1")] * 5 + [("A", "2")] * 5
        t = self.tag(*l)
        s = t["2027-01-02"]["s"][0]
        s["sys"] = list(range(5, 11))
        O.abrechnen(t, {("Türkei", "A", "B"): [self.E]}, datetime.date(2027, 1, 3))
        self.assertEqual((s["st"], s["aus"]), ("t", round(100 * 32 / 638, 2)))  # 5 von 10 richtig: genau eine Kolonne

    def test_gewonnen_verloren_verlegt(self):
        erg, heute = {("Türkei", "A", "B"): [self.E]}, datetime.date(2027, 1, 3)
        t = self.tag(("A", "1"), ("C", "1"))
        O.abrechnen(t, erg, heute)
        s = t["2027-01-02"]["s"][0]
        self.assertNotIn("st", s)                          # C noch offen
        O.abrechnen(t, erg, datetime.date(2027, 1, 20))    # C ausgefallen: zählt mit 1,00
        self.assertEqual((s["st"], s["aus"]), ("g", 200.0))
        t = self.tag(("A", "2"), ("C", "1"))
        O.abrechnen(t, erg, heute)
        self.assertEqual((t["2027-01-02"]["s"][0]["st"], O.bilanz(t)["monate"][0]["zurueck"]), ("v", 0))


if __name__ == "__main__":
    unittest.main()
