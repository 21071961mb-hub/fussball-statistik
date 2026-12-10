"""Wandelt open-matchday results_2627.csv in das Import-Format (wie in AUFGABE_GEMINI.md) um.
Aufruf: python convert_om.py <ordner mit <CODE>.csv> <zielordner>"""
import csv, os, sys, glob

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
MAP = {"BEL_1": ("Belgien", "Belgien"), "BEL_2": ("Belgien", "Belgien"), "ESP_2": ("Spanien", "Spanien"), "FRA_2": ("Frankreich", "Frankreich"),
       "GER_2": ("Deutschland", "Deutschland"), "ITA_2": ("Italien", "Italien"), "NED_2": ("Niederlande", "Niederlande"),
       "POR_2": ("Portugal", "Portugal"), "TUR_2": ("Türkei", "Tuerkei"), "GRE_2": ("Griechenland", "Griechenland"),
       "AUT_1": ("Österreich", "Oesterreich"), "CZE_1": ("Tschechien", "Tschechien"), "NOR_1": ("Norwegen", "Norwegen"),
       "SVK_1": ("Slowakei", "Slowakei"), "UKR_1": ("Ukraine", "Ukraine")}
COLS = "Land;Liga;Saison;Datum;Heimteam;Gastteam;Tore_Heim;Tore_Gast;HZ_Heim;HZ_Gast;Ecken_Heim;Ecken_Gast;Gelb_Heim;Gelb_Gast;Rot_Heim;Rot_Gast;Quote_1;Quote_X;Quote_2;Quelle_URL".split(";")
for fn in sorted(glob.glob(os.path.join(SRC, "*.csv"))):
    b = os.path.basename(fn)
    code = b[:5]
    if code not in MAP:
        continue
    land, fland = MAP[code]
    liga = int(code[4])
    saison = "2026" if land == "Norwegen" else "2026/27"
    url = f"https://github.com/oladeeayo/open-matchday/blob/master/data/{b[:-4]}/results_2627.csv"
    rows = list(csv.DictReader(open(fn, encoding="utf-8-sig")))
    out = os.path.join(OUT, f"{fland}_{liga}_{saison.replace('/', '-').replace('2026-27', '2026-27')}.csv")
    with open(out, "w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(COLS)
        for r in rows:
            w.writerow([land, liga, saison, r["date"], r["home"], r["away"], r["ft_home"], r["ft_away"], r["ht_home"], r["ht_away"],
                        r["home_corners"], r["away_corners"], r["home_yellow"], r["away_yellow"], r["home_red"], r["away_red"],
                        "", "", "", url + f" (Quelle: {r['source']})"])
    print(os.path.basename(out), len(rows))
