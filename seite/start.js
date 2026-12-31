// Hauptseite: große Turniere, Lieblingsländer und alle Länder von A bis Z. Dazu die Länder-Übersicht und die Turnierseite.
// Wo man gerade ist, steht in der Adresse hinter dem # (so funktioniert auch die Zurück-Taste):
//   #/                     Hauptseite
//   #/land/tr/suche        Land + Bereich: alle Bereiche zeigen nur dieses Land (window.AKT_LAND)
//   #/turnier/wm/2026      Turnier + Ausgabe
//   #/alle/suche           Bereich über alle Länder (wie früher)
// Braucht ALL, $, esc, LAENDER, ligaName, deDate, setLand, dsShow aus Vergleich.html und die Schalter aus den anderen Dateien.
"use strict";
(function () {
  const TU = window.TURNIERE || { turniere: [], teams: {} };
  const LANGS = ["de", "en", "fr", "es", "tr", "it"];
  const lang = () => { const l = document.documentElement.lang; return LANGS.includes(l) ? l : "de"; };

  // ---------- Texte: Deutsch -> English, Français, Español, Türkçe, Italiano ----------
  const X = {
    "Große Turniere": ["Major tournaments", "Grands tournois", "Grandes torneos", "Büyük turnuvalar", "Grandi tornei"],
    "Nationalmannschaften": ["National teams", "Équipes nationales", "Selecciones", "Milli takımlar", "Nazionali"],
    "Europapokale der Vereine": ["European club cups", "Coupes d'Europe des clubs", "Copas europeas de clubes", "Avrupa kupaları (kulüpler)", "Coppe europee per club"],
    "WM": ["World Cup", "Coupe du monde", "Mundial", "Dünya Kupası", "Mondiali"], "Weltmeisterschaft": ["", "", "", "", ""],  // Untertitel nur auf Deutsch nötig
    "EM": ["Euro", "Euro", "Eurocopa", "Avrupa Şampiyonası", "Europei"], "Europameisterschaft": ["", "", "", "", ""],
    "Afrika-Cup": ["Africa Cup of Nations", "Coupe d'Afrique", "Copa África", "Afrika Uluslar Kupası", "Coppa d'Africa"],
    "Asien-Cup": ["Asian Cup", "Coupe d'Asie", "Copa Asiática", "Asya Kupası", "Coppa d'Asia"],
    "Ozeanien-Cup": ["Oceania Nations Cup", "Coupe d'Océanie", "Copa de Oceanía", "Okyanusya Kupası", "Coppa d'Oceania"],
    "Konföderationen-Pokal": ["Confederations Cup", "Coupe des confédérations", "Copa Confederaciones", "Konfederasyonlar Kupası", "Confederations Cup"], "CONCACAF-Meisterschaft": ["CONCACAF Championship", "Championnat de la CONCACAF", "Campeonato de la CONCACAF", "CONCACAF Şampiyonası", "Campionato CONCACAF"],
    "Südamerika": ["South America", "Amérique du Sud", "Sudamérica", "Güney Amerika", "Sudamerica"],
    "Nord- und Mittelamerika": ["North and Central America", "Amérique du Nord et centrale", "Norte y Centroamérica", "Kuzey ve Orta Amerika", "Nord e Centro America"],
    "Meine Länder": ["My countries", "Mes pays", "Mis países", "Ülkelerim", "I miei paesi"],
    "Tippe bei einem Land auf den Stern. Dann steht es hier oben mit großer Flagge.": ["Tap the star next to a country. It will then appear up here with a large flag.", "Touche l'étoile d'un pays. Il s'affichera ici en haut avec un grand drapeau.", "Toca la estrella de un país. Aparecerá aquí arriba con una bandera grande.", "Bir ülkenin yıldızına dokun. O ülke burada büyük bayrakla görünür.", "Tocca la stella di un paese. Apparirà qui in alto con una bandiera grande."],
    "Alle Länder von A bis Z": ["All countries from A to Z", "Tous les pays de A à Z", "Todos los países de la A a la Z", "A'dan Z'ye tüm ülkeler", "Tutti i paesi dalla A alla Z"],
    "Für alle Länder zusammen": ["For all countries together", "Pour tous les pays ensemble", "Para todos los países juntos", "Tüm ülkeler için birlikte", "Per tutti i paesi insieme"],
    "Alle Länder": ["All countries", "Tous les pays", "Todos los países", "Tüm ülkeler", "Tutti i paesi"],
    "Hauptseite": ["Home", "Accueil", "Inicio", "Ana sayfa", "Pagina iniziale"],
    "Als Lieblingsland merken": ["Add to my countries", "Ajouter à mes pays", "Añadir a mis países", "Ülkelerime ekle", "Aggiungi ai miei paesi"],
    "Aus meinen Ländern entfernen": ["Remove from my countries", "Retirer de mes pays", "Quitar de mis países", "Ülkelerimden çıkar", "Rimuovi dai miei paesi"],
    "Spiele": ["matches", "matchs", "partidos", "maç", "partite"],
    "Ligen": ["Leagues", "Championnats", "Ligas", "Ligler", "Campionati"],
    "Länder": ["countries", "pays", "países", "ülke", "paesi"],
    "Mannschaften": ["teams", "équipes", "equipos", "takım", "squadre"],
    "Was möchtest du sehen?": ["What would you like to see?", "Que veux-tu voir ?", "¿Qué quieres ver?", "Ne görmek istersin?", "Cosa vuoi vedere?"],
    "Letzte Ergebnisse": ["Latest results", "Derniers résultats", "Últimos resultados", "Son sonuçlar", "Ultimi risultati"],
    "Nächste Spiele": ["Next matches", "Prochains matchs", "Próximos partidos", "Sıradaki maçlar", "Prossime partite"],
    "Bei diesen Turnieren dabei": ["Taking part in these tournaments", "Présent dans ces tournois", "Presente en estos torneos", "Katıldığı turnuvalar", "Presente in questi tornei"],
    "Team-Analyse": ["Team analysis", "Analyse d’équipes", "Análisis de equipos", "Takım analizi", "Analisi squadre"],
    "Kommende Spiele": ["Upcoming matches", "Matchs à venir", "Próximos partidos", "Gelecek maçlar", "Prossime partite"],
    "Meine Spielscheine": ["My slips", "Mes tickets", "Mis boletos", "Kuponlarım", "Le mie schedine"],
    "Spieltag-Übersicht": ["Matchday overview", "Aperçu des journées", "Resumen por jornada", "Hafta görünümü", "Panoramica giornate"],
    "Suche": ["Search", "Recherche", "Búsqueda", "Arama", "Ricerca"],
    "Spielarchiv": ["Match archive", "Archives des matchs", "Archivo de partidos", "Maç arşivi", "Archivio partite"],
    "Schiedsrichter": ["Referees", "Arbitres", "Árbitros", "Hakemler", "Arbitri"],
    "Datenstand": ["Data status", "État des données", "Estado de los datos", "Veri durumu", "Stato dei dati"],
    "Modell": ["Model", "Modèle", "Modelo", "Model", "Modello"],
    "Auffällige Spiele": ["Unusual matches", "Matchs inhabituels", "Partidos llamativos", "Dikkat çeken maçlar", "Partite anomale"],
    "Zwei Vereine gegeneinander: Duelle, Form, Tore, Ecken, Karten": ["Two clubs side by side: head to head, form, goals, corners, cards", "Deux clubs face à face : duels, forme, buts, corners, cartons", "Dos clubes frente a frente: duelos, forma, goles, córners, tarjetas", "İki kulüp yan yana: aralarındaki maçlar, form, gol, korner, kart", "Due club a confronto: precedenti, forma, gol, corner, cartellini"],
    "Die nächsten Spiele mit Quoten und Übungs-Schein": ["The next matches with odds and practice slip", "Les prochains matchs avec cotes et ticket d'entraînement", "Los próximos partidos con cuotas y boleto de práctica", "Oranlarla sıradaki maçlar ve deneme kuponu", "Le prossime partite con quote e schedina di prova"],
    "Deine gespeicherten Übungs-Scheine": ["Your saved practice slips", "Tes tickets d'entraînement enregistrés", "Tus boletos de práctica guardados", "Kaydettiğin deneme kuponları", "Le tue schedine di prova salvate"],
    "Alle Ergebnisse, Spieltag für Spieltag": ["All results, matchday by matchday", "Tous les résultats, journée par journée", "Todos los resultados, jornada a jornada", "Hafta hafta tüm sonuçlar", "Tutti i risultati, giornata per giornata"],
    "Spiele nach eigenen Bedingungen finden": ["Find matches by your own conditions", "Trouver des matchs selon tes critères", "Buscar partidos con tus condiciones", "Kendi şartlarına göre maç bul", "Trova partite con le tue condizioni"],
    "Alte Spiele seit 2000 mit Quoten": ["Old matches since 2000 with odds", "Anciens matchs depuis 2000 avec cotes", "Partidos antiguos desde 2000 con cuotas", "2000'den beri oranlı eski maçlar", "Vecchie partite dal 2000 con quote"],
    "Wer pfeift, und wie viele Karten gibt es dabei?": ["Who referees, and how many cards do they show?", "Qui arbitre, et combien de cartons ?", "¿Quién arbitra y cuántas tarjetas saca?", "Kim yönetiyor, kaç kart çıkıyor?", "Chi arbitra e quanti cartellini mostra?"],
    "Bis wann reichen die Daten?": ["How far does the data go?", "Jusqu'où vont les données ?", "¿Hasta cuándo llegan los datos?", "Veriler hangi tarihe kadar?", "Fino a quando arrivano i dati?"],
    "Jeden Spieltag 5 automatische Scheine mit Kasse": ["5 automatic slips every matchday, with balance", "5 tickets automatiques par jour de match, avec la caisse", "5 boletos automáticos cada día de partidos, con caja", "Her maç günü 5 otomatik kupon ve kasa", "5 schedine automatiche ogni giorno di gara, con cassa"],
    "Berechnete Chancen für kommende Spiele": ["Calculated chances for upcoming matches", "Chances calculées pour les matchs à venir", "Probabilidades calculadas de próximos partidos", "Gelecek maçlar için hesaplanan olasılıklar", "Probabilità calcolate per le prossime partite"],
    "Ergebnisse, mit denen kaum jemand gerechnet hat": ["Results hardly anyone expected", "Des résultats que presque personne n'attendait", "Resultados que casi nadie esperaba", "Neredeyse kimsenin beklemediği sonuçlar", "Risultati che quasi nessuno si aspettava"],
    "Ausgabe": ["Edition", "Édition", "Edición", "Yıl", "Edizione"],
    "Teilnehmer": ["Participants", "Participants", "Participantes", "Katılımcılar", "Partecipanti"],
    "Tippe auf eine Mannschaft, um nur ihre Spiele zu sehen.": ["Tap a team to see only its matches.", "Touche une équipe pour ne voir que ses matchs.", "Toca un equipo para ver solo sus partidos.", "Sadece onun maçlarını görmek için bir takıma dokun.", "Tocca una squadra per vedere solo le sue partite."],
    "Alle Mannschaften zeigen": ["Show all teams", "Afficher toutes les équipes", "Mostrar todos los equipos", "Tüm takımları göster", "Mostra tutte le squadre"],
    "Zwei Mannschaften vergleichen": ["Compare two teams", "Comparer deux équipes", "Comparar dos equipos", "İki takımı karşılaştır", "Confronta due squadre"],
    "Mannschaft wählen …": ["Choose a team …", "Choisir une équipe …", "Elige un equipo …", "Takım seç …", "Scegli una squadra …"],
    "Alle Duelle bei diesem Turnier, auch aus früheren Jahren": ["All meetings in this tournament, including earlier years", "Tous leurs duels dans ce tournoi, années précédentes comprises", "Todos los duelos en este torneo, también de años anteriores", "Bu turnuvadaki tüm karşılaşmalar, önceki yıllar dahil", "Tutte le sfide in questo torneo, anche degli anni precedenti"],
    "Bei diesem Turnier haben die beiden in unseren Daten noch nie gegeneinander gespielt.": ["In our data these two have never met in this tournament.", "Dans nos données, ces deux équipes ne se sont jamais affrontées dans ce tournoi.", "En nuestros datos, estos dos nunca se han enfrentado en este torneo.", "Verilerimize göre bu ikisi bu turnuvada hiç karşılaşmadı.", "Nei nostri dati queste due non si sono mai affrontate in questo torneo."],
    "Unentschieden": ["Draws", "Nuls", "Empates", "Beraberlik", "Pareggi"],
    "Siege": ["Wins", "Victoires", "Victorias", "Galibiyet", "Vittorie"],
    "Niederlagen": ["Defeats", "Défaites", "Derrotas", "Mağlubiyet", "Sconfitte"],
    "Bilanz aller Mannschaften": ["Record of all teams", "Bilan de toutes les équipes", "Balance de todos los equipos", "Tüm takımların karnesi", "Bilancio di tutte le squadre"],
    "Sortiert nach Punkten aus allen Spielen dieser Ausgabe (Sieg 3, Unentschieden 1). Das ist nicht die offizielle Gruppentabelle.": ["Sorted by points from all matches of this edition (win 3, draw 1). This is not the official group table.", "Trié par points sur tous les matchs de cette édition (victoire 3, nul 1). Ce n'est pas le classement officiel.", "Ordenado por puntos de todos los partidos de esta edición (victoria 3, empate 1). No es la clasificación oficial.", "Bu yılın tüm maçlarından alınan puana göre sıralı (galibiyet 3, beraberlik 1). Resmi grup tablosu değildir.", "Ordinato per punti in tutte le partite di questa edizione (vittoria 3, pareggio 1). Non è la classifica ufficiale."],
    "Mannschaft": ["Team", "Équipe", "Equipo", "Takım", "Squadra"],
    "Tore": ["Goals", "Buts", "Goles", "Gol", "Gol"],
    "Punkte": ["Points", "Points", "Puntos", "Puan", "Punti"],
    "Ø Tore pro Spiel": ["Avg goals per match", "Moy. buts par match", "Media goles por partido", "Maç başı ort. gol", "Media gol a partita"],
    "Über 2,5 Tore": ["Over 2.5 goals", "Plus de 2,5 buts", "Más de 2,5 goles", "2,5 Üst", "Over 2,5"],
    "Beide treffen": ["Both teams score", "Les deux marquent", "Ambos marcan", "Karşılıklı gol", "Entrambe segnano"],
    "Datum": ["Date", "Date", "Fecha", "Tarih", "Data"], "Runde": ["Round", "Tour", "Ronda", "Tur", "Turno"],
    "Heim": ["Home", "Domicile", "Local", "Ev sahibi", "Casa"], "Gast": ["Away", "Extérieur", "Visitante", "Deplasman", "Trasferta"],
    "Ergebnis": ["Result", "Résultat", "Resultado", "Sonuç", "Risultato"], "Liga": ["League", "Ligue", "Liga", "Lig", "Campionato"],
    "i. E.": ["pens", "t.a.b.", "pen.", "pen.", "rig."],
    "i. E. = Sieger im Elfmeterschießen. Ergebnisse nach Verlängerung, ohne Elfmeterschießen.": ["pens = winner on penalties. Results after extra time, without the shoot-out.", "t.a.b. = vainqueur aux tirs au but. Résultats après prolongation, sans les tirs au but.", "pen. = ganador en los penaltis. Resultados tras la prórroga, sin la tanda.", "pen. = penaltılarla kazanan. Sonuçlar uzatma dahil, penaltı atışları hariç.", "rig. = vincitore ai rigori. Risultati dopo i supplementari, senza i rigori."],
    "Alle Spiele zeigen": ["Show all matches", "Afficher tous les matchs", "Mostrar todos los partidos", "Tüm maçları göster", "Mostra tutte le partite"],
    "Zu den Vereinen dieses Landes": ["To this country's clubs", "Vers les clubs de ce pays", "A los clubes de este país", "Bu ülkenin kulüplerine git", "Ai club di questo paese"],
    "Gruppe": ["Group", "Groupe", "Grupo", "Grup", "Gruppo"], "Ligaphase": ["League phase", "Phase de ligue", "Fase liga", "Lig aşaması", "Fase campionato"], "Spieltag": ["Matchday", "Journée", "Jornada", "Hafta", "Giornata"],
    "Play-offs": ["Play-offs", "Barrages", "Play-offs", "Play-off", "Play-off"], "Achtelfinale": ["Round of 16", "Huitièmes", "Octavos", "Son 16", "Ottavi"],
    "Viertelfinale": ["Quarter-final", "Quart de finale", "Cuartos", "Çeyrek final", "Quarti"], "Halbfinale": ["Semi-final", "Demi-finale", "Semifinal", "Yarı final", "Semifinale"], "Finale": ["Final", "Finale", "Final", "Final", "Finale"],
    "Für dieses Turnier gibt es noch keine Daten.": ["No data for this tournament yet.", "Pas encore de données pour ce tournoi.", "Aún no hay datos de este torneo.", "Bu turnuva için henüz veri yok.", "Ancora nessun dato per questo torneo."],
    "Turnierdaten: martj42/international_results und openfootball (beide CC0), open-matchday. Ohne Ecken, Karten und Quoten.": ["Tournament data: martj42/international_results and openfootball (both CC0), open-matchday. Without corners, cards and odds.", "Données des tournois : martj42/international_results et openfootball (CC0), open-matchday. Sans corners, cartons ni cotes.", "Datos de torneos: martj42/international_results y openfootball (CC0), open-matchday. Sin córners, tarjetas ni cuotas.", "Turnuva verileri: martj42/international_results ve openfootball (CC0), open-matchday. Korner, kart ve oran yok.", "Dati dei tornei: martj42/international_results e openfootball (CC0), open-matchday. Senza corner, cartellini e quote."],
    "Tschechoslowakei": ["Czechoslovakia", "Tchécoslovaquie", "Checoslovaquia", "Çekoslovakya", "Cecoslovacchia"], "DDR": ["East Germany", "RDA", "RDA", "Doğu Almanya", "Germania Est"],
    "Jugoslawien": ["Yugoslavia", "Yougoslavie", "Yugoslavia", "Yugoslavya", "Jugoslavia"], "Südvietnam": ["South Vietnam", "Sud-Viêt Nam", "Vietnam del Sur", "Güney Vietnam", "Vietnam del Sud"], "Südjemen": ["South Yemen", "Yémen du Sud", "Yemen del Sur", "Güney Yemen", "Yemen del Sud"],
    "England": ["England", "Angleterre", "Inglaterra", "İngiltere", "Inghilterra"], "Schottland": ["Scotland", "Écosse", "Escocia", "İskoçya", "Scozia"], "Wales": ["Wales", "Pays de Galles", "Gales", "Galler", "Galles"], "Nordirland": ["Northern Ireland", "Irlande du Nord", "Irlanda del Norte", "Kuzey İrlanda", "Irlanda del Nord"],
  };
  const t = s => { const i = LANGS.indexOf(lang()) - 1; return i < 0 || !X[s] ? s : X[s][i]; };
  const zahl = n => Number(n).toLocaleString(lang());

  // ---------- Länder und Flaggen ----------
  const LAND_ISO = { "Argentinien": "ar", "Aserbaidschan": "az", "Belgien": "be", "Brasilien": "br", "China": "cn", "Dänemark": "dk", "Deutschland": "de", "England": "gb-eng", "Finnland": "fi", "Frankreich": "fr",
    "Griechenland": "gr", "Irland": "ie", "Italien": "it", "Japan": "jp", "Mexiko": "mx", "Niederlande": "nl", "Norwegen": "no", "Österreich": "at", "Polen": "pl", "Portugal": "pt", "Rumänien": "ro", "Russland": "ru",
    "Schottland": "gb-sct", "Schweden": "se", "Schweiz": "ch", "Slowakei": "sk", "Spanien": "es", "Tschechien": "cz", "Türkei": "tr", "Ukraine": "ua", "USA": "us" };
  const kurz = l => LAND_ISO[l] || encodeURIComponent(l);                       // so steht das Land in der Adresse
  const landVon = k => LAENDER.find(l => kurz(l) === k);
  const flagge = (iso, kl) => iso ? `<img class="fl ${kl || ""}" src="flaggen/${iso}.webp" alt="" width="120" height="90" loading="lazy">` : `<span class="fl fl0 ${kl || ""}"></span>`;
  const BRITISCH = { "gb-eng": "England", "gb-sct": "Schottland", "gb-wls": "Wales", "gb-nir": "Nordirland" };
  const EHEMALS = { "Czechoslovakia": "Tschechoslowakei", "German DR": "DDR", "Yugoslavia": "Jugoslawien", "Vietnam Republic": "Südvietnam", "Yemen DPR": "Südjemen" };
  let NAMEN = null, namenSprache = "";
  function isoName(iso, sonst) {
    if (iso === "us") return "USA";
    if (BRITISCH[iso]) return t(BRITISCH[iso]);
    if (namenSprache !== lang()) { namenSprache = lang(); try { NAMEN = new Intl.DisplayNames([lang()], { type: "region" }); } catch (e) { NAMEN = null; } }
    try { return (NAMEN && NAMEN.of(iso.toUpperCase())) || sonst; } catch (e) { return sonst; }
  }
  const landName = l => LAND_ISO[l] ? isoName(LAND_ISO[l], l) : l;
  const teamName = (T, n) => T.art === "verein" ? n : TU.teams[n] ? isoName(TU.teams[n], n) : t(EHEMALS[n] || n);
  const nachName = f => (a, b) => f(a).localeCompare(f(b), lang());

  // ---------- Lieblingsländer (nur auf diesem Gerät gespeichert) ----------
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem("fb-favoriten")) || []; } catch (e) {}
  if (!Array.isArray(favs)) favs = [];
  function merken(l) {
    favs = favs.includes(l) ? favs.filter(x => x !== l) : favs.concat(l);
    try { localStorage.setItem("fb-favoriten", JSON.stringify(favs)); } catch (e) {}
  }
  const stern = l => { const an = favs.includes(l); return `<button class="stern${an ? " an" : ""}" data-stern="${esc(l)}" aria-pressed="${an}" aria-label="${esc(landName(l))}: ${t(an ? "Aus meinen Ländern entfernen" : "Als Lieblingsland merken")}" title="${t(an ? "Aus meinen Ländern entfernen" : "Als Lieblingsland merken")}">${an ? "★" : "☆"}</button>`; };

  // ---------- Turniere ----------
  const TURNIERE = [
    ["wm", "🏆", "WM", "Weltmeisterschaft"], ["em", "🏰", "EM", "Europameisterschaft"], ["afrika", "🌍", "Afrika-Cup"], ["copa", "🌎", "Copa América", "Südamerika"], ["asien", "🌏", "Asien-Cup"],
    ["gold", "🥇", "Gold Cup", "Nord- und Mittelamerika"], ["nations", "🛡️", "Nations League"], ["ozeanien", "🌊", "Ozeanien-Cup"], ["konfed", "🤝", "Konföderationen-Pokal"], ["concacaf", "🏅", "CONCACAF-Meisterschaft"],
    ["cl", "⭐", "Champions League"], ["el", "🟠", "Europa League"], ["conf", "🟢", "Conference League"]];
  const TID = Object.fromEntries(TU.turniere.map(T => [T.id, T]));
  const tuName = id => t((TURNIERE.find(x => x[0] === id) || [])[2] || id);
  const teamsVon = a => [...new Set(a.spiele.flatMap(s => [s[1], s[2]]))];

  // ---------- Bereiche ----------
  const BEREICHE = [
    ["vergleich", "⚔️", "Team-Analyse", "Zwei Vereine gegeneinander: Duelle, Form, Tore, Ecken, Karten"],
    ["kommende", "🗓️", "Kommende Spiele", "Die nächsten Spiele mit Quoten und Übungs-Schein"],
    ["spieltage", "📅", "Spieltag-Übersicht", "Alle Ergebnisse, Spieltag für Spieltag"],
    ["suche", "🔍", "Suche", "Spiele nach eigenen Bedingungen finden"],
    ["archiv", "🗂️", "Spielarchiv", "Alte Spiele seit 2000 mit Quoten"],
    ["schiri", "🟨", "Schiedsrichter", "Wer pfeift, und wie viele Karten gibt es dabei?"],
    ["modell", "🧮", "Modell", "Berechnete Chancen für kommende Spiele"],
    ["auffaellig", "🔎", "Auffällige Spiele", "Ergebnisse, mit denen kaum jemand gerechnet hat"],
    ["oto", "🤖", "Oto-Kupon", "Jeden Spieltag 5 automatische Scheine mit Kasse"],
    ["scheine", "🎟️", "Meine Spielscheine", "Deine gespeicherten Übungs-Scheine"],
    ["stand", "📊", "Datenstand", "Bis wann reichen die Daten?"]];
  const NUR_LAND = ["uebersicht", "vergleich", "spieltage", "national"];         // brauchen ein Land, gibt es nicht für „alle Länder“
  const kacheln = (basis, liste) => `<div class="bkGitter">` + liste.map(([k, ic, n, text]) =>
    `<a class="bk" href="${basis}${k}"><span class="bkIc">${ic}</span><span><b>${t(n)}</b><small>${t(text)}</small></span></a>`).join("") + `</div>`;

  // ---------- Adresse ----------
  function lesen() {
    const p = location.hash.replace(/^#\/?/, "").split("/");
    if (p[0] === "land" && landVon(p[1])) return { ort: "land", land: landVon(p[1]), tab: p[2] === "national" || BEREICHE.some(b => b[0] === p[2]) ? p[2] : "uebersicht" };
    if (p[0] === "turnier" && TID[p[1]]) { let j = ""; try { j = decodeURIComponent(p[2] || ""); } catch (e) {} return { ort: "turnier", id: p[1], jahr: j, spiel: p[3] ? decodeURIComponent(p[3]) : "" }; }
    if (p[0] === "alle" && BEREICHE.some(b => b[0] === p[1]) && !NUR_LAND.includes(p[1])) return { ort: "alle", tab: p[1] };
    return { ort: "start" };
  }
  const tabZeigen = window.zeigeTab;
  // Menü und andere Seiten rufen weiter zeigeTab(…) auf: Land (oder „alle Länder“) bleibt dabei erhalten
  window.zeigeTab = tab => {
    const o = lesen();
    location.hash = tab === "start" ? "#/" : o.ort === "land" ? `#/land/${kurz(o.land)}/${tab}` : `#/alle/${tab}`;
  };

  // ---------- Land für alle Bereiche einstellen ----------
  window.AKT_LAND = null;
  let landInfo = $("info").textContent;
  function platzhalter(id, v) {
    const el = $(id);
    if (!el || !v) return;
    el.setAttribute("data-de-placeholder", "z. B. " + v);
    el.placeholder = window.I18N ? window.I18N.T("z. B. " + v) : "z. B. " + v;
  }
  function landEinstellen(l) {
    if (window.AKT_LAND === l) return;
    window.AKT_LAND = l;
    document.body.classList.toggle("nurLand", !!l);
    if (l) {
      if ($("land").value !== l) { $("land").value = l; setLand(); }
      landInfo = $("info").textContent;
      const viele = Object.keys(GAMECOUNT).sort((a, b) => GAMECOUNT[b] - GAMECOUNT[a]);
      ["teamA", "suTeam", "arA", "moVerein"].forEach(id => platzhalter(id, viele[0]));
      ["teamB", "arB"].forEach(id => platzhalter(id, viele[1]));
    }
    else ["suTeam", "arA", "arB", "moVerein"].forEach((id, i) => platzhalter(id, ["Galatasaray", "Fenerbahçe", "Galatasaray", "Schalke"][i]));
    window.SUCHE.setLand(l);
    window.kommendeLand();
    window.modellLand();
    window.archivLand();
    window.auffaelligLand();
    dsShow();
  }

  // ---------- Hauptseite ----------
  const landKarte = (l, gross) => `<div class="lk${gross ? " gross" : ""}"><a href="#/land/${kurz(l)}">${flagge(LAND_ISO[l])}<span>${esc(landName(l))}</span></a>${stern(l)}</div>`;
  const tuKarte = ([id, ic, n, zusatz]) => { const T = TID[id]; return T ? `<a class="tk" href="#/turnier/${id}"><span class="tkIc">${ic}</span><b>${t(n)}</b><small>${zusatz && t(zusatz) ? `<span class="tkZ">${t(zusatz)} · </span>` : ""}${esc(T.ausgaben[0].jahr)}</small></a>` : ""; };
  function start() {
    const sortiert = LAENDER.slice().sort(nachName(landName)), meine = favs.filter(l => LAENDER.includes(l));
    const gruppe = (titel, art) => { const k = TURNIERE.filter(x => TID[x[0]] && TID[x[0]].art === art).map(tuKarte).join(""); return k ? `<h3>${t(titel)}</h3><div class="tkGitter">${k}</div>` : ""; };
    $("startBox").innerHTML =
      (TU.turniere.length ? `<section class="card"><h2>${t("Große Turniere")}</h2>${gruppe("Nationalmannschaften", "land")}${gruppe("Europapokale der Vereine", "verein")}</section>` : "") +
      `<section class="card favKarte"><h2>★ ${t("Meine Länder")}</h2>` +
        (meine.length ? `<div class="lkGitter">${meine.map(l => landKarte(l, true)).join("")}</div>` : `<p class="muted" style="margin:0">${t("Tippe bei einem Land auf den Stern. Dann steht es hier oben mit großer Flagge.")}</p>`) + `</section>` +
      `<section class="card"><h2>${t("Alle Länder von A bis Z")}</h2><div class="lkGitter">${sortiert.map(l => landKarte(l)).join("")}</div></section>` +
      `<section class="card"><h2>${t("Für alle Länder zusammen")}</h2>${kacheln("#/alle/", BEREICHE.filter(b => !NUR_LAND.includes(b[0])))}</section>`;
  }

  const NA = window.NATIONALTEAM;
  let ligaWunsch = 0;   // Klick auf eine Liga: Spieltag-Übersicht gleich mit dieser Liga öffnen
  const naHilfe = { esc, flagge, name: n => teamName({}, n), iso: n => TU.teams[n], tuName };
  const nationalteam = l => NA.zeichnen($("naBox"), LAND_ISO[l], { esc, flagge, isoName, landname: landName(l), ...naHilfe });

  // ---------- Übersicht eines Landes ----------
  function uebersicht(l) {
    const iso = LAND_ISO[l], gs = ALL.filter(g => g.land === l), letzte = gs.filter(g => g.liga === 1).slice(-8).reverse();
    const jetzt = Date.now(), K = ((window.KOMMENDE || {}).spiele || []).filter(g => g.land === l && (g.zeit ? Date.parse(g.zeit) : Date.parse(g.datum + "T23:59:00")) > jetzt).slice(0, 8);
    const dabei = iso ? TURNIERE.filter(x => TID[x[0]]).map(([id, ic, n]) => {
      const T = TID[id], a = T.ausgaben[0], wer = teamsVon(a).filter(x => TU.teams[x] === iso);
      return wer.length ? `<a class="tk" href="#/turnier/${id}"><span class="tkIc">${ic}</span><b>${t(n)}</b><small>${esc(a.jahr)}${T.art === "verein" ? " · " + wer.map(esc).join(", ") : ""}</small></a>` : "";
    }).join("") : "";
    const ligen = Object.keys(LIGA_NAMEN[l] || {}).map(Number).filter(n => gs.some(g => g.liga === n)).sort();
    const nat = NA.hat(iso) ? `<a class="naBanner" href="#/land/${kurz(l)}/national">${flagge(iso)}<span><b>${NA.t("Nationalmannschaft")}</b><small>${NA.t("Aufstellung auf dem Spielfeld, Ersatzspieler, Trainer und Länderspiele")}</small></span><span class="naPf">›</span></a>` : "";
    $("ueBox").innerHTML = nat + (ligen.length ? `<section class="card"><h2>${t("Ligen")}</h2><div class="bkGitter">${ligen.map(n => `<a class="bk" href="#/land/${kurz(l)}/spieltage" data-liga="${n}"><span class="bkIc">🏟️</span><span><b translate="no">${esc(LIGA_NAMEN[l][n])}</b><small>${t("Alle Ergebnisse, Spieltag für Spieltag")}</small></span></a>`).join("")}</div></section>` : "") + `<section class="card"><h2>${t("Was möchtest du sehen?")}</h2>${kacheln(`#/land/${kurz(l)}/`, BEREICHE)}</section>` +
      (K.length ? `<section class="card"><h2>${t("Nächste Spiele")}</h2><div class="tablewrap"><table><tr><th>${t("Datum")}</th><th class="l">${t("Liga")}</th><th class="l">${t("Heim")}</th><th class="l">${t("Gast")}</th><th>1</th><th>X</th><th>2</th></tr>` +
        K.map(g => `<tr><td>${deDate(g.datum)}</td><td class="l">${esc(g.ligaName || g.liga + ".")}</td><td class="l">${esc(g.heim)}</td><td class="l">${esc(g.gast)}</td><td>${q(g.q1)}</td><td>${q(g.qX)}</td><td>${q(g.q2)}</td></tr>`).join("") + `</table></div></section>` : "") +
      (letzte.length ? `<section class="card"><h2>${t("Letzte Ergebnisse")}</h2><p class="muted" style="margin-top:0">${esc((LIGA_NAMEN[l] || {})[1] || "1.")}</p><div class="tablewrap"><table><tr><th>${t("Datum")}</th><th class="l">${t("Heim")}</th><th>${t("Ergebnis")}</th><th class="l">${t("Gast")}</th></tr>` +
        letzte.map(g => `<tr><td>${deDate(g.datum)}</td><td class="l">${esc(g.heim)}</td><td><b>${dash(g.toreH, g.toreA)}</b></td><td class="l">${esc(g.gast)}</td></tr>`).join("") + `</table></div></section>` : "") +
      (dabei ? `<section class="card"><h2>${t("Bei diesen Turnieren dabei")}</h2><div class="tkGitter">${dabei}</div></section>` : "");
  }

  // ---------- Turnierseite: nur die Mannschaften dieser Ausgabe ----------
  let tuWahl = { schluessel: "", team: "", a: "", b: "", alle: false };
  const gespielt = s => s[3] != null && s[4] != null;
  const runde = r => !r ? "" : r === "G" ? t("Gruppe") : r === "L" ? t("Ligaphase") : r[0] === "L" ? `${t("Spieltag")} ${r.slice(1)}` : t({ PO: "Play-offs", R16: "Achtelfinale", VF: "Viertelfinale", HF: "Halbfinale", F: "Finale" }[r] || r);
  const pz = (n, d) => d ? Math.round(100 * n / d) + " %" : "–";
  function bilanz(spiele, team) {
    const b = { team, n: 0, s: 0, u: 0, v: 0, t: 0, g: 0 };
    for (const x of spiele) {
      if (!gespielt(x) || (x[1] !== team && x[2] !== team)) continue;
      const e = x[1] === team ? x[3] : x[4], o = x[1] === team ? x[4] : x[3];
      b.n++; b.t += e; b.g += o; if (e > o) b.s++; else if (e < o) b.v++; else b.u++;
    }
    b.p = 3 * b.s + b.u;
    return b;
  }
  function turnier(id, jahr) {
    const T = TID[id], A = T.ausgaben.find(a => a.jahr === jahr) || T.ausgaben[0], schluessel = id + "|" + A.jahr;
    if (tuWahl.schluessel !== schluessel) tuWahl = { schluessel, team: "", a: "", b: "", alle: false };
    const W = tuWahl, name = n => teamName(T, n), teams = teamsVon(A).sort(nachName(name));
    const mitFl = n => `<span class="tm">${flagge(TU.teams[n], "klein")}<span>${esc(name(n))}</span></span>`;
    const hatRunde = A.spiele.some(s => s[6]);
    const tabelle = (spiele, mitJahr) => `<div class="tablewrap"><table><tr><th>${t("Datum")}</th>${mitJahr ? `<th>${t("Ausgabe")}</th>` : hatRunde ? `<th>${t("Runde")}</th>` : ""}<th class="l">${t("Heim")}</th><th>${t("Ergebnis")}</th><th class="l">${t("Gast")}</th>${T.art === "land" ? "<th></th>" : ""}</tr>` +
      spiele.map(s => `<tr><td>${s[0].slice(8, 10)}.${s[0].slice(5, 7)}.${s[0].slice(0, 4)}</td>${mitJahr ? `<td>${esc(s.jahr)}</td>` : hatRunde ? `<td>${runde(s[6])}</td>` : ""}<td class="l">${mitFl(s[1])}</td>` +
        `<td style="white-space:nowrap"><b>${gespielt(s) ? s[3] + ":" + s[4] : "–"}</b>${s[5] ? ` <small class="muted">${esc(name(s[5] === 1 ? s[1] : s[2]))} ${t("i. E.")}</small>` : ""}</td><td class="l">${mitFl(s[2])}</td>${T.art === "land" ? `<td>${NA.knopf(id, s.jahr || A.jahr, s)}</td>` : ""}</tr>`).join("") + `</table></div>`;
    const auswahl = A.spiele.filter(s => !W.team || s[1] === W.team || s[2] === W.team);
    const fertig = auswahl.filter(gespielt).slice().reverse(), offen = auswahl.filter(s => !gespielt(s));
    const kachel = (v, l) => `<div class="tile"><div class="v">${v}</div><div class="l">${l}</div></div>`;
    const tore = fertig.reduce((x, s) => x + s[3] + s[4], 0), wahlLand = W.team && T.art === "verein" && LAENDER.find(l => LAND_ISO[l] === TU.teams[W.team]);

    let h = `<section class="card"><div class="row" style="align-items:center"><h2 style="margin:0">${(TURNIERE.find(x => x[0] === id) || [])[1]} ${tuName(id)}</h2><label class="group"><b>${t("Ausgabe")}:</b> <select id="tuJahr">${T.ausgaben.map(a => `<option value="${esc(a.jahr)}"${a === A ? " selected" : ""}>${esc(a.jahr)}</option>`).join("")}</select></label></div>` +
      `<h3>${t("Teilnehmer")} (${teams.length})</h3><p class="muted" style="margin-top:0">${t("Tippe auf eine Mannschaft, um nur ihre Spiele zu sehen.")}</p>` +
      `<div class="tmGitter">${teams.map(n => `<button class="tmK${n === W.team ? " on" : ""}" data-team="${esc(n)}" aria-pressed="${n === W.team}">${flagge(TU.teams[n])}<span>${esc(name(n))}</span></button>`).join("")}</div></section>`;

    h += `<section class="card" id="tuElf" hidden></section>`;
    // Spiele (alle oder nur die gewählte Mannschaft)
    const max = 40, zeige = W.alle ? fertig : fertig.slice(0, max);
    h += `<section class="card" id="tuSpiele"><h2>${W.team ? mitFl(W.team) : t("Spiele")}</h2>`;
    if (W.team) h += `<p class="row"><button class="sec" data-team="">${t("Alle Mannschaften zeigen")}</button>${wahlLand ? ` <a class="knopf" href="#/land/${kurz(wahlLand)}">${flagge(LAND_ISO[wahlLand], "klein")} ${t("Zu den Vereinen dieses Landes")}</a>` : ""}</p>`;
    if (fertig.length) {
      const b = W.team ? bilanz(A.spiele, W.team) : null;
      h += `<div class="tiles">${kachel(fertig.length, t("Spiele"))}${b ? kachel(b.s, t("Siege")) + kachel(b.u, t("Unentschieden")) + kachel(b.v, t("Niederlagen")) + kachel(`${b.t}:${b.g}`, t("Tore")) : ""}` +
        `${kachel((tore / fertig.length).toLocaleString(lang(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }), t("Ø Tore pro Spiel"))}${kachel(pz(fertig.filter(s => s[3] + s[4] > 2).length, fertig.length), t("Über 2,5 Tore"))}${kachel(pz(fertig.filter(s => s[3] && s[4]).length, fertig.length), t("Beide treffen"))}</div>`;
    }
    if (offen.length) h += `<h3>${t("Nächste Spiele")}</h3>${tabelle(offen)}`;
    if (T.art === "land") {
      const g = A.spiele.filter(gespielt), n = g.filter(s => s[7]).length;
      h += `<p class="muted">${NA.t("Mit Aufstellung:")} <b>${n}</b> ${NA.t("von")} <b>${g.length}</b>. ${n ? NA.t("Tippe auf 👕, um beide Mannschaften auf dem Spielfeld zu sehen.") : ""}</p>${NA.abdeckung(T)}`;
    }
    if (fertig.length) h += `<h3>${t("Letzte Ergebnisse")}</h3>${tabelle(zeige)}` + (zeige.length < fertig.length ? `<p><button class="sec" id="tuAlle">${t("Alle Spiele zeigen")} (${fertig.length})</button></p>` : "");
    if (fertig.some(s => s[5])) h += `<p class="muted">${t("i. E. = Sieger im Elfmeterschießen. Ergebnisse nach Verlängerung, ohne Elfmeterschießen.")}</p>`;
    h += `</section>`;

    // Zwei Mannschaften vergleichen
    const wahl = (id2, v) => `<select id="${id2}" aria-label="${t("Mannschaft wählen …")}"><option value="">${t("Mannschaft wählen …")}</option>${teams.map(n => `<option value="${esc(n)}"${n === v ? " selected" : ""}>${esc(name(n))}</option>`).join("")}</select>`;
    h += `<section class="card" id="tuVergleich"><h2>${t("Zwei Mannschaften vergleichen")}</h2><div class="row">${wahl("tuA", W.a)}<b>–</b>${wahl("tuB", W.b)}</div>`;
    if (W.a && W.b && W.a !== W.b) {
      const D = T.ausgaben.flatMap(a => a.spiele.filter(s => gespielt(s) && ((s[1] === W.a && s[2] === W.b) || (s[1] === W.b && s[2] === W.a))).map(s => Object.assign(s.slice(), { jahr: a.jahr }))).sort((x, y) => x[0] < y[0] ? 1 : -1);
      const ba = bilanz(A.spiele, W.a), bb = bilanz(A.spiele, W.b), d = bilanz(D, W.a);
      const zeile = (l, x, y) => `<tr><td class="ta">${x}</td><td>${l}</td><td class="tb">${y}</td></tr>`;
      h += `<div class="tablewrap" style="margin-top:12px"><table class="tuDuell"><tr><th>${mitFl(W.a)}</th><th>${esc(A.jahr)}</th><th>${mitFl(W.b)}</th></tr>${zeile(t("Spiele"), ba.n, bb.n)}${zeile(t("Siege"), ba.s, bb.s)}${zeile(t("Unentschieden"), ba.u, bb.u)}${zeile(t("Niederlagen"), ba.v, bb.v)}${zeile(t("Tore"), `${ba.t}:${ba.g}`, `${bb.t}:${bb.g}`)}</table></div>` +
        `<h3>${t("Alle Duelle bei diesem Turnier, auch aus früheren Jahren")}</h3>` +
        (D.length ? `<div class="tiles">${kachel(d.s, `${t("Siege")} ${esc(name(W.a))}`)}${kachel(d.u, t("Unentschieden"))}${kachel(d.v, `${t("Siege")} ${esc(name(W.b))}`)}</div><br>${tabelle(D, true)}` : `<p class="empty">${t("Bei diesem Turnier haben die beiden in unseren Daten noch nie gegeneinander gespielt.")}</p>`);
    }
    h += `</section>`;

    const B = teams.map(n => bilanz(A.spiele, n)).filter(b => b.n).sort((x, y) => y.p - x.p || (y.t - y.g) - (x.t - x.g) || y.t - x.t);
    if (B.length) h += `<section class="card"><h2>${t("Bilanz aller Mannschaften")}</h2><p class="muted" style="margin-top:0">${t("Sortiert nach Punkten aus allen Spielen dieser Ausgabe (Sieg 3, Unentschieden 1). Das ist nicht die offizielle Gruppentabelle.")}</p>` +
      `<div class="tablewrap"><table><tr><th>#</th><th class="l">${t("Mannschaft")}</th><th>${t("Spiele")}</th><th>${t("Siege")}</th><th>${t("Unentschieden")}</th><th>${t("Niederlagen")}</th><th>${t("Tore")}</th><th>${t("Punkte")}</th></tr>` +
      B.map((b, i) => `<tr><td>${i + 1}</td><td class="l">${mitFl(b.team)}</td><td>${b.n}</td><td>${b.s}</td><td>${b.u}</td><td>${b.v}</td><td>${b.t}:${b.g}</td><td><b>${b.p}</b></td></tr>`).join("") + `</table></div></section>`;
    $("tuBox").innerHTML = h + `<p class="muted" style="font-size:12px">${t("Turnierdaten: martj42/international_results und openfootball (beide CC0), open-matchday. Ohne Ecken, Karten und Quoten.")}</p>`;
    elfZeigen(T, A);
  }
  // Aufstellung des Spiels aus der Adresse (#/turnier/em/2000/<Datum|Heim|Gast>)
  function elfZeigen(T, A) {
    const o = lesen(), box = $("tuElf"), s = o.spiel && A.spiele.find(x => x.slice(0, 3).join("|") === o.spiel);
    if (box.hidden = !s) return;
    NA.spiel(box, s, naHilfe);
  }
  $("tuBox").addEventListener("click", e => {
    const b = e.target.closest("[data-team]"), o = lesen();
    if (e.target.closest("[data-zu]")) { location.hash = `#/turnier/${o.id}/${encodeURIComponent(o.jahr)}`; return; }
    if (b) {
      tuWahl.team = tuWahl.team === b.dataset.team ? "" : b.dataset.team; tuWahl.alle = false;
      turnier(o.id, o.jahr);
      if (tuWahl.team) $("tuSpiele").scrollIntoView({ block: "start" });
    } else if (e.target.id === "tuAlle") { tuWahl.alle = true; const y = window.scrollY; turnier(o.id, o.jahr); window.scrollTo(0, y); }
  });
  $("tuBox").addEventListener("change", e => {
    const o = lesen();
    if (e.target.id === "tuJahr") location.hash = `#/turnier/${o.id}/${encodeURIComponent(e.target.value)}`;
    if (e.target.id === "tuA" || e.target.id === "tuB") { tuWahl[e.target.id === "tuA" ? "a" : "b"] = e.target.value; const y = window.scrollY; turnier(o.id, o.jahr); window.scrollTo(0, y); $(e.target.id).focus({ preventScroll: true }); }
  });

  // ---------- Zeichnen ----------
  function leiste(o) {
    const tab = BEREICHE.find(b => b[0] === o.tab);
    const teile = [`<a href="#/">🏠 ${t("Hauptseite")}</a>`];
    if (o.ort === "land") teile.push(`<a class="ortLand" href="#/land/${kurz(o.land)}">${flagge(LAND_ISO[o.land], "klein")} ${esc(landName(o.land))}</a>${stern(o.land)}`);
    if (o.ort === "alle") teile.push(`<span>🌐 ${t("Alle Länder")}</span>`);
    if (o.ort === "turnier") teile.push(`<span>${tuName(o.id)}</span>`);
    if (o.tab === "national") teile.push(`<span class="ortTab">${NA.t("Nationalmannschaft")}</span>`);
    if (tab) teile.push(`<span class="ortTab">${t(tab[2])}</span>`);
    $("ortLeiste").innerHTML = teile.join(`<span class="ortPf">›</span>`);
  }
  let letzterOrt = "", yStart = 0;
  function zeichnen() {
    const o = lesen(), ort = JSON.stringify(o);
    document.body.dataset.ort = o.ort;
    if (o.ort === "land") landEinstellen(o.land);
    if (o.ort === "alle") landEinstellen(null);
    document.querySelectorAll("#side [data-go]").forEach(b => { b.hidden = o.ort === "alle" && NUR_LAND.includes(b.dataset.go); });
    if (o.ort === "start") start();
    if (o.ort === "turnier") turnier(o.id, o.jahr);
    if (o.tab === "uebersicht") uebersicht(o.land);
    if (o.tab === "national") nationalteam(o.land);
    if (o.tab === "spieltage" && ligaWunsch) { $("mdLiga").value = ligaWunsch; mdSeasons(); }
    ligaWunsch = 0;
    if (o.tab === "schiri" && ort !== letzterOrt) window.schiriLand();
    leiste(o);
    if (o.ort === "land") $("info").textContent = landInfo;
    else $("info").innerHTML = `${zahl(ALL.length)} ${t("Spiele")} · ${LAENDER.length} ${t("Länder")} · ${$("dsSum").innerHTML}`;
    if (ort !== letzterOrt) {
      tabZeigen(o.tab || o.ort);                    // springt nach oben …
      if (o.spiel && !$("tuElf").hidden) $("tuElf").scrollIntoView({ block: "start" });  // … bei einer Aufstellung zu ihr …
      if (o.ort === "start") window.scrollTo(0, yStart);  // … außer beim Zurückgehen zur Hauptseite
      letzterOrt = ort;
    }
  }
  window.addEventListener("scroll", () => { if (document.body.dataset.ort === "start" && lesen().ort === "start") yStart = window.scrollY; }, { passive: true });
  document.addEventListener("click", e => {
    const s = e.target.closest && e.target.closest("[data-stern]"), lg = e.target.closest && e.target.closest("a[data-liga]");
    if (lg) ligaWunsch = +lg.dataset.liga;
    if (s) {
      const l = s.dataset.stern; merken(l); zeichnen();
      const neu = [...document.querySelectorAll("[data-stern]")].filter(x => x.dataset.stern === l).pop(); if (neu) neu.focus({ preventScroll: true });
    }
    if (e.target.closest && e.target.closest(".langbtn")) zeichnen();
  });
  window.addEventListener("hashchange", zeichnen);
  document.addEventListener("DOMContentLoaded", zeichnen);  // die Sprache steht erst jetzt fest
  zeichnen();
})();
