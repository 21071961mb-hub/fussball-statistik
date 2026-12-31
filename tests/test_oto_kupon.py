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


FRUEH = datetime.datetime(2027, 1, 2, 4, 0, tzinfo=UTC)


class Scheine(unittest.TestCase):
    def setUp(self):
        self.W, self.M = welt()

    def test_fuenf_scheine_fest(self):
        tage = {}
        self.assertEqual(O.festschreiben(tage, self.W, self.M, kommend(), FRUEH), 5)
        for s in tage["2027-01-02"]["s"]:
            self.assertEqual(s["e"], 100)
            self.assertTrue(5 <= s["n"] <= 10)
            self.assertEqual(len({x["heim"] for x in s["legs"]}), s["n"])            # jedes Spiel nur einmal je Schein
        self.assertEqual(O.festschreiben(tage, self.W, self.M, kommend(), FRUEH), 0)  # nie ein zweites Mal

    def test_kein_schein(self):
        self.assertEqual(O.festschreiben({}, self.W, self.M, kommend(8), FRUEH), 0)                      # nur 4 Spiele
        self.assertEqual(O.festschreiben({}, self.W, self.M, kommend(land="Brasilien"), FRUEH), 0)       # nicht Europa
        self.assertEqual(O.festschreiben({}, self.W, self.M, kommend(), FRUEH.replace(hour=16, minute=45)), 0)  # zu kurz vor dem Anstoß

    def test_quoten(self):
        """Nie unter 1,60; hohe Quoten höchstens so viele wie vorgesehen; Anzahl der Zweier-Kombinationen stimmt"""
        for s in O.scheine(self.W, self.M, kommend(20), "2027-01-02"):
            q = [x["q"] for x in s["legs"]]
            self.assertTrue(all(1.6 <= x <= 5.5 for x in q))
            self.assertLessEqual(sum(x >= 3.8 for x in q), O.hohe(s["n"]))
            self.assertEqual(s["kol"], s["n"] * (s["n"] - 1) // 2)

    def test_ausgang(self):
        p = O.Werte().ausgang([0.6, 0.25, 0.15], "Türkei", "A", "B")
        self.assertAlmostEqual(sum(p), 1)
        self.assertGreater(p[0], 0.6)        # Favoriten gewinnen etwas öfter, als die Quote sagt

    def test_groessen(self):
        t = [O.groessen(f"2027-01-{d:02d}") for d in range(1, 7)]
        self.assertTrue(all(len(x) == 5 for x in t))
        self.assertEqual({6}, {len(set(O.GROESSEN))})
        self.assertEqual(len({tuple(x) for x in t}), 6)


class Abrechnung(unittest.TestCase):
    E = {"datum": "2027-01-02", "th": 2, "ta": 1, "hh": 0, "ha": 0, "eh": 6, "ea": 4}

    def test_treffer(self):
        for m, l, t, soll in (("1X2", None, "1", 1), ("OU", 2.5, "O", 1), ("OU", 3.5, "O", 0), ("BTTS", None, "J", 1), ("H1", 0.5, "U", 1), ("H2", 1.5, "O", 1),
                              ("HR", None, "X", 1), ("EC", 9.5, "O", 1), ("EC", 10.5, "O", 0)):
            self.assertEqual(O.treffer({"m": m, "l": l, "t": t}, self.E), soll, (m, l, t))
        self.assertIsNone(O.treffer({"m": "EC", "l": 9.5, "t": "O"}, {**self.E, "eh": None}))

    def tag(self, *legs):
        return {"2027-01-02": {"s": [{"n": len(legs), "e": 100, "sys": [len(legs)], "legs": [
            {"land": "Türkei", "heim": h, "gast": "B", "datum": "2027-01-02", "m": "1X2", "l": None, "t": t, "p": 0.5, "pm": 0.5, "q": 2.0, "echt": True, "r": True} for h, t in legs]}]}}

    def test_system(self):
        self.assertEqual((O.system(7), O.system(10)), ([2], [2]))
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
