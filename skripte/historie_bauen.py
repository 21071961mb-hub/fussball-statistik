"""Baut die Aufstellungen aller großen Länderturniere (einmalig, danach fest): historie/aufstellungen.json
Aufruf: python historie_bauen.py <seiten.jsonl> <turniere.json> <ausgabe.json> [bericht.json]

- seiten.jsonl: Quelltext der Turnierartikel der englischen Wikipedia (CC BY-SA 4.0), je Zeile [Titel, Versionsnummer, Text, …]
- turniere.json: alle Turnierspiele aus martj42/international_results (CC0), siehe turniere_laden.py. Das ist die Vergleichsquelle:
  Eine Aufstellung zählt nur, wenn Datum (±1 Tag), beide Länder UND das Ergebnis übereinstimmen und beide Mannschaften genau elf
  verschiedene Spieler mit einem Torwart haben. Alles andere bleibt eine sichtbare Lücke. Nichts wird ergänzt oder geschätzt.
- Zusätzlich wird geprüft, ob die Torschützen (goalscorers.csv, CC0) in der Aufstellung oder unter den Eingewechselten stehen.

Ergebnis: {"spiele": {"Datum|Heim|Gast": [Seite Heim, Seite Gast]}}, Seite = [Trainer, [[Pos, Nr, Name, Minute raus]], [[Pos, Nr, Name, Minute rein]], [[Pos, Nr, Name]]]
"""
import collections, csv, datetime, io, json, re, sys, unicodedata
from national_laden import RAW, holen, spiele_lesen, vollstaendig

# Codes und Namen, die die Abstimmung (siehe unten) nicht sicher klären kann, und alte Ländernamen wie in der Vergleichsquelle
ANDERS = {"ISR": "Israel", "ROM": "Romania", "NGA": "Nigeria", "United Arab Republic": "Egypt", "New Hebrides": "Vanuatu", "Upper Volta": "Burkina Faso", "Zaire": "DR Congo", "Soviet Union": "Russia",
          "West Germany": "Germany", "Dahomey": "Benin", "People's Republic of the Congo": "Congo", "Republic of the Congo": "Congo", "South Vietnam": "Vietnam Republic", "Khmer Republic": "Cambodia",
          "Burma": "Myanmar", "Serbia and Montenegro": "Serbia", "China PR": "China", "Türkiye": "Turkey", "KOS": "Kosovo", "ISV": "United States Virgin Islands", "VAN": "Vanuatu", "FIJ": "Fiji", "ESA": "El Salvador", "Kingdom of Yugoslavia": "Yugoslavia", "SAM": "Samoa", "PNG": "Papua New Guinea"}
# Torschützen, die in der Aufstellung unter ihrem Spielernamen stehen
SPITZNAMEN = {"Thomaz Soares da Silva": "Zizinho", "José Altafini": "Mazzola", "Daniel Ruiz": "Dani", "Julio César Romero": "Romerito", "Edino Nazareth Filho": "Edinho",
              "Alexsandro de Souza": "Alex", "Jenílson Ângelo de Souza": "Júnior", "Sávio": "Savinho", "Almiro Lobo": "Miro", "Iban Iyanga": "Randy", "Gedo": "Mohamed Nagy", "Júlio Botelho": "Julinho"}
# Am grünen Tisch gewertet: die Vergleichsquelle nennt nicht das gespielte Ergebnis (Marokko – Senegal, Finale des Afrika-Cups 2025)
GEWERTET = {"2026-01-18|Morocco|Senegal"}


def norm(s):
    s = s.translate(str.maketrans("ıøłđðßæœþ", "iolddsaot")).replace("Ø", "O").replace("Ł", "L")
    return re.sub(r"[^a-z ]", "", unicodedata.normalize("NFD", s.replace("-", " ").replace("'", "")).encode("ascii", "ignore").decode().lower())


def tage(a, b):
    return abs((datetime.date.fromisoformat(a) - datetime.date.fromisoformat(b)).days)


def bekannt(name, spieler):
    """Steht der Torschütze unter den Spielern? (ein Namensteil mit mindestens 3 Buchstaben reicht)"""
    w = {x for x in norm(name).split() if len(x) > 2} or set(norm(name).split())
    return any(w & set(norm(p).split()) or norm(name).replace(" ", "") == norm(p).replace(" ", "") for p in spieler)


def bauen(seiten, turniere, tore):
    alle = [(T["id"], A["jahr"], s) for T in turniere["turniere"] if T["art"] == "land" for A in T["ausgaben"] for s in A["spiele"] if s[3] is not None]
    je_tag = collections.defaultdict(list)
    for x in alle:
        je_tag[x[2][0]].append(x)
    nah = lambda d: [x for i in (0, -1, 1) for x in je_tag.get((datetime.date.fromisoformat(d) + datetime.timedelta(days=i)).isoformat(), [])]
    roh = [(titel, m) for titel, t in seiten for m in spiele_lesen(t) if m["datum"] and len(m["seiten"]) == 2]
    # 1) Welcher Code/Name der Artikel ist welches Land? Abstimmung über Spiele mit eindeutigem Datum und Ergebnis
    stimmen = collections.defaultdict(collections.Counter)
    for _, m in roh:
        if m["tore"]:
            pass_ = [x[2] for x in je_tag.get(m["datum"], []) if [x[2][3], x[2][4]] == m["tore"]]
            if len(pass_) == 1 and m["tore"][0] != m["tore"][1]:
                for c, land in zip(m["codes"], pass_[0][1:3]):
                    stimmen[c][land] += 1
    namen = {n for _, _, s in alle for n in s[1:3]}
    land = {c: v.most_common(1)[0][0] for c, v in stimmen.items() if c}
    land.update({n: n for n in namen})
    land.update(ANDERS)
    strittig = {c: dict(v) for c, v in stimmen.items() if len(v) > 1}
    # 2) Zuordnen und prüfen
    out, abgelehnt = {}, []
    for titel, m in roh:
        a, b = (land.get(c, "") for c in m["codes"])
        treffer = [(x, d) for x in nah(m["datum"]) for d in (0, 1) if (x[2][1], x[2][2]) == ((a, b) if d == 0 else (b, a))]
        if not treffer and m["tore"]:   # Datum in einem Artikel falsch: nur wenn es binnen 31 Tagen genau ein Spiel mit diesen Ländern und diesem Ergebnis gibt
            treffer = [(x, d) for x in alle if x[2][0][:4] == m["datum"][:4] and tage(x[2][0], m["datum"]) < 32 for d in (0, 1)
                       if x[2][1:5] == ([a, b, *m["tore"]] if d == 0 else [b, a, *m["tore"][::-1]])]
            treffer = treffer if len(treffer) == 1 else []
        if not treffer:
            abgelehnt.append((titel, m["datum"], m["codes"], "kein Spiel gefunden"))
            continue
        (tid, jahr, s), dreh = treffer[0]
        k = f"{s[0]}|{s[1]}|{s[2]}"
        if not all(map(vollstaendig, m["seiten"])):
            abgelehnt.append((titel, m["datum"], m["codes"], "unvollständig")); continue
        t = m["tore"][::-1] if dreh and m["tore"] else m["tore"]
        if t and t != s[3:5] and k not in GEWERTET:
            abgelehnt.append((titel, m["datum"], m["codes"], f"Ergebnis {t} statt {s[3:5]}")); continue
        paar = [[x["trainer"], x["start"], x["ein"], x["bank"]] for x in (m["seiten"][::-1] if dreh else m["seiten"])]
        # ein ausgewechselter Spieler ohne Minute ist möglich, mehr Ein- als erlaubte Wechsel nicht
        if any(len(p[2]) > 7 for p in paar):
            abgelehnt.append((titel, m["datum"], m["codes"], "zu viele Wechsel")); continue
        if k not in out or sum(len(p[1]) + len(p[2]) + bool(p[0]) for p in paar) > sum(len(p[1]) + len(p[2]) + bool(p[0]) for p in out[k]):
            out[k] = paar
    # 3) Torschützen gegenprüfen
    fehlt = []
    for r in tore:
        k = f"{r['date']}|{r['home_team']}|{r['away_team']}"
        if k in out and r["scorer"] and r["scorer"] != "NA":
            i = 0 if r["team"] == r["home_team"] else 1
            if r["own_goal"] == "TRUE":
                i = 1 - i
            spieler = [p[2] for l in out[k][i][1:4] for p in l]
            if not bekannt(r["scorer"], spieler) and not bekannt(SPITZNAMEN.get(r["scorer"], r["scorer"]), spieler):
                fehlt.append((k, r["team"], r["scorer"], r["own_goal"]))
    for k in {f[0] for f in fehlt}:
        del out[k]
    return alle, out, abgelehnt, strittig, land, fehlt


if __name__ == "__main__":
    seiten = [json.loads(z) for z in open(sys.argv[1], encoding="utf-8")]
    turniere = json.load(open(sys.argv[2], encoding="utf-8"))
    tore = list(csv.DictReader(io.StringIO(holen(RAW + "martj42/international_results/master/goalscorers.csv"))))
    alle, out, abgelehnt, strittig, land, fehlt = bauen([(s[0], s[2]) for s in seiten], turniere, tore)
    json.dump({"spiele": dict(sorted(out.items()))}, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    b = {}
    for tid, jahr, s in alle:
        z = b.setdefault(tid, {}).setdefault(jahr, [0, 0]); z[1] += 1; z[0] += f"{s[0]}|{s[1]}|{s[2]}" in out
    if len(sys.argv) > 4:
        json.dump({"bilanz": b, "abgelehnt": abgelehnt, "strittig": strittig, "land": land, "torschuetzen": fehlt}, open(sys.argv[4], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for tid, J in b.items():
        print(tid, sum(z[0] for z in J.values()), "/", sum(z[1] for z in J.values()), " ".join(f"{j}:{z[0]}/{z[1]}" for j, z in J.items()))
    print("Spiele:", len(out), "| abgelehnt:", len(abgelehnt), "| Torschützen nicht gefunden:", len(fehlt))
