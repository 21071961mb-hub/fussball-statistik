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
import csv, datetime, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

HEUTE = datetime.date.today().isoformat()
ELF_AB = 1100       # Tage: ältere Aufstellungen zeigen wir nicht, die Mannschaft ist dann eine andere
MAX_ELF, MAX_SPIELE = 8, 12
RAW = "https://raw.githubusercontent.com/"
API = "https://en.wikipedia.org/w/api.php"
# ISO = FIFA-Code = Name bei martj42 = Wikipedia-Artikel (leer: "<Name> national football team")
TEAMS = [z.split("=") for z in """ar=ARG=Argentina=;az=AZE=Azerbaijan=;be=BEL=Belgium=;br=BRA=Brazil=;cn=CHN=China=China national football team;cz=CZE=Czech Republic=;dk=DEN=Denmark=;de=GER=Germany=;gb-eng=ENG=England=;fi=FIN=Finland=;fr=FRA=France=;gr=GRE=Greece=;ie=IRL=Republic of Ireland=;it=ITA=Italy=;jp=JPN=Japan=;mx=MEX=Mexico=;nl=NED=Netherlands=;no=NOR=Norway=;at=AUT=Austria=;pl=POL=Poland=;pt=POR=Portugal=;ro=ROU=Romania=;ru=RUS=Russia=;gb-sct=SCO=Scotland=;se=SWE=Sweden=Sweden men's national football team;ch=SUI=Switzerland=;sk=SVK=Slovakia=;es=ESP=Spain=;tr=TUR=Turkey=;ua=UKR=Ukraine=;us=USA=United States=United States men's national soccer team""".split(";")]
CODE = {t[1]: t[0] for t in TEAMS}
NAME = {t[0]: t[2] for t in TEAMS}
# FIFA-Code -> Name in den Ergebnissen (für kommende Spiele)
FIFA_NAME = dict(z.split("=") for z in """ALB=Albania;ALG=Algeria;AND=Andorra;ANG=Angola;ARG=Argentina;ARM=Armenia;AUS=Australia;AUT=Austria;AZE=Azerbaijan;BDI=Burundi;BEL=Belgium;BEN=Benin;BER=Bermuda;BFA=Burkina Faso;BHR=Bahrain;BIH=Bosnia and Herzegovina;BLR=Belarus;BLZ=Belize;BOL=Bolivia;BOT=Botswana;BRA=Brazil;BUL=Bulgaria;BUR=Burkina Faso;CAN=Canada;CGO=Congo;CHI=Chile;CHN=China;CIV=Ivory Coast;CMR=Cameroon;COD=DR Congo;COL=Colombia;COM=Comoros;CPV=Cape Verde;CRC=Costa Rica;CRO=Croatia;CUB=Cuba;CUW=Curaçao;CYP=Cyprus;CZE=Czech Republic;DEN=Denmark;DOM=Dominican Republic;DRC=DR Congo;ECU=Ecuador;EGY=Egypt;ENG=England;EQG=Equatorial Guinea;ESA=El Salvador;ESP=Spain;EST=Estonia;ETH=Ethiopia;FIJ=Fiji;FIN=Finland;FRA=France;FRO=Faroe Islands;GAB=Gabon;GAM=Gambia;GEO=Georgia;GER=Germany;GHA=Ghana;GIB=Gibraltar;GLP=Guadeloupe;GNB=Guinea-Bissau;GPE=Guadeloupe;GRE=Greece;GRN=Grenada;GUA=Guatemala;GUF=French Guiana;GUI=Guinea;GUY=Guyana;HAI=Haiti;HKG=Hong Kong;HON=Honduras;HUN=Hungary;IDN=Indonesia;IND=India;IRL=Republic of Ireland;IRN=Iran;IRQ=Iraq;ISL=Iceland;ISR=Israel;ISV=United States Virgin Islands;ITA=Italy;JAM=Jamaica;JOR=Jordan;JPN=Japan;KAZ=Kazakhstan;KEN=Kenya;KGZ=Kyrgyzstan;KOR=South Korea;KOS=Kosovo;KSA=Saudi Arabia;KUW=Kuwait;LBN=Lebanon;LBY=Libya;LIB=Lebanon;LIE=Liechtenstein;LTU=Lithuania;LUX=Luxembourg;LVA=Latvia;MAD=Madagascar;MAR=Morocco;MAS=Malaysia;MDA=Moldova;MEX=Mexico;MKD=North Macedonia;MLI=Mali;MLT=Malta;MNE=Montenegro;MOZ=Mozambique;MTN=Mauritania;MTQ=Martinique;MWI=Malawi;NAM=Namibia;NCA=Nicaragua;NCL=New Caledonia;NED=Netherlands;NGA=Nigeria;NGR=Nigeria;NIG=Niger;NIR=Northern Ireland;NOR=Norway;NZL=New Zealand;OMA=Oman;PAN=Panama;PAR=Paraguay;PER=Peru;PHI=Philippines;PLE=Palestine;PNG=Papua New Guinea;POL=Poland;POR=Portugal;PRK=North Korea;QAT=Qatar;ROM=Romania;ROU=Romania;RSA=South Africa;RUS=Russia;SAM=Samoa;SCO=Scotland;SDN=Sudan;SEN=Senegal;SKN=Saint Kitts and Nevis;SLE=Sierra Leone;SLV=El Salvador;SMR=San Marino;SOL=Solomon Islands;SRB=Serbia;SUD=Sudan;SUI=Switzerland;SUR=Suriname;SVK=Slovakia;SVN=Slovenia;SWE=Sweden;SYR=Syria;TAH=Tahiti;TAN=Tanzania;THA=Thailand;TJK=Tajikistan;TKM=Turkmenistan;TOG=Togo;TRI=Trinidad and Tobago;TUN=Tunisia;TUR=Turkey;UAE=United Arab Emirates;UGA=Uganda;UKR=Ukraine;URU=Uruguay;USA=United States;UZB=Uzbekistan;VAN=Vanuatu;VEN=Venezuela;VIE=Vietnam;WAL=Wales;YEM=Yemen;ZAM=Zambia;ZIM=Zimbabwe""".split(";"))
ARTIKEL = {t[0]: t[3] or f"{t[2]} national football team" for t in TEAMS}
# Alles bis 2026 liegt fest in historie/aufstellungen.json (siehe historie_bauen.py). Hier nur Turniere, die noch kommen: Artikel ohne Aufstellungen schaden nicht.
SEITEN = [f"{t} {x}" for t, n in (("2027 AFC Asian Cup", "ABCDEF"), ("2027 Africa Cup of Nations", "ABCDEF"), ("2027 CONCACAF Gold Cup", "ABCD"), ("UEFA Euro 2028", "ABCDEF"), ("2028 Copa América", "ABCD"))
          for x in [f"Group {g}" for g in n] + ["knockout stage", "final"]] + ["2027 UEFA Nations League Finals"]


def holen(url, still404=False):
    fehler = None
    for versuch in range(20):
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
                warte = int(n) + 1 if n.isdigit() else warte
        except Exception as e:
            fehler = e
        time.sleep(min(warte, 60))
    raise SystemExit(f"{url[:90]} nicht erreichbar ({fehler}) – vorige Fassung bleibt")


def wiki(titel, nur_kopf=False):
    """Quelltext mehrerer Artikel: {angefragter Titel: Text}; nur_kopf: nur der Teil vor der ersten Überschrift"""
    out = {}
    menge = 50 if nur_kopf else 20
    for i in range(0, len(titel), menge):
        teil = titel[i:i + menge]
        q = urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "format": "json",
                                    "formatversion": 2, "redirects": 1, "maxlag": 5, "titles": "|".join(teil), **({"rvsection": 0} if nur_kopf else {})})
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
                out.update(wiki([x], nur_kopf))
        time.sleep(1)
    return out


# ---------- Wikitext ----------
def ohne_muell(t):
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S).replace("{{nbsp}}", " ").replace("&nbsp;", " ")
    t = re.sub(r"\{\{abbr\|([A-Z]{1,3})\|[^{}]*\}\}", r"\1", t)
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


POS = ("GK|SW|RB|LB|CB|RCB|LCB|RWB|LWB|WB|FB|DM|RDM|LDM|CDM|CM|RCM|LCM|RM|LM|AM|CAM|RAM|LAM|RW|LW|RF|LF|CF|RCF|LCF|SS|ST|FW|MF|DF"
       "|HB|RH|CH|LH|OR|IR|IL|OL|IF|WF|RWN")   # die letzten: alte Bezeichnungen (Läufer, Außen- und Halbstürmer)
ZEILE = re.compile(rf"^\|\s*'*({POS})'*\s*\|\|\s*(?:'*\s*(\d+)?[\s'–-]*\|\|)?\s*(.*)$")
MONATE = "january february march april may june july august september october november december".split()


def minute(rest, vorlagen):
    m = re.search(rf"\{{\{{\s*(?:{vorlagen})\s*\|\s*(?:\d=)?\s*(\d+(?:\+\d+)?)", rest, re.I)
    return m.group(1) if m else "?" if re.search(rf"\{{\{{\s*(?:{vorlagen})\s*[|}}]", rest, re.I) else ""   # "?" = gewechselt, Minute unbekannt


def tag(z):
    """Datum aus '{{Start date|2000|7|2}}', '2 July 2000' oder 'July 2, 2000'"""
    m = re.search(r"\{\{[^|{}]*\|(?:[a-z]+=[^|{}]*\|)*(\d{4})\|(\d{1,2})\|(\d{1,2})", z)
    if m:
        return "%s-%02d-%02d" % (m.group(1), int(m.group(2)), int(m.group(3)))
    m = re.search(r"(\d{1,2}) ([A-Z][a-z]+) (\d{4})", z)
    t = m.groups() if m else None
    if not m:
        m = re.search(r"([A-Z][a-z]+) (\d{1,2}),? (\d{4})", z)
        t = (m.group(2), m.group(1), m.group(3)) if m else None
    return "%s-%02d-%02d" % (t[2], MONATE.index(t[1].lower()) + 1, int(t[0])) if t and t[1].lower() in MONATE else ""


def teamname(z):
    """FIFA-Code aus der Flaggenvorlage, sonst der Name des verlinkten Artikels ohne 'national football team'"""
    if "[[" in z:
        return re.sub(r" (?:men's )?national (?:association )?(?:football|soccer) team.*", "", re.sub(r".*?\[\[([^\]|]*).*", r"\1", z))
    m = re.search(r"\b([A-Z]{3})\b", z) or re.search(r"\{\{(?:#invoke:flagg?\|(?:main\|[a-z]+\|avar=)?)?\s*fb[a-z-]*\|([^|{}]+)", z, re.I)
    return m.group(1).strip() if m else text(z)


def spiele_lesen(t):
    """Alle Spiele eines Artikels, auch unvollständige: [{datum, codes: [A, B], tore: [a, b] | None, seiten: [{start, ein, bank, trainer}]}]"""
    t = ohne_muell(t)
    out, akt, seite, teil = [], None, None, ""
    for z in t.split("\n"):
        z = z.strip()
        if re.search(r"\{\{(?:#invoke:)?\s*(?:football ?box|infobox football match)", z, re.I):
            akt = {"datum": "", "codes": ["", ""], "tore": None, "seiten": []}
            out.append(akt)
            seite, teil = None, ""
        if akt is None:
            continue
        if z.startswith("{|") and teil in ("ein", "trainer"):   # neue Tabelle: die nächste Mannschaft beginnt
            teil = ""
        if not akt["seiten"]:
            m = re.search(r"\|\s*date\s*=\s*(.*)$", z)
            if m and not akt["datum"]:
                akt["datum"] = tag(m.group(1))
            for i in (1, 2):
                m = re.search(rf"\|\s*team{i}\s*=\s*(.*?)(?=\|\s*(?:team|score|date|stadium)\w*\s*=|$)", z)
                if m and not akt["codes"][i - 1]:
                    akt["codes"][i - 1] = teamname(m.group(1))
            m = re.search(r"\|\s*score\s*=.*?(\d+)\s*(?:–|-|&ndash;|−)\s*(\d+)", z)
            if m and akt["tore"] is None:
                akt["tore"] = [int(m.group(1)), int(m.group(2))]
        m = ZEILE.match(z)
        if m and (m.group(2) or "[[" in m.group(3) or "{{" in m.group(3)):
            p, nr, rest = m.group(1), int(m.group(2)) if m.group(2) else None, m.group(3)
            name = text(rest.split("||")[0])
            if teil == "" or p == "GK" and teil != "ein":
                seite, teil = {"start": [], "ein": [], "bank": [], "trainer": ""}, "start"
                akt["seiten"].append(seite)
            if teil == "start":
                seite["start"].append([p, nr, name, minute(rest, "suboff|sub off")])
            elif teil == "ein":
                rein = minute(rest, "subon|sub on")
                seite["ein" if rein else "bank"].append([p, nr, name, rein] if rein else [p, nr, name])
        elif re.search(r"substitut|reserves", z, re.I) and seite:
            teil = "ein"
        elif re.search(r"'''\s*(?:\[\[[^\]|]*\|)?\s*(?:manager|head coach|coach)", z, re.I) and seite:
            teil = "trainer"
        elif teil == "trainer" and seite and re.search(r"\[\[|\{\{(?:ill|interlang|flag)", z, re.I):
            seite["trainer"] = text(re.sub(r"\{\{flag[^{}]*\}\}", "", re.sub(r'^\|\s*colspan\s*=\s*"?\d+"?\s*\|', "", z).lstrip("|")))
            teil = "fertig"
    return out


def vollstaendig(x):
    return len(x["start"]) == 11 and [p[0] for p in x["start"]].count("GK") == 1 and len({p[2] for p in x["start"] if len(p[2]) > 1}) == 11


def aufstellungen(t):
    """Nur Spiele mit zwei vollständigen Aufstellungen"""
    return [s for s in spiele_lesen(t) if s["datum"] and len(s["seiten"]) == 2 and all(vollstaendig(x) for x in s["seiten"])]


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


def tage(a, b):
    return abs((datetime.date.fromisoformat(a) - datetime.date.fromisoformat(b)).days)


def kommende(t):
    """Angesetzte Länderspiele ohne Ergebnis aus dem Abschnitt 'Results and fixtures': [[Datum, Heim, Gast, Wettbewerb]] (Länder als FIFA-Code oder Name)"""
    out, t = [], ohne_muell(t)
    for v in vorlagen(t, r"(?:#invoke:)?football ?box(?: collapsible)?"):
        f = felder(v)
        d = tag(f.get("date", ""))
        if not d:   # "26 March" steht unter der Überschrift ===2027===
            m = re.search(r"(\d{1,2}) ([A-Z][a-z]+)|([A-Z][a-z]+) (\d{1,2})", f.get("date", ""))
            j = re.findall(r"^={3,4}\s*(20\d\d)\s*={3,4}", t[:t.find(v)], re.M)
            if m and j:
                d = tag(f"{m.group(1) or m.group(4)} {m.group(2) or m.group(3)} {j[-1]}")
        if d >= HEUTE and not re.search(r"\d\s*(?:–|-)\s*\d", text(f.get("score", ""))) and f.get("team1") and f.get("team2"):
            w = text(f.get("round", "") or f.get("competition", ""))
            for muster, name in (("Nations League", "UEFA Nations League"), (r"Euro.*(?:quali|Group)", "UEFA Euro qualification"), (r"World Cup.*quali", "FIFA World Cup qualification"), ("friendly", "Friendly"), ("AFC Asian Cup$", "AFC Asian Cup")):
                if re.search(muster, w, re.I):
                    w = name
            out.append([d, teamname(f["team1"]), teamname(f["team2"]), w])
    return sorted(out)


# ---------- Voraussichtliche Elf (Schätzung) ----------
LAGE = [(r"goalkeeper", "GK"), (r"left[- ]?wing[- ]?back", "LWB"), (r"right[- ]?wing[- ]?back", "RWB"), (r"wing[- ]?back", "RWB LWB"), (r"left[- ]?back", "LB"), (r"right[- ]?back", "RB"), (r"full[- ]?back", "RB LB"),
        (r"cent(?:re|er|ral)[- ]?(?:back|defender)", "CB"), (r"defensive[- ]?midfield", "DM"), (r"attacking[- ]?midfield", "AM"), (r"central[- ]?midfield", "CM"), (r"left[- ]?midfield", "LM"), (r"right[- ]?midfield", "RM"),
        (r"left[- ]?wing", "LW"), (r"right[- ]?wing", "RW"), (r"winger|wide[- ]?midfield", "RW LW"), (r"second[- ]?striker", "SS"), (r"striker|cent(?:re|er)[- ]?forward", "CF"), (r"midfielder", "CM"), (r"defender", "CB"), (r"forward", "CF")]
NAHE = [set(x.split()) for x in ("CB SW DF RCB LCB", "RB RWB", "LB LWB", "RWB RM", "LWB LM", "DM CM RCM LCM MF", "CM AM", "RM RW", "LM LW", "RW RF AM", "LW LF AM", "AM SS", "RF SS", "LF SS", "CF ST FW SS")]
GRUPPE = {"GK": "GK", **{p: "DF" for p in "CB SW DF RCB LCB RB LB RWB LWB WB FB".split()}, **{p: "MF" for p in "DM CDM LDM RDM CM RCM LCM MF RM LM AM CAM RAM LAM".split()}}


def positionen(info):
    m = re.search(r"\|\s*position\s*=\s*(.*?)(?=\n\s*\||\n\}\})", ohne_muell(info), re.S | re.I)
    # nur der sichtbare Linktext zählt: [[Defender (association football)#Left-back|Left-back]] ist kein Innenverteidiger
    t, out = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", m.group(1)).lower() if m else "", []
    treffer = []
    for muster, codes in LAGE:
        for x in re.finditer(muster, t):
            if not any(a <= x.start() < b for a, b, _ in treffer):
                treffer.append((x.start(), x.end(), codes))
    for _, _, codes in sorted(treffer):
        out += [c for c in codes.split() if c not in out]
    return out


def passt(platz, lagen):
    """0 bis 1: wie gut passt ein Platz zu den Positionen eines Spielers"""
    best = 0
    for i, l in enumerate(lagen):
        w = 1 if l == platz else .6 if any(platz in n and l in n for n in NAHE) else 0
        best = max(best, w - .1 * min(i, 3))
    return best


def gleich(a, b):
    """Barış Yılmaz = Barış Alper Yılmaz"""
    a, b = a.split(), b.split()
    return a == b or len(a) > 1 and len(b) > 1 and (a[0], a[-1]) == (b[0], b[-1])


def schaetzung(k, elf, lagen):
    """Elf aus dem aktuellen Kader auf den Plätzen der letzten bekannten Aufstellung. Es zählt: wo jemand zuletzt gespielt hat, seine Position laut Wikipedia, seine Länderspiele."""
    if len([p for p in k if p[1] == "GK"]) < 1 or len(k) < 16:
        return None
    fein = lambda e: not any(p[0] in ("DF", "MF", "FW") for p in e["start"])
    vor = next((e for e in elf if fein(e)), None)
    plaetze = [p[0] for p in vor["start"]] if vor else "GK RB CB CB LB DM CM RW AM LW CF".split()
    def wert(sp, platz):
        if (sp[1] == "GK") != (platz == "GK"):
            return -99
        gespielt = [p[0] for e in elf for p in e["start"] if gleich(p[2], sp[2])]
        p = passt(platz, lagen.get(sp[2], []))
        if gespielt:
            p = max(p, max(passt(platz, [g]) for g in gespielt))
        if not p:
            p = .15 if GRUPPE.get(platz, "FW") == sp[1] else -3
        return 8 * p + 2.5 * len(gespielt) / max(1, len(elf)) + 2.5 * min(sp[5] or 0, 60) / 60 + (.2 if sp[0] else 0)
    frei, wahl = list(k), []
    for platz in plaetze:
        b = max(frei, key=lambda sp: wert(sp, platz)); frei.remove(b); wahl.append(b)
    besser = True
    while besser:   # tauschen, solange es besser wird
        besser = False
        for i in range(11):
            for j in range(i):
                if wert(wahl[j], plaetze[i]) + wert(wahl[i], plaetze[j]) > wert(wahl[i], plaetze[i]) + wert(wahl[j], plaetze[j]) + 1e-9:
                    wahl[i], wahl[j] = wahl[j], wahl[i]; besser = True
            for f in range(len(frei)):
                if wert(frei[f], plaetze[i]) > wert(wahl[i], plaetze[i]) + 1e-9:
                    frei[f], wahl[i] = wahl[i], frei[f]; besser = True
    return {"start": [[p, s[0], s[2], ""] for p, s in zip(plaetze, wahl)], "bank": [[s[1], s[0], s[2]] for s in frei], "vor": vor["datum"] if vor else ""}


def main(turniere, ziel, historie=None):
    from historie_bauen import bauen   # hier, weil historie_bauen dieses Modul benutzt
    daten = json.load(open(turniere, encoding="utf-8"))
    iso = daten["teams"]
    fest = json.load(open(historie or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "historie", "aufstellungen.json"), encoding="utf-8"))["spiele"]
    try:
        lagen = json.load(open(ziel, encoding="utf-8")).get("lagen", {})   # Positionen aus der vorigen Fassung: nur neue Spieler nachladen
    except (OSError, ValueError):
        lagen = {}
    alle = list(csv.DictReader(io.StringIO(holen(RAW + "martj42/international_results/master/results.csv"))))
    tore = list(csv.DictReader(io.StringIO(holen(RAW + "martj42/international_results/master/goalscorers.csv", True) or "date,home_team,away_team,team,scorer,own_goal\n")))
    wm = json.loads(holen(RAW + "openfootball/worldcup.json/master/2026/worldcup.squads.json", True) or "[]")
    wmkader = {x["fifa_code"]: x["players"] for x in wm}
    artikel = wiki(list(ARTIKEL.values()))
    neu = bauen(list(wiki(SEITEN).items()), daten, tore)[1]
    aufst = {**fest, **neu}
    turnier = {(r["date"], r["home_team"], r["away_team"]): r["tournament"] for r in alle}
    kaderinfo = {i: kader(artikel.get(ARTIKEL[i], "")) for i in NAME}
    # Positionen der aktuellen Spieler (Infobox ihres Artikels)
    artikelname = {}
    for i in NAME:
        for v in vorlagen(ohne_muell(artikel.get(ARTIKEL[i], "")), "nat fs g player|nat fs player"):
            n = felder(v).get("name", ""); m = re.search(r"\[\[([^\]|#]+)", n)
            if m:
                artikelname[text(n)] = m.group(1).strip()
    offen = sorted({t for n, t in artikelname.items() if t not in lagen})
    if offen:
        for t, x in wiki(offen, nur_kopf=True).items():
            lagen[t] = positionen(x)
    lagen = {t: lagen[t] for t in sorted(set(artikelname.values())) if t in lagen}
    teams = {}
    for i, name in NAME.items():
        k, stand, trainer = kaderinfo[i]
        meine = [r for r in alle if name in (r["home_team"], r["away_team"])]
        zahl = lambda r: [int(r[x]) if r[x].strip().isdigit() else None for x in ("home_score", "away_score")]
        sp = [[r["date"], r["home_team"], r["away_team"], *zahl(r), r["tournament"]] for r in sorted(meine, key=lambda r: r["date"])]
        fertig = [s for s in sp if s[3] is not None][-MAX_SPIELE:]
        offen = [s for s in sp if s[3] is None and s[0] >= HEUTE]
        nach_code = {**{c: NAME[l] for c, l in CODE.items()}, **{x: x for x in iso}}
        for d, h, g, w in kommende(artikel.get(ARTIKEL[i], "")):
            h, g = nach_code.get(h, FIFA_NAME.get(h, h)), nach_code.get(g, FIFA_NAME.get(g, g))
            if name in (h, g) and "TBD" not in (h, g) and not any(tage(s[0], d) < 2 for s in offen):
                offen.append([d, h, g, None, None, w])
        elf, grenze = [], (datetime.date.today() - datetime.timedelta(days=ELF_AB)).isoformat()
        for s in reversed(sp):
            if s[0] < grenze or len(elf) == MAX_ELF:
                break
            a = aufst.get("|".join(s[:3]))
            if not a or s[3] is None:
                continue
            heim = s[1] == name
            tr, start, ein, bank = a[0 if heim else 1]
            dabei = {x[1] for x in start + ein}
            code = next(c for c, l in CODE.items() if l == i)
            if s[5] == "FIFA World Cup" and s[0][:4] == "2026":
                bank = [[p["pos"], p["number"], p["name"]] for p in wmkader.get(code, []) if p["number"] not in dabei] or bank
            elf.append({"datum": s[0], "gegner": s[2] if heim else s[1], "t": s[5], "tore": [s[3], s[4]] if heim else [s[4], s[3]],
                        "trainer": tr, "start": start, "ein": ein, "bank": bank})
        teams[i] = {"name": name, "trainer": trainer, "kader": k, "kaderStand": stand, "heute": schaetzung(k, elf, {n: lagen.get(t, []) for n, t in artikelname.items()}),
                    "elf": elf, "spiele": fertig + sorted(offen)[:6]}
        print(f"{name}: Kader {len(k)} ({stand}), Trainer {trainer or '?'}, Schätzung {'ja' if teams[i]['heute'] else 'nein'}, Aufstellungen {len(elf)}{' zuletzt ' + elf[0]['datum'] if elf else ''}, Spiele {len(fertig)}+{len(offen)}")
    if sum(bool(x["kader"]) for x in teams.values()) < 20:
        raise SystemExit("Zu wenige Kader gelesen – vorige Fassung bleibt")
    namen = {n for x in teams.values() for s in x["spiele"] for n in s[1:3]} | {e["gegner"] for x in teams.values() for e in x["elf"]}
    json.dump({"stand": HEUTE, "teams": teams, "neu": neu, "lagen": lagen, "iso": {n: iso.get(n, "") for n in sorted(namen)}}, open(ziel, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("Neue Aufstellungen:", len(neu), "| Positionen:", len(lagen), "| Ohne Flagge:", ", ".join(n for n in sorted(namen) if not iso.get(n)) or "–")


if __name__ == "__main__":
    main(*sys.argv[1:3])
