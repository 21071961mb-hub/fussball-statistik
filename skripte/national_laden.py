"""Lädt die Nationalmannschaften unserer Länder: Aufstellungen, Kader, Trainer und Länderspiele.
Aufruf: python national_laden.py <turniere.json> <ausgabe.json>

Quellen:
- Wikipedia (en), CC BY-SA 4.0: Aufstellungen der großen Turniere (Position, Nummer, Name, Wechsel, Trainer), aktueller Kader und Trainer
- openfootball/worldcup.json (CC0): die 26 Spieler jedes WM-Kaders 2026 (für die Ersatzbank)
- martj42/international_results (CC0): alle Länderspiele mit Ergebnis

Ergebnis: {"stand", "teams": {ISO: {"trainer", "kader": [[Nr, Pos, Name, Verein, geboren, Spiele, Tore]], "kaderStand",
  "elf": [{"datum", "gegner", "iso", "t": Turnier, "tore": [eigene, gegnerische], "trainer", "start": [[Pos, Nr, Name, Minute raus]],
           "ein": [[Pos, Nr, Name, Minute rein]], "bank": [[Pos, Nr, Name]]}], "spiele": [[Datum, Heim, Gast, Tore H, Tore A, Turnier]]}}, "iso": {Name: ISO}}
Ist Wikipedia nicht erreichbar, wird nichts geschrieben: die vorige Fassung bleibt.
"""
import csv, datetime, io, json, re, sys, time, urllib.error, urllib.parse, urllib.request

HEUTE = datetime.date.today().isoformat()
ELF_AB = 1100       # Tage: ältere Aufstellungen zeigen wir nicht, die Mannschaft ist dann eine andere
MAX_ELF, MAX_SPIELE = 8, 12
RAW = "https://raw.githubusercontent.com/"
API = "https://en.wikipedia.org/w/api.php"
# ISO = FIFA-Code = Name bei martj42 = Wikipedia-Artikel (leer: "<Name> national football team")
TEAMS = [z.split("=") for z in """ar=ARG=Argentina=;az=AZE=Azerbaijan=;be=BEL=Belgium=;br=BRA=Brazil=;cn=CHN=China=China national football team;cz=CZE=Czech Republic=;dk=DEN=Denmark=;de=GER=Germany=;gb-eng=ENG=England=;fi=FIN=Finland=;fr=FRA=France=;gr=GRE=Greece=;ie=IRL=Republic of Ireland=;it=ITA=Italy=;jp=JPN=Japan=;mx=MEX=Mexico=;nl=NED=Netherlands=;no=NOR=Norway=;at=AUT=Austria=;pl=POL=Poland=;pt=POR=Portugal=;ro=ROU=Romania=;ru=RUS=Russia=;gb-sct=SCO=Scotland=;se=SWE=Sweden=Sweden men's national football team;ch=SUI=Switzerland=;sk=SVK=Slovakia=;es=ESP=Spain=;tr=TUR=Turkey=;ua=UKR=Ukraine=;us=USA=United States=United States men's national soccer team""".split(";")]
CODE = {t[1]: t[0] for t in TEAMS}
NAME = {t[0]: t[2] for t in TEAMS}
ARTIKEL = {t[0]: t[3] or f"{t[2]} national football team" for t in TEAMS}
SEITEN = ([f"2026 FIFA World Cup Group {g}" for g in "ABCDEFGHIJKL"] + ["2026 FIFA World Cup knockout stage", "2026 FIFA World Cup round of 32", "2026 FIFA World Cup final"]
          + [f"UEFA Euro 2024 Group {g}" for g in "ABCDEF"] + ["UEFA Euro 2024 knockout stage", "UEFA Euro 2024 final"]
          + [f"2024 Copa América Group {g}" for g in "ABCD"] + ["2024 Copa América knockout stage", "2024 Copa América final"]
          + [f"2025 CONCACAF Gold Cup Group {g}" for g in "ABCD"] + ["2025 CONCACAF Gold Cup knockout stage", "2025 CONCACAF Gold Cup final"]
          + [f"2023 AFC Asian Cup Group {g}" for g in "ABCDEF"] + ["2023 AFC Asian Cup knockout stage"])


def holen(url, still404=False):
    fehler = None
    for versuch in range(8):
        warte = 5 * (versuch + 1)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "statistik-update/1.0 (non-commercial; low volume)"})
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code == 404 and still404:
                return None
            fehler = e
            if e.code == 429:   # zu viele Anfragen von diesem Netz: so lange warten, wie der Server sagt
                n = e.headers.get("Retry-After", "")
                warte = max(warte, int(n) + 1 if n.isdigit() else 0)
        except Exception as e:
            fehler = e
        time.sleep(min(warte, 60))
    raise SystemExit(f"{url[:90]} nicht erreichbar ({fehler}) – vorige Fassung bleibt")


def wiki(titel):
    """Quelltext mehrerer Artikel: {angefragter Titel: Text}"""
    out = {}
    for i in range(0, len(titel), 20):
        teil = titel[i:i + 20]
        q = urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "format": "json",
                                    "formatversion": 2, "redirects": 1, "maxlag": 5, "titles": "|".join(teil)})
        d = json.loads(holen(f"{API}?{q}"))
        um = {x["to"]: x["from"] for k in ("normalized", "redirects") for x in d.get("query", {}).get(k, [])}
        for p in d.get("query", {}).get("pages", []):
            if "revisions" in p:
                t = p["title"]
                while t not in teil and t in um:
                    t = um[t]
                out[t] = p["revisions"][0]["slots"]["main"]["content"]
        if "continue" in d:   # Antwort war zu groß: Rest einzeln nachholen
            for x in [x for x in teil if x not in out] if len(teil) > 1 else []:
                out.update(wiki([x]))
        time.sleep(2)
    return out


# ---------- Wikitext ----------
def ohne_muell(t):
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r"<ref[^>/]*/>", "", t)
    return re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S)


def text(t):
    """Wikitext -> lesbarer Text (Linkname, keine Vorlagen)"""
    m = re.search(r"\{\{(?:sortname|sort name)\|([^|{}]*)\|([^|{}]*)", t, re.I)
    if m:
        return f"{m.group(1)} {m.group(2)}".strip()
    m = re.search(r"\{\{(?:ill|interlanguage link)\|([^|{}]*)([^{}]*)", t, re.I)
    if m:
        lt = re.search(r"\blt=([^|]*)", m.group(2))
        return re.sub(r"\s*\([^)]*\)$", "", (lt or m).group(1).strip())
    t = re.sub(r"\[\[(?:Captain \(association football\)|Captain[^\]|]*)\|[^\]]*\]\]", "", t)
    m = re.search(r"\[\[([^\]|]*)(?:\|([^\]]*))?\]\]", t)
    if m:
        t = m.group(2) or re.sub(r"\s*\([^)]*\)$", "", m.group(1))
    for _ in range(3):
        t = re.sub(r"\{\{[^{}]*\}\}", "", t)
    return re.sub(r"\s+", " ", re.sub(r"'{2,}|<[^>]+>|\(\s*\)", "", t)).strip()


POS = "GK|SW|RB|LB|CB|RCB|LCB|RWB|LWB|WB|DM|RDM|LDM|CDM|CM|RCM|LCM|RM|LM|AM|CAM|RAM|LAM|RW|LW|RF|LF|CF|RCF|LCF|SS|ST|FW|MF|DF"
ZEILE = re.compile(rf"^\|\s*({POS})\s*\|\|\s*'*\s*(\d+)\s*'*\s*\|\|\s*(.*)$")


def minute(rest, vorlagen):
    m = re.search(rf"\{{\{{\s*(?:{vorlagen})\s*\|\s*(?:\d=)?\s*(\d+(?:\+\d+)?)", rest, re.I)
    return m.group(1) if m else ""


def aufstellungen(t):
    """Alle Spiele eines Artikels: [{datum, codes: (A, B), seiten: [{start, ein, trainer}, {…}]}]"""
    t = ohne_muell(t)
    out, akt, seite, teil = [], None, None, ""
    for z in t.split("\n"):
        z = z.strip()
        d = re.search(r"\|\s*date\s*=\s*\{\{\s*(?:start|dts)[^|]*\|(\d{4})\|(\d{1,2})\|(\d{1,2})", z, re.I)
        if d or re.match(r"^\{\{(?:#invoke:)?\s*football ?box", z, re.I):
            if akt is None or akt["seiten"] or (d and akt["datum"]):
                akt = {"datum": "", "codes": ["", ""], "seiten": []}
                out.append(akt)
                seite, teil = None, ""
            if d:
                akt["datum"] = "%s-%02d-%02d" % (d.group(1), int(d.group(2)), int(d.group(3)))
        if akt is None:
            continue
        for i in (1, 2):
            m = re.search(rf"\|\s*team{i}\s*=\s*(.*)$", z)
            if m:
                c = re.search(r"\b([A-Z]{3})\b", m.group(1))
                if c:
                    akt["codes"][i - 1] = c.group(1)
        m = ZEILE.match(z)
        if m:
            p, nr, rest = m.group(1), int(m.group(2)), m.group(3)
            name = text(rest.split("||")[0])
            if p == "GK" and teil != "ein":
                seite, teil = {"start": [], "ein": [], "trainer": ""}, "start"
                akt["seiten"].append(seite)
            if seite is None:
                continue
            if teil == "start" and len(seite["start"]) < 11:
                seite["start"].append([p, nr, name, minute(rest, "suboff|sub off")])
            elif teil == "ein":
                rein = minute(rest, "subon|sub on")
                if rein:
                    seite["ein"].append([p, nr, name, rein])
        elif re.search(r"substitut", z, re.I) and seite:
            teil = "ein"
        elif re.search(r"'''\s*(?:\[\[[^\]|]*\|)?\s*(?:manager|head coach|coach)", z, re.I) and seite:
            teil = "trainer"
        elif teil == "trainer" and seite and "[[" in z or teil == "trainer" and seite and "{{ill" in z.lower():
            seite["trainer"], teil = text(re.sub(r"\{\{flag[^{}]*\}\}", "", z.split("|", 2)[-1] if z.startswith("|colspan") else z)), ""
    return [s for s in out if s["datum"] and len(s["seiten"]) == 2 and all(len(x["start"]) == 11 for x in s["seiten"])]


def vorlagen(t, name):
    """Inhalt aller Vorlagen {{name|…}} mit verschachtelten Klammern"""
    for m in re.finditer(r"\{\{\s*(?:" + name + r")\s*\|", t, re.I):
        i, tiefe = m.end(), 1
        while i < len(t) and tiefe:
            if t.startswith("{{", i): tiefe, i = tiefe + 1, i + 2
            elif t.startswith("}}", i): tiefe, i = tiefe - 1, i + 2
            else: i += 1
        yield t[m.end():i - 2]


def felder(s):
    """a=1|b=[[x|y]]|c={{z|1}} -> {a, b, c}"""
    teile, tief, start = [], 0, 0
    for i, c in enumerate(s):
        if c in "[{": tief += 1
        elif c in "]}": tief -= 1
        elif c == "|" and tief == 0:
            teile.append(s[start:i]); start = i + 1
    teile.append(s[start:])
    return {k.strip().lower(): v.strip() for k, _, v in (x.partition("=") for x in teile)}


def kader(t):
    t = ohne_muell(t)
    out, stand = [], ""
    for v in vorlagen(t, "nat fs g player|nat fs player"):
        f = felder(v)
        zahlen = [int(x) for x in re.findall(r"\|\s*(\d{1,4})\b", f.get("age", ""))]
        geb = ""
        if len(zahlen) >= 6:    # {{birth date and age2|Stichtag J|M|T|J|M|T}}
            stand = max(stand, "%d-%02d-%02d" % tuple(zahlen[:3])); geb = "%d-%02d-%02d" % tuple(zahlen[3:6])
        elif len(zahlen) >= 3:
            geb = "%d-%02d-%02d" % tuple(zahlen[:3])
        z = lambda k: int(re.sub(r"\D", "", f.get(k, "")) or 0) if re.search(r"\d", f.get(k, "")) else None
        name = text(f.get("name", ""))
        if name:
            out.append([z("no"), f.get("pos", ""), name, text(f.get("club", "")), geb, z("caps"), z("goals")])
    m = re.search(r"^\s*\|\s*(?:Head )?Coach\s*=\s*(.+)$", t, re.M | re.I)
    trainer = text(re.sub(r"\{\{flag[^{}]*\}\}", "", m.group(1))) if m else ""
    if trainer.lower() in ("vacant", "tba", "tbd"):
        trainer = ""
    m = re.search(r"(?:correct|updated)?\s*as of:?\s*(?:\{\{[^{}]*\}\}\s*)?(\d{1,2}) (\w+) (20\d\d)|(?:correct|updated)?\s*as of:?\s*(\w+) (\d{1,2}),? (20\d\d)", t[max(0, t.find("urrent squad")):][:4000], re.I)
    if m and not stand:
        tg, mo, j = (m.group(1), m.group(2), m.group(3)) if m.group(1) else (m.group(5), m.group(4), m.group(6))
        monate = "january february march april may june july august september october november december".split()
        if mo.lower() in monate:
            stand = "%s-%02d-%02d" % (j, monate.index(mo.lower()) + 1, int(tg))
    return out, stand, trainer


def main(turniere, ziel):
    iso = json.load(open(turniere, encoding="utf-8"))["teams"]
    alle = list(csv.DictReader(io.StringIO(holen(RAW + "martj42/international_results/master/results.csv"))))
    wm = json.loads(holen(RAW + "openfootball/worldcup.json/master/2026/worldcup.squads.json", True) or "[]")
    wmkader = {x["fifa_code"]: x["players"] for x in wm}
    artikel = wiki(list(ARTIKEL.values()))
    seiten = wiki(SEITEN)
    teams = {}
    je = {i: {} for i in NAME}   # Aufstellungen je Land nach Datum
    for titel, t in seiten.items():
        for s in aufstellungen(t):
            for i, code in enumerate(s["codes"]):
                if code in CODE:
                    je[CODE[code]][s["datum"]] = {**s["seiten"][i], "code": code}
    grenze = (datetime.date.today() - datetime.timedelta(days=ELF_AB)).isoformat()
    for i, name in NAME.items():
        k, stand, trainer = kader(artikel.get(ARTIKEL[i], ""))
        meine = [r for r in alle if name in (r["home_team"], r["away_team"])]
        tore = lambda r: [int(r[x]) if r[x].strip().isdigit() else None for x in ("home_score", "away_score")]
        sp = [[r["date"], r["home_team"], r["away_team"], *tore(r), r["tournament"]] for r in sorted(meine, key=lambda r: r["date"])]
        fertig = [s for s in sp if s[3] is not None][-MAX_SPIELE:]
        offen = [s for s in sp if s[3] is None and s[0] >= HEUTE][:6]
        elf = []
        for datum, a in sorted(je[i].items(), reverse=True):
            if datum < grenze or len(elf) == MAX_ELF:
                break
            nah = [s for s in sp if s[3] is not None and abs((datetime.date.fromisoformat(s[0]) - datetime.date.fromisoformat(datum)).days) <= 1]
            if not nah:
                continue
            s = nah[0]
            heim = s[1] == name
            dabei = {x[1] for x in a["start"] + a["ein"]}
            bank = [[p["pos"], p["number"], p["name"]] for p in wmkader.get(a["code"], []) if p["number"] not in dabei] if s[5] == "FIFA World Cup" and datum[:4] == "2026" else []
            elf.append({"datum": s[0], "gegner": s[2] if heim else s[1], "t": s[5], "tore": [s[3], s[4]] if heim else [s[4], s[3]],
                        "trainer": a["trainer"], "start": a["start"], "ein": a["ein"], "bank": bank})
        teams[i] = {"trainer": trainer, "kader": k, "kaderStand": stand, "elf": elf, "spiele": fertig + offen}
        print(f"{name}: Kader {len(k)} ({stand}), Trainer {trainer or '?'}, Aufstellungen {len(elf)}{' zuletzt ' + elf[0]['datum'] if elf else ''}, Spiele {len(fertig)}+{len(offen)}")
    if sum(bool(x["kader"]) for x in teams.values()) < 20:
        raise SystemExit("Zu wenige Kader gelesen – vorige Fassung bleibt")
    namen = {n for x in teams.values() for s in x["spiele"] for n in s[1:3]} | {e["gegner"] for x in teams.values() for e in x["elf"]}
    json.dump({"stand": HEUTE, "teams": teams, "iso": {n: iso.get(n, "") for n in sorted(namen)}}, open(ziel, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Ohne Flagge:", ", ".join(n for n in sorted(namen) if not iso.get(n)) or "–")


if __name__ == "__main__":
    main(*sys.argv[1:3])
