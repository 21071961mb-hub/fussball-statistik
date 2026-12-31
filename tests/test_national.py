"""Prüft das Lesen von Aufstellungen und Kadern aus Wikipedia-Quelltext (skripte/national_laden.py)."""
import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "skripte"))
import national_laden as n


def seite(raus):
    pos = ["GK", "RB", "CB", "CB", "LB", "CM", "CM", "CM", "RF", "CF", "LF"]
    z = [f"|{p} ||'''{i + 1}'''||[[Name {i} (footballer)|Name {i}]]" + (" || || {{suboff|61}}" if i == raus else "") for i, p in enumerate(pos)]
    return "\n|-\n".join(z + ["|colspan=3|'''Substitutions:'''", "|GK ||'''12'''||[[Ersatz Tor]] || || {{subon|61}}",
                              "|MF ||'''13'''||[[Nur Bank]] || {{yel|70}}", "|colspan=3|'''Manager:'''", "|colspan=3|{{flagicon|ITA}} [[Vincenzo Montella]]"])


KOPF = "{{#invoke:football box|main\n|date={{Start date|2026|6|25}}\n|team1={{#invoke:flag|fb-rt|TUR}}\n|team2={{#invoke:flag|fb|USA}}\n}}\n"


class Lesen(unittest.TestCase):
    def test_aufstellung(self):
        a = n.aufstellungen((KOPF + seite(0) + "\n" + seite(5) + "\n") * 2)
        self.assertEqual(len(a), 2)
        self.assertEqual((a[0]["datum"], a[0]["codes"]), ("2026-06-25", ["TUR", "USA"]))
        for s in a[1]["seiten"]:
            self.assertEqual(len(s["start"]), 11)
            self.assertEqual(s["trainer"], "Vincenzo Montella")
            self.assertEqual(s["ein"], [["GK", 12, "Ersatz Tor", "61"]])
        self.assertEqual(a[0]["seiten"][0]["start"][0], ["GK", 1, "Name 0", "61"])

    def test_unvollstaendig_wird_weggelassen(self):
        self.assertEqual(n.aufstellungen(KOPF + seite(0)), [])

    def test_kader(self):
        k, stand, trainer = n.kader("| Coach = {{flagicon|TUR}} [[Sergen Yalçın]]<ref>x</ref>\n===Current squad===\n''Caps are correct as of 19 November 2026.''\n"
                                    "{{nat fs g player|no=1|pos=GK|name=[[Berke Özer]]|age={{birth date and age|2000|5|25|df=y}}|caps=3|goals=0|club=[[Lille OSC|Lille]]|clubnat=FRA}}")
        self.assertEqual(k, [[1, "GK", "Berke Özer", "Lille", "2000-05-25", 3, 0]])
        self.assertEqual((stand, trainer), ("2026-11-19", "Sergen Yalçın"))
        self.assertEqual(n.kader("| Coach = Vacant")[2], "")

    def test_position(self):
        self.assertEqual(n.positionen("| position = [[Defender (association football)#Left-back|Left-back]], [[Winger (association football)|winger]]\n}}"), ["LB", "RW", "LW"])

    def test_schaetzung(self):
        kader = [[i, p, f"A{i} Name{i}", "", "", 10, 0] for i, p in enumerate(["GK"] * 3 + ["DF"] * 8 + ["MF"] * 6 + ["FW"] * 5)]
        e = n.schaetzung(kader, [], {"A5 Name5": ["LB"], "A9 Name9": ["RB"]})
        start = {p[0]: p[2] for p in e["start"]}
        self.assertEqual((len({p[2] for p in e["start"]}), start["LB"], start["RB"], len(e["bank"])), (11, "A5 Name5", "A9 Name9", 11))

    def test_historie_nur_geprueft(self):
        import historie_bauen as h
        t = (KOPF.replace("}}\n", "}}\n", 1).replace("|team2=", "|score=3–2\n|team2=") + seite(0) + "\n" + seite(5))
        turnier = lambda *tore: {"turniere": [{"id": "wm", "art": "land", "ausgaben": [{"jahr": "2026", "spiele": [["2026-06-25", "Turkey", "United States", *tore, 0, ""]]}]}]}
        k = "2026-06-25|Turkey|United States"
        tor = lambda name: [{"date": "2026-06-25", "home_team": "Turkey", "away_team": "United States", "team": "Turkey", "scorer": name, "own_goal": "FALSE"}]
        self.assertIn(k, h.bauen([("x", t)], turnier(3, 2), tor("Ersatz Tor"))[1])
        self.assertEqual(h.bauen([("x", t)], turnier(1, 2), [])[1], {})                     # Ergebnis passt nicht
        self.assertEqual(h.bauen([("x", t)], turnier(3, 2), tor("Unbekannt Fremd"))[1], {})  # Torschütze fehlt in der Aufstellung


if __name__ == "__main__":
    unittest.main()
