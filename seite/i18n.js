// Übersetzungen für Vergleich.html: Deutsch (Original), Englisch, Französisch, Spanisch, Türkisch, Italienisch.
// Die Seite wird auf Deutsch erzeugt; dieses Skript übersetzt alle sichtbaren Texte. Vereinsnamen bleiben unverändert.
"use strict";
(function () {
  const LANGS = ["de", "en", "fr", "es", "tr", "it"];
  const NAMES = { de: "Deutsch", en: "English", fr: "Français", es: "Español", tr: "Türkçe", it: "Italiano" };
  // Reihenfolge der Übersetzungen: English, Français, Español, Türkçe, Italiano
  const D = {
    "Fußball – Vereinsvergleich": ["Football – Club comparison", "Football – Comparaison des clubs", "Fútbol – Comparación de clubes", "Futbol – Takım karşılaştırması", "Calcio – Confronto squadre"],
    "Land wählen:": ["Choose country:", "Choisir le pays :", "Elegir país:", "Ülke seç:", "Scegli paese:"],
    "Verein A (Heimteam)": ["Club A (home team)", "Club A (domicile)", "Club A (local)", "Takım A (ev sahibi)", "Squadra A (casa)"],
    "Verein B (Gastteam)": ["Club B (away team)", "Club B (extérieur)", "Club B (visitante)", "Takım B (deplasman)", "Squadra B (trasferta)"],
    "Vergleichen": ["Compare", "Comparer", "Comparar", "Karşılaştır", "Confronta"],
    "⇄ tauschen": ["⇄ swap", "⇄ inverser", "⇄ intercambiar", "⇄ değiştir", "⇄ scambia"],
    "A und B tauschen": ["Swap A and B", "Inverser A et B", "Intercambiar A y B", "A ile B'yi değiştir", "Scambia A e B"],
    "Land:": ["Country:", "Pays :", "País:", "Ülke:", "Paese:"],
    "Liga:": ["League:", "Championnat :", "Liga:", "Lig:", "Campionato:"],
    "Liga": ["League", "Champ.", "Liga", "Lig", "Camp."],
    "Saisons:": ["Seasons:", "Saisons :", "Temporadas:", "Sezonlar:", "Stagioni:"],
    "Saison:": ["Season:", "Saison :", "Temporada:", "Sezon:", "Stagione:"],
    "Saison": ["Season", "Saison", "Temporada", "Sezon", "Stagione"],
    "Formspiele:": ["Form games:", "Matchs de forme :", "Partidos de forma:", "Form maçları:", "Partite di forma:"],
    "Phase:": ["Phase:", "Phase :", "Fase:", "Aşama:", "Fase:"],
    "alle": ["all", "toutes", "todas", "hepsi", "tutte"],
    "regulär": ["regular season", "saison régulière", "temporada regular", "normal sezon", "stagione regolare"],
    "Play-offs": ["Play-offs", "Play-offs", "Play-offs", "Play-off", "Play-off"],
    "Zeitraum:": ["Period:", "Période :", "Periodo:", "Zaman aralığı:", "Periodo:"],
    "alles (gewählte Saisons)": ["everything (selected seasons)", "tout (saisons choisies)", "todo (temporadas elegidas)", "hepsi (seçili sezonlar)", "tutto (stagioni scelte)"],
    "letzte … Jahre ab heute": ["last … years from today", "dernières … années", "últimos … años desde hoy", "bugünden itibaren son … yıl", "ultimi … anni da oggi"],
    "Kalenderjahr": ["Calendar year", "Année civile", "Año natural", "Takvim yılı", "Anno solare"],
    "Monat": ["Month", "Mois", "Mes", "Ay", "Mese"],
    "Datum von/bis": ["Date from/to", "Date du/au", "Fecha desde/hasta", "Tarih başlangıç/bitiş", "Data da/a"],
    "Jahre": ["years", "ans", "años", "yıl", "anni"],
    "Jahr": ["Year", "Année", "Año", "Yıl", "Anno"],
    "bis": ["to", "au", "hasta", "–", "a"],
    "Spieltag von": ["Matchday from", "Journée de", "Jornada desde", "Hafta başlangıç", "Giornata da"],
    "Spieltag-Übersicht": ["Matchday overview", "Aperçu de la journée", "Resumen de la jornada", "Hafta özeti", "Riepilogo giornata"],
    "Spieltag:": ["Matchday:", "Journée :", "Jornada:", "Hafta:", "Giornata:"],
    "Spieltag": ["Matchday", "Journée", "Jornada", "Hafta", "Giornata"],
    "Wettmärkte – Trend": ["Betting markets – trend", "Marchés de paris – tendance", "Mercados de apuestas – tendencia", "Bahis marketleri – trend", "Mercati scommesse – tendenza"],
    "Gilt für das gewählte Land, die Liga, die Saisons, den Zeitraum, die Phase und die Spieltage von oben.": ["Uses the country, league, seasons, period, phase and matchdays chosen above.", "Utilise le pays, le championnat, les saisons, la période, la phase et les journées choisis ci-dessus.", "Usa el país, la liga, las temporadas, el periodo, la fase y las jornadas elegidos arriba.", "Yukarıda seçilen ülke, lig, sezonlar, zaman aralığı, aşama ve haftalar için geçerlidir.", "Vale per paese, campionato, stagioni, periodo, fase e giornate scelti sopra."],
    "Markt:": ["Market:", "Marché :", "Mercado:", "Market:", "Mercato:"],
    "Markt": ["Market", "Marché", "Mercado", "Market", "Mercato"],
    "Zeile =": ["Row =", "Ligne =", "Fila =", "Satır =", "Riga ="],
    "Gib oben zwei Vereine ein und klicke auf „Vergleichen“.": ["Enter two clubs above and click “Compare”.", "Saisissez deux clubs ci-dessus et cliquez sur « Comparer ».", "Escribe dos clubes arriba y pulsa «Comparar».", "Yukarıya iki takım yazın ve „Karşılaştır“a tıklayın.", "Inserisci due squadre sopra e clicca su «Confronta»."],
    "Alle Ligen": ["All leagues", "Tous les championnats", "Todas las ligas", "Tüm ligler", "Tutti i campionati"],
    "– keine Daten": ["– no data", "– pas de données", "– sin datos", "– veri yok", "– nessun dato"],
    "Keine Spiele.": ["No matches.", "Aucun match.", "Sin partidos.", "Maç yok.", "Nessuna partita."],
    "Keine Spiele für dieses Land.": ["No matches for this country.", "Aucun match pour ce pays.", "Sin partidos para este país.", "Bu ülke için maç yok.", "Nessuna partita per questo paese."],
    "Keine Spiele mit diesen Filtern.": ["No matches with these filters.", "Aucun match avec ces filtres.", "Sin partidos con estos filtros.", "Bu filtrelerle maç yok.", "Nessuna partita con questi filtri."],
    "Keine direkten Duelle mit den gewählten Filtern.": ["No head-to-head matches with these filters.", "Aucune confrontation directe avec ces filtres.", "Sin enfrentamientos directos con estos filtros.", "Bu filtrelerle aralarında maç yok.", "Nessuno scontro diretto con questi filtri."],
    "Keine Spiele mit diesen Filtern.": ["No matches with these filters.", "Aucun match avec ces filtres.", "Sin partidos con estos filtros.", "Bu filtrelerle maç yok.", "Nessuna partita con questi filtri."],
    "Bitte zwei gültige Vereine eingeben. Die Vorschlagsliste erscheint beim Tippen.": ["Please enter two valid clubs. Suggestions appear while typing.", "Veuillez saisir deux clubs valides. Les suggestions apparaissent pendant la saisie.", "Escribe dos clubes válidos. Las sugerencias aparecen al escribir.", "Lütfen iki geçerli takım girin. Yazarken öneriler çıkar.", "Inserisci due squadre valide. I suggerimenti compaiono mentre scrivi."],
    "Bitte zwei verschiedene Vereine wählen.": ["Please choose two different clubs.", "Veuillez choisir deux clubs différents.", "Elige dos clubes distintos.", "Lütfen iki farklı takım seçin.", "Scegli due squadre diverse."],
    "Nicht gefunden": ["Not found", "Introuvable", "No encontrado", "Bulunamadı", "Non trovato"],
    "Keine Daten gefunden. Liegt daten.js im selben Ordner?": ["No data found. Is daten.js in the same folder?", "Aucune donnée. daten.js est-il dans le même dossier ?", "Sin datos. ¿Está daten.js en la misma carpeta?", "Veri bulunamadı. daten.js aynı klasörde mi?", "Nessun dato. daten.js è nella stessa cartella?"],
    // Abschnitte
    "1. Direkte Duelle:": ["1. Head to head:", "1. Confrontations directes :", "1. Enfrentamientos directos:", "1. Aralarındaki maçlar:", "1. Scontri diretti:"],
    "gegen": ["vs", "contre", "contra", "-", "contro"],
    "2. Aktuelle Form": ["2. Current form", "2. Forme actuelle", "2. Forma actual", "2. Güncel form", "2. Forma attuale"],
    "3. Durchschnittswerte": ["3. Averages", "3. Moyennes", "3. Promedios", "3. Ortalamalar", "3. Medie"],
    "4. Verlauf pro Saison": ["4. Trend per season", "4. Évolution par saison", "4. Evolución por temporada", "4. Sezon bazında gidişat", "4. Andamento per stagione"],
    "5. Wettmärkte": ["5. Betting markets", "5. Marchés de paris", "5. Mercados de apuestas", "5. Bahis marketleri", "5. Mercati scommesse"],
    "Wettmärkte für diesen Spieltag": ["Betting markets for this matchday", "Marchés de paris pour cette journée", "Mercados para esta jornada", "Bu haftanın bahis marketleri", "Mercati per questa giornata"],
    "Remis": ["Draw", "Nul", "Empate", "Beraberlik", "Pareggio"],
    "Ø Tore": ["Avg goals", "Moy. buts", "Prom. goles", "Ort. gol", "Media gol"],
    "Über 2,5": ["Over 2.5", "Plus de 2,5", "Más de 2,5", "2,5 Üst", "Over 2,5"],
    "Beide treffen": ["Both teams score", "Les deux marquent", "Ambos marcan", "Karşılıklı gol", "Goal (entrambe segnano)"],
    "Ø Tore 1. HZ": ["Avg goals 1st half", "Moy. buts 1re MT", "Prom. goles 1ª parte", "Ort. gol İY", "Media gol 1° tempo"],
    "Ø Ecken": ["Avg corners", "Moy. corners", "Prom. córners", "Ort. korner", "Media corner"],
    "Ø Karten": ["Avg cards", "Moy. cartons", "Prom. tarjetas", "Ort. kart", "Media cartellini"],
    "Datum": ["Date", "Date", "Fecha", "Tarih", "Data"],
    "Heim": ["Home", "Domicile", "Local", "Ev sahibi", "Casa"],
    "Gast": ["Away", "Extérieur", "Visitante", "Deplasman", "Trasferta"],
    "Endstand": ["Full time", "Score final", "Resultado", "Maç sonucu", "Finale"],
    "HZ": ["HT", "MT", "Desc.", "İY", "Parziale"],
    "Ecken": ["Corners", "Corners", "Córners", "Korner", "Corner"],
    "Gelb": ["Yellow", "Jaunes", "Amarillas", "Sarı", "Gialli"],
    "Rot": ["Red", "Rouges", "Rojas", "Kırmızı", "Rossi"],
    "Schüsse": ["Shots", "Tirs", "Tiros", "Şut", "Tiri"],
    "Quote 1": ["Odds 1", "Cote 1", "Cuota 1", "Oran 1", "Quota 1"],
    "Erg.": ["Res.", "Rés.", "Res.", "Skor", "Ris."],
    "Karten": ["Cards", "Cartons", "Tarjetas", "Kart", "Cartellini"],
    "H/A": ["H/A", "D/E", "L/V", "E/D", "C/T"],
    "H": ["H", "D", "L", "E", "C"],
    "A": ["A", "E", "V", "D", "T"],
    "S": ["W", "V", "G", "G", "V"],
    "U": ["D", "N", "E", "B", "N"],
    "N": ["L", "D", "P", "M", "P"],
    "S = Sieg, U = Unentschieden, N = Niederlage. Ergebnis, HZ und Ecken aus Sicht des Vereins (eigene:Gegner).": ["W = win, D = draw, L = loss. Score, half time and corners from the club's view (own:opponent).", "V = victoire, N = nul, D = défaite. Score, mi-temps et corners du point de vue du club (club:adversaire).", "G = victoria, E = empate, P = derrota. Resultado, descanso y córners desde el club (propios:rival).", "G = galibiyet, B = beraberlik, M = mağlubiyet. Skor, İY ve korner takımın gözünden (kendi:rakip).", "V = vittoria, N = pareggio, P = sconfitta. Risultato, parziale e corner dal punto di vista della squadra (propri:avversario)."],
    "Alle Spiele": ["All matches", "Tous les matchs", "Todos los partidos", "Tüm maçlar", "Tutte le partite"],
    "Wert": ["Value", "Valeur", "Valor", "Değer", "Valore"],
    "nur heim": ["home only", "domicile seulement", "solo local", "sadece ev", "solo casa"],
    "nur auswärts": ["away only", "extérieur seulement", "solo fuera", "sadece deplasman", "solo trasferta"],
    "heim": ["home", "domicile", "local", "ev", "casa"],
    "auswärts": ["away", "extérieur", "fuera", "deplasman", "trasferta"],
    "Spiele": ["Matches", "Matchs", "Partidos", "Maç", "Partite"],
    "Tore": ["Goals", "Buts", "Goles", "Gol", "Gol"],
    "Gegentore": ["Goals against", "Buts encaissés", "Goles en contra", "Yenilen gol", "Gol subiti"],
    "Tore im Spiel": ["Goals in match", "Buts dans le match", "Goles en el partido", "Maçtaki gol", "Gol nella partita"],
    "Über 1,5 Tore": ["Over 1.5 goals", "Plus de 1,5 buts", "Más de 1,5 goles", "1,5 Üst", "Over 1,5"],
    "Über 2,5 Tore": ["Over 2.5 goals", "Plus de 2,5 buts", "Más de 2,5 goles", "2,5 Üst", "Over 2,5"],
    "Über 3,5 Tore": ["Over 3.5 goals", "Plus de 3,5 buts", "Más de 3,5 goles", "3,5 Üst", "Over 3,5"],
    "Zu Null (kein Gegentor)": ["Clean sheet", "Clean sheet (aucun but encaissé)", "Portería a cero", "Gol yemeden", "Porta inviolata"],
    "HZ-Tore (eigene)": ["HT goals (own)", "Buts MT (club)", "Goles 1ª parte (propios)", "İY gol (kendi)", "Gol 1° tempo (propri)"],
    "HZ-Tore im Spiel": ["HT goals in match", "Buts MT dans le match", "Goles 1ª parte en el partido", "Maçta İY gol", "Gol 1° tempo nella partita"],
    "Führung zur HZ": ["Leading at HT", "Mène à la MT", "Gana al descanso", "İY önde", "In vantaggio al parziale"],
    "Ecken eigene": ["Own corners", "Corners du club", "Córners propios", "Kendi korneri", "Corner propri"],
    "Ecken Gegner": ["Opponent corners", "Corners adverses", "Córners del rival", "Rakip korneri", "Corner avversario"],
    "Ecken gesamt": ["Total corners", "Corners total", "Córners totales", "Toplam korner", "Corner totali"],
    "Gelbe Karten (eigene)": ["Yellow cards (own)", "Cartons jaunes (club)", "Tarjetas amarillas (propias)", "Sarı kart (kendi)", "Cartellini gialli (propri)"],
    "Rote Karten (eigene)": ["Red cards (own)", "Cartons rouges (club)", "Tarjetas rojas (propias)", "Kırmızı kart (kendi)", "Cartellini rossi (propri)"],
    "Karten gesamt im Spiel": ["Total cards in match", "Cartons total du match", "Tarjetas totales del partido", "Maçta toplam kart", "Cartellini totali nella partita"],
    "Schüsse aufs Tor": ["Shots on target", "Tirs cadrés", "Tiros a puerta", "İsabetli şut", "Tiri in porta"],
    "Alle Spiele ": ["All matches", "Tous les matchs", "Todos los partidos", "Tüm maçlar", "Tutte le partite"],
    "Ø = Durchschnitt pro Spiel. Prozent = Anteil der Spiele. „Karten gesamt“ zählt gelbe und rote Karten beider Teams.": ["Avg = average per match. Percent = share of matches. “Total cards” counts yellow and red cards of both teams.", "Moy. = moyenne par match. Pourcentage = part des matchs. « Cartons total » compte les jaunes et rouges des deux équipes.", "Prom. = promedio por partido. Porcentaje = parte de los partidos. «Tarjetas totales» cuenta amarillas y rojas de ambos equipos.", "Ort. = maç başına ortalama. Yüzde = maçların oranı. „Toplam kart“ iki takımın sarı ve kırmızı kartlarını sayar.", "Media = valore medio per partita. Percentuale = quota delle partite. «Cartellini totali» conta gialli e rossi di entrambe le squadre."],
    "Ø Gegentore": ["Avg goals against", "Moy. buts encaissés", "Prom. goles en contra", "Ort. yenilen gol", "Media gol subiti"],
    "Ø Tore im Spiel": ["Avg goals in match", "Moy. buts par match", "Prom. goles por partido", "Ort. maç golü", "Media gol a partita"],
    "Anteil Über 2,5 Tore (%)": ["Share over 2.5 goals (%)", "Part plus de 2,5 buts (%)", "Parte más de 2,5 goles (%)", "2,5 Üst oranı (%)", "Quota Over 2,5 (%)"],
    "Ø Tore 1. Halbzeit (Spiel)": ["Avg goals 1st half (match)", "Moy. buts 1re mi-temps", "Prom. goles 1ª parte", "Ort. İY golü (maç)", "Media gol 1° tempo (partita)"],
    "Ø Ecken gesamt (Spiel)": ["Avg total corners (match)", "Moy. corners total", "Prom. córners totales", "Ort. toplam korner", "Media corner totali (partita)"],
    "Ø eigene Ecken": ["Avg own corners", "Moy. corners du club", "Prom. córners propios", "Ort. kendi korneri", "Media corner propri"],
    "Ø eigene Karten (gelb + rot)": ["Avg own cards (yellow + red)", "Moy. cartons du club (jaunes + rouges)", "Prom. tarjetas propias (amarillas + rojas)", "Ort. kendi kartı (sarı + kırmızı)", "Media cartellini propri (gialli + rossi)"],
    "Kein Balken = in dieser Saison keine Spiele oder keine Daten (z. B. andere Liga).": ["No bar = no matches or no data in that season (e.g. other league).", "Pas de barre = aucun match ou pas de données cette saison (p. ex. autre championnat).", "Sin barra = sin partidos o sin datos esa temporada (p. ej. otra liga).", "Çubuk yok = o sezon maç ya da veri yok (ör. başka lig).", "Nessuna barra = nessuna partita o nessun dato in quella stagione (es. altro campionato)."],
    "Alles aus Sicht des jeweiligen Vereins: „Team“ = der Verein, „Gegner“ = sein Gegner. Heim/Auswärts-Umschalter von Abschnitt 3 gilt auch hier.": ["Everything from each club's point of view: “Team” = the club, “Opponent” = its opponent. The home/away switch of section 3 applies here too.", "Tout du point de vue de chaque club : « Équipe » = le club, « Adversaire » = son adversaire. Le choix domicile/extérieur de la section 3 s'applique aussi.", "Todo desde el punto de vista de cada club: «Equipo» = el club, «Rival» = su rival. El selector local/visitante de la sección 3 también se aplica.", "Her şey ilgili takımın gözünden: „Takım“ = takımın kendisi, „Rakip“ = rakibi. 3. bölümdeki ev/deplasman seçimi burada da geçerli.", "Tutto dal punto di vista di ogni squadra: «Squadra» = la squadra, «Avversario» = il suo avversario. La scelta casa/trasferta della sezione 3 vale anche qui."],
    "Direkte Duelle": ["Head to head", "Confrontations", "Enfrentamientos", "Aralarındaki maçlar", "Scontri diretti"],
    "Prozent = Anteil der Spiele mit Daten, dahinter Anzahl Treffer/Spiele. Über/Unter: z. B. „über 2,5“ = 3 oder mehr.": ["Percent = share of matches with data, then hits/matches. Over/Under: e.g. “over 2.5” = 3 or more.", "Pourcentage = part des matchs avec données, puis réussites/matchs. Plus/Moins : p. ex. « plus de 2,5 » = 3 ou plus.", "Porcentaje = parte de los partidos con datos, luego aciertos/partidos. Más/Menos: p. ej. «más de 2,5» = 3 o más.", "Yüzde = verisi olan maçların oranı, ardından tutan/maç. Alt/Üst: ör. „2,5 Üst“ = 3 veya daha fazla.", "Percentuale = quota delle partite con dati, poi esiti/partite. Under/Over: es. «Over 2,5» = 3 o più."],
    "Für diese Auswahl gibt es in der Quelle keine Daten dazu.": ["The source has no data on this for the current selection.", "La source n'a pas de données à ce sujet pour cette sélection.", "La fuente no tiene datos de esto para esta selección.", "Kaynakta bu seçim için bu veri yok.", "La fonte non ha dati su questo per la selezione attuale."],
    "Spieltage sind aus der Reihenfolge der Spiele berechnet und können bei Nachholspielen vom offiziellen Spieltag abweichen.": ["Matchdays are calculated from the order of matches and may differ from the official round for postponed games.", "Les journées sont calculées d'après l'ordre des matchs et peuvent différer pour les matchs reportés.", "Las jornadas se calculan por el orden de los partidos y pueden diferir en partidos aplazados.", "Haftalar maç sırasına göre hesaplanmıştır; ertelenen maçlarda resmi haftadan farklı olabilir.", "Le giornate sono calcolate dall'ordine delle partite e per i recuperi possono differire da quelle ufficiali."],
    "Werte in Prozent der Spiele je Zeile (Quoten: Durchschnitt). Je dunkler, desto häufiger. Maus auf eine Zahl zeigt Treffer/Spiele. 1 = Heimsieg, 2 = Auswärtssieg.": ["Values in percent of the matches per row (odds: average). The darker, the more often. Hover a number to see hits/matches. 1 = home win, 2 = away win.", "Valeurs en pourcentage des matchs par ligne (cotes : moyenne). Plus c'est foncé, plus c'est fréquent. Survolez un nombre pour voir réussites/matchs. 1 = victoire domicile, 2 = victoire extérieur.", "Valores en porcentaje de los partidos por fila (cuotas: promedio). Cuanto más oscuro, más frecuente. Pasa el ratón por un número para ver aciertos/partidos. 1 = gana local, 2 = gana visitante.", "Değerler satır başına maçların yüzdesi (oranlar: ortalama). Ne kadar koyu, o kadar sık. Fareyi sayının üzerine getirince tutan/maç görünür. 1 = ev sahibi kazanır, 2 = deplasman kazanır.", "Valori in percentuale delle partite per riga (quote: media). Più scuro = più frequente. Passa il mouse su un numero per esiti/partite. 1 = vittoria casa, 2 = vittoria trasferta."],
    "Datenstand (bis wann reichen die Daten?)": ["Data status (how far does the data go?)", "État des données (jusqu'à quand ?)", "Estado de los datos (¿hasta cuándo?)", "Veri durumu (veriler ne zamana kadar?)", "Stato dei dati (fino a quando?)"],
    "Land": ["Country", "Pays", "País", "Ülke", "Paese"],
    "Erste Saison": ["First season", "Première saison", "Primera temporada", "İlk sezon", "Prima stagione"],
    "Letztes Spiel": ["Last match", "Dernier match", "Último partido", "Son maç", "Ultima partita"],
    "Fehlende Saisons": ["Missing seasons", "Saisons manquantes", "Temporadas que faltan", "Eksik sezonlar", "Stagioni mancanti"],
    "„alle“ = für diese Liga gibt es keine freie Quelle, die von diesem PC erreichbar ist.": ["“all” = there is no free source for this league that this PC can reach.", "« toutes » = aucune source gratuite accessible depuis ce PC pour ce championnat.", "«todas» = no hay fuente gratuita accesible desde este PC para esta liga.", "„hepsi“ = bu lig için bu bilgisayardan ulaşılabilen ücretsiz kaynak yok.", "«tutte» = per questo campionato non c'è una fonte gratuita raggiungibile da questo PC."],
    "Anleitung": ["Guide", "Aide", "Ayuda", "Kılavuz", "Guida"],
    "Suche": ["Search", "Recherche", "Búsqueda", "Arama", "Ricerca"],
    "Wie oft kam etwas vor? Bedingungen frei kombinieren, alle müssen gleichzeitig zutreffen.": ["How often did something happen? Combine conditions freely; all must be true at the same time.", "Combien de fois est-ce arrivé ? Combinez librement les conditions ; toutes doivent être vraies en même temps.", "¿Cuántas veces ocurrió algo? Combina condiciones libremente; todas deben cumplirse a la vez.", "Bir şey kaç kez oldu? Koşulları serbestçe birleştir; hepsi aynı anda tutmalı.", "Quante volte è successo? Combina liberamente le condizioni; devono essere vere tutte insieme."],
    "Länder:": ["Countries:", "Pays :", "Países:", "Ülkeler:", "Paesi:"],
    "Alle Länder": ["All countries", "Tous les pays", "Todos los países", "Tüm ülkeler", "Tutti i paesi"],
    "alle Jahre": ["all years", "toutes les années", "todos los años", "tüm yıllar", "tutti gli anni"],
    "Schiedsrichter (optional):": ["Referee (optional):", "Arbitre (facultatif) :", "Árbitro (opcional):", "Hakem (isteğe bağlı):", "Arbitro (facoltativo):"],
    "Schiedsrichter": ["Referee", "Arbitre", "Árbitro", "Hakem", "Arbitro"],
    "Verein (optional):": ["Club (optional):", "Club (facultatif) :", "Club (opcional):", "Takım (isteğe bağlı):", "Squadra (facoltativa):"],
    "heim oder auswärts": ["home or away", "domicile ou extérieur", "local o visitante", "ev veya deplasman", "casa o trasferta"],
    "Bedingungen": ["Conditions", "Conditions", "Condiciones", "Koşullar", "Condizioni"],
    "Schnellvorlagen:": ["Quick presets:", "Modèles rapides :", "Plantillas rápidas:", "Hazır şablonlar:", "Modelli rapidi:"],
    "+ Bedingung": ["+ condition", "+ condition", "+ condición", "+ koşul", "+ condizione"],
    "Suchen": ["Search", "Rechercher", "Buscar", "Ara", "Cerca"],
    "Bedingung entfernen": ["Remove condition", "Supprimer la condition", "Quitar condición", "Koşulu kaldır", "Rimuovi condizione"],
    "von": ["from", "de", "desde", "en az", "da"],
    "(leer = egal)": ["(empty = any)", "(vide = peu importe)", "(vacío = da igual)", "(boş = fark etmez)", "(vuoto = qualsiasi)"],
    "ja": ["yes", "oui", "sí", "evet", "sì"],
    "nein": ["no", "non", "no", "hayır", "no"],
    "Halbzeit-Ergebnis (1/X/2)": ["Half-time result (1/X/2)", "Résultat à la mi-temps (1/X/2)", "Resultado al descanso (1/X/2)", "İlk yarı sonucu (1/X/2)", "Risultato 1° tempo (1/X/2)"],
    "Endergebnis (1/X/2)": ["Full-time result (1/X/2)", "Résultat final (1/X/2)", "Resultado final (1/X/2)", "Maç sonucu (1/X/2)", "Esito finale (1/X/2)"],
    "Ergebnis 2. Halbzeit (1/X/2)": ["2nd half result (1/X/2)", "Résultat 2e mi-temps (1/X/2)", "Resultado 2ª parte (1/X/2)", "İkinci yarı sonucu (1/X/2)", "Risultato 2° tempo (1/X/2)"],
    "Halbzeitstand genau": ["Exact half-time score", "Score exact à la mi-temps", "Resultado exacto al descanso", "İlk yarı kesin skor", "Risultato esatto 1° tempo"],
    "Endstand genau": ["Exact final score", "Score exact final", "Resultado exacto final", "Maç sonu kesin skor", "Risultato esatto finale"],
    "Tore 1. Halbzeit": ["1st half goals", "Buts 1re mi-temps", "Goles 1ª parte", "İlk yarı golleri", "Gol 1° tempo"],
    "Tore 2. Halbzeit": ["2nd half goals", "Buts 2e mi-temps", "Goles 2ª parte", "İkinci yarı golleri", "Gol 2° tempo"],
    "Ecken Heim": ["Home corners", "Corners domicile", "Córners local", "Ev sahibi korner", "Corner casa"],
    "Ecken Gast": ["Away corners", "Corners extérieur", "Córners visitante", "Deplasman korner", "Corner trasferta"],
    "Karten gesamt (Gelb + Rot)": ["Total cards (yellow + red)", "Cartons total (jaunes + rouges)", "Tarjetas totales (amarillas + rojas)", "Toplam kart (sarı + kırmızı)", "Cartellini totali (gialli + rossi)"],
    "Karten Heim (Gelb + Rot)": ["Home cards (yellow + red)", "Cartons domicile (jaunes + rouges)", "Tarjetas local (amarillas + rojas)", "Ev sahibi kart (sarı + kırmızı)", "Cartellini casa (gialli + rossi)"],
    "Karten Gast (Gelb + Rot)": ["Away cards (yellow + red)", "Cartons extérieur (jaunes + rouges)", "Tarjetas visitante (amarillas + rojas)", "Deplasman kart (sarı + kırmızı)", "Cartellini trasferta (gialli + rossi)"],
    "Rote Karte im Spiel": ["Red card in match", "Carton rouge dans le match", "Tarjeta roja en el partido", "Maçta kırmızı kart", "Cartellino rosso nella partita"],
    "Quote 1 (Heimsieg)": ["Odds 1 (home win)", "Cote 1 (victoire domicile)", "Cuota 1 (gana local)", "Oran 1 (ev sahibi kazanır)", "Quota 1 (vittoria casa)"],
    "Quote X (Remis)": ["Odds X (draw)", "Cote X (nul)", "Cuota X (empate)", "Oran X (beraberlik)", "Quota X (pareggio)"],
    "Quote 2 (Auswärtssieg)": ["Odds 2 (away win)", "Cote 2 (victoire extérieur)", "Cuota 2 (gana visitante)", "Oran 2 (deplasman kazanır)", "Quota 2 (vittoria trasferta)"],
    "HZ X / Ende 2": ["HT X / FT 2", "MT X / Fin 2", "Desc. X / Final 2", "İY X / MS 2", "Parziale X / Finale 2"],
    "HZ X / Ende 1": ["HT X / FT 1", "MT X / Fin 1", "Desc. X / Final 1", "İY X / MS 1", "Parziale X / Finale 1"],
    "Über 2,5 und Beide treffen": ["Over 2.5 and both teams score", "Plus de 2,5 et les deux marquent", "Más de 2,5 y ambos marcan", "2,5 Üst ve KG Var", "Over 2,5 e Goal"],
    "0:0 zur Halbzeit": ["0:0 at half time", "0:0 à la mi-temps", "0:0 al descanso", "İlk yarı 0:0", "0:0 al 1° tempo"],
    "Treffer": ["Hits", "Résultats", "Aciertos", "Tutan", "Esiti"],
    "Anteil an Spielen mit Daten": ["Share of matches with data", "Part des matchs avec données", "Parte de partidos con datos", "Verisi olan maçlardaki oran", "Quota delle partite con dati"],
    "Spiele mit Daten": ["Matches with data", "Matchs avec données", "Partidos con datos", "Verisi olan maç", "Partite con dati"],
    "ohne Daten (nicht gezählt)": ["without data (not counted)", "sans données (non comptés)", "sin datos (no contados)", "verisi yok (sayılmadı)", "senza dati (non contate)"],
    "Spiele mit den Grundfiltern": ["Matches with the base filters", "Matchs avec les filtres de base", "Partidos con los filtros básicos", "Temel filtrelerle maç", "Partite con i filtri base"],
    "Verein:": ["Club:", "Club :", "Club:", "Takım:", "Squadra:"],
    "Nach Liga": ["By league", "Par championnat", "Por liga", "Lige göre", "Per campionato"],
    "Nach Monat": ["By month", "Par mois", "Por mes", "Aya göre", "Per mese"],
    "Nach Jahr": ["By year", "Par année", "Por año", "Yıla göre", "Per anno"],
    "Anteil": ["Share", "Part", "Parte", "Oran", "Quota"],
    "Passende Spiele": ["Matching matches", "Matchs correspondants", "Partidos que cumplen", "Uyan maçlar", "Partite trovate"],
    "Als CSV speichern": ["Save as CSV", "Enregistrer en CSV", "Guardar como CSV", "CSV olarak kaydet", "Salva come CSV"],
    "Angezeigt werden die ersten 500 Spiele. Die CSV-Datei enthält alle.": ["Showing the first 500 matches. The CSV file contains all of them.", "Les 500 premiers matchs sont affichés. Le fichier CSV les contient tous.", "Se muestran los primeros 500 partidos. El CSV contiene todos.", "İlk 500 maç gösteriliyor. CSV dosyasında hepsi var.", "Sono mostrate le prime 500 partite. Il file CSV le contiene tutte."],
    "Verein nicht gefunden. Bitte aus der Vorschlagsliste wählen.": ["Club not found. Please choose from the suggestion list.", "Club introuvable. Choisissez dans la liste de suggestions.", "Club no encontrado. Elige de la lista de sugerencias.", "Takım bulunamadı. Lütfen öneri listesinden seçin.", "Squadra non trovata. Scegli dall'elenco dei suggerimenti."],
    "Bitte mindestens eine Bedingung hinzufügen.": ["Please add at least one condition.", "Ajoutez au moins une condition.", "Añade al menos una condición.", "Lütfen en az bir koşul ekleyin.", "Aggiungi almeno una condizione."],
    "Phase": ["Phase", "Phase", "Fase", "Aşama", "Fase"],
    "Gegner": ["Opponent", "Adversaire", "Rival", "Rakip", "Avversario"],
    "Gesamt": ["Total", "Total", "Total", "Toplam", "Totale"],
    "andere": ["other", "autres", "otros", "diğer", "altri"],
    // Wettmärkte
    "Ergebnis: 1X2, Doppelte Chance, Draw no Bet": ["Result: 1X2, double chance, draw no bet", "Résultat : 1X2, double chance, remboursé si nul", "Resultado: 1X2, doble oportunidad, empate no válido", "Maç sonucu: 1X2, çifte şans, beraberlikte iade", "Esito finale: 1X2, doppia chance, draw no bet"],
    "Heimsieg (1)": ["Home win (1)", "Victoire domicile (1)", "Gana local (1)", "Ev sahibi kazanır (1)", "Vittoria casa (1)"],
    "Remis (X)": ["Draw (X)", "Match nul (X)", "Empate (X)", "Beraberlik (X)", "Pareggio (X)"],
    "Auswärtssieg (2)": ["Away win (2)", "Victoire extérieur (2)", "Gana visitante (2)", "Deplasman kazanır (2)", "Vittoria trasferta (2)"],
    "Sieg": ["Win", "Victoire", "Victoria", "Galibiyet", "Vittoria"],
    "Niederlage": ["Loss", "Défaite", "Derrota", "Mağlubiyet", "Sconfitta"],
    "Doppelte Chance 1X": ["Double chance 1X", "Double chance 1X", "Doble oportunidad 1X", "Çifte şans 1X", "Doppia chance 1X"],
    "Doppelte Chance X2": ["Double chance X2", "Double chance X2", "Doble oportunidad X2", "Çifte şans X2", "Doppia chance X2"],
    "Doppelte Chance 12": ["Double chance 12", "Double chance 12", "Doble oportunidad 12", "Çifte şans 12", "Doppia chance 12"],
    "Doppelte Chance: Sieg oder Remis": ["Double chance: win or draw", "Double chance : victoire ou nul", "Doble oportunidad: victoria o empate", "Çifte şans: galibiyet veya beraberlik", "Doppia chance: vittoria o pareggio"],
    "Doppelte Chance: Remis oder Niederlage": ["Double chance: draw or loss", "Double chance : nul ou défaite", "Doble oportunidad: empate o derrota", "Çifte şans: beraberlik veya mağlubiyet", "Doppia chance: pareggio o sconfitta"],
    "Doppelte Chance: kein Remis": ["Double chance: no draw", "Double chance : pas de nul", "Doble oportunidad: sin empate", "Çifte şans: beraberlik yok", "Doppia chance: no pareggio"],
    "Tore gesamt": ["Total goals", "Total de buts", "Goles totales", "Toplam gol", "Gol totali"],
    "0–1 Tore": ["0–1 goals", "0–1 but", "0–1 goles", "0–1 gol", "Multigol 0–1"],
    "2–3 Tore": ["2–3 goals", "2–3 buts", "2–3 goles", "2–3 gol", "Multigol 2–3"],
    "4–6 Tore": ["4–6 goals", "4–6 buts", "4–6 goles", "4–6 gol", "Multigol 4–6"],
    "7+ Tore": ["7+ goals", "7+ buts", "7+ goles", "7+ gol", "Multigol 7+"],
    "Tore gerade": ["Goals even", "Buts pair", "Goles par", "Çift", "Pari"],
    "Tore ungerade": ["Goals odd", "Buts impair", "Goles impar", "Tek", "Dispari"],
    "Team-Tore": ["Team goals", "Buts par équipe", "Goles por equipo", "Takım golleri", "Gol squadra"],
    "Beide treffen, Zu Null": ["Both teams to score, clean sheet", "Les deux marquent, clean sheet", "Ambos marcan, portería a cero", "Karşılıklı gol, gol yemeden", "Goal/No Goal, porta inviolata"],
    "Beide treffen: ja": ["Both teams to score: yes", "Les deux marquent : oui", "Ambos marcan: sí", "KG Var", "Goal"],
    "Beide treffen: nein": ["Both teams to score: no", "Les deux marquent : non", "Ambos marcan: no", "KG Yok", "No Goal"],
    "Beide treffen in der 1. HZ": ["Both teams score in 1st half", "Les deux marquent en 1re MT", "Ambos marcan en la 1ª parte", "İY KG Var", "Goal 1° tempo"],
    "Beide treffen in der 2. HZ": ["Both teams score in 2nd half", "Les deux marquent en 2e MT", "Ambos marcan en la 2ª parte", "2Y KG Var", "Goal 2° tempo"],
    "1. Halbzeit": ["1st half", "1re mi-temps", "1ª parte", "İlk yarı (İY)", "1° tempo"],
    "2. Halbzeit (Endstand minus Halbzeit)": ["2nd half (full time minus half time)", "2e mi-temps (final moins mi-temps)", "2ª parte (final menos descanso)", "İkinci yarı (MS eksi İY)", "2° tempo (finale meno parziale)"],
    "Mehr Tore in der 1. HZ": ["More goals in 1st half", "Plus de buts en 1re MT", "Más goles en la 1ª parte", "İY daha gollü", "Tempo con più gol: 1°"],
    "Mehr Tore in der 2. HZ": ["More goals in 2nd half", "Plus de buts en 2e MT", "Más goles en la 2ª parte", "2Y daha gollü", "Tempo con più gol: 2°"],
    "Gleich viele Tore in beiden HZ": ["Equal goals in both halves", "Autant de buts dans les deux MT", "Mismos goles en ambas partes", "İki yarı eşit gol", "Tempo con più gol: uguale"],
    "Halbzeit / Endstand": ["Half time / full time", "Mi-temps / fin de match", "Descanso / final", "İY/MS", "Parziale/Finale"],
    "Halbzeit-Ergebnisse": ["Half-time scores", "Scores à la mi-temps", "Resultados al descanso", "İlk yarı skorları", "Risultati esatti 1° tempo"],
    "Exakte Endergebnisse": ["Correct scores", "Scores exacts", "Resultados exactos", "Kesin skor", "Risultati esatti"],
    "Ecken ": ["Corners", "Corners", "Córners", "Korner", "Corner"],
    "Karten (Gelb + Rot)": ["Cards (yellow + red)", "Cartons (jaunes + rouges)", "Tarjetas (amarillas + rojas)", "Kartlar (sarı + kırmızı)", "Cartellini (gialli + rossi)"],
    "Gleich viele Ecken": ["Equal corners", "Autant de corners", "Mismos córners", "Eşit korner", "Stesso numero di corner"],
    "Rote Karte im Spiel: ja": ["Red card in match: yes", "Carton rouge : oui", "Tarjeta roja: sí", "Kırmızı kart: var", "Cartellino rosso: sì"],
    "Rote Karte im Spiel: nein": ["Red card in match: no", "Carton rouge : non", "Tarjeta roja: no", "Kırmızı kart: yok", "Cartellino rosso: no"],
    "Quoten (vor dem Spiel)": ["Odds (pre-match)", "Cotes (avant-match)", "Cuotas (antes del partido)", "Oranlar (maç öncesi)", "Quote (pre-partita)"],
    "Favorit gewinnt": ["Favourite wins", "Le favori gagne", "Gana el favorito", "Favori kazanır", "Vince la favorita"],
    "Außenseiter gewinnt": ["Underdog wins", "L'outsider gagne", "Gana el no favorito", "Sürpriz (favori olmayan kazanır)", "Vince la sfavorita"],
    "Team war Favorit": ["Team was favourite", "L'équipe était favorite", "El equipo era favorito", "Takım favoriydi", "Squadra favorita"],
    "Monat ": ["Month", "Mois", "Mes", "Ay", "Mese"],
    // Länder
    "Aserbaidschan": ["Azerbaijan", "Azerbaïdjan", "Azerbaiyán", "Azerbaycan", "Azerbaigian"],
    "Belgien": ["Belgium", "Belgique", "Bélgica", "Belçika", "Belgio"],
    "Deutschland": ["Germany", "Allemagne", "Alemania", "Almanya", "Germania"],
    "England": ["England", "Angleterre", "Inglaterra", "İngiltere", "Inghilterra"],
    "Frankreich": ["France", "France", "Francia", "Fransa", "Francia"],
    "Griechenland": ["Greece", "Grèce", "Grecia", "Yunanistan", "Grecia"],
    "Italien": ["Italy", "Italie", "Italia", "İtalya", "Italia"],
    "Niederlande": ["Netherlands", "Pays-Bas", "Países Bajos", "Hollanda", "Paesi Bassi"],
    "Norwegen": ["Norway", "Norvège", "Noruega", "Norveç", "Norvegia"],
    "Österreich": ["Austria", "Autriche", "Austria", "Avusturya", "Austria"],
    "Portugal": ["Portugal", "Portugal", "Portugal", "Portekiz", "Portogallo"],
    "Slowakei": ["Slovakia", "Slovaquie", "Eslovaquia", "Slovakya", "Slovacchia"],
    "Spanien": ["Spain", "Espagne", "España", "İspanya", "Spagna"],
    "Tschechien": ["Czechia", "Tchéquie", "Chequia", "Çekya", "Repubblica Ceca"],
    "Türkei": ["Türkiye", "Turquie", "Turquía", "Türkiye", "Turchia"],
    "Ukraine": ["Ukraine", "Ukraine", "Ucrania", "Ukrayna", "Ucraina"],
    "Schottland": ["Scotland", "Écosse", "Escocia", "İskoçya", "Scozia"],
    "Schweiz": ["Switzerland", "Suisse", "Suiza", "İsviçre", "Svizzera"],
    "Dänemark": ["Denmark", "Danemark", "Dinamarca", "Danimarka", "Danimarca"],
    "Schweden": ["Sweden", "Suède", "Suecia", "İsveç", "Svezia"],
    "Polen": ["Poland", "Pologne", "Polonia", "Polonya", "Polonia"],
    "Rumänien": ["Romania", "Roumanie", "Rumanía", "Romanya", "Romania"],
    "Irland": ["Ireland", "Irlande", "Irlanda", "İrlanda", "Irlanda"],
    "Finnland": ["Finland", "Finlande", "Finlandia", "Finlandiya", "Finlandia"],
    "Russland": ["Russia", "Russie", "Rusia", "Rusya", "Russia"],
    "Brasilien": ["Brazil", "Brésil", "Brasil", "Brezilya", "Brasile"],
    "Argentinien": ["Argentina", "Argentine", "Argentina", "Arjantin", "Argentina"],
    "USA": ["USA", "États-Unis", "EE. UU.", "ABD", "USA"],
    "Mexiko": ["Mexico", "Mexique", "México", "Meksika", "Messico"],
    "Japan": ["Japan", "Japon", "Japón", "Japonya", "Giappone"],
    "China": ["China", "Chine", "China", "Çin", "Cina"],
    // Kontinente
    "Kontinent:": ["Continent:", "Continent :", "Continente:", "Kıta:", "Continente:"],
    "Europa (UEFA)": ["Europe (UEFA)", "Europe (UEFA)", "Europa (UEFA)", "Avrupa (UEFA)", "Europa (UEFA)"],
    "Südamerika (CONMEBOL)": ["South America (CONMEBOL)", "Amérique du Sud (CONMEBOL)", "Sudamérica (CONMEBOL)", "Güney Amerika (CONMEBOL)", "Sud America (CONMEBOL)"],
    "Nord- und Mittelamerika (CONCACAF)": ["North & Central America (CONCACAF)", "Amérique du Nord et centrale (CONCACAF)", "Norte y Centroamérica (CONCACAF)", "Kuzey ve Orta Amerika (CONCACAF)", "Nord e Centro America (CONCACAF)"],
    "Afrika (CAF)": ["Africa (CAF)", "Afrique (CAF)", "África (CAF)", "Afrika (CAF)", "Africa (CAF)"],
    "Asien (AFC)": ["Asia (AFC)", "Asie (AFC)", "Asia (AFC)", "Asya (AFC)", "Asia (AFC)"],
    "Ozeanien (OFC)": ["Oceania (OFC)", "Océanie (OFC)", "Oceanía (OFC)", "Okyanusya (OFC)", "Oceania (OFC)"],
  };
  const MON_DE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const MON = [
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
    ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"]];
  // Präfixe für Über/Unter-Zeilen
  const PREF = {
    "Tore": ["Goals", "Buts", "Goles", "Toplam gol", "Gol"],
    "Tore 1. HZ": ["1st half goals", "Buts 1re MT", "Goles 1ª parte", "İY gol", "Gol 1° tempo"],
    "Tore 2. HZ": ["2nd half goals", "Buts 2e MT", "Goles 2ª parte", "2Y gol", "Gol 2° tempo"],
    "Tore Heim": ["Home goals", "Buts domicile", "Goles local", "Ev sahibi gol", "Gol casa"],
    "Tore Gast": ["Away goals", "Buts extérieur", "Goles visitante", "Deplasman gol", "Gol trasferta"],
    "Tore Team": ["Team goals", "Buts équipe", "Goles equipo", "Takım gol", "Gol squadra"],
    "Tore Gegner": ["Opponent goals", "Buts adversaire", "Goles rival", "Rakip gol", "Gol avversario"],
    "Ecken gesamt": ["Total corners", "Corners total", "Córners totales", "Toplam korner", "Corner totali"],
    "Ecken Heim": ["Home corners", "Corners domicile", "Córners local", "Ev sahibi korner", "Corner casa"],
    "Ecken Gast": ["Away corners", "Corners extérieur", "Córners visitante", "Deplasman korner", "Corner trasferta"],
    "Ecken Team": ["Team corners", "Corners équipe", "Córners equipo", "Takım korner", "Corner squadra"],
    "Ecken Gegner": ["Opponent corners", "Corners adversaire", "Córners rival", "Rakip korner", "Corner avversario"],
    "Karten gesamt": ["Total cards", "Cartons total", "Tarjetas totales", "Toplam kart", "Cartellini totali"],
    "Karten Heim": ["Home cards", "Cartons domicile", "Tarjetas local", "Ev sahibi kart", "Cartellini casa"],
    "Karten Gast": ["Away cards", "Cartons extérieur", "Tarjetas visitante", "Deplasman kart", "Cartellini trasferta"],
    "Karten Team": ["Team cards", "Cartons équipe", "Tarjetas equipo", "Takım kart", "Cartellini squadra"],
    "Karten Gegner": ["Opponent cards", "Cartons adversaire", "Tarjetas rival", "Rakip kart", "Cartellini avversario"],
    "HZ": ["1st half goals", "Buts 1re MT", "Goles 1ª parte", "İY gol", "Gol 1° tempo"],
    "Ecken": ["Corners", "Corners", "Córners", "Korner", "Corner"],
    "Karten": ["Cards", "Cartons", "Tarjetas", "Kart", "Cartellini"],
  };
  const SIDE = { "Heim": 0, "Gast": 1, "Team": 2, "Gegner": 3 };
  const SIDES = [["Home", "Away", "Team", "Opponent"], ["domicile", "extérieur", "équipe", "adversaire"], ["local", "visitante", "equipo", "rival"],
    ["Ev sahibi", "Deplasman", "Takım", "Rakip"], ["casa", "trasferta", "squadra", "avversario"]];
  const RES = { "Heimsieg (1)": 0, "Remis (X)": 1, "Auswärtssieg (2)": 2, "Sieg": 3, "Remis": 4, "Niederlage": 5 };
  const LET = { S: 0, U: 1, N: 2 };

  let L = -1; // -1 = Deutsch, sonst Index in den Übersetzungslisten
  const num = s => L === 0 ? s.replace(/(\d),(\d)/g, "$1.$2") : s;
  const W = s => (L < 0 ? s : (D[s] ? D[s][L] : s));
  const ou = (pref, over, n) => {
    const p = PREF[pref] ? PREF[pref][L] : W(pref);
    n = num(n);
    return [over ? `${p} over ${n}` : `${p} under ${n}`, over ? `${p} : plus de ${n}` : `${p} : moins de ${n}`,
      over ? `${p}: más de ${n}` : `${p}: menos de ${n}`, over ? `${p} ${n} Üst` : `${p} ${n} Alt`,
      over ? `${p} Over ${n}` : `${p} Under ${n}`][L];
  };
  const pick = arr => arr[L];
  const RULES = [
    [/^(.+) (über|unter) (\d+,\d)$/, m => ou(m[1], m[2] === "über", m[3])],
    [/^Über (\d+,\d)( Tore)?$/, m => ou("Tore", true, m[1])],
    [/^Spieltag (\d+)$/, m => `${W("Spieltag")} ${m[1]}`],
    [/^Play-off (\d+)$/, m => `${pick(["Play-off", "Play-off", "Play-off", "Play-off", "Play-off"])} ${m[1]}`],
    [/^HZ (\d+:\d+)$/, m => `${W("HZ")} ${m[1]}`],
    [/^(Jan|Feb|Mär|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)( \d{4})?$/, m => MON[L][MON_DE.indexOf(m[1])] + (m[2] || "")],
    [/^Siege (.+)$/, m => pick([`Wins ${m[1]}`, `Victoires ${m[1]}`, `Victorias ${m[1]}`, `${m[1]} galibiyeti`, `Vittorie ${m[1]}`])],
    [/^Sicht (.+), (\d+) Spiele$/, m => pick([`${m[1]}'s view, ${m[2]} matches`, `Point de vue ${m[1]}, ${m[2]} matchs`, `Desde ${m[1]}, ${m[2]} partidos`, `${m[1]} gözünden, ${m[2]} maç`, `Punto di vista ${m[1]}, ${m[2]} partite`])],
    [/^(alle|heim|auswärts|nur heim|nur auswärts), (\d+) Spiele$/, m => `${W(m[1])}, ${m[2]} ${W("Spiele").toLowerCase()}`],
    [/^letzte (\d+) \((alle|heim|auswärts|nur heim|nur auswärts)\)$/, m => pick([`last ${m[1]} (${W(m[2])})`, `${m[1]} derniers (${W(m[2])})`, `últimos ${m[1]} (${W(m[2])})`, `son ${m[1]} (${W(m[2])})`, `ultime ${m[1]} (${W(m[2])})`])],
    [/^(\d+) Spiele$/, m => `${m[1]} ${W("Spiele").toLowerCase()}`],
    [/^Alle Duelle \((\d+)\)$/, m => pick([`All meetings (${m[1]})`, `Toutes les confrontations (${m[1]})`, `Todos los enfrentamientos (${m[1]})`, `Tüm maçlar (${m[1]})`, `Tutti gli scontri (${m[1]})`])],
    [/^Ganze Saison (.+)$/, m => pick([`Whole season ${m[1]}`, `Saison complète ${m[1]}`, `Temporada completa ${m[1]}`, `Tüm sezon ${m[1]}`, `Intera stagione ${m[1]}`])],
    [/^(.+) heim \+ (.+) auswärts$/, m => `${m[1]} ${W("heim")} + ${m[2]} ${W("auswärts")}`],
    [/^(.+) auswärts \+ (.+) heim$/, m => `${m[1]} ${W("auswärts")} + ${m[2]} ${W("heim")}`],
    [/^(\d)\. Liga \((.+)\)( – keine Daten)?$/, m => pick([`Tier ${m[1]}`, `D${m[1]}`, `${m[1]}.ª división`, `${m[1]}. Lig`, `${m[1]}ª divisione`]) + ` (${m[2]})` + (m[3] ? " " + W("– keine Daten") : "")],
    [/^(\d)\. Liga$/, m => pick([`Tier ${m[1]}`, `D${m[1]}`, `${m[1]}.ª división`, `${m[1]}. Lig`, `${m[1]}ª divisione`])],
    [/^([1X2])\/([1X2]) \(([SUN])\/([SUN])\)$/, m => `${m[1]}/${m[2]} (${W(m[3])}/${W(m[4])})`],
    [/^(2\. HZ|HZ) (.+)$/, m => (RES[m[2]] != null ? (m[1] === "HZ" ? pick(["HT", "MT", "Desc.", "İY", "Parziale"]) : pick(["2nd half", "2e MT", "2ª parte", "2Y", "2° tempo"])) + " " + W(m[2]) : null)],
    [/^Ø Quote (.+)$/, m => pick(["Avg odds", "Cote moy.", "Cuota media", "Ort. oran", "Quota media"]) + " " + W(m[1])],
    [/^Draw no Bet: (.+) \(ohne Remis\)$/, m => pick([`Draw no bet: ${W(m[1])}`, `Remboursé si nul : ${W(m[1])}`, `Empate no válido: ${W(m[1])}`, `Beraberlikte iade: ${W(m[1])}`, `Draw no bet: ${W(m[1])}`])],
    [/^Zu Null (Heim|Gast|Team|Gegner) \((Heim|Gast|Team|Gegner) trifft nicht\)$/, m => pick([`Clean sheet ${SIDES[0][SIDE[m[1]]]}`, `Clean sheet ${SIDES[1][SIDE[m[1]]]}`, `Portería a cero ${SIDES[2][SIDE[m[1]]]}`, `${SIDES[3][SIDE[m[1]]]} gol yemez`, `Porta inviolata ${SIDES[4][SIDE[m[1]]]}`])],
    [/^Sieg zu Null (Heim|Gast|Team|Gegner)$/, m => pick([`${SIDES[0][SIDE[m[1]]]} win to nil`, `Victoire sans encaisser ${SIDES[1][SIDE[m[1]]]}`, `${SIDES[2][SIDE[m[1]]]} gana a cero`, `${SIDES[3][SIDE[m[1]]]} gol yemeden kazanır`, `Vittoria a zero ${SIDES[4][SIDE[m[1]]]}`])],
    [/^Mehr Ecken (Heim|Gast|Team|Gegner)$/, m => pick([`More corners ${SIDES[0][SIDE[m[1]]]}`, `Plus de corners ${SIDES[1][SIDE[m[1]]]}`, `Más córners ${SIDES[2][SIDE[m[1]]]}`, `${SIDES[3][SIDE[m[1]]]} daha çok korner`, `Più corner ${SIDES[4][SIDE[m[1]]]}`])],
    [/^Tore (Heim|Gast|Team|Gegner)$/, m => PREF["Tore " + m[1]][L]],
    [/^– letzte (\d+) Spiele, (\d+) Punkte \(neuestes links\)$/, m => pick([`– last ${m[1]} matches, ${m[2]} points (newest left)`, `– ${m[1]} derniers matchs, ${m[2]} points (le plus récent à gauche)`, `– últimos ${m[1]} partidos, ${m[2]} puntos (el más reciente a la izquierda)`, `– son ${m[1]} maç, ${m[2]} puan (en yeni solda)`, `– ultime ${m[1]} partite, ${m[2]} punti (più recente a sinistra)`])],
    [/^(.+): (\d+) Spiele \(1\. Liga: (\d+), 2\. Liga: (\d+)\), Saisons (.+) bis (.+), letztes Spiel (.+)$/, m => pick([
      `${W(m[1])}: ${m[2]} matches (tier 1: ${m[3]}, tier 2: ${m[4]}), seasons ${m[5]} to ${m[6]}, last match ${m[7]}`,
      `${W(m[1])} : ${m[2]} matchs (D1 : ${m[3]}, D2 : ${m[4]}), saisons ${m[5]} à ${m[6]}, dernier match ${m[7]}`,
      `${W(m[1])}: ${m[2]} partidos (1.ª: ${m[3]}, 2.ª: ${m[4]}), temporadas ${m[5]} a ${m[6]}, último partido ${m[7]}`,
      `${W(m[1])}: ${m[2]} maç (1. Lig: ${m[3]}, 2. Lig: ${m[4]}), sezonlar ${m[5]} – ${m[6]}, son maç ${m[7]}`,
      `${W(m[1])}: ${m[2]} partite (1ª div.: ${m[3]}, 2ª div.: ${m[4]}), stagioni ${m[5]} – ${m[6]}, ultima partita ${m[7]}`])],
    [/^(.+): (.+)\. Durchschnitte zählen nur Spiele mit Daten\.$/, m => {
      const parts = m[2].split(", ").map(p => { const x = p.match(/^(Ecken|Karten) fehlen in (\d+) von (\d+) Spielen$/); if (!x) return p;
        return pick([`${W(x[1])} missing in ${x[2]} of ${x[3]} matches`, `${W(x[1])} manquants dans ${x[2]} matchs sur ${x[3]}`, `${W(x[1])} faltan en ${x[2]} de ${x[3]} partidos`, `${x[3]} maçın ${x[2]} tanesinde ${W(x[1]).toLowerCase()} verisi yok`, `${W(x[1])} mancanti in ${x[2]} partite su ${x[3]}`]); });
      return `${W(m[1])}: ${parts.join(", ")}. ` + pick(["Averages only count matches with data.", "Les moyennes ne comptent que les matchs avec données.", "Los promedios solo cuentan partidos con datos.", "Ortalamalar sadece verisi olan maçları sayar.", "Le medie contano solo le partite con dati."]); }],
    [/^Keine Daten für „(.+)“ mit diesen Filtern \(die Quelle hat diese Werte nicht\)\.$/, m => pick([`No data for “${W(m[1])}” with these filters (the source does not have these values).`, `Pas de données pour « ${W(m[1])} » avec ces filtres (la source ne les fournit pas).`, `Sin datos para «${W(m[1])}» con estos filtros (la fuente no los tiene).`, `Bu filtrelerle „${W(m[1])}“ için veri yok (kaynakta bu değerler yok).`, `Nessun dato per «${W(m[1])}» con questi filtri (la fonte non ha questi valori).`])],
    [/^→ (.+) \(meintest du das\?\)$/, m => `→ ${m[1]} ` + pick(["(did you mean this?)", "(vouliez-vous dire ?)", "(¿querías decir?)", "(bunu mu demek istediniz?)", "(intendevi questo?)"])],
    [/^→ (.+) \(oder: (.+)\)$/, m => `→ ${m[1]} (` + pick(["or", "ou", "o", "veya", "o"]) + `: ${m[2]})`],
    [/^Mehrdeutig: (.+)$/, m => pick(["Ambiguous", "Ambigu", "Ambiguo", "Belirsiz", "Ambiguo"]) + ": " + m[1]],
    [/^z\. B\. (.+)$/, m => pick(["e.g.", "p. ex.", "p. ej.", "örn.", "es."]) + " " + m[1]],
    [/^Aktualisiert am (.+)$/, m => pick(["Updated", "Mis à jour le", "Actualizado el", "Güncelleme:", "Aggiornato il"]) + " " + T(m[1])],
    [/^neuestes Spiel (.+)$/, m => pick(["latest match", "dernier match", "último partido", "en yeni maç", "ultima partita"]) + " " + T(m[1])],
    [/^(.+) ([▼▲])$/, m => T(m[1]) + " " + m[2]],
    [/^PO (\d+)$/, m => `PO ${m[1]}`],
    [/^-?\d+,\d+$/, m => num(m[0])],
    [/^(\d\d)\.(\d\d)\.(\d\d)( .+)?$/, m => (L === 3 ? m[0] : `${m[1]}/${m[2]}/${m[3]}${m[4] || ""}`)],
    [/^(-?\d+,\d+)( ?%)?$/, m => num(m[1]) + (m[2] || "")],
  ];
  function T(s) {
    if (L < 0) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
    if (!core) return s;
    if (D[core]) return lead + D[core][L] + trail;
    for (const [re, fn] of RULES) { const m = core.match(re); if (m) { const r = fn(m); if (r != null) return lead + r + trail; } }
    return s;
  }
  const ORIG = new WeakMap();
  function trNode(n) {
    if (n.nodeType === 3) {
      if (!ORIG.has(n)) ORIG.set(n, n.nodeValue);
      const t = T(ORIG.get(n));
      if (n.nodeValue !== t) n.nodeValue = t;
    } else if (n.nodeType === 1) {
      if (n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
      for (const a of ["placeholder", "title"]) if (n.hasAttribute && n.hasAttribute(a)) {
        const k = "data-de-" + a;
        if (!n.hasAttribute(k)) n.setAttribute(k, n.getAttribute(a));
        n.setAttribute(a, T(n.getAttribute(k)));
      }
      n.childNodes.forEach(trNode);
    }
  }
  let busy = false;
  const obs = new MutationObserver(muts => {
    if (busy || L < 0) return;
    busy = true;
    for (const m of muts) m.addedNodes.forEach(trNode);
    busy = false;
  });
  function setLang(code) {
    L = LANGS.indexOf(code) - 1;
    try { localStorage.setItem("fb-lang", code); } catch (e) {}
    document.documentElement.lang = code;
    busy = true; trNode(document.body); busy = false;
    document.title = T("Fußball – Vereinsvergleich");
    document.querySelectorAll(".langbtn").forEach(b => b.classList.toggle("on", b.dataset.lang === code));
  }
  window.I18N = { setLang, T, LANGS, NAMES };
  document.addEventListener("DOMContentLoaded", () => {
    const box = document.getElementById("langBox");
    if (box) {
      box.innerHTML = LANGS.map(c => `<button class="langbtn" data-lang="${c}" title="${NAMES[c]}">${c.toUpperCase()}</button>`).join("");
      box.querySelectorAll(".langbtn").forEach(b => b.onclick = () => setLang(b.dataset.lang));
    }
    let start = "de";
    try { start = localStorage.getItem("fb-lang") || "de"; } catch (e) {}
    obs.observe(document.body, { childList: true, subtree: true });
    setLang(LANGS.includes(start) ? start : "de");
  });
})();
