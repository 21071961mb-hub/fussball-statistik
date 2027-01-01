# Fußball-Statistik (online)

Private Statistik-Seite für Freunde. Die Seite ist mit einem Zugangscode verschlüsselt; in diesem Projekt liegen nur Programme und eine öffentliche Ergebnisliste der türkischen 1. Lig (`importe/`, Quelle: tff.org).

## Wie es funktioniert

- Zweimal am Morgen (geplant 04:17 und 06:47 Uhr belgische Winterzeit, GitHub startet manchmal später) lädt GitHub Actions die neuesten Spiele aus öffentlichen Quellen, berechnet die Statistik und veröffentlicht die Seite neu.
- Die fertige Seite wird mit dem Code verschlüsselt (AES-256, Schlüssel über PBKDF2). Ohne Code ist nur Zeichensalat zu sehen.
- Der Code steht nicht hier, sondern als Secret `SEITEN_CODE` in den Einstellungen des Projekts (Settings → Secrets and variables → Actions).

## Ordner

- `skripte/` – Laden (`quellen_laden.py`), Berechnen (`daten_aktualisieren.py` und Helfer), Verschlüsseln (`web_bauen.py`, `huelle.html` = Code-Abfrage)
- `importe/` – einmalig übernommene Ergebnisse, die in den täglichen Quellen fehlen (türkische 1. Lig ab 2021/22, Quelle: TFF, tff.org; `playoffs/`: Play-offs der Serie B, Quellen: openfootball und Sportpresse)
- `seite/` – die Webseite selbst (Vergleich, Anleitung, Bilder)
- `.github/workflows/aktualisieren.yml` – der tägliche Ablauf

## Code ändern

Secret `SEITEN_CODE` ändern, dann unter „Actions“ → „Daten aktualisieren …“ → „Run workflow“. Danach gilt nur noch der neue Code.

## Quellen (nicht kommerzielle Nutzung)

football-data.co.uk (© Joseph Buchdahl, über Char2mant/futbol-veri-aynasi und xgabora/Club-Football-Match-Data), open-matchday (oladeeayo/open-matchday), openfootball, OpenLigaDB, Türkischer Fußballverband TFF (tff.org, türkische 1. Lig).

## Hauptseite, Länder und Turniere

- `seite/start.js`: Hauptseite (Turniere, Lieblingsländer, alle Länder), Übersicht je Land und Turnierseite. Auf einer Länderseite steht das Land in `window.AKT_LAND`; alle Bereiche zeigen dann nur dieses Land. Lieblingsländer liegen nur im Browser (`fb-favoriten`).
- `skripte/turniere_laden.py` holt die Turniere: Länderspiele von martj42/international_results (CC0), Europapokale von openfootball (CC0), laufende Europapokal-Saison von open-matchday. Es gibt nur Ergebnisse, keine Ecken, Karten und Quoten. Die Europa League und die Conference League 2025/26 fehlen in den Quellen.
- `skripte/national_laden.py` und `seite/national.js`: Nationalmannschaft je Land (voraussichtliche Elf aus dem aktuellen Kader, letzte Turnieraufstellungen, Ersatzspieler, Trainer, Kader, Länderspiele). Kader, Trainer, Positionen und angesetzte Spiele stammen aus der englischen Wikipedia (CC BY-SA 4.0), der WM-Kader 2026 von openfootball (CC0), Ergebnisse von martj42 (CC0). Die Elf für heute ist unsere Schätzung und so gekennzeichnet. Klappt das Laden nicht, bleibt die letzte gespeicherte Fassung.
- `historie/aufstellungen.json`: geprüfte Aufstellungen aller großen Länderturniere seit 1930 (Wikipedia, CC BY-SA 4.0, gekürzt und umgeformt), einmalig gebaut mit `skripte/historie_bauen.py`. Eine Aufstellung zählt nur, wenn Datum, Länder, Ergebnis und Torschützen zur zweiten Quelle (martj42, CC0) passen; der Rest bleibt eine sichtbare Lücke. Neue Turniere holt `national_laden.py` (Liste `SEITEN`: für jedes neue Turnier ergänzen). Online liegt alles verschlüsselt in `inhalt/historie.bin` und wird erst beim Öffnen eines Spiels geladen.
- `seite/flaggen/`: Flaggen aus flag-icons (MIT), auf 120×90 verkleinert. Neues Land: Code in `LAND_ISO` (start.js) eintragen und `<code>.webp` ablegen.

## Kommende Spiele und Übungs-Spielschein

- `skripte/kommende_bauen.py` lädt jeden Morgen die kommenden Spiele mit Quoten von football-data.co.uk (`fixtures.csv`, `new_league_fixtures.csv`) und die Ergebnisse der letzten Wochen. Daraus entsteht die Seite „Kommende Spiele“.
- Der Spielschein ist **nur zum Üben** (Spielpunkte, kein Geld). Die Scheine liegen nur im Browser des jeweiligen Geräts und werden mit unseren eigenen Ergebnissen ausgewertet.
- Teil 2 (optional): `skripte/oddsapi_laden.py` holt für Süper Lig, Bundesliga, LaLiga und Champions League aktuelle Quoten von The Odds API (kostenloser Plan, 500 Abfragen im Monat, Verbrauch ca. 12–14 pro Tag). Dafür das Secret `ODDS_API_KEY` eintragen. Ohne Secret wird der Schritt übersprungen.

## Oto-Kupon (automatische Übungs-Scheine)

`skripte/oto_kupon.py` spielt jeden Abend 10 Scheine zu 100 Lira **Spielgeld** für den nächsten türkischen Tag: 2 Bankos und bis zu 4 weitere Kernspiele (Favoriten, nach Bewertung in Prozent; Spiel 4 bis 6 erst ab `KERN_AB`), darauf ein festes Schema (`SCHEMA`) aus sicheren, großen (4 Favoriten), mittleren und riskanten Scheinen (Halbzeit/Ende), Scheinen mit Unterwetten (Tore, Ecken, Halbzeit, bis 6 Spiele) und einem Joker. Unverändert bis 01.02.2027; `varianten` rechnet andere Einstellungen zum Vergleich mit. Jede Strategie liegt mit Regeln, Einstellungen, Rückwärtstest und vollständigem Programm in `strategien/` und wird dort nie geändert (ein Test prüft das); jeder Schein trägt die Nummer seiner Strategie. Eine neue Strategie bekommt eine neue Nummer, eine Fehlerbehebung eine neue Version. Beobachtung 01.01. bis 31.03.2027. Alle Regeln stehen oben im Skript, jede Änderung kommt mit Datum in `REGELN`.

- **Nach dem Spiel:** `nachher` speichert zu jedem falschen Tipp den wahrscheinlichsten Grund, `berichte` und `schema` rechnen Wochen, Monate und andere Spielweisen aus. Die Summen stehen auch im Protokoll des Laufs (Zeile `BERICHT`).
- **`tipps/spiele_von_hand.json`**: Spiele, die in der täglichen Quelle fehlten, mit Quellenangabe.
- **`seite/betlib.js`**: Rechner für Einzel, System und Kombi von [1player/betlib](https://github.com/1player/betlib) (MIT), für die Simulation auf der Seite.
- **Zweiter Zeuge (`zeugenwetten`, ab 01.01.2027):** Im Hintergrund, mit eigener Kasse: Tipps der Wert-Formel, denen auch die Wettbörse Betfair (`BFEH/BFED/BFEA`) zustimmt. Nie auf einem Schein, ändert keine Strategie.
- **`tipps/oto.bin`**: festgeschriebene Scheine, verschlüsselt mit dem Zugangscode (gleiche Regel wie `tipps.bin`, wenn der Code gewechselt wird).
- **Quoten:** 1X2 und Über/Unter 2,5 sind echt (Schnitt englischer und europäischer Buchmacher von football-data.co.uk, vor dem Spiel); `iddaa_schein` rechnet daneben aus, was iddaa bei rund 15 % Abzug (`IDDAA`) ungefähr zahlen würde, ohne den Schein zu ändern. Asian Handicap getestet (9.578 Favoriten 7/2022-12/2026): nicht besser als Sieg, daher nicht dabei. Halbzeiten, Ecken usw. sind vorsichtig geschätzt (Zeichen ≈ auf der Seite).
- **Sieg/Unentschieden/Niederlage:** Quoten der Buchmacher, korrigiert um ihre Verzerrung und die Form (`Werte.ausgang`, Gewichte aus 2003-2018 gelernt).
- **Lern-Matrix:** Je Wettart und Sorte lernt das Skript aus allen vergangenen Spielen, wie weit es der eigenen Statistik trauen darf.

## Prognosen für alle Länder (Reiter „Modell“)

`skripte/modell_welt.py` rechnet je Land ein eigenes Dixon-Coles-Modell (penaltyblog) aus den Ergebnissen seit Sommer der Vorsaison. Quoten fließen nicht in die Prognose ein. Ein Land braucht mindestens 100 Ergebnisse, jeder Verein mindestens 6.

- **Feste Tipps (nur Spielpunkte):** 10 Punkte auf den wahrscheinlichsten Ausgang, vor dem Anstoß festgeschrieben, danach nie mehr geändert. Vergleich: gleicher Einsatz auf den Favoriten der Buchmacher. Kein echtes Geld, keine Wettberatung.
- **`tipps/tipps.bin`** enthält alle Tipps, verschlüsselt mit dem Zugangscode. Wird der Code geändert, muss diese Datei mit dem alten Code geöffnet und neu verschlüsselt werden.
- **Rückprüfung** (1163 Spiele, 01.10.–28.12.2026, 11 Länder): Modell 54,0 % richtig, Favorit der Buchmacher 55,6 %; Rückzahlung je 100 Punkte 97,3 gegen 98,3.
- Tests: `python -m unittest discover -s tests`
