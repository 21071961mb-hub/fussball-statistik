"""Wandelt open-matchday results_<saison>.csv (Dateiname hier: <LIGA>__<saison>.csv, z. B. __2627) in das Import-Format (wie in AUFGABE_GEMINI.md) um.
Aufruf: python convert_om.py <ordner mit <CODE>.csv> <zielordner>"""
import csv, os, sys, glob

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
MAP = {"BEL_1": ("Belgien", "Belgien"), "BEL_2": ("Belgien", "Belgien"), "ESP_2": ("Spanien", "Spanien"), "FRA_2": ("Frankreich", "Frankreich"),
       "GER_2": ("Deutschland", "Deutschland"), "GER_3": ("Deutschland", "Deutschland"), "ITA_2": ("Italien", "Italien"), "NED_2": ("Niederlande", "Niederlande"),
       "POR_2": ("Portugal", "Portugal"), "TUR_2": ("Türkei", "Tuerkei"), "GRE_2": ("Griechenland", "Griechenland"),
       "AUT_1": ("Österreich", "Oesterreich"), "CZE_1": ("Tschechien", "Tschechien"), "NOR_1": ("Norwegen", "Norwegen"),
       "SVK_1": ("Slowakei", "Slowakei"), "UKR_1": ("Ukraine", "Ukraine"),
       "SCO_2": ("Schottland", "Schottland"), "RUS_1": ("Russland", "Russland")}
COLS = "Land;Liga;Saison;Datum;Heimteam;Gastteam;Tore_Heim;Tore_Gast;HZ_Heim;HZ_Gast;Ecken_Heim;Ecken_Gast;Gelb_Heim;Gelb_Gast;Rot_Heim;Rot_Gast;Quote_1;Quote_X;Quote_2;Quelle_URL;Schuesse_Heim;Schuesse_Gast;AufsTor_Heim;AufsTor_Gast".split(";")
for fn in sorted(glob.glob(os.path.join(SRC, "*.csv"))):
    b = os.path.basename(fn)
    code = b[:5]
    if code not in MAP:
        continue
    land, fland = MAP[code]
    liga = int(code[4])
    name, kurz = b[:-4].split("__")
    saison = "20" + kurz[:2] if land == "Norwegen" else f"20{kurz[:2]}/{kurz[2:]}"
    url = f"https://github.com/oladeeayo/open-matchday/blob/master/data/{name}/results_{kurz}.csv"
    rows = list(csv.DictReader(open(fn, encoding="utf-8-sig")))
    out = os.path.join(OUT, f"{fland}_{liga}_{saison.replace('/', '-')}.csv")
    with open(out, "w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(COLS)
        for r in rows:
            w.writerow([land, liga, saison, r["date"], r["home"], r["away"], r["ft_home"], r["ft_away"], r["ht_home"], r["ht_away"],
                        r["home_corners"], r["away_corners"], r["home_yellow"], r["away_yellow"], r["home_red"], r["away_red"],
                        "", "", "", url + f" (Quelle: {r['source']})",
                        r.get("home_shots", ""), r.get("away_shots", ""), r.get("home_target", ""), r.get("away_target", "")])
    print(os.path.basename(out), len(rows))
