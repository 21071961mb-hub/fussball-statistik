# Fußball-Vereinsvergleich (online)

Private Statistik-Seite für Freunde. Die Seite ist mit einem Zugangscode verschlüsselt; in diesem Projekt liegen nur Programme, keine Daten.

## Wie es funktioniert

- Jeden Tag um 05:30 Uhr (belgische Winterzeit) lädt GitHub Actions die neuesten Spiele aus öffentlichen Quellen, berechnet die Statistik und veröffentlicht die Seite neu.
- Die fertige Seite wird mit dem Code verschlüsselt (AES-256, Schlüssel über PBKDF2). Ohne Code ist nur Zeichensalat zu sehen.
- Der Code steht nicht hier, sondern als Secret `SEITEN_CODE` in den Einstellungen des Projekts (Settings → Secrets and variables → Actions).

## Ordner

- `skripte/` – Laden (`quellen_laden.py`), Berechnen (`daten_aktualisieren.py` und Helfer), Verschlüsseln (`web_bauen.py`, `huelle.html` = Code-Abfrage)
- `seite/` – die Webseite selbst (Vergleich, Anleitung, Bilder)
- `.github/workflows/aktualisieren.yml` – der tägliche Ablauf

## Code ändern

Secret `SEITEN_CODE` ändern, dann unter „Actions“ → „Daten aktualisieren …“ → „Run workflow“. Danach gilt nur noch der neue Code.

## Quellen (nicht kommerzielle Nutzung)

football-data.co.uk (© Joseph Buchdahl, über Char2mant/futbol-veri-aynasi und xgabora/Club-Football-Match-Data), open-matchday (oladeeayo/open-matchday), openfootball, OpenLigaDB.
