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


if __name__ == "__main__":
    unittest.main()
