"""Tests mit erfundenen Daten. Aufruf: python -m unittest discover -s tests"""
import datetime, os, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "skripte"))
import modell_welt as W

JETZT = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.timezone.utc)


def spiel(**k):
    g = {"id": "2026-12-31|Türkei|A|B", "land": "Türkei", "liga": "Süper Lig", "datum": "2026-12-31", "zeit": "2026-12-31T17:00Z", "heim": "A", "gast": "B",
         "p1": 50.0, "pX": 30.0, "p2": 20.0, "q1": 2.5, "qX": 3.0, "q2": 1.9}
    g.update(k)
    return g


class Tipps(unittest.TestCase):
    def test_fest_bleibt_fest(self):
        t = {}
        self.assertEqual(W.festschreiben(t, [spiel()], JETZT), 1)
        self.assertEqual(W.festschreiben(t, [spiel(p1=10.0, p2=60.0)], JETZT), 0)
        x = t[spiel()["id"]]
        self.assertEqual((x["tip"], x["q"], x["markt"], x["qm"]), ("1", 2.5, "2", 1.9))

    def test_verlegt_kein_zweiter_tipp(self):
        t = {}
        W.festschreiben(t, [spiel()], JETZT)
        self.assertEqual(W.festschreiben(t, [spiel(id="2027-01-02|Türkei|A|B", datum="2027-01-02", zeit="2027-01-02T17:00Z")], JETZT), 0)

    def test_nie_nach_anstoss(self):
        self.assertEqual(W.festschreiben({}, [spiel(zeit="2026-12-30T11:59Z", datum="2026-12-30")], JETZT), 0)
        self.assertEqual(W.festschreiben({}, [spiel(zeit=None, datum="2026-12-30")], JETZT), 0)

    def test_ohne_quote_kein_tipp(self):
        self.assertEqual(W.festschreiben({}, [spiel(qX=None)], JETZT), 0)

    def test_abrechnung_und_bilanz(self):
        t = {}
        W.festschreiben(t, [spiel()], JETZT)
        # altes Ergebnis derselben Paarung zählt nicht
        self.assertEqual(W.abrechnen(t, {"Türkei|A|B": [["2026-10-01", 0, 3]]}, datetime.date(2027, 1, 1)), 0)
        self.assertEqual(W.abrechnen(t, {"Türkei|A|B": [["2026-12-31", 2, 1]]}, datetime.date(2027, 1, 1)), 1)
        b = W.bilanz(t)["gesamt"]
        self.assertEqual((b["n"], b["ok"], b["einsatz"], b["zurueck"], b["mOk"], b["mZurueck"]), (1, 1, 10, 25.0, 0, 0))

    def test_ausgefallen_zaehlt_nicht(self):
        t = {}
        W.festschreiben(t, [spiel()], JETZT)
        W.abrechnen(t, {}, datetime.date(2027, 1, 20))
        self.assertEqual(W.bilanz(t)["gesamt"]["n"], 0)

    def test_datei_verschluesselt_und_geschuetzt(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "t.bin")
            W.tipps_schreiben(p, "richtig", {"x": {"land": "Türkei"}})
            self.assertNotIn(b"land", open(p, "rb").read())
            self.assertEqual(W.tipps_lesen(p, "richtig"), {"x": {"land": "Türkei"}})
            with self.assertRaises(SystemExit):
                W.tipps_lesen(p, "falsch")


class Daten(unittest.TestCase):
    def test_ergebnisse(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "fd")); os.makedirs(os.path.join(d, "kom"))
            z = "Div,Date,HomeTeam,AwayTeam,FTHG,FTAG\nT1,21/12/2026,A,B,2,1\nT1,28/12/2026,B,A,,\n"
            open(os.path.join(d, "fd", "T1_2627.csv"), "w").write(z)
            open(os.path.join(d, "kom", "T1_2627.csv"), "w").write(z)
            open(os.path.join(d, "fd", "NEW_BRA.csv"), "w").write("Country,Date,Home,Away,HG,AG\nBrazil,01/12/2026,C,D,0,0\n")
            e = W.ergebnisse(d, "2025-07-01")
            self.assertEqual(e, {"Türkei": [("2026-12-21", "A", "B", 2, 1)], "Brasilien": [("2026-12-01", "C", "D", 0, 0)]})


if __name__ == "__main__":
    unittest.main()
