# Wandelt die Schiedsrichterliste (hakemler_tumu_2026.csv, ; getrennt) in eine verschlüsselte Datei seite/schiris.bin um.
# Die Liste stammt u. a. von FIFA (nur private, nicht kommerzielle Nutzung) und liegt deshalb nur verschlüsselt im Repo.
# Aufruf (lokal, mit Umgebungsvariable SEITEN_CODE): python schiri_liste_umwandeln.py <csv> <ziel.bin>
import csv, gzip, json, os, re, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

QUELLE, ZIEL = sys.argv[1:3]
CODE = os.environ["SEITEN_CODE"]
LAND = {"ABD": "USA", "Almanya": "Deutschland", "Arjantin": "Argentinien", "Avusturya": "Österreich", "Azerbaycan": "Aserbaidschan",
        "Belçika": "Belgien", "Brezilya": "Brasilien", "Çekya": "Tschechien", "Çin": "China", "Danimarka": "Dänemark",
        "Finlandiya": "Finnland", "Fransa": "Frankreich", "Hollanda": "Niederlande", "İngiltere": "England", "İrlanda": "Irland",
        "İskoçya": "Schottland", "İspanya": "Spanien", "İsveç": "Schweden", "İsviçre": "Schweiz", "İtalya": "Italien",
        "Japonya": "Japan", "Meksika": "Mexiko", "Norveç": "Norwegen", "Polonya": "Polen", "Portekiz": "Portugal",
        "Romanya": "Rumänien", "Rusya": "Russland", "Slovakya": "Slowakei", "Türkiye": "Türkei", "Ukrayna": "Ukraine",
        "Yunanistan": "Griechenland"}
ROLLE = {"Hakem": "Schiedsrichter", "Yardımcı hakem": "Assistent", "VAR (Video Maç Görevlisi)": "VAR"}
rows = []
for r in csv.DictReader(open(QUELLE, encoding="utf-8-sig"), delimiter=";"):
    land = LAND.get(r["Ülke"].strip())
    if not land:
        print("Land unbekannt:", r["Ülke"]); continue
    fifa = r["FIFA statüsü"].startswith("Evet")
    m = re.search(r"ulusal lig hakemi: ([^(]+)", r["FIFA statüsü"])
    liga = ""
    if not fifa and m:
        t = m.group(1)
        name = re.split(r" (?:\d{4}|profesyonel|hakem|üst klasman|VAR hakemi)", t)[0].strip()
        j = re.search(r"(20\d\d)(?:[/-](?:20)?(\d\d))?", t)
        liga = name + (f" {j.group(1)}/{j.group(2)}" if j and j.group(2) else f" {j.group(1)}" if j else "")
    rows.append([land, r["Ad Soyad"].strip(), ROLLE.get(r["Görev"].strip(), r["Görev"].strip()),
                 r["FIFA kokartı (yıl)"].strip(), "w" if r["Cinsiyet"].startswith("Kad") else "", 1 if fifa else 0, liga])
txt = json.dumps({"r": rows}, ensure_ascii=False, separators=(",", ":"))
salt, iv = os.urandom(16), os.urandom(12)
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=600_000).derive(CODE.encode())
open(ZIEL, "wb").write(b"FB1" + salt + iv + AESGCM(key).encrypt(iv, gzip.compress(txt.encode(), 9), None))
print(len(rows), "Einträge ->", ZIEL)
