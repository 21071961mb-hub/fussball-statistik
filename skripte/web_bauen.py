"""Baut die geschützte Online-Webseite.
Aufruf: python web_bauen.py <seiten-ordner> <daten-ordner> <ziel-ordner>
Der Zugangscode kommt aus der Umgebungsvariable SEITEN_CODE (bei GitHub als "Secret" hinterlegt).

Was passiert:
- Vergleich.html wird mit i18n.js, suche.js usw. zu EINER Seite zusammengefügt.
- Die Daten hängen als kompaktes JSON hinter der Seite (Trenner siehe TRENNER). huelle.html liest sie getrennt ein;
  das ist viel schneller, als wenn der Browser sie als Programmtext im HTML lesen muss.
- Diese Seite (und Anleitung.html) wird gepackt (gzip) und mit dem Code verschlüsselt (AES-256-GCM,
  Schlüssel aus dem Code über PBKDF2 mit 600.000 Runden). Online liegt nur der verschlüsselte Inhalt.
- Davor kommt eine kleine Seite mit Code-Abfrage, die im Browser entschlüsselt.
"""
import base64, datetime, glob, gzip, json, os, re, shutil, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

SEITE, DATEN, ZIEL = sys.argv[1:4]
CODE = os.environ.get("SEITEN_CODE", "")
if not CODE:
    raise SystemExit("SEITEN_CODE fehlt (Zugangscode als Umgebungsvariable setzen)")
RUNDEN = 600_000
STAND = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M")


def lies(p):
    return open(p, encoding="utf-8").read()


def inline_js(text):
    # "</script" darf in eingebettetem Code nicht vorkommen
    return "<script>\n" + text.replace("</script", "<\\/script") + "\n</script>"


def verschluesseln(text):
    salt, iv = os.urandom(16), os.urandom(12)
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=RUNDEN)
    key = kdf.derive(CODE.encode("utf-8"))
    roh = gzip.compress(text.encode("utf-8"), 9)
    return b"FB1" + salt + iv + AESGCM(key).encrypt(iv, roh, None)


# ---------- 1) Vergleich-Seite mit allen Daten zusammenbauen ----------
html = lies(os.path.join(SEITE, "Vergleich.html"))
lader = lies(os.path.join(DATEN, "daten.js"))
dateien = re.findall(r'src="(daten_[a-z]+\.js)"', lader)
assert dateien, "keine Länderdateien in daten.js gefunden"
lader = "\n".join(z for z in lader.split("\n") if "document.write" not in z)
spiele = []
for f in dateien:  # je Spiel eine Zeile (siehe daten_aktualisieren.py)
    spiele += [json.loads(z.rstrip().rstrip(",")) for z in lies(os.path.join(DATEN, f)).split("\n") if z.startswith("{")]
anzahl = len(spiele)
if anzahl < 30000:  # Schutz: kaputte Daten nicht veröffentlichen, die alte Seite bleibt dann online
    raise SystemExit(f"Zu wenige Spiele ({anzahl}) – Abbruch")
print("Spiele:", anzahl)
spiele.sort(key=lambda g: g["datum"])  # die Seite braucht sie nach Datum; so ist das im Browser schon erledigt


def spalten(zeilen):
    """Liste von Spielen -> Spalten; Texte als Nummern in eine Wortliste (spart Platz und Lesezeit)."""
    namen = list(dict.fromkeys(k for g in zeilen for k in g))
    out = {"n": len(zeilen), "namen": namen, "texte": {}, "werte": {}}
    for k in namen:
        w = [g.get(k) for g in zeilen]
        if any(isinstance(x, str) for x in w):
            nr = {}
            w = [None if x is None else nr.setdefault(x, len(nr)) for x in w]
            out["texte"][k] = list(nr)
        out["werte"][k] = w
    return out


ENTPACKEN = """(function () {
  const D = window.FB_DATEN, S = D.spiele, T = S.texte, W = S.werte;
  const F = new Function("W", "T", "i", "return {" + S.namen.filter(k => k !== "schiri").map(k => { const q = JSON.stringify(k);
    return q + ":" + (T[k] ? `W[${q}][i]==null?null:T[${q}][W[${q}][i]]` : `W[${q}][i]`); }).join(",") + "}");
  const A = window.SPIELE = new Array(S.n), R = W.schiri;
  for (let i = 0; i < S.n; i++) { const g = F(W, T, i); if (R && R[i] != null) g.schiri = T.schiri[R[i]]; A[i] = g; }
  window.KOMMENDE = D.kommende; window.AUFFAELLIG = D.auffaellig; window.MODELL = D.modell; window.TURNIERE = D.turniere; window.NATIONAL = D.national; window.OTO = D.oto; window.FB_DATEN = null;
})();"""
TRENNER = "\n<!--FB-DATEN-->\n"

# Kommende Spiele + Ergebnisse für die Übungs-Spielscheine (optional: fehlt die Datei, bleibt die Liste leer)
kp = os.path.join(DATEN, "kommende.json")
kommende = lies(kp) if os.path.exists(kp) else '{"spiele":[],"erg":{}}'
print("Kommende Spiele:", json.loads(kommende).get("spiele", []).__len__())

# Auffällige Spiele (optional: fehlt die Datei, zeigt die Seite einen Hinweis)
ap = os.path.join(DATEN, "auffaellig.json")
auffaellig = lies(ap) if os.path.exists(ap) else "null"
mp = os.path.join(DATEN, "modell.json")
tp = os.path.join(DATEN, "turniere.json")  # Turniere für die Hauptseite (optional: fehlt die Datei, zeigt die Hauptseite nur die Länder)
turniere = lies(tp) if os.path.exists(tp) else '{"turniere":[],"teams":{}}'
np = os.path.join(DATEN, "national.json")  # Nationalmannschaften (optional: fehlt die Datei, gibt es den Bereich nicht)
national = json.loads(lies(np)) if os.path.exists(np) else {"teams": {}, "iso": {}}
# Alte Aufstellungen: fest im Ordner historie/, neue Turniere kommen aus national.json dazu. Sie liegen in einer eigenen Datei; die Seite weiß nur, welche Spiele eine haben.
hp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "historie", "aufstellungen.json")
historie = {**(json.loads(lies(hp))["spiele"] if os.path.exists(hp) else {}), **national.pop("neu", {})}
national.pop("lagen", None)
turniere = json.loads(turniere)
for T in turniere["turniere"]:
    for s in (s for a in T["ausgaben"] for s in a["spiele"] if T["art"] == "land" and "|".join(s[:3]) in historie):
        s.append(1)
print("Aufstellungen:", len(historie))
op = os.path.join(DATEN, "oto.json")  # Oto-Kupon (optional: fehlt die Datei, zeigt die Seite einen Hinweis)
oto = lies(op) if os.path.exists(op) else "null"
modell = lies(mp) if os.path.exists(mp) else '{"spiele":[]}'

for alt, neu in [('<script src="i18n.js"></script>', inline_js(lies(os.path.join(SEITE, "i18n.js")))),
                 ('<script src="daten.js"></script>', inline_js(lader + "\n" + ENTPACKEN)),
                 ('<script src="suche.js"></script>', inline_js(lies(os.path.join(SEITE, "suche.js")))),
                 ('<script src="kommende.js"></script>', inline_js(lies(os.path.join(SEITE, "kommende.js")))),
                 ('<script src="auffaellig.js"></script>', inline_js(lies(os.path.join(SEITE, "auffaellig.js")))),
                 ('<script src="modell.js"></script>', inline_js(lies(os.path.join(SEITE, "modell.js")))),
                 ('<script src="national.js"></script>', inline_js(lies(os.path.join(SEITE, "national.js")))),
                 ('<script src="betlib.js"></script>', inline_js(lies(os.path.join(SEITE, "betlib.js")))),
                 ('<script src="oto.js"></script>', inline_js(lies(os.path.join(SEITE, "oto.js")))),
                 ('<script src="start.js"></script>', inline_js(lies(os.path.join(SEITE, "start.js")))),
                 ('<script src="archiv.js"></script>', inline_js(f"window.ARCHIV_STAND='{STAND}';window.ARCHIV_RUNDEN={RUNDEN};\n"
                                                                  + lies(os.path.join(SEITE, "archiv.js"))))]:
    assert html.count(alt) == 1, alt
    html = html.replace(alt, neu)

# Handy: Anleitung-Knopf und Sprachen nicht über den Titel legen
HANDY_CSS = ("<style>@media(max-width:700px){#topRight{position:static;flex-wrap:wrap;gap:8px;margin-bottom:10px}"
             "#langBox{flex-wrap:wrap}}</style>\n</head>")
assert html.count("</head>") == 1
html = html.replace("</head>", HANDY_CSS)

assert TRENNER not in html
html += TRENNER + json.dumps({"spiele": spalten(spiele), "kommende": json.loads(kommende), "auffaellig": json.loads(auffaellig),
                              "modell": json.loads(modell), "turniere": turniere, "national": national, "oto": json.loads(oto)}, ensure_ascii=False, separators=(",", ":"))

anleitung = lies(os.path.join(SEITE, "Anleitung.html"))

# ---------- 2) Ausgabe ----------
os.makedirs(ZIEL, exist_ok=True)
for alt in os.listdir(ZIEL):  # Inhalt leeren (Ordner selbst bleibt)
    p = os.path.join(ZIEL, alt)
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(os.path.join(ZIEL, "inhalt"))
huelle = lies(os.path.join(os.path.dirname(os.path.abspath(__file__)), "huelle.html"))

for name, inhalt, titel in [("Vergleich", html, "Fußball-Statistik"),
                            ("Anleitung", anleitung, "Gebrauchsanweisung – Fußball-Team-Analyse")]:
    with open(os.path.join(ZIEL, "inhalt", name + ".bin"), "wb") as fh:
        fh.write(verschluesseln(inhalt))
    seite = (huelle.replace("%%TITEL%%", titel)
                   .replace("%%DATEI%%", f"inhalt/{name}.bin?v={STAND}")
                   .replace("%%RUNDEN%%", str(RUNDEN)))
    with open(os.path.join(ZIEL, name + ".html"), "w", encoding="utf-8") as fh:
        fh.write(seite)

with open(os.path.join(ZIEL, "inhalt", "historie.bin"), "wb") as fh:  # alte Aufstellungen, werden erst beim Öffnen eines Spiels geladen
    fh.write(verschluesseln(json.dumps({"spiele": historie}, ensure_ascii=False, separators=(",", ":"))))
archiv = os.path.join(DATEN, "archiv.json")
if os.path.exists(archiv):  # Spielarchiv (optional): gleich verschlüsselt, wird erst beim Suchen geladen
    with open(os.path.join(ZIEL, "inhalt", "archiv.bin"), "wb") as fh:
        fh.write(verschluesseln(lies(archiv)))
if os.path.exists(os.path.join(SEITE, "schiris.bin")):  # Schiedsrichterliste (schon verschlüsselt, siehe schiri_liste_umwandeln.py)
    shutil.copy(os.path.join(SEITE, "schiris.bin"), os.path.join(ZIEL, "inhalt", "schiris.bin"))
shutil.copytree(os.path.join(SEITE, "flaggen"), os.path.join(ZIEL, "flaggen"))
shutil.copytree(os.path.join(SEITE, "anleitung-bilder"), os.path.join(ZIEL, "anleitung-bilder"))
# App-Icon, Manifest (Startbildschirm) und Vorschaubild für WhatsApp/Mail
if os.path.isdir(os.path.join(SEITE, "app-icon")):
    shutil.copytree(os.path.join(SEITE, "app-icon"), os.path.join(ZIEL, "app-icon"))
kopf = "\n".join(z for z in huelle.splitlines() if 'property="og:' in z or "twitter:" in z or 'name="description"' in z
                 or 'rel="icon"' in z or 'rel="apple-touch-icon"' in z or 'rel="manifest"' in z or "theme-color" in z or "-capable" in z or "app-title" in z)
with open(os.path.join(ZIEL, "index.html"), "w", encoding="utf-8") as fh:
    fh.write('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">'
             '<meta http-equiv="refresh" content="0;url=Vergleich.html"><title>Fußball</title>' + kopf + '</head>'
             '<body><script>location.replace("Vergleich.html"+location.search)</script>'
             '<a href="Vergleich.html">Weiter</a></body></html>')
with open(os.path.join(ZIEL, "robots.txt"), "w") as fh:
    fh.write("User-agent: *\nDisallow: /\n")
open(os.path.join(ZIEL, ".nojekyll"), "w").close()

groesse = sum(os.path.getsize(p) for p in glob.glob(os.path.join(ZIEL, "inhalt", "*.bin")))
print(f"Fertig: {ZIEL} (verschlüsselt {groesse / 1e6:.1f} MB, Stand {STAND})")
