"""Lädt die großen Turniere für die Hauptseite und schreibt eine JSON-Datei.
Aufruf: python turniere_laden.py <ausgabe.json>

Quellen (alle auf GitHub):
- martj42/international_results (CC0): alle Länderspiele -> WM, EM, Nations League, Copa América, Afrika-Cup, Asien-Cup, Gold Cup, Ozeanien-Cup
- openfootball/champions-league (CC0): Champions League ab 2011/12, Europa League ab 2020/21, Conference League ab 2021/22
- oladeeayo/open-matchday: Europacups ab 2026/27 (Ergebnisse und die nächsten Spiele)

Ergebnis: {"stand", "turniere": [{"id", "art": "land"|"verein", "ausgaben": [{"jahr", "spiele": [[Datum, Heim, Gast, Tore H, Tore A, Sieger im Elfmeterschießen, Runde]]}]}], "teams": {Name: ISO-Code}}
Tore null = Spiel kommt noch. Runde: "G"/"L<Spieltag>" = Gruppe/Liga, "PO", "R16", "VF", "HF", "F", "" = nicht angegeben.
Fehlt eine einzelne Datei, läuft der Rest weiter. Fehlen die Länderspiele ganz, wird nichts geschrieben.
"""
import csv, datetime, io, json, os, re, sys, time, urllib.error, urllib.request

ZIEL = sys.argv[1]
RAW = "https://raw.githubusercontent.com/"
HEUTE = datetime.date.today().isoformat()
AUSFALL = []  # Dateien, die es geben müsste, aber nicht geladen werden konnten


def holen(pfad):
    for versuch in range(3):
        try:
            req = urllib.request.Request(RAW + pfad, headers={"User-Agent": "statistik-update"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            fehler = e
        except Exception as e:
            fehler = e
        time.sleep(3 * (versuch + 1))
    print("übersprungen:", pfad, fehler)
    AUSFALL.append(pfad)
    return None


# ---------- 1) Nationalmannschaften ----------
LAND_TURNIERE = [("wm", "FIFA World Cup"), ("em", "UEFA Euro"), ("nations", "UEFA Nations League"), ("copa", "Copa América"),
                 ("afrika", "African Cup of Nations"), ("asien", "AFC Asian Cup"), ("gold", "Gold Cup"), ("ozeanien", "Oceania Nations Cup"),
                 ("konfed", "Confederations Cup"), ("concacaf", "CONCACAF Championship")]
# Turniere, die später gespielt wurden, als sie heißen: (Turnier, Jahr des ersten Spiels) -> Name der Ausgabe
UMBENANNT = {("em", "2021"): "2020 (2021)", ("afrika", "2022"): "2021 (2022)", ("afrika", "2024"): "2023 (2024)", ("asien", "2024"): "2023 (2024)"}
# Länder wie in der Quelle -> ISO-Code (für Flagge und übersetzten Namen); ohne Eintrag bleibt der Name der Quelle ohne Flagge
ISO = dict(p.split("=") for p in """Albania=al;Algeria=dz;Andorra=ad;Angola=ao;Anguilla=ai;Antigua and Barbuda=ag;Argentina=ar;Armenia=am;Aruba=aw;Australia=au;Austria=at;Azerbaijan=az;Bahamas=bs;Bahrain=bh;Bangladesh=bd;Barbados=bb;Belarus=by;Belgium=be;Belize=bz;Benin=bj;Bermuda=bm;Bolivia=bo;Bonaire=bq;Bosnia and Herzegovina=ba;Botswana=bw;Brazil=br;British Virgin Islands=vg;Bulgaria=bg;Burkina Faso=bf;Burundi=bi;Cambodia=kh;Cameroon=cm;Canada=ca;Cape Verde=cv;Cayman Islands=ky;Chile=cl;China=cn;Colombia=co;Comoros=km;Congo=cg;Cook Islands=ck;Costa Rica=cr;Croatia=hr;Cuba=cu;Curaçao=cw;Cyprus=cy;Czech Republic=cz;DR Congo=cd;Denmark=dk;Dominica=dm;Dominican Republic=do;Ecuador=ec;Egypt=eg;El Salvador=sv;England=gb-eng;Equatorial Guinea=gq;Estonia=ee;Eswatini=sz;Ethiopia=et;Faroe Islands=fo;Fiji=fj;Finland=fi;France=fr;French Guiana=gf;Gabon=ga;Gambia=gm;Georgia=ge;Germany=de;Ghana=gh;Gibraltar=gi;Greece=gr;Grenada=gd;Guadeloupe=gp;Guatemala=gt;Guinea=gn;Guinea-Bissau=gw;Guyana=gy;Haiti=ht;Honduras=hn;Hong Kong=hk;Hungary=hu;Iceland=is;India=in;Indonesia=id;Iran=ir;Iraq=iq;Israel=il;Italy=it;Ivory Coast=ci;Jamaica=jm;Japan=jp;Jordan=jo;Kazakhstan=kz;Kenya=ke;Kosovo=xk;Kuwait=kw;Kyrgyzstan=kg;Latvia=lv;Lebanon=lb;Lesotho=ls;Liberia=lr;Libya=ly;Liechtenstein=li;Lithuania=lt;Luxembourg=lu;Madagascar=mg;Malawi=mw;Malaysia=my;Mali=ml;Malta=mt;Martinique=mq;Mauritania=mr;Mauritius=mu;Mexico=mx;Moldova=md;Montenegro=me;Montserrat=ms;Morocco=ma;Mozambique=mz;Myanmar=mm;Namibia=na;Nepal=np;Netherlands=nl;New Caledonia=nc;New Zealand=nz;Nicaragua=ni;Niger=ne;Nigeria=ng;North Korea=kp;North Macedonia=mk;Northern Ireland=gb-nir;Norway=no;Oman=om;Pakistan=pk;Palestine=ps;Panama=pa;Papua New Guinea=pg;Paraguay=py;Peru=pe;Philippines=ph;Poland=pl;Portugal=pt;Puerto Rico=pr;Qatar=qa;Republic of Ireland=ie;Romania=ro;Russia=ru;Rwanda=rw;Saint Kitts and Nevis=kn;Saint Lucia=lc;Saint Martin=mf;Saint Vincent and the Grenadines=vc;Samoa=ws;San Marino=sm;Saudi Arabia=sa;Scotland=gb-sct;Senegal=sn;Serbia=rs;Sierra Leone=sl;Singapore=sg;Sint Maarten=sx;Slovakia=sk;Slovenia=si;Solomon Islands=sb;South Africa=za;South Korea=kr;Spain=es;Sudan=sd;Suriname=sr;Sweden=se;Switzerland=ch;Syria=sy;Tahiti=pf;Taiwan=tw;Tajikistan=tj;Tanzania=tz;Thailand=th;Togo=tg;Tonga=to;Trinidad and Tobago=tt;Tunisia=tn;Turkey=tr;Turkmenistan=tm;Turks and Caicos Islands=tc;Uganda=ug;Ukraine=ua;United Arab Emirates=ae;United States=us;United States Virgin Islands=vi;Uruguay=uy;Uzbekistan=uz;Vanuatu=vu;Venezuela=ve;Vietnam=vn;Wales=gb-wls;Yemen=ye;Zambia=zm;Zimbabwe=zw""".split(";"))
teams, turniere = {}, []


def tage(a, b):
    return (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days


def laenderspiele():
    txt = holen("martj42/international_results/master/results.csv")
    if not txt:
        raise SystemExit("Länderspiele fehlen – Turniere bleiben unverändert")
    elfer = {(r["date"], r["home_team"], r["away_team"]): r["winner"]
             for r in csv.DictReader(io.StringIO(holen("martj42/international_results/master/shootouts.csv") or "date,home_team,away_team,winner\n"))}
    alle = list(csv.DictReader(io.StringIO(txt)))
    for tid, name in LAND_TURNIERE:
        rows = sorted((r for r in alle if r["tournament"] == name), key=lambda r: r["date"])
        ausgaben, letztes = [], None
        for r in rows:
            j = int(r["date"][:4])
            if tid == "nations":  # läuft über zwei Jahre, Beginn immer im geraden Jahr
                b = j - j % 2
                jahr = f"{b}/{str(b + 1)[2:]}"
                neu = not ausgaben or ausgaben[-1]["jahr"] != jahr
            else:                 # neue Ausgabe, wenn mehr als 4 Monate nicht gespielt wurde
                neu = letztes is None or tage(letztes, r["date"]) > 120
                jahr = UMBENANNT.get((tid, str(j)), str(j))
                if neu and ausgaben and ausgaben[-1]["jahr"] == jahr:
                    jahr += " (2)"
            if neu:
                ausgaben.append({"jahr": jahr, "spiele": []})
            letztes = r["date"]
            tore = [int(r[k]) if r[k].strip().isdigit() else None for k in ("home_score", "away_score")]
            h, g = r["home_team"], r["away_team"]
            for t in (h, g):
                teams[t] = ISO.get(t, "")
            w = elfer.get((r["date"], h, g))
            ausgaben[-1]["spiele"].append([r["date"], h, g, *tore, 1 if w == h else 2 if w == g else 0, ""])
        if ausgaben:
            turniere.append({"id": tid, "art": "land", "ausgaben": ausgaben[::-1]})


# ---------- 2) Europacups ----------
FIFA = dict(p.split("=") for p in "ALB=al;AND=ad;ARM=am;AUT=at;AZE=az;BEL=be;BIH=ba;BLR=by;BUL=bg;CRO=hr;CYP=cy;CZE=cz;DEN=dk;ENG=gb-eng;ESP=es;EST=ee;FIN=fi;FRA=fr;FRO=fo;GEO=ge;GER=de;GIB=gi;GRE=gr;HUN=hu;IRL=ie;ISL=is;ISR=il;ITA=it;KAZ=kz;KOS=xk;LIE=li;LTU=lt;LUX=lu;LVA=lv;MCO=mc;MDA=md;MKD=mk;MLT=mt;MNE=me;NED=nl;NIR=gb-nir;NOR=no;POL=pl;POR=pt;ROU=ro;RUS=ru;SCO=gb-sct;SMR=sm;SRB=rs;SUI=ch;SVK=sk;SVN=si;SWE=se;TUR=tr;UKR=ua;WAL=gb-wls".split(";"))
# Ein Verein heißt je nach Saison und Quelle anders. Links der einheitliche Name (wie auf unseren Länderseiten), dann der Ländercode, rechts die Schreibweisen.
VEREINE = """AEK Athen=gr=AEK Athens;Arsenal=gb-eng=Arsenal FC;Aston Villa=gb-eng=Aston Villa FC;Atlético Madrid=es=Atleti,Club Atlético de Madrid;Borussia Dortmund=de=B. Dortmund;Barcelona=es=FC Barcelona;Bayern München=de=Bayern Munich,FC Bayern München;Bodø/Glimt=no=FK Bodø/Glimt;Club Brugge=be=Club Brugge KV;Como=it=;Fenerbahçe=tr=Fenerbahce;Feyenoord=nl=Feyenoord Rotterdam;Galatasaray=tr=Galatasaray SK;Inter=it=FC Internazionale Milano;LASK=at=;RB Leipzig=de=Leipzig;Lens=fr=RC Lens,Racing Club de Lens;Lille=fr=Lille OSC;Liverpool=gb-eng=Liverpool FC;Manchester City=gb-eng=Man City,Manchester City FC;Manchester United=gb-eng=Man Utd,Manchester United FC;Napoli=it=SSC Napoli;PSV=nl=PSV Eindhoven;Paris Saint-Germain=fr=Paris,Paris Saint-Germain FC;Porto=pt=FC Porto;Real Betis=es=;Real Madrid=es=Real Madrid CF;Roma=it=AS Roma;Slovan Bratislava=sk=S. Bratislava,ŠK Slovan Bratislava;Sabah=az=Sabah FK;Shakhtar Donetsk=ua=Shakhtar,FK Shakhtar Donetsk;Slavia Praha=cz=Slavia Prague,SK Slavia Praha;Sporting CP=pt=Sporting Clube de Portugal;VfB Stuttgart=de=Stuttgart;Viking=no=;Villarreal=es=Villarreal CF;Bournemouth=gb-eng=AFC Bournemouth;AZ Alkmaar=nl=;Anderlecht=be=RSC Anderlecht;Ararat-Armenia=am=;Benfica=pt=SL Benfica,Sport Lisboa e Benfica;Beşiktaş=tr=Besiktas;Celje=si=NK Celje;Celta Vigo=es=Celta;Celtic=gb-sct=Celtic FC;Crystal Palace=gb-eng=;Ferencváros=hu=Ferencvárosi TC;Dinamo Zagreb=hr=GNK Dinamo,GNK Dinamo Zagreb;Hapoel Be'er Sheva=il=H. Beer-Sheva;Hoffenheim=de=1899 Hoffenheim;Jagiellonia Białystok=pl=Jagiellonia;Juventus=it=Juventus FC;Lech Poznań=pl=Lech Poznan;Bayer Leverkusen=de=Leverkusen,Bayer 04 Leverkusen;Levski Sofia=bg=;Lillestrøm=no=Lillestrom;Lyon=fr=Olympique Lyonnais;Marseille=fr=Olympique Marseille,Olympique de Marseille;Milan=it=AC Milan;NEC Nijmegen=nl=N.E.C.;OFI Kreta=gr=OFI Crete;Olympiakos=gr=Olympiacos,Olympiakos Piraeus,PAE Olympiakos SFP;Omonia Nikosia=cy=Omonia;RB Salzburg=at=Salzburg,FC Red Bull Salzburg;Real Sociedad=es=Real Sociedad de Fútbol;Rennes=fr=Stade Rennais;Sparta Praha=cz=Sparta Prague,AC Sparta Praha;Sturm Graz=at=SK Sturm Graz;Sunderland=gb-eng=;Torreense=pt=;Union SG=be=Royale Union Saint-Gilloise,Union Saint-Gilloise;Viktoria Plzeň=cz=Viktoria Plzen;Aarhus=dk=;Ajax=nl=AFC Ajax;Atalanta=it=Atalanta BC;Borac Banja Luka=ba=Borac;Braga=pt=Sporting Braga,Sporting Clube de Braga;Brann=no=;Brighton=gb-eng=Brighton & Hove Albion;CSKA Sofia=bg=;FC København=dk=Copenhagen,F.C. København;Crvena Zvezda=rs=Red Star Belgrade,FK Crvena Zvezda;Egnatia=al=;SC Freiburg=de=Freiburg;Gent=be=KAA Gent;Getafe=es=;Hajduk Split=hr=;Hearts=gb-sct=Heart of Midlothian;Iberia 1999=ge=Iberia Tbilisi;Inter Escaldes=ad=;Jablonec=cz=FK Jablonec;Kairat Almaty=kz=FK Kairat;Kauno Žalgiris=lt=;KuPS Kuopio=fi=;Lincoln Red Imps=gi=L. Red Imps;Lugano=ch=FC Lugano;Midtjylland=dk=FC Midtjylland;Mjällby=se=Mjällby AIF;Monaco=mc=AS Monaco,AS Monaco FC;Nordsjælland=dk=FC Nordsjælland;Pafos=cy=Paphos FC;Panathinaikos=gr=;Riga=lv=;St. Truiden=be=Sint-Truidense;Thun=ch=;Trabzonspor=tr=;Twente=nl=FC Twente;Universitatea Craiova=ro=U. Craiova;Chelsea=gb-eng=Chelsea FC;Newcastle United=gb-eng=Newcastle United FC;Tottenham=gb-eng=Tottenham Hotspur,Tottenham Hotspur FC;Athletic Bilbao=es=Athletic Club;Lazio=it=Lazio Roma,SS Lazio;Qarabağ=az=Qarabağ Ağdam FK,Qarabağ FK;FCSB=ro=FC Steaua Bucureşti""".split(";")
EINHEIT = {}
for z in VEREINE:
    n, iso, andere = z.split("=")
    for a in [n] + [x for x in andere.split(",") if x]:
        EINHEIT[a] = (n, iso)

MON = {m: i for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), 1)}
TAG = re.compile(r"^\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+(\d{1,2})(?:\s+(\d{4}))?\s*$")
SPIEL = re.compile(r"^\s*(?:\d{1,2}[:.]\d{2}\s+)?(\S.*?)\s+\(([A-Z]{3})\)\s+v\s+(\S.*?)\s+\(([A-Z]{3})\)\s+(.*)$")


def verein(name, code=None):
    n, iso = EINHEIT.get(name, (name, FIFA.get(code, "")))
    teams[n] = iso
    return n


def runde(kopf):
    k = kopf.lower()
    if "round of 16" in k: return "R16"
    if "quarter" in k: return "VF"
    if "semi" in k: return "HF"
    m = re.search(r"matchday\s*(\d+)", k)
    if "league" in k: return "L" + (m.group(1) if m else "")
    if "group" in k or "gruppe" in k: return "G"
    if "sechzehntel" in k or "playoff" in k or "play-off" in k or "round of 32" in k or "knockout" in k: return "PO"
    if "final" in k: return "F"
    return ""


def openfootball(txt, startjahr):
    out, jahr, lastmon, tag, rd = [], startjahr, None, None, ""
    for z in txt.split("\n"):
        if z.startswith("▪") or z.startswith("»"):
            rd = runde(z)
            lastmon = None  # jede Gruppe beginnt wieder vorne; Jahr aus Monat (Juli bis Dezember = Startjahr)
            continue
        d = TAG.match(z)
        if d:
            mon = MON[d.group(1)]
            j = int(d.group(3)) if d.group(3) else startjahr + (0 if mon >= 9 or (mon >= 7 and startjahr != 2019) else 1)
            tag = f"{j}-{mon:02d}-{int(d.group(2)):02d}"
            continue
        m = SPIEL.match(z)
        if not m or not tag:
            continue
        rest = m.group(5)
        # "5-6 pen. 2-1 a.e.t. (1-0, 0-0)" -> Ergebnis nach Verlängerung 2-1, Elfmeterschießen 5-6
        p = re.match(r"(\d+)-(\d+) pen\.\s*(.*)$", rest)
        elf = 0
        if p:
            elf, rest = (1 if int(p.group(1)) > int(p.group(2)) else 2), p.group(3)
        e = re.match(r"(\d+)-(\d+)", rest)
        if not e:
            continue
        out.append([tag, verein(m.group(1), m.group(2)), verein(m.group(3), m.group(4)), int(e.group(1)), int(e.group(2)), elf, rd])
    return out


def matchday(ordner, kurz):
    """Laufende Saison: Ergebnisse und die nächsten Spiele. Dasselbe Spiel steht teils doppelt mit anderer Schreibweise drin."""
    out = {}
    for art in ("results", "fixtures"):
        txt = holen(f"oladeeayo/open-matchday/master/data/{ordner}/{art}_{kurz}.csv")
        for r in csv.DictReader(io.StringIO(txt or "")):
            if not r.get("home") or not r.get("away"):
                continue
            if art == "fixtures" and r["date"] < HEUTE:
                continue
            h, g = verein(r["home"]), verein(r["away"])
            tore = [int(float(r[k])) if art == "results" and r.get(k) else None for k in ("ft_home", "ft_away")]
            if art == "results" and None in tore:
                continue
            gw = int(r["gw"]) if (r.get("gw") or "").isdigit() else 0
            out.setdefault((r["date"], h, g), [r["date"], h, g, *tore, 0, f"L{gw}" if 1 <= gw <= 8 else ""])
    return sorted(out.values(), key=lambda s: s[0])


def europacups():
    heute = datetime.date.today()
    akt = heute.year if heute.month >= 7 else heute.year - 1
    for tid, datei, ab, ordner in [("cl", "cl", 2011, "UEFA_1_champions-league"), ("el", "el", 2020, "UEFA_1_europa-league"),
                                   ("conf", "conf", 2021, "UEFA_1_conference-league")]:
        ausgaben = []
        for j in range(ab, akt + 1):
            saison = f"{j}-{str(j + 1)[2:]}"
            txt = holen(f"openfootball/champions-league/master/{saison}/{datei}.txt")
            spiele = openfootball(txt, j) if txt else []
            if not spiele and j >= 2026:  # open-matchday gibt es ab 2026/27
                spiele = matchday(ordner, saison[2:4] + saison[5:])
            if spiele:
                ausgaben.append({"jahr": saison.replace("-", "/"), "spiele": sorted(spiele, key=lambda s: s[0])})
        if ausgaben:
            turniere.append({"id": tid, "art": "verein", "ausgaben": ausgaben[::-1]})


laenderspiele()
europacups()
if AUSFALL and os.path.exists(ZIEL):  # lieber die vollständige Fassung vom letzten Mal behalten
    raise SystemExit(f"{len(AUSFALL)} Dateien nicht erreichbar – vorige Fassung bleibt")
json.dump({"stand": HEUTE, "turniere": turniere, "teams": teams}, open(ZIEL, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for t in turniere:
    print(f"Turnier {t['id']}: {len(t['ausgaben'])} Ausgaben, {sum(len(a['spiele']) for a in t['ausgaben'])} Spiele, neueste {t['ausgaben'][0]['jahr']}")
print("Ohne Flagge:", ", ".join(sorted(n for n, i in teams.items() if not i)) or "–")
