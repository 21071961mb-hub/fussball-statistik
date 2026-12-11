"""Holt aktuelle Schlagzeilen zu Spielmanipulation im Fußball (Google-News-RSS, mehrere Sprachen).
Aufruf: python meldungen_laden.py <ziel.json>
Nur Titel, Quelle, Datum und Link werden gespeichert. Das sind ungeprüfte Nachrichten, keine Urteile.
Klappt das Laden nicht, bleibt die alte Datei (falls vorhanden) einfach liegen.
"""
import datetime, email.utils, json, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET


SUCHEN = [("de", "DE", "Spielmanipulation Fußball"), ("en", "GB", "football match-fixing"),
          ("tr", "TR", "futbol şike bahis soruşturması"), ("fr", "FR", "matchs truqués football"),
          ("es", "ES", "amaño partidos fútbol"), ("it", "IT", "calcioscommesse partite truccate")]


def rss(sprache, land, frage):
    url = ("https://news.google.com/rss/search?" +
           urllib.parse.urlencode({"q": frage + " when:60d", "hl": sprache, "gl": land, "ceid": f"{land}:{sprache}"}))
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (statistik-update)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def lesen(xml, sprache):
    aus = []
    for it in ET.fromstring(xml).iter("item"):
        titel = (it.findtext("title") or "").strip()
        quelle = (it.findtext("source") or "").strip()
        if quelle and titel.endswith(" - " + quelle):
            titel = titel[: -len(quelle) - 3]
        try:
            d = email.utils.parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
        except Exception:
            d = ""
        link = (it.findtext("link") or "").strip()
        if titel and link.startswith("https://"):
            aus.append(dict(d=d, titel=titel, quelle=quelle, url=link, sprache=sprache))
    return aus


if __name__ == "__main__":
    ZIEL = sys.argv[1]
    alle, gesehen = [], set()
    for sp, land, frage in SUCHEN:
        try:
            for m in lesen(rss(sp, land, frage), sp):
                k = m["titel"].lower()
                if k not in gesehen:
                    gesehen.add(k)
                    alle.append(m)
        except Exception as e:
            print("Meldungen", sp, "übersprungen:", e)
    if not alle:
        raise SystemExit("keine Meldungen geladen – alte Datei bleibt")
    alle.sort(key=lambda m: m["d"], reverse=True)
    json.dump(alle[:120], open(ZIEL, "w", encoding="utf-8"), ensure_ascii=False)
    print("Meldungen:", len(alle[:120]), "Stand", datetime.date.today())
