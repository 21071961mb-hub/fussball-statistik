// Auffällige Spiele: statistische Ausreißer aus unseren Daten + öffentlich belegte Fälle + aktuelle Meldungen.
// Daten: window.AUFFAELLIG (von skripte/auffaellig_bauen.py, täglich neu). „Auffällig" ist KEIN Beweis für Manipulation.
// Sprachen: eigene Übersetzungen hier (de, en, fr, es, tr, it); bei Sprachwechsel wird der Bereich neu gezeichnet.
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const box = $("afBox");
  if (!box) return;
  const ALLES = window.AUFFAELLIG;
  let D = ALLES;
  // Länderseite: überall nur Einträge dieses Landes (Listen, deren Einträge ein Land haben; Vergleichswerte bleiben)
  function nurLand(x, land) {
    if (Array.isArray(x)) return x.length && x[0] && x[0].land ? x.filter(e => e.land === land) : x;
    if (!x || typeof x !== "object") return x;
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nurLand(v, land)]));
  }
  const out = $("afOut");
  const LANGS = ["de", "en", "fr", "es", "tr", "it"];
  const li = () => Math.max(0, LANGS.indexOf(document.documentElement.lang || "de"));
  const lg = () => LANGS[li()];

  // ---------- Übersetzungen: Schlüssel -> [de, en, fr, es, tr, it] ----------
  const X = {
    titel: ["Auffällige Spiele", "Unusual matches", "Matchs inhabituels", "Partidos llamativos", "Dikkat çeken maçlar", "Partite anomale"],
    hinweis: ["„Auffällig“ heißt nur: seltener, als die Quoten erwarten ließen. Das ist kein Beweis für Manipulation und keine Beschuldigung. Personen nennen wir nur, wenn sie offiziell gesperrt oder verurteilt wurden.",
      "“Unusual” only means: rarer than the odds suggested. It is not proof of manipulation and not an accusation. We only name people who were officially banned or convicted.",
      "« Inhabituel » signifie seulement : plus rare que ce que prévoyaient les cotes. Ce n'est ni une preuve de trucage ni une accusation. Nous ne citons des personnes que si elles ont été officiellement suspendues ou condamnées.",
      "«Llamativo» solo significa: más raro de lo que indicaban las cuotas. No es una prueba de amaño ni una acusación. Solo nombramos a personas sancionadas o condenadas oficialmente.",
      "“Dikkat çeken” sadece şunu demek: oranların beklediğinden daha nadir. Bu şike kanıtı veya suçlama değildir. Kişileri sadece resmen ceza aldıysa veya mahkûm olduysa yazıyoruz.",
      "“Anomala” significa solo: più rara di quanto dicevano le quote. Non è una prova di combine né un'accusa. Nominiamo persone solo se squalificate o condannate ufficialmente."],
    keineDaten: ["Noch keine Daten. Sie kommen mit der nächsten täglichen Aktualisierung.", "No data yet. It will arrive with the next daily update.", "Pas encore de données. Elles arrivent avec la prochaine mise à jour quotidienne.", "Aún no hay datos. Llegarán con la próxima actualización diaria.", "Henüz veri yok. Bir sonraki günlük güncellemeyle gelecek.", "Ancora nessun dato. Arriveranno con il prossimo aggiornamento giornaliero."],
    stand: ["Stand", "As of", "État au", "Actualizado", "Güncelleme", "Aggiornato al"],
    spieleMitQuoten: ["Spiele mit Quoten", "matches with odds", "matchs avec cotes", "partidos con cuotas", "oranlı maç", "partite con quote"],
    r_beob: ["👁️ Im Visier", "👁️ On watch", "👁️ À surveiller", "👁️ En el punto de mira", "👁️ Takipte", "👁️ Sotto osservazione"],
    r_einzel: ["Einzelspiele", "Single matches", "Matchs", "Partidos", "Tek maçlar", "Singole partite"],
    r_vereine: ["Vereine", "Clubs", "Clubs", "Clubes", "Kulüpler", "Club"],
    r_schiri: ["Schiedsrichter", "Referees", "Arbitres", "Árbitros", "Hakemler", "Arbitri"],
    r_ligen: ["Ligen und Quoten", "Leagues and odds", "Ligues et cotes", "Ligas y cuotas", "Ligler ve oranlar", "Campionati e quote"],
    r_faelle: ["Bekannte Fälle", "Known cases", "Affaires connues", "Casos conocidos", "Bilinen vakalar", "Casi noti"],
    r_meldungen: ["Aktuelle Meldungen", "Latest news", "Actualités", "Noticias", "Güncel haberler", "Notizie"],
    deutlich: ["deutlich", "clear", "net", "claro", "belirgin", "netto"],
    mittel: ["leicht erhöht, Zufall möglich", "slightly high, could be chance", "un peu élevé, hasard possible", "algo alto, puede ser azar", "biraz yüksek, tesadüf olabilir", "un po' alto, può essere caso"],
    normal: ["normal", "normal", "normal", "normal", "normal", "normale"],
    ueberGrenze: ["über der Zufallsgrenze", "above the chance limit", "au-dessus du seuil de hasard", "por encima del límite de azar", "tesadüf sınırının üstünde", "sopra la soglia del caso"],
    g_ue: ["mehr Überraschungen gegen die Quote", "more upsets against the odds", "plus de surprises contre les cotes", "más sorpresas contra las cuotas", "orana göre daha çok sürpriz", "più sorprese contro le quote"],
    g_dr: ["Favorit dreht öfter einen Pausenrückstand", "favourite comes back from half-time deficit more often", "le favori renverse plus souvent un retard à la pause", "el favorito remonta más a menudo tras ir perdiendo al descanso", "favori ilk yarı geriden daha sık dönüyor", "il favorito ribalta più spesso uno svantaggio all'intervallo"],
    g_ka: ["mehr Karten als im Liga-Schnitt", "more cards than the league average", "plus de cartons que la moyenne de la ligue", "más tarjetas que la media de la liga", "lig ortalamasından fazla kart", "più cartellini della media del campionato"],
    datum: ["Datum", "Date", "Date", "Fecha", "Tarih", "Data"],
    liga: ["Liga", "League", "Ligue", "Liga", "Lig", "Campionato"],
    heim: ["Heim", "Home", "Domicile", "Local", "Ev sahibi", "Casa"],
    gast: ["Gast", "Away", "Extérieur", "Visitante", "Deplasman", "Trasferta"],
    pause: ["Pause", "HT", "MT", "Desc.", "İY", "1° T"],
    ende: ["Ende", "FT", "Fin", "Final", "MS", "Finale"],
    quote1: ["Quote 1", "Odds 1", "Cote 1", "Cuota 1", "Oran 1", "Quota 1"],
    schiri: ["Schiedsrichter", "Referee", "Arbitre", "Árbitro", "Hakem", "Arbitro"],
    verein: ["Verein", "Club", "Club", "Club", "Kulüp", "Club"],
    land: ["Land", "Country", "Pays", "País", "Ülke", "Paese"],
    spiele: ["Spiele", "Matches", "Matchs", "Partidos", "Maç", "Partite"],
    muster: ["Muster (z-Wert)", "Pattern (z-score)", "Tendance (score z)", "Patrón (valor z)", "Örüntü (z değeri)", "Schema (valore z)"],
    bewertung: ["Bewertung", "Rating", "Évaluation", "Valoración", "Değerlendirme", "Valutazione"],
    name: ["Name", "Name", "Nom", "Nombre", "İsim", "Nome"],
    beobachtet: ["beobachtet", "observed", "observé", "observado", "gözlenen", "osservato"],
    erwartet: ["erwartet", "expected", "attendu", "esperado", "beklenen", "atteso"],
    zwert: ["z-Wert", "z-score", "score z", "valor z", "z değeri", "valore z"],
    alleLaender: ["alle Länder", "all countries", "tous les pays", "todos los países", "tüm ülkeler", "tutti i paesi"],
    alles: ["alles", "everything", "tout", "todo", "hepsi", "tutto"],
    landD: ["Land:", "Country:", "Pays :", "País:", "Ülke:", "Paese:"],
    wasD: ["Was:", "What:", "Quoi :", "Qué:", "Ne:", "Cosa:"],
    quoteAb: ["Quote ab:", "Odds from:", "Cote dès :", "Cuota desde:", "Oran en az:", "Quota da:"],
    keineSpiele: ["Keine Spiele für diese Auswahl.", "No matches for this selection.", "Aucun match pour cette sélection.", "No hay partidos para esta selección.", "Bu seçim için maç yok.", "Nessuna partita per questa selezione."],
    zuWenig: ["Zu wenige Daten.", "Not enough data.", "Pas assez de données.", "Datos insuficientes.", "Yeterli veri yok.", "Dati insufficienti."],
    m_1x2: ["Ausgang 1X2 (echte Quote)", "Result 1X2 (real odds)", "Résultat 1X2 (vraie cote)", "Resultado 1X2 (cuota real)", "1X2 sonucu (gerçek oran)", "Esito 1X2 (quota reale)"],
    m_htft: ["Halbzeit/Endstand", "Half-time/full-time", "Mi-temps/fin de match", "Descanso/final", "İlk yarı/maç sonu", "Primo tempo/finale"],
    m_erg: ["Genaues Ergebnis", "Correct score", "Score exact", "Resultado exacto", "Kesin skor", "Risultato esatto"],
    m_rot: ["Rote Karten", "Red cards", "Cartons rouges", "Tarjetas rojas", "Kırmızı kartlar", "Cartellini rossi"],
    m_karten: ["Karten (viele/wenige)", "Cards (many/few)", "Cartons (beaucoup/peu)", "Tarjetas (muchas/pocas)", "Kartlar (çok/az)", "Cartellini (molti/pochi)"],
    m_ecken: ["Ecken (viele/wenige)", "Corners (many/few)", "Corners (beaucoup/peu)", "Córners (muchos/pocos)", "Kornerler (çok/az)", "Corner (molti/pochi)"],
    m_tore: ["Viele Tore / 2. Halbzeit", "Many goals / 2nd half", "Beaucoup de buts / 2e MT", "Muchos goles / 2.ª parte", "Çok gol / 2. yarı", "Molti gol / 2° tempo"],
    m_schuesse: ["Sieg mit wenig Schüssen", "Win with few shots", "Victoire avec peu de tirs", "Victoria con pocos tiros", "Az şutla galibiyet", "Vittoria con pochi tiri"],
    wasTanzt: ["Was tanzt aus der Reihe (Quote)", "What stands out (odds)", "Ce qui sort de l'ordinaire (cote)", "Lo que se sale de lo normal (cuota)", "Sıradışı olan (oran)", "Cosa esce dalla norma (quota)"],
    mehrZeigen: ["Mehr zeigen (bis 400)", "Show more (up to 400)", "Afficher plus (jusqu'à 400)", "Mostrar más (hasta 400)", "Daha fazla göster (400'e kadar)", "Mostra di più (fino a 400)"],
    nur30: ["Nur die 30 Beispiele zeigen", "Show only the 30 examples", "N'afficher que les 30 exemples", "Mostrar solo los 30 ejemplos", "Sadece 30 örneği göster", "Mostra solo i 30 esempi"],
    btn_ue: ["Mehr Überraschungen als erwartet", "More upsets than expected", "Plus de surprises que prévu", "Más sorpresas de lo esperado", "Beklenenden çok sürpriz", "Più sorprese del previsto"],
    btn_dr: ["Favorit dreht Rückstand öfter", "Favourite comes back more often", "Le favori renverse plus souvent", "El favorito remonta más", "Favori daha sık geri dönüyor", "Il favorito ribalta più spesso"],
    btn_ka: ["Mehr Karten als üblich", "More cards than usual", "Plus de cartons que d'habitude", "Más tarjetas de lo normal", "Normalden fazla kart", "Più cartellini del solito"],
    f_ue: ["Gezählt werden Ausgänge (1, X oder 2), die laut Schlussquote unter 20 % Chance hatten und trotzdem eingetreten sind.", "Counts results (1, X or 2) that had under 20% chance according to the closing odds and still happened.", "On compte les résultats (1, X ou 2) qui avaient moins de 20 % de chance selon la cote de clôture et qui sont quand même arrivés.", "Se cuentan resultados (1, X o 2) que según la cuota de cierre tenían menos del 20 % y aun así ocurrieron.", "Kapanış oranına göre %20'den az şansı olduğu halde gerçekleşen sonuçlar (1, X veya 2) sayılır.", "Si contano gli esiti (1, X o 2) che secondo la quota di chiusura avevano meno del 20% e sono comunque avvenuti."],
    f_dr: ["Gezählt werden Spiele, in denen der Favorit zur Pause hinten lag und am Ende trotzdem gewann. Erwartet wird, was bei gleich starken Favoriten in allen Ligen seit 2000 üblich ist.", "Counts matches where the favourite was behind at half-time and still won. Expected = what is normal for equally strong favourites in all leagues since 2000.", "On compte les matchs où le favori était mené à la pause et a quand même gagné. Attendu = ce qui est habituel pour des favoris de même force dans toutes les ligues depuis 2000.", "Se cuentan partidos en que el favorito perdía al descanso y aun así ganó. Esperado = lo habitual para favoritos igual de fuertes en todas las ligas desde 2000.", "Favorinin ilk yarıda geride olup yine de kazandığı maçlar sayılır. Beklenen = 2000'den beri tüm liglerde aynı güçteki favoriler için normal olan.", "Si contano le partite in cui il favorito era sotto all'intervallo e ha comunque vinto. Atteso = ciò che è normale per favoriti di pari forza in tutti i campionati dal 2000."],
    f_ka: ["Karten (gelb + rot) pro Spiel im Vergleich zum Schnitt der jeweiligen Liga. „beobachtet“ und „erwartet“ sind hier Karten pro Spiel. Viele Karten sind meist Spielstil (hart spielende Teams), für Karten-Wetten aber trotzdem interessant.", "Cards (yellow + red) per match compared with the league average. “observed” and “expected” are cards per match here. Many cards are usually playing style (physical teams), but still interesting for card bets.", "Cartons (jaunes + rouges) par match comparés à la moyenne de la ligue. « observé » et « attendu » sont ici des cartons par match. Beaucoup de cartons, c'est surtout un style de jeu (équipes physiques), mais intéressant pour les paris sur les cartons.", "Tarjetas (amarillas + rojas) por partido frente a la media de la liga. «observado» y «esperado» son aquí tarjetas por partido. Muchas tarjetas suelen ser estilo de juego (equipos duros), pero interesa para apuestas de tarjetas.", "Maç başına kart (sarı + kırmızı), ligin ortalamasıyla karşılaştırma. “gözlenen” ve “beklenen” burada maç başına kart sayısıdır. Çok kart genelde oyun tarzıdır (sert oynayan takımlar), ama kart bahisleri için yine de ilginç.", "Cartellini (gialli + rossi) a partita rispetto alla media del campionato. “osservato” e “atteso” qui sono cartellini a partita. Molti cartellini sono di solito stile di gioco (squadre fisiche), ma interessanti per le scommesse sui cartellini."],
    erklTitel: ["Wie lese ich das? (z-Wert und Zufallsgrenze)", "How do I read this? (z-score and chance limit)", "Comment lire ceci ? (score z et seuil de hasard)", "¿Cómo se lee? (valor z y límite de azar)", "Bunu nasıl okurum? (z değeri ve tesadüf sınırı)", "Come si legge? (valore z e soglia del caso)"],
    keinVerein: ["Kein Verein über der Grenze.", "No club above the limit.", "Aucun club au-dessus du seuil.", "Ningún club por encima del límite.", "Sınırın üstünde kulüp yok.", "Nessun club sopra la soglia."],
    keinSchiri: ["Kein Schiedsrichter über der Grenze.", "No referee above the limit.", "Aucun arbitre au-dessus du seuil.", "Ningún árbitro por encima del límite.", "Sınırın üstünde hakem yok.", "Nessun arbitro sopra la soglia."],
    schiriNur: ["Schiedsrichter-Namen haben wir fast nur für England und Schottland.", "We have referee names almost only for England and Scotland.", "Nous n'avons les noms d'arbitres presque que pour l'Angleterre et l'Écosse.", "Tenemos nombres de árbitros casi solo de Inglaterra y Escocia.", "Hakem isimleri neredeyse sadece İngiltere ve İskoçya için var.", "Abbiamo i nomi degli arbitri quasi solo per Inghilterra e Scozia."],
    naechste: ["Nächste Spiele dieser Vereine", "Next matches of these clubs", "Prochains matchs de ces clubs", "Próximos partidos de estos clubes", "Bu kulüplerin sıradaki maçları", "Prossime partite di questi club"],
    warum: ["Warum im Visier", "Why on watch", "Pourquoi surveillé", "Por qué en el punto de mira", "Neden takipte", "Perché sotto osservazione"],
    keinerDabei: ["In den kommenden Spielen ist gerade keiner dieser Vereine dabei.", "None of these clubs is in the upcoming matches right now.", "Aucun de ces clubs ne figure dans les prochains matchs.", "Ninguno de estos clubes está en los próximos partidos.", "Yaklaşan maçlarda şu an bu kulüplerden hiçbiri yok.", "Nessuno di questi club è nelle prossime partite."],
    keineKommenden: ["Noch keine kommenden Spiele geladen.", "No upcoming matches loaded yet.", "Pas encore de prochains matchs chargés.", "Aún no hay próximos partidos.", "Henüz yaklaşan maç yüklenmedi.", "Nessuna prossima partita caricata."],
    auchUnter: ["Diese Spiele findest du auch unter „Kommende Spiele“ mit allen Quoten.", "You also find these matches under “Upcoming matches” with all odds.", "Tu trouves aussi ces matchs sous « Prochains matchs » avec toutes les cotes.", "También encontrarás estos partidos en «Próximos partidos» con todas las cuotas.", "Bu maçları tüm oranlarıyla “Yaklaşan maçlar” altında da bulursun.", "Trovi queste partite anche in “Prossime partite” con tutte le quote."],
    spielerTrainer: ["Spieler und Trainer: Dazu haben wir leider keine Daten (wer wann gespielt oder trainiert hat). Darum geht es hier nur um Vereine und Schiedsrichter.", "Players and coaches: unfortunately we have no data on them (who played or coached when). So this is only about clubs and referees.", "Joueurs et entraîneurs : nous n'avons malheureusement pas de données (qui a joué ou entraîné quand). Il s'agit donc seulement des clubs et des arbitres.", "Jugadores y entrenadores: por desgracia no tenemos datos (quién jugó o entrenó cuándo). Por eso aquí solo hay clubes y árbitros.", "Oyuncular ve teknik direktörler: Maalesef bu konuda verimiz yok (kim ne zaman oynadı veya çalıştırdı). Bu yüzden burada sadece kulüpler ve hakemler var.", "Giocatori e allenatori: purtroppo non abbiamo dati (chi ha giocato o allenato quando). Qui ci sono quindi solo club e arbitri."],
    lTitel: ["Wo lagen die Quoten in den letzten 5 Jahren daneben?", "Where were the odds wrong in the last 5 years?", "Où les cotes se sont-elles trompées ces 5 dernières années ?", "¿Dónde fallaron las cuotas en los últimos 5 años?", "Son 5 yılda oranlar nerede yanıldı?", "Dove hanno sbagliato le quote negli ultimi 5 anni?"],
    tipp: ["Tipp", "Bet", "Pari", "Apuesta", "Tahmin", "Pronostico"],
    treffer: ["Treffer", "Hits", "Réussis", "Aciertos", "Tutan", "Vinti"],
    oQuote: ["Ø Quote Treffer", "Avg odds of hits", "Cote moy. réussis", "Cuota media aciertos", "Tutanların ort. oranı", "Quota media vinti"],
    gewinn100: ["Gewinn je 100 Punkte", "Profit per 100 points", "Gain pour 100 points", "Ganancia por 100 puntos", "100 puan başına kazanç", "Guadagno per 100 punti"],
    t_1: ["Heimsieg", "Home win", "Victoire domicile", "Victoria local", "Ev sahibi kazanır", "Vittoria casa"],
    t_X: ["Unentschieden", "Draw", "Match nul", "Empate", "Beraberlik", "Pareggio"],
    t_2: ["Auswärtssieg", "Away win", "Victoire extérieur", "Victoria visitante", "Deplasman kazanır", "Vittoria trasferta"],
    t_fav: ["Favorit", "Favourite", "Favori", "Favorito", "Favori", "Favorito"],
    t_out: ["Außenseiter", "Underdog", "Outsider", "No favorito", "Sürpriz takım", "Sfavorito"],
    t_o25: ["Über 2,5", "Over 2.5", "Plus de 2,5", "Más de 2,5", "2,5 Üst", "Over 2,5"],
    t_u25: ["Unter 2,5", "Under 2.5", "Moins de 2,5", "Menos de 2,5", "2,5 Alt", "Under 2,5"],
    basisTitel: ["Grundwissen: Wie oft dreht ein Favorit einen Pausenrückstand?", "Basics: how often does a favourite turn round a half-time deficit?", "Les bases : à quelle fréquence un favori renverse-t-il un retard à la pause ?", "Lo básico: ¿con qué frecuencia remonta un favorito que pierde al descanso?", "Temel bilgi: Favori ilk yarı geriden ne sıklıkla döner?", "Le basi: quanto spesso un favorito ribalta uno svantaggio all'intervallo?"],
    favLaut: ["Favorit laut Quote", "Favourite by odds", "Favori selon la cote", "Favorito según cuota", "Orana göre favori", "Favorito secondo quota"],
    siegchance: ["Siegchance", "win chance", "chance de victoire", "prob. de victoria", "kazanma şansı", "probabilità di vittoria"],
    favHinten: ["Favorit liegt zur Pause hinten", "Favourite behind at half-time", "Favori mené à la pause", "Favorito pierde al descanso", "Favori ilk yarıda geride", "Favorito sotto all'intervallo"],
    undGewinnt: ["… und gewinnt noch", "… and still wins", "… et gagne quand même", "… y aun así gana", "… ve yine de kazanır", "… e vince lo stesso"],
    undRemis: ["… und spielt noch remis", "… and still draws", "… et fait match nul", "… y empata", "… ve berabere kalır", "… e pareggia"],
    derRueck: ["der Rückstände", "of deficits", "des retards", "de las desventajas", "geri düşülenlerin", "degli svantaggi"],
    ligenTitel: ["Ligen: Überraschungen im Vergleich zur Quote", "Leagues: upsets compared with the odds", "Ligues : surprises par rapport aux cotes", "Ligas: sorpresas frente a las cuotas", "Ligler: orana göre sürprizler", "Campionati: sorprese rispetto alle quote"],
    ueBeob: ["Überraschungen beob.", "Upsets obs.", "Surprises obs.", "Sorpresas obs.", "Sürpriz gözl.", "Sorprese oss."],
    drBeob: ["Favorit dreht beob.", "Fav. comeback obs.", "Favori renverse obs.", "Favorito remonta obs.", "Favori döner gözl.", "Favorito ribalta oss."],
    keineHZ: ["„–“ = für diese Liga fehlen Halbzeitstände.", "“–” = no half-time scores for this league.", "« – » = pas de score à la mi-temps pour cette ligue.", "«–» = faltan resultados al descanso en esta liga.", "“–” = bu lig için ilk yarı skorları yok.", "“–” = mancano i parziali per questo campionato."],
    geprueft: ["Zuletzt geprüft", "Last checked", "Dernière vérification", "Última revisión", "Son kontrol", "Ultimo controllo"],
    vereineD: ["Vereine:", "Clubs:", "Clubs :", "Clubes:", "Kulüpler:", "Club:"],
    personenD: ["Offiziell gesperrt/verurteilt:", "Officially banned/convicted:", "Officiellement suspendu/condamné :", "Sancionado/condenado oficialmente:", "Resmen men edilen/mahkûm olan:", "Ufficialmente squalificato/condannato:"],
    ausArchiv: ["Aus unserem Spielarchiv.", "From our match archive.", "Tiré de nos archives.", "De nuestro archivo de partidos.", "Maç arşivimizden.", "Dal nostro archivio partite."],
    quellen: ["Quellen:", "Sources:", "Sources :", "Fuentes:", "Kaynaklar:", "Fonti:"],
    spiel: ["Spiel", "Match", "Match", "Partido", "Maç", "Partita"],
    s_verurteilt: ["Verurteilt", "Convicted", "Condamné", "Condenado", "Mahkûm", "Condannato"],
    s_sanktioniert: ["Gesperrt / bestraft", "Banned / punished", "Suspendu / sanctionné", "Sancionado", "Men / ceza", "Squalificato / punito"],
    s_ermittelt: ["Ermittlung", "Investigation", "Enquête", "Investigación", "Soruşturma", "Indagine"],
    s_eingestellt: ["Eingestellt / freigesprochen", "Dropped / acquitted", "Classé / acquitté", "Archivado / absuelto", "Düştü / beraat", "Archiviato / assolto"],
    sprache: ["Sprache", "Language", "Langue", "Idioma", "Dil", "Lingua"],
    schlagzeile: ["Schlagzeile", "Headline", "Titre", "Titular", "Başlık", "Titolo"],
    quelle: ["Quelle", "Source", "Source", "Fuente", "Kaynak", "Fonte"],
    meldIntro: ["Schlagzeilen der letzten 60 Tage zu Spielmanipulation und Wettbetrug im Fußball, jeden Morgen automatisch gesammelt (Google News, mehrere Sprachen). Das sind Nachrichten, keine Urteile: Wer in einer Schlagzeile steht, ist deshalb nicht schuldig.",
      "Headlines from the last 60 days about match-fixing and betting fraud in football, collected automatically every morning (Google News, several languages). These are news, not verdicts: being in a headline does not make anyone guilty.",
      "Titres des 60 derniers jours sur le trucage de matchs et la fraude aux paris dans le football, collectés automatiquement chaque matin (Google News, plusieurs langues). Ce sont des informations, pas des jugements : figurer dans un titre ne rend personne coupable.",
      "Titulares de los últimos 60 días sobre amaños y fraude de apuestas en el fútbol, recogidos automáticamente cada mañana (Google News, varios idiomas). Son noticias, no sentencias: aparecer en un titular no hace culpable a nadie.",
      "Futbolda şike ve bahis dolandırıcılığı hakkında son 60 günün başlıkları, her sabah otomatik toplanır (Google News, birkaç dil). Bunlar haber, mahkeme kararı değil: Bir başlıkta adı geçen kişi bu yüzden suçlu değildir.",
      "Titoli degli ultimi 60 giorni su combine e frodi sulle scommesse nel calcio, raccolti automaticamente ogni mattina (Google News, più lingue). Sono notizie, non sentenze: comparire in un titolo non rende colpevole nessuno."],
    keineMeld: ["Noch keine Meldungen gesammelt. Sie kommen mit der nächsten täglichen Aktualisierung.", "No news collected yet. They will arrive with the next daily update.", "Pas encore d'actualités. Elles arrivent avec la prochaine mise à jour quotidienne.", "Aún no hay noticias. Llegarán con la próxima actualización diaria.", "Henüz haber toplanmadı. Bir sonraki günlük güncellemeyle gelecek.", "Nessuna notizia ancora. Arriveranno con il prossimo aggiornamento giornaliero."],
    Montenegro: ["Montenegro", "Montenegro", "Monténégro", "Montenegro", "Karadağ", "Montenegro"],
    Albanien: ["Albanien", "Albania", "Albanie", "Albania", "Arnavutluk", "Albania"],
  };
  const t = k => (X[k] ? X[k][li()] : k);
  // Sätze mit Zahlen: Funktion -> [de, en, fr, es, tr, it]
  const S = {
    beobIntro: d => [`Vereine und Schiedsrichter, bei denen sich in den letzten 5 Jahren (seit ${d}) ein Muster klar häuft (z-Wert ab 2,5). Das ist eine Liste zum Beobachten, keine Beschuldigung: Ein hoher Wert kann auch Spielstil, Stärke oder Zufall sein.`,
      `Clubs and referees where a pattern clearly piles up in the last 5 years (since ${d}, z-score from 2.5). This is a watch list, not an accusation: a high value can also be playing style, strength or chance.`,
      `Clubs et arbitres chez qui une tendance s'accumule nettement ces 5 dernières années (depuis le ${d}, score z dès 2,5). C'est une liste à surveiller, pas une accusation : une valeur élevée peut aussi venir du style de jeu, de la force ou du hasard.`,
      `Clubes y árbitros en los que un patrón se repite claramente en los últimos 5 años (desde ${d}, valor z desde 2,5). Es una lista para observar, no una acusación: un valor alto también puede ser estilo de juego, calidad o azar.`,
      `Son 5 yılda (${d} tarihinden beri) bir örüntünün belirgin şekilde tekrarlandığı kulüpler ve hakemler (z değeri 2,5'ten itibaren). Bu bir takip listesi, suçlama değil: Yüksek değer oyun tarzı, güç veya tesadüf de olabilir.`,
      `Club e arbitri in cui uno schema si ripete chiaramente negli ultimi 5 anni (dal ${d}, valore z da 2,5). È una lista da osservare, non un'accusa: un valore alto può anche dipendere da stile di gioco, forza o caso.`],
    imVisier: n => [`Vereine im Visier (${n})`, `Clubs on watch (${n})`, `Clubs à surveiller (${n})`, `Clubes en el punto de mira (${n})`, `Takipteki kulüpler (${n})`, `Club sotto osservazione (${n})`],
    schiriVisier: n => [`Schiedsrichter im Visier (${n})`, `Referees on watch (${n})`, `Arbitres à surveiller (${n})`, `Árbitros en el punto de mira (${n})`, `Takipteki hakemler (${n})`, `Arbitri sotto osservazione (${n})`],
    einzelIntro: (d, ab) => [`Spiele der letzten 12 Monate (seit ${d}), in denen etwas passiert ist, das <b>eine Quote von ${ab} oder mehr</b> gehabt hätte: Ausgang, Halbzeit/Endstand, Ergebnis, Rote Karten, Karten, Ecken, Tore. Sortiert nach der höchsten Quote.`,
      `Matches of the last 12 months (since ${d}) in which something happened that would have had <b>odds of ${ab} or more</b>: result, half-time/full-time, score, red cards, cards, corners, goals. Sorted by the highest odds.`,
      `Matchs des 12 derniers mois (depuis le ${d}) où il s'est passé quelque chose qui aurait eu <b>une cote de ${ab} ou plus</b> : résultat, mi-temps/fin, score, cartons rouges, cartons, corners, buts. Triés par cote la plus haute.`,
      `Partidos de los últimos 12 meses (desde ${d}) en los que pasó algo que habría tenido <b>una cuota de ${ab} o más</b>: resultado, descanso/final, marcador, rojas, tarjetas, córners, goles. Ordenados por la cuota más alta.`,
      `Son 12 ayın (${d} tarihinden beri) maçları: <b>${ab} veya daha yüksek orana</b> sahip olacak bir şey olmuş: sonuç, İY/MS, skor, kırmızı kart, kart, korner, gol. En yüksek orana göre sıralı.`,
      `Partite degli ultimi 12 mesi (dal ${d}) in cui è successo qualcosa che avrebbe avuto <b>una quota di ${ab} o più</b>: esito, primo tempo/finale, risultato, rossi, cartellini, corner, gol. Ordinate per quota più alta.`],
    geschaetzt: () => ["Nur beim Ausgang 1X2 ist es die echte Schlussquote. Alles mit ≈ ist <b>geschätzt</b>: Wie selten war das in dieser Liga (Karten, Ecken, Tore) bzw. bei ähnlich starken Favoriten (Halbzeit/Endstand, Ergebnis)? Faire Quote = 1 ÷ Häufigkeit, ohne Buchmacher-Marge, höchstens 500. Sehr extreme Werte können auch ein Fehler in den Daten sein.",
      "Only the 1X2 result uses the real closing odds. Everything with ≈ is <b>estimated</b>: how rare was it in this league (cards, corners, goals) or with similarly strong favourites (half-time/full-time, score)? Fair odds = 1 ÷ frequency, without bookmaker margin, max 500. Very extreme values can also be a data error.",
      "Seul le résultat 1X2 utilise la vraie cote de clôture. Tout ce qui a ≈ est <b>estimé</b> : à quel point était-ce rare dans cette ligue (cartons, corners, buts) ou avec des favoris de force similaire (mi-temps/fin, score) ? Cote juste = 1 ÷ fréquence, sans marge du bookmaker, max. 500. Des valeurs très extrêmes peuvent aussi être une erreur de données.",
      "Solo el resultado 1X2 usa la cuota real de cierre. Todo lo que lleva ≈ es <b>estimado</b>: ¿qué tan raro fue en esta liga (tarjetas, córners, goles) o con favoritos de fuerza similar (descanso/final, marcador)? Cuota justa = 1 ÷ frecuencia, sin margen, máx. 500. Valores muy extremos también pueden ser un error de datos.",
      "Sadece 1X2 sonucu gerçek kapanış oranıdır. ≈ olan her şey <b>tahmindir</b>: Bu ligde (kart, korner, gol) veya benzer güçteki favorilerde (İY/MS, skor) bu ne kadar nadirdi? Adil oran = 1 ÷ sıklık, bahis şirketi payı olmadan, en fazla 500. Çok uç değerler veri hatası da olabilir.",
      "Solo l'esito 1X2 usa la quota reale di chiusura. Tutto con ≈ è <b>stimato</b>: quanto era raro in questo campionato (cartellini, corner, gol) o con favoriti di forza simile (primo tempo/finale, risultato)? Quota equa = 1 ÷ frequenza, senza margine, max 500. Valori molto estremi possono anche essere un errore nei dati."],
    nPassen: n => [`${n} Spiele passen, hier die Beispiele mit der höchsten Quote. Das heißt nur „könnte auffällig sein“, nicht „manipuliert“.`, `${n} matches fit; here are the examples with the highest odds. This only means “could be unusual”, not “fixed”.`, `${n} matchs correspondent, voici les exemples avec la cote la plus haute. Cela veut seulement dire « pourrait être inhabituel », pas « truqué ».`, `${n} partidos encajan; aquí los ejemplos con la cuota más alta. Solo significa «podría ser llamativo», no «amañado».`, `${n} maç uyuyor, işte en yüksek oranlı örnekler. Bu sadece “dikkat çekici olabilir” demek, “şike” değil.`, `${n} partite corrispondono, ecco gli esempi con la quota più alta. Significa solo “potrebbe essere anomala”, non “truccata”.`],
    gezeigt: n => [`Es werden die ${n} Spiele mit der höchsten Quote gezeigt.`, `Showing the ${n} matches with the highest odds.`, `Affichage des ${n} matchs avec la cote la plus haute.`, `Se muestran los ${n} partidos con la cuota más alta.`, `En yüksek oranlı ${n} maç gösteriliyor.`, `Sono mostrate le ${n} partite con la quota più alta.`],
    einzelFuss: () => ["Grün = Favorit laut Quote. Solche Spiele gibt es jede Woche ganz normal. Interessant wird es erst, wenn sich etwas bei einem Verein, Schiedsrichter oder einer Liga häuft (siehe die anderen Reiter).", "Green = favourite by odds. Matches like these happen every week quite normally. It only gets interesting when something piles up for a club, referee or league (see the other tabs).", "Vert = favori selon la cote. De tels matchs arrivent normalement chaque semaine. Cela devient intéressant seulement quand quelque chose s'accumule pour un club, un arbitre ou une ligue (voir les autres onglets).", "Verde = favorito según la cuota. Partidos así ocurren cada semana con normalidad. Solo es interesante cuando algo se repite en un club, árbitro o liga (ver las otras pestañas).", "Yeşil = orana göre favori. Böyle maçlar her hafta normal olarak olur. İlginç olan, bir şeyin bir kulüpte, hakemde veya ligde birikmesidir (diğer sekmelere bak).", "Verde = favorito secondo quota. Partite così capitano ogni settimana normalmente. Diventa interessante solo quando qualcosa si accumula per un club, arbitro o campionato (vedi le altre schede)."],
    vereineIntro: d => [`Vereine mit mindestens 60 Spielen seit ${d} (letzte 5 Jahre), die 25 mit den höchsten Abweichungen. Gezählt werden alle Spiele, an denen der Verein beteiligt war.`, `Clubs with at least 60 matches since ${d} (last 5 years), the 25 with the largest deviations. All matches involving the club are counted.`, `Clubs avec au moins 60 matchs depuis le ${d} (5 dernières années), les 25 aux plus grands écarts. Tous les matchs du club sont comptés.`, `Clubes con al menos 60 partidos desde ${d} (últimos 5 años), los 25 con mayores desviaciones. Se cuentan todos los partidos del club.`, `${d} tarihinden beri (son 5 yıl) en az 60 maçı olan kulüpler, en büyük sapmaya sahip 25'i. Kulübün oynadığı tüm maçlar sayılır.`, `Club con almeno 60 partite dal ${d} (ultimi 5 anni), i 25 con le deviazioni maggiori. Si contano tutte le partite del club.`],
    schiriIntro: d => [`Schiedsrichter mit mindestens 40 Spielen seit ${d}. Schiedsrichter-Namen gibt es in unseren Daten vor allem für England und Schottland.`, `Referees with at least 40 matches since ${d}. Our data has referee names mainly for England and Scotland.`, `Arbitres avec au moins 40 matchs depuis le ${d}. Nos données ont des noms d'arbitres surtout pour l'Angleterre et l'Écosse.`, `Árbitros con al menos 40 partidos desde ${d}. Nuestros datos tienen nombres de árbitros sobre todo de Inglaterra y Escocia.`, `${d} tarihinden beri en az 40 maçı olan hakemler. Verilerimizde hakem isimleri çoğunlukla İngiltere ve İskoçya için var.`, `Arbitri con almeno 40 partite dal ${d}. I nostri dati hanno i nomi degli arbitri soprattutto per Inghilterra e Scozia.`],
    erkl: (anz, g, was) => [`<p>„Erwartet“ ist die Zahl, die laut den Schlussquoten im Durchschnitt herauskommen müsste. Der <b>z-Wert</b> sagt, wie weit „beobachtet“ darüber liegt: 0 = genau wie erwartet, 2 = schon recht ungewöhnlich, 3 und mehr = selten.</p><p>Aber: Wir prüfen ${anz} ${was} gleichzeitig. Dann hat ganz normal irgendwer einen hohen Wert, so wie bei vielen Würfen auch mal sechs Sechsen hintereinander kommen. Erst ab z ≥ ${g} (<b>Zufallsgrenze</b>) ist ein Wert auch unter dieser Berücksichtigung ungewöhnlich. Selbst dann ist es nur ein Hinweis, kein Beweis: Starke Teams drehen zum Beispiel einfach öfter Spiele, und eine Saison mit vielen Verletzten erzeugt viele Überraschungen.</p>`,
      `<p>“Expected” is the number the closing odds would predict on average. The <b>z-score</b> says how far “observed” is above it: 0 = exactly as expected, 2 = fairly unusual, 3 or more = rare.</p><p>But we check ${anz} ${was} at the same time. Then someone has a high value quite normally, just as six sixes in a row happen sometimes when you roll a lot. Only from z ≥ ${g} (<b>chance limit</b>) is a value unusual even taking this into account. Even then it is only a hint, not proof: strong teams simply turn games round more often, and a season with many injuries produces many upsets.</p>`,
      `<p>« Attendu » est le nombre que les cotes de clôture prévoient en moyenne. Le <b>score z</b> indique de combien « observé » le dépasse : 0 = exactement comme prévu, 2 = assez inhabituel, 3 et plus = rare.</p><p>Mais nous testons ${anz} ${was} en même temps. Il est donc normal que quelqu'un ait une valeur élevée, comme six six d'affilée quand on lance souvent les dés. Ce n'est qu'à partir de z ≥ ${g} (<b>seuil de hasard</b>) qu'une valeur est inhabituelle même en tenant compte de cela. Même alors, c'est un indice, pas une preuve : les équipes fortes renversent simplement plus souvent les matchs, et une saison avec beaucoup de blessés crée beaucoup de surprises.</p>`,
      `<p>«Esperado» es el número que las cuotas de cierre predicen de media. El <b>valor z</b> indica cuánto está «observado» por encima: 0 = justo lo esperado, 2 = bastante inusual, 3 o más = raro.</p><p>Pero comprobamos ${anz} ${was} a la vez. Es normal que alguno tenga un valor alto, igual que al tirar muchas veces a veces salen seis seises seguidos. Solo desde z ≥ ${g} (<b>límite de azar</b>) un valor es inusual teniendo esto en cuenta. Incluso entonces es una pista, no una prueba: los equipos fuertes remontan más a menudo, y una temporada con muchas lesiones produce muchas sorpresas.</p>`,
      `<p>“Beklenen”, kapanış oranlarına göre ortalamada çıkması gereken sayıdır. <b>z değeri</b> “gözlenen”in bunun ne kadar üstünde olduğunu söyler: 0 = tam beklendiği gibi, 2 = epey alışılmadık, 3 ve üstü = nadir.</p><p>Ama aynı anda ${anz} ${was} kontrol ediyoruz. Bu durumda birinin yüksek değeri olması normaldir, çok zar atınca bazen arka arkaya altı altı gelmesi gibi. Ancak z ≥ ${g} (<b>tesadüf sınırı</b>) olunca bu da hesaba katıldığında bir değer alışılmadıktır. O zaman bile sadece bir ipucudur, kanıt değil: Güçlü takımlar maçları daha sık çevirir, sakatlıklarla dolu bir sezon da çok sürpriz üretir.</p>`,
      `<p>“Atteso” è il numero che le quote di chiusura prevedono in media. Il <b>valore z</b> dice quanto “osservato” è sopra: 0 = esattamente come previsto, 2 = abbastanza insolito, 3 o più = raro.</p><p>Ma controlliamo ${anz} ${was} contemporaneamente. Allora è normale che qualcuno abbia un valore alto, come capita di fare sei sei di fila tirando tante volte i dadi. Solo da z ≥ ${g} (<b>soglia del caso</b>) un valore è insolito anche tenendo conto di questo. Anche allora è solo un indizio, non una prova: le squadre forti ribaltano più spesso le partite, e una stagione con molti infortuni produce molte sorprese.</p>`],
    vereineW: () => ["Vereine", "clubs", "clubs", "clubes", "kulüp", "club"],
    schiriW: () => ["Schiedsrichter", "referees", "arbitres", "árbitros", "hakem", "arbitri"],
    lIntro: d => [`Gewinn oder Verlust, wenn man seit ${d} auf <b>jedes</b> Spiel einer Liga immer denselben Tipp zur Schlussquote gesetzt hätte, je 1 Punkt. Plus = die Quoten waren für diesen Tipp zu hoch (eine „Lücke“), Minus = der Buchmacher hat verdient. Sortiert nach Gewinn.`,
      `Profit or loss if since ${d} you had put the same bet on <b>every</b> match of a league at the closing odds, 1 point each. Plus = the odds for this bet were too high (a “gap”), minus = the bookmaker earned. Sorted by profit.`,
      `Gain ou perte si depuis le ${d} on avait mis le même pari sur <b>chaque</b> match d'une ligue à la cote de clôture, 1 point à chaque fois. Plus = les cotes étaient trop hautes pour ce pari (une « faille »), moins = le bookmaker a gagné. Trié par gain.`,
      `Ganancia o pérdida si desde ${d} se hubiera apostado lo mismo en <b>cada</b> partido de una liga a la cuota de cierre, 1 punto cada vez. Más = las cuotas eran demasiado altas para esa apuesta (un «hueco»), menos = ganó la casa. Ordenado por ganancia.`,
      `${d} tarihinden beri bir ligin <b>her</b> maçına kapanış oranından hep aynı tahmini 1'er puanla oynasaydın kazanç veya kayıp. Artı = bu tahmin için oranlar fazla yüksekti (bir “boşluk”), eksi = bahis şirketi kazandı. Kazanca göre sıralı.`,
      `Guadagno o perdita se dal ${d} si fosse giocato sempre lo stesso pronostico su <b>ogni</b> partita di un campionato alla quota di chiusura, 1 punto ciascuna. Più = le quote per quel pronostico erano troppo alte (una “falla”), meno = ha guadagnato il bookmaker. Ordinato per guadagno.`],
    lUeber: g => [`Mindestens ein Wert liegt über der Zufallsgrenze (z ≥ ${g}). Auch so etwas kann in der nächsten Saison wieder verschwinden.`, `At least one value is above the chance limit (z ≥ ${g}). Even that can disappear again next season.`, `Au moins une valeur dépasse le seuil de hasard (z ≥ ${g}). Cela aussi peut disparaître la saison prochaine.`, `Al menos un valor supera el límite de azar (z ≥ ${g}). Incluso eso puede desaparecer la próxima temporada.`, `En az bir değer tesadüf sınırının üstünde (z ≥ ${g}). Bu da gelecek sezon yeniden kaybolabilir.`, `Almeno un valore supera la soglia del caso (z ≥ ${g}). Anche questo può sparire la prossima stagione.`],
    lEhrlich: (g, b) => [`Ehrliches Ergebnis: Kein Wert erreicht die Zufallsgrenze (z ≥ ${g}), der beste hat z = ${b}. Die Plus-Werte sind also sehr wahrscheinlich Glück der Vergangenheit und keine sichere Lücke für die Zukunft. Die Schlussquoten sind im Schnitt sehr genau.`,
      `Honest result: no value reaches the chance limit (z ≥ ${g}); the best has z = ${b}. So the plus values are very likely past luck, not a reliable gap for the future. On average the closing odds are very accurate.`,
      `Résultat honnête : aucune valeur n'atteint le seuil de hasard (z ≥ ${g}), la meilleure a z = ${b}. Les valeurs positives sont donc très probablement de la chance passée, pas une faille sûre pour l'avenir. En moyenne, les cotes de clôture sont très justes.`,
      `Resultado honesto: ningún valor alcanza el límite de azar (z ≥ ${g}); el mejor tiene z = ${b}. Los valores positivos son muy probablemente suerte pasada, no un hueco seguro para el futuro. De media, las cuotas de cierre son muy precisas.`,
      `Dürüst sonuç: Hiçbir değer tesadüf sınırına (z ≥ ${g}) ulaşmıyor, en iyisi z = ${b}. Artı değerler büyük ihtimalle geçmişteki şans, gelecek için güvenli bir boşluk değil. Kapanış oranları ortalamada çok isabetli.`,
      `Risultato onesto: nessun valore raggiunge la soglia del caso (z ≥ ${g}); il migliore ha z = ${b}. I valori positivi sono quindi molto probabilmente fortuna passata, non una falla sicura per il futuro. In media le quote di chiusura sono molto precise.`],
    lFuss: m => [`Die 40 besten von ${m} Kombinationen. Quelle: Club-Football-Match-Data (Durchschnitts-Schlussquoten).`, `The best 40 of ${m} combinations. Source: Club-Football-Match-Data (average closing odds).`, `Les 40 meilleures de ${m} combinaisons. Source : Club-Football-Match-Data (cotes de clôture moyennes).`, `Las 40 mejores de ${m} combinaciones. Fuente: Club-Football-Match-Data (cuotas medias de cierre).`, `${m} kombinasyondan en iyi 40'ı. Kaynak: Club-Football-Match-Data (ortalama kapanış oranları).`, `Le 40 migliori di ${m} combinazioni. Fonte: Club-Football-Match-Data (quote medie di chiusura).`],
    basisIntro: n => [`Alle Spiele seit 2000 mit Quote und Halbzeitstand (${n} Spiele).`, `All matches since 2000 with odds and half-time score (${n} matches).`, `Tous les matchs depuis 2000 avec cote et score à la pause (${n} matchs).`, `Todos los partidos desde 2000 con cuota y resultado al descanso (${n} partidos).`, `2000'den beri oranı ve ilk yarı skoru olan tüm maçlar (${n} maç).`, `Tutte le partite dal 2000 con quota e parziale (${n} partite).`],
    ligenIntro: () => ["Ligen mit mindestens 150 Spielen in 5 Jahren.", "Leagues with at least 150 matches in 5 years.", "Ligues avec au moins 150 matchs en 5 ans.", "Ligas con al menos 150 partidos en 5 años.", "5 yılda en az 150 maçı olan ligler.", "Campionati con almeno 150 partite in 5 anni."],
  };
  const st = (k, ...a) => S[k](...a)[li()];

  // Ereignisse in Einzelspielen: [Art, Wert, Quote, geschätzt]
  function evText(x) {
    const v = x[1], L = li(), p = v > 1;
    switch (x[0]) {
      case "1x2": return [["Heimsieg", "Unentschieden", "Auswärtssieg"], ["Home win", "Draw", "Away win"], ["Victoire domicile", "Match nul", "Victoire extérieur"], ["Victoria local", "Empate", "Victoria visitante"], ["Ev sahibi kazandı", "Beraberlik", "Deplasman kazandı"], ["Vittoria casa", "Pareggio", "Vittoria trasferta"]][L]["1X2".indexOf(v)];
      case "htft": return ["HZ/Ende", "HT/FT", "MT/Fin", "Desc./Final", "İY/MS", "PT/Finale"][L] + " " + v;
      case "erg": return ["Ergebnis", "Score", "Score", "Resultado", "Skor", "Risultato"][L] + " " + v;
      case "rot": return [`${v} Rote Karte${p ? "n" : ""}`, `${v} red card${p ? "s" : ""}`, `${v} carton${p ? "s" : ""} rouge${p ? "s" : ""}`, `${v} tarjeta${p ? "s" : ""} roja${p ? "s" : ""}`, `${v} kırmızı kart`, `${v} cartellin${p ? "i" : "o"} ross${p ? "i" : "o"}`][L];
      case "karten": return v >= 0 ? [`${v} Karten`, `${v} cards`, `${v} cartons`, `${v} tarjetas`, `${v} kart`, `${v} cartellini`][L] : [`nur ${-v} Karten`, `only ${-v} cards`, `seulement ${-v} cartons`, `solo ${-v} tarjetas`, `sadece ${-v} kart`, `solo ${-v} cartellini`][L];
      case "ecken": return v >= 0 ? [`${v} Ecken`, `${v} corners`, `${v} corners`, `${v} córners`, `${v} korner`, `${v} corner`][L] : [`nur ${-v} Ecken`, `only ${-v} corners`, `seulement ${-v} corners`, `solo ${-v} córners`, `sadece ${-v} korner`, `solo ${-v} corner`][L];
      case "tore2hz": return [`${v} Tore in der 2. Halbzeit`, `${v} goals in the 2nd half`, `${v} buts en 2e mi-temps`, `${v} goles en la 2.ª parte`, `2. yarıda ${v} gol`, `${v} gol nel 2° tempo`][L];
      case "tore": return [`${v} Tore`, `${v} goals`, `${v} buts`, `${v} goles`, `${v} gol`, `${v} gol`][L];
      case "schuesse": return [`Sieger hatte nur ${v[0]} von ${v[1]} Schüssen`, `Winner had only ${v[0]} of ${v[1]} shots`, `Le vainqueur n'avait que ${v[0]} tirs sur ${v[1]}`, `El ganador solo tuvo ${v[0]} de ${v[1]} tiros`, `Kazanan ${v[1]} şutun sadece ${v[0]} tanesini attı`, `Il vincitore aveva solo ${v[0]} tiri su ${v[1]}`][L];
    }
    return String(v);
  }

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dd = d => d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4) : "";
  const dez = s => (li() === 1 ? String(s) : String(s).replace(".", ","));
  const q = v => v == null ? "–" : dez(Number(v).toFixed(2));
  const k1 = v => dez(v);
  const zahl = n => Number(n).toLocaleString(lg());
  const tz = (a, b) => (a == null || b == null) ? "–" : a + ":" + b;
  // Ländernamen in eigenem <span>, damit die Übersetzung der Seite (i18n.js) greift; seltene Länder hier
  const landS = l => `<span>${esc(X[l] ? t(l) : l)}</span>`;

  function bewertung(z, grenze) {
    if (z >= grenze) return `<span class="afTag afHoch" title="${t("ueberGrenze")} z ≥ ${k1(grenze)}">${t("deutlich")}</span>`;
    if (z >= 2) return `<span class="afTag afMittel">${t("mittel")}</span>`;
    return `<span class="afTag">${t("normal")}</span>`;
  }

  // ---------- Quotenbewegung (frühe Quote gegen Schlussquote) ----------
  Object.assign(X, {
    r_bewegung: ["📉 Quotenbewegung", "📉 Odds movement", "📉 Mouvement des cotes", "📉 Movimiento de cuotas", "📉 Oran hareketi", "📉 Movimento quote"],
    bwWie: ["Die Idee kommt von Sportradar: Deren System vergleicht laufend die Quoten von sehr vielen Buchmachern mit dem, was ihr Rechenmodell erwartet. Bewegt sich eine Quote ungewöhnlich stark, schauen Fachleute genauer hin. Wir haben pro Spiel nur zwei Zeitpunkte (Durchschnitt vieler Buchmacher), darum ist das hier eine einfache Version davon.",
      "The idea comes from Sportradar: their system constantly compares the odds of very many bookmakers with what their model expects. If odds move unusually strongly, experts take a closer look. We only have two points in time per match (average of many bookmakers), so this is a simple version of it.",
      "L'idée vient de Sportradar : leur système compare en continu les cotes de très nombreux bookmakers avec ce que prévoit leur modèle. Si une cote bouge de façon inhabituelle, des experts regardent de plus près. Nous n'avons que deux moments par match (moyenne de nombreux bookmakers), c'est donc une version simple.",
      "La idea viene de Sportradar: su sistema compara continuamente las cuotas de muchísimas casas con lo que espera su modelo. Si una cuota se mueve de forma inusual, los expertos miran más de cerca. Nosotros solo tenemos dos momentos por partido (media de muchas casas), así que esto es una versión sencilla.",
      "Fikir Sportradar'dan geliyor: Onların sistemi çok sayıda bahis şirketinin oranlarını sürekli kendi modelinin beklediğiyle karşılaştırır. Bir oran alışılmadık derecede güçlü hareket ederse uzmanlar daha yakından bakar. Bizde maç başına sadece iki zaman noktası var (birçok bahis şirketinin ortalaması), bu yüzden bu onun basit bir versiyonu.",
      "L'idea viene da Sportradar: il loro sistema confronta di continuo le quote di moltissimi bookmaker con ciò che prevede il loro modello. Se una quota si muove in modo insolito, gli esperti guardano meglio. Noi abbiamo solo due momenti per partita (media di molti bookmaker), quindi questa è una versione semplice."],
    bwNormal: ["Meistens hat eine starke Bewegung einen ganz normalen Grund: Aufstellung, Verletzung, Sperre, Trainerwechsel, oder eine Mannschaft spielt um nichts mehr. Darum ist auch das kein Beweis für irgendetwas.",
      "Usually a strong move has a perfectly normal reason: line-up, injury, suspension, new coach, or a team has nothing left to play for. So this is not proof of anything either.",
      "Le plus souvent, un fort mouvement a une raison tout à fait normale : composition, blessure, suspension, changement d'entraîneur, ou une équipe ne joue plus pour rien. Ce n'est donc pas non plus une preuve.",
      "Casi siempre un movimiento fuerte tiene una razón normal: alineación, lesión, sanción, cambio de entrenador, o un equipo ya no se juega nada. Por eso tampoco es una prueba de nada.",
      "Güçlü bir hareketin çoğu zaman tamamen normal bir nedeni vardır: kadro, sakatlık, ceza, teknik direktör değişikliği veya bir takımın artık oynayacak bir şeyi kalmaması. Bu yüzden bu da hiçbir şeyin kanıtı değildir.",
      "Di solito un forte movimento ha un motivo del tutto normale: formazione, infortunio, squalifica, cambio di allenatore, o una squadra non ha più nulla da giocarsi. Quindi anche questo non prova nulla."],
    bwTab1: ["Was passiert nach einer starken Bewegung?", "What happens after a strong move?", "Que se passe-t-il après un fort mouvement ?", "¿Qué pasa tras un movimiento fuerte?", "Güçlü bir hareketten sonra ne oluyor?", "Cosa succede dopo un forte movimento?"],
    bwMarkt: ["Markt", "Market", "Marché", "Mercado", "Pazar", "Mercato"],
    bwGefallen: ["Quote gefallen um", "Odds dropped by", "Cote baissée de", "Cuota bajó un", "Oran düşüşü", "Quota scesa del"],
    bwTipps: ["Tipps", "Bets", "Paris", "Apuestas", "Tahmin", "Pronostici"],
    bwEingetr: ["eingetroffen", "came in", "réussis", "acertadas", "tuttu", "riusciti"],
    bwErwFr: ["erwartet (frühe Quote)", "expected (early odds)", "attendu (cote tôt)", "esperado (cuota temprana)", "beklenen (erken oran)", "atteso (quota iniziale)"],
    bwErwSp: ["erwartet (Schlussquote)", "expected (closing odds)", "attendu (cote de clôture)", "esperado (cuota de cierre)", "beklenen (kapanış oranı)", "atteso (quota di chiusura)"],
    bwRoiFr: ["Gewinn je 100 zur frühen Quote", "Profit per 100 at early odds", "Gain pour 100 à la cote tôt", "Ganancia por 100 a cuota temprana", "Erken oranla 100 başına kazanç", "Guadagno per 100 a quota iniziale"],
    bwRoiSp: ["… zur Schlussquote", "… at closing odds", "… à la cote de clôture", "… a cuota de cierre", "… kapanış oranıyla", "… a quota di chiusura"],
    bwLehre: ["<b>Was lernen wir daraus?</b> Wer die frühe Quote erwischt hat, stand im Schnitt deutlich besser da. Wer erst nach der Bewegung zur Schlussquote setzt, hat keinen Vorteil mehr, denn die Schlussquote stimmt im Schnitt sehr genau. Die Chance liegt also darin, <b>früh</b> zu sein, nicht darin, einer Bewegung hinterherzulaufen.",
      "<b>What do we learn?</b> Whoever got the early odds did clearly better on average. Whoever bets only after the move, at closing odds, has no edge left, because on average the closing odds are very accurate. So the chance lies in being <b>early</b>, not in chasing a move.",
      "<b>Qu'en retenir ?</b> Celui qui a pris la cote tôt s'en sortait nettement mieux en moyenne. Celui qui parie seulement après le mouvement, à la cote de clôture, n'a plus d'avantage, car la cote de clôture est en moyenne très juste. La chance est donc d'être <b>tôt</b>, pas de courir après un mouvement.",
      "<b>¿Qué aprendemos?</b> Quien pilló la cuota temprana salió claramente mejor de media. Quien apuesta solo después del movimiento, a cuota de cierre, ya no tiene ventaja, porque la cuota de cierre es muy precisa de media. La oportunidad está en llegar <b>pronto</b>, no en perseguir un movimiento.",
      "<b>Buradan ne öğreniyoruz?</b> Erken oranı yakalayan ortalamada açıkça daha iyi durumdaydı. Hareketten sonra kapanış oranıyla oynayanın artık avantajı yok, çünkü kapanış oranı ortalamada çok isabetli. Fırsat <b>erken</b> olmakta, bir hareketin peşinden koşmakta değil.",
      "<b>Cosa impariamo?</b> Chi ha preso la quota iniziale in media ha fatto nettamente meglio. Chi gioca solo dopo il movimento, alla quota di chiusura, non ha più vantaggio, perché la quota di chiusura in media è molto precisa. L'occasione sta nell'essere <b>in anticipo</b>, non nell'inseguire un movimento."],
    bwTab2: ["Spiele mit starker Bewegung", "Matches with a strong move", "Matchs avec un fort mouvement", "Partidos con movimiento fuerte", "Güçlü hareketli maçlar", "Partite con forte movimento"],
    bwAb: ["Gefallen um mind.:", "Dropped by at least:", "Baisse d'au moins :", "Bajó al menos:", "En az düşüş:", "Scesa almeno del:"],
    bwNurOk: ["nur wenn der Tipp eingetroffen ist", "only if the bet came in", "seulement si le pari est réussi", "solo si la apuesta acertó", "sadece tahmin tuttuysa", "solo se il pronostico è riuscito"],
    bwFrueh: ["Früh", "Early", "Tôt", "Temprana", "Erken", "Iniziale"],
    bwSpaet: ["Schluss", "Closing", "Clôture", "Cierre", "Kapanış", "Chiusura"],
    bwBew: ["Bewegung", "Move", "Mouvement", "Movimiento", "Hareket", "Movimento"],
    bwOk: ["Tipp kam?", "Came in?", "Réussi ?", "¿Acertó?", "Tuttu mu?", "Riuscito?"],
    bwAlleM: ["Alle", "All", "Tous", "Todos", "Hepsi", "Tutti"],
    bwM_1x2: ["1X2", "1X2", "1X2", "1X2", "1X2", "1X2"],
    bwM_ou: ["Tore über/unter 2,5", "Goals over/under 2.5", "Buts plus/moins de 2,5", "Goles más/menos de 2,5", "Gol 2,5 üst/alt", "Gol over/under 2,5"],
    bwVisier: ["👁️ Rot markiert = Verein steht auf unserer Liste „Im Visier“.", "👁️ Marked red = club is on our “On watch” list.", "👁️ En rouge = club sur notre liste « À surveiller ».", "👁️ En rojo = club en nuestra lista «En el punto de mira».", "👁️ Kırmızı = kulüp “Takipte” listemizde.", "👁️ In rosso = club nella nostra lista “Sotto osservazione”."],
    bwQuelle: ["Quelle: football-data.co.uk (Durchschnitt vieler Buchmacher; „früh“ = meist Freitag bzw. Dienstag vor dem Spiel, „Schluss“ = kurz vor Anpfiff). 12 große Ligen.",
      "Source: football-data.co.uk (average of many bookmakers; “early” = usually the Friday or Tuesday before the match, “closing” = just before kick-off). 12 major leagues.",
      "Source : football-data.co.uk (moyenne de nombreux bookmakers ; « tôt » = en général le vendredi ou mardi avant le match, « clôture » = juste avant le coup d'envoi). 12 grandes ligues.",
      "Fuente: football-data.co.uk (media de muchas casas; «temprana» = normalmente el viernes o martes antes del partido, «cierre» = justo antes del inicio). 12 grandes ligas.",
      "Kaynak: football-data.co.uk (birçok bahis şirketinin ortalaması; “erken” = genelde maçtan önceki cuma veya salı, “kapanış” = başlama düdüğünden hemen önce). 12 büyük lig.",
      "Fonte: football-data.co.uk (media di molti bookmaker; “iniziale” = di solito il venerdì o martedì prima della partita, “chiusura” = poco prima del calcio d'inizio). 12 grandi campionati."],
  });
  Object.assign(S, {
    bwIntro: (d, n) => [`Für jedes Spiel haben wir zwei Quoten: eine <b>frühe</b> (ein paar Tage vorher) und die <b>Schlussquote</b> kurz vor Anpfiff. Fällt eine Quote stark, zum Beispiel von 3,50 auf 2,00, dann wurde viel Geld auf diesen Tipp gesetzt. Grundlage: ${n} Spiele seit ${d}.`,
      `For every match we have two odds: an <b>early</b> one (a few days before) and the <b>closing</b> odds just before kick-off. If odds drop sharply, for example from 3.50 to 2.00, a lot of money was put on that bet. Basis: ${n} matches since ${d}.`,
      `Pour chaque match nous avons deux cotes : une <b>tôt</b> (quelques jours avant) et la <b>cote de clôture</b> juste avant le coup d'envoi. Si une cote chute fortement, par exemple de 3,50 à 2,00, beaucoup d'argent a été misé sur ce pari. Base : ${n} matchs depuis le ${d}.`,
      `Para cada partido tenemos dos cuotas: una <b>temprana</b> (unos días antes) y la <b>de cierre</b> justo antes del inicio. Si una cuota cae mucho, por ejemplo de 3,50 a 2,00, se apostó mucho dinero a esa opción. Base: ${n} partidos desde ${d}.`,
      `Her maç için iki oranımız var: <b>erken</b> oran (birkaç gün önce) ve başlama düdüğünden hemen önceki <b>kapanış oranı</b>. Bir oran sert düşerse, örneğin 3,50'den 2,00'ye, o tahmine çok para yatırılmış demektir. Temel: ${d} tarihinden beri ${n} maç.`,
      `Per ogni partita abbiamo due quote: una <b>iniziale</b> (qualche giorno prima) e la <b>quota di chiusura</b> poco prima del calcio d'inizio. Se una quota crolla, per esempio da 3,50 a 2,00, è stato puntato molto denaro su quel pronostico. Base: ${n} partite dal ${d}.`],
    bwPassen: n => [`${n} Spiele passen, die neuesten zuerst.`, `${n} matches fit, newest first.`, `${n} matchs correspondent, les plus récents d'abord.`, `${n} partidos encajan, los más recientes primero.`, `${n} maç uyuyor, en yeniler önce.`, `${n} partite corrispondono, le più recenti prima.`],
  });
  let bwF = { m: "", ab: 20, ok: true, land: "" }, bwViele = false;
  window.afBwViele = () => { bwViele = !bwViele; zeigen(); };
  const proz = x => Math.round(100 * (1 - 1 / x));
  const bwTipp = (m, k) => m === "ou" ? t(k === "o" ? "t_o25" : "t_u25") : t("t_" + k);
  function bewegung() {
    const B = D.bewegung;
    if (!B || !B.spiele) return `<p class="empty">${t("keineDaten")}</p>`;
    const vonD = ALLES.bewegung.spiele.reduce((a, g) => (g.d < a ? g.d : a), "9999");
    let s = `<p class="muted">${st("bwIntro", dd(vonD), zahl(B.n))}</p><div class="warn">${t("bwNormal")}</div><p class="muted">${t("bwWie")}</p>`;
    s += `<h3>${t("bwTab1")}</h3><div class="tablewrap"><table><tr><th class="l">${t("bwMarkt")}</th><th>${t("bwGefallen")}</th><th>${t("bwTipps")}</th><th>${t("bwEingetr")}</th><th>${t("bwErwFr")}</th><th>${t("bwErwSp")}</th><th>${t("bwRoiFr")}</th><th>${t("bwRoiSp")}</th></tr>`;
    const pm = v => `<td class="${v >= 0 ? "res-S" : "res-N"}">${v > 0 ? "+" : ""}${k1(v.toFixed(1))}</td>`;
    for (const x of B.stufen) s += `<tr><td class="l">${t("bwM_" + x.m)}</td><td>${proz(x.von)}${x.bis ? "–" + proz(x.bis) : "+"} %</td><td>${zahl(x.n)}</td><td><b>${k1(x.treffer)} %</b></td><td>${k1(x.frueh)} %</td><td>${k1(x.spaet)} %</td>${pm(x.roiFrueh)}${pm(x.roi)}</tr>`;
    s += `</table></div><div class="warn">${t("bwLehre")}</div>`;
    const laender = [...new Set(B.spiele.map(g => g.land))].sort();
    const liste = B.spiele.filter(g => (!bwF.m || g.m === bwF.m) && proz(g.fr / g.sp) >= bwF.ab && (!bwF.ok || g.ok) && (!bwF.land || g.land === bwF.land));
    s += `<h3>${t("bwTab2")}</h3><div class="row" id="afBwFilter"><div class="group"><b>${t("landD")}</b><select id="afBwLand"><option value="">${t("alleLaender")}</option>${laender.map(l => `<option value="${esc(l)}"${l === bwF.land ? " selected" : ""}>${esc(X[l] ? t(l) : l)}</option>`).join("")}</select></div>` +
      `<div class="group"><b>${t("bwMarkt")}:</b><select id="afBwM"><option value="">${t("bwAlleM")}</option>${["1x2", "ou"].map(k => `<option value="${k}"${k === bwF.m ? " selected" : ""}>${t("bwM_" + k)}</option>`).join("")}</select></div>` +
      `<div class="group"><b>${t("bwAb")}</b><select id="afBwAb">${[20, 25, 30, 40, 50].map(v => `<option value="${v}"${v === bwF.ab ? " selected" : ""}>${v} %</option>`).join("")}</select></div>` +
      `<div class="group"><label><input type="checkbox" id="afBwOk"${bwF.ok ? " checked" : ""}> ${t("bwNurOk")}</label></div></div>`;
    s += `<p class="muted" style="margin:8px 0">${st("bwPassen", liste.length)}</p>`;
    if (!liste.length) return s + `<p class="empty">${t("keineSpiele")}</p><p class="muted">${t("bwQuelle")}</p>`;
    const anz = bwViele ? 400 : 30;
    s += `<div class="tablewrap"><table><tr><th>${t("datum")}</th><th class="l">${t("liga")}</th><th class="l">${t("heim")}</th><th class="l">${t("gast")}</th><th class="l">${t("tipp")}</th><th>${t("bwFrueh")}</th><th>${t("bwSpaet")}</th><th>${t("bwBew")}</th><th>${t("pause")}</th><th>${t("ende")}</th><th>${t("bwOk")}</th></tr>`;
    for (const g of liste.slice(0, anz)) {
      s += `<tr><td>${dd(g.d)}</td><td class="l">${landS(g.land)} · ${esc(g.liga)}</td><td class="l${g.vis[0] ? " afVisier" : ""}">${esc(g.h)}</td><td class="l${g.vis[1] ? " afVisier" : ""}">${esc(g.a)}</td>` +
        `<td class="l"><b>${esc(bwTipp(g.m, g.tipp))}</b></td><td>${q(g.fr)}</td><td><b>${q(g.sp)}</b></td><td class="afBwPfeil">▼ ${proz(g.fr / g.sp)} %</td>` +
        `<td>${tz(g.ht[0], g.ht[1])}</td><td><b>${tz(g.ft[0], g.ft[1])}</b></td><td class="${g.ok ? "res-S" : "res-N"}">${g.ok ? "✓" : "✗"}</td></tr>`;
    }
    s += `</table></div>`;
    if (liste.length > 30) s += `<p><button class="sec" onclick="afBwViele()">${bwViele ? t("nur30") : t("mehrZeigen")}</button></p>`;
    return s + `<p class="muted">${t("bwVisier")}</p><p class="muted">${t("bwQuelle")}</p>`;
  }

  // ---------- Muster aus dem öffentlichen Sportradar-Bericht ----------
  Object.assign(X, {
    r_muster: ["🧭 Sportradar-Muster", "🧭 Sportradar patterns", "🧭 Schémas Sportradar", "🧭 Patrones de Sportradar", "🧭 Sportradar örüntüleri", "🧭 Schemi Sportradar"],
    msIntro: ["Sportradar veröffentlicht jedes Jahr einen Bericht. Für 2025 meldet er 618 verdächtige Fußballspiele weltweit (etwa 1 von 326 Spielen). Die häufigsten Arten: Ergebnis kombiniert mit anderen Wetten (41 %) und viele Tore (26 %). 57 % der Fälle lagen in der 1. und 2. Liga. Hier suchen wir in unseren Spielen der letzten 12 Monate nach diesen Mustern.",
      "Sportradar publishes a report every year. For 2025 it reports 618 suspicious football matches worldwide (about 1 in 326 matches). The most common types: result combined with other bets (41%) and many goals (26%). 57% of cases were in the 1st and 2nd tier. Here we look for these patterns in our matches of the last 12 months.",
      "Sportradar publie un rapport chaque année. Pour 2025, il signale 618 matchs de football suspects dans le monde (environ 1 sur 326). Les types les plus fréquents : résultat combiné avec d'autres paris (41 %) et beaucoup de buts (26 %). 57 % des cas étaient en 1re et 2e division. Ici, nous cherchons ces schémas dans nos matchs des 12 derniers mois.",
      "Sportradar publica un informe cada año. Para 2025 informa de 618 partidos de fútbol sospechosos en el mundo (aprox. 1 de cada 326). Los tipos más comunes: resultado combinado con otras apuestas (41 %) y muchos goles (26 %). El 57 % de los casos fue en 1.ª y 2.ª división. Aquí buscamos estos patrones en nuestros partidos de los últimos 12 meses.",
      "Sportradar her yıl bir rapor yayınlıyor. 2025 için dünya çapında 618 şüpheli futbol maçı bildiriyor (yaklaşık 326 maçta 1). En sık türler: sonuç ile başka bahislerin birleşimi (%41) ve çok gol (%26). Vakaların %57'si 1. ve 2. ligdeydi. Burada son 12 ayın maçlarımızda bu örüntüleri arıyoruz.",
      "Sportradar pubblica un rapporto ogni anno. Per il 2025 segnala 618 partite di calcio sospette nel mondo (circa 1 su 326). I tipi più comuni: risultato combinato con altre scommesse (41%) e molti gol (26%). Il 57% dei casi era in 1ª e 2ª divisione. Qui cerchiamo questi schemi nelle nostre partite degli ultimi 12 mesi."],
    msNormal: ["Solche Spiele kommen jede Woche ganz normal vor. Ein Treffer hier ist kein Verdacht, sondern nur ein Spiel, das zum Muster passt. Interessant wird es erst, wenn sich etwas bei einem Verein oder einer Liga häuft.",
      "Matches like these happen every week quite normally. A hit here is not a suspicion, just a match that fits the pattern. It only gets interesting when something piles up for a club or league.",
      "Ces matchs arrivent chaque semaine tout à fait normalement. Un résultat ici n'est pas un soupçon, juste un match qui correspond au schéma. Cela devient intéressant seulement si quelque chose s'accumule pour un club ou une ligue.",
      "Partidos así ocurren cada semana con total normalidad. Un resultado aquí no es una sospecha, solo un partido que encaja con el patrón. Solo es interesante cuando algo se repite en un club o una liga.",
      "Böyle maçlar her hafta tamamen normal şekilde olur. Buradaki bir sonuç şüphe değil, sadece örüntüye uyan bir maçtır. Ancak bir kulüpte veya ligde bir şey birikirse ilginç olur.",
      "Partite così capitano ogni settimana del tutto normalmente. Un risultato qui non è un sospetto, solo una partita che corrisponde allo schema. Diventa interessante solo se qualcosa si accumula per un club o un campionato."],
    ms_fh: ["Favorit gewinnt mit 3+ Toren Vorsprung, 4+ Tore", "Favourite wins by 3+ goals, 4+ goals", "Le favori gagne de 3+ buts, 4+ buts", "El favorito gana por 3+ goles, 4+ goles", "Favori 3+ farkla kazanır, 4+ gol", "Il favorito vince con 3+ gol di scarto, 4+ gol"],
    ms_ag: ["Quote auf Auswärtssieg vorher um 20 %+ gefallen", "Away win odds dropped 20%+ before kick-off", "Cote de victoire extérieure baissée de 20 %+ avant le match", "Cuota de victoria visitante bajó un 20 %+ antes del partido", "Deplasman galibiyeti oranı maçtan önce %20+ düştü", "Quota vittoria in trasferta scesa del 20%+ prima della partita"],
    msStufe: ["Liga:", "League:", "Ligue :", "Liga:", "Lig:", "Campionato:"],
    msSt12: ["1. und 2. Liga", "1st and 2nd tier", "1re et 2e division", "1.ª y 2.ª división", "1. ve 2. lig", "1ª e 2ª divisione"],
    msSt3: ["3. Liga und tiefer", "3rd tier and below", "3e division et en dessous", "3.ª división e inferiores", "3. lig ve altı", "3ª divisione e inferiori"],
    msMuster: ["Muster", "Pattern", "Schéma", "Patrón", "Örüntü", "Schema"],
    msChipFh: ["Favorit hoch, viele Tore", "Favourite big win, many goals", "Large victoire du favori, beaucoup de buts", "Goleada del favorito, muchos goles", "Favori farklı, çok gol", "Vittoria larga del favorito, molti gol"],
    msChipAg: ["Auswärtsquote", "Away odds", "Cote extérieur", "Cuota visitante", "Deplasman oranı", "Quota trasferta"],
    msUnd: ["Es werden nur Spiele gezeigt, die zu <b>allen</b> angehakten Mustern passen.", "Only matches that fit <b>all</b> ticked patterns are shown.", "Seuls les matchs correspondant à <b>tous</b> les schémas cochés sont affichés.", "Solo se muestran partidos que encajan con <b>todos</b> los patrones marcados.", "Sadece işaretlenen <b>tüm</b> örüntülere uyan maçlar gösterilir.", "Sono mostrate solo le partite che corrispondono a <b>tutti</b> gli schemi spuntati."],
    msFrueh: ["Frühe Quoten (für das Muster „Auswärtsquote“) haben wir für 12 große Ligen und, sobald die tägliche Aktualisierung sie lädt, auch für die 3. bis 5. Liga in England und Schottland. ≈ = geschätzte faire Quote: so selten war das bei gleich starken Favoriten seit 2000.",
      "Early odds (for the “away odds” pattern) are available for 12 major leagues and, once the daily update loads them, also for tiers 3 to 5 in England and Scotland. ≈ = estimated fair odds: that rare it was with equally strong favourites since 2000.",
      "Les cotes tôt (pour le schéma « cote extérieur ») existent pour 12 grandes ligues et, dès que la mise à jour quotidienne les charge, aussi pour les divisions 3 à 5 en Angleterre et en Écosse. ≈ = cote juste estimée : aussi rare que cela avec des favoris de même force depuis 2000.",
      "Las cuotas tempranas (para el patrón «cuota visitante») existen para 12 grandes ligas y, cuando la actualización diaria las cargue, también para la 3.ª a 5.ª división de Inglaterra y Escocia. ≈ = cuota justa estimada: así de raro fue con favoritos igual de fuertes desde 2000.",
      "Erken oranlar (“deplasman oranı” örüntüsü için) 12 büyük lig için var; günlük güncelleme yükledikten sonra İngiltere ve İskoçya'nın 3.–5. ligleri için de olacak. ≈ = tahmini adil oran: 2000'den beri aynı güçteki favorilerde bu ne kadar nadirdi.",
      "Le quote iniziali (per lo schema “quota trasferta”) ci sono per 12 grandi campionati e, quando l'aggiornamento giornaliero le carica, anche per le divisioni dalla 3ª alla 5ª in Inghilterra e Scozia. ≈ = quota equa stimata: così raro era con favoriti di pari forza dal 2000."],
    msQuelle: ["Quelle der Zahlen:", "Source of the figures:", "Source des chiffres :", "Fuente de las cifras:", "Rakamların kaynağı:", "Fonte dei numeri:"],
  });
  let msF = { fh: true, ag: false, st: "", ab: 5, land: "" }, msViele = false;
  window.afMsViele = () => { msViele = !msViele; zeigen(); };
  function muster() {
    const M = D.muster;
    if (!M) return `<p class="empty">${t("keineDaten")}</p>`;
    let s = `<p class="muted">${t("msIntro")}</p><div class="warn">${t("msNormal")}</div>`;
    const laender = [...new Set(M.map(g => g.land))].sort();
    const liste = M.filter(g => (!msF.fh || (g.fh && g.fh >= msF.ab)) && (!msF.ag || g.ag) && (msF.fh || msF.ag || (g.fh && g.fh >= msF.ab) || g.ag) &&
      (!msF.st || (msF.st === "12" ? g.st <= 2 : g.st >= 3)) && (!msF.land || g.land === msF.land));
    s += `<div class="row" id="afMsFilter"><div class="group"><label><input type="checkbox" id="afMsFh"${msF.fh ? " checked" : ""}> ${t("ms_fh")}</label></div>` +
      `<div class="group"><label><input type="checkbox" id="afMsAg"${msF.ag ? " checked" : ""}> ${t("ms_ag")}</label></div></div>` +
      `<div class="row"><div class="group"><b>${t("msStufe")}</b><select id="afMsSt"><option value="">${t("alles")}</option><option value="12"${msF.st === "12" ? " selected" : ""}>${t("msSt12")}</option><option value="3"${msF.st === "3" ? " selected" : ""}>${t("msSt3")}</option></select></div>` +
      `<div class="group"><b>${t("landD")}</b><select id="afMsLand"><option value="">${t("alleLaender")}</option>${laender.map(l => `<option value="${esc(l)}"${l === msF.land ? " selected" : ""}>${esc(X[l] ? t(l) : l)}</option>`).join("")}</select></div>` +
      `<div class="group"><b>${t("quoteAb")}</b><select id="afMsAb">${[3, 5, 8, 10, 15, 20].map(v => `<option${v === msF.ab ? " selected" : ""}>${v}</option>`).join("")}</select></div></div>`;
    s += `<p class="muted" style="margin:8px 0">${t("msUnd")} ${st("bwPassen", liste.length)}</p>`;
    if (!liste.length) s += `<p class="empty">${t("keineSpiele")}</p>`;
    else {
      const anz = msViele ? 400 : 30;
      s += `<div class="tablewrap"><table><tr><th>${t("datum")}</th><th class="l">${t("liga")}</th><th class="l">${t("heim")}</th><th class="l">${t("gast")}</th><th>${t("pause")}</th><th>${t("ende")}</th><th>${t("quote1")}</th><th>X</th><th>2</th><th class="l">${t("msMuster")}</th></tr>`;
      for (const g of liste.slice(0, anz)) {
        const chips = [g.fh ? `<span class="afTag afEv-tore">${t("msChipFh")} · ≈${q(g.fh)}</span>` : "",
          g.ag ? `<span class="afTag afEv-1x2">${t("msChipAg")} ${q(g.ag[0])} → ${q(g.ag[1])} ▼ ${proz(g.ag[0] / g.ag[1])} %</span>` : ""].filter(Boolean).join(" ");
        s += `<tr><td>${dd(g.d)}</td><td class="l">${landS(g.land)} · ${esc(g.liga)}</td><td class="l${g.fav === 0 ? " afFav" : ""}">${esc(g.h)}</td><td class="l${g.fav === 2 ? " afFav" : ""}">${esc(g.a)}</td>` +
          `<td>${tz(g.ht[0], g.ht[1])}</td><td><b>${tz(g.ft[0], g.ft[1])}</b></td>${g.q.map((x, i) => `<td${i === g.fav ? ' class="afFav"' : ""}>${q(x)}</td>`).join("")}<td class="l afUmbruch">${chips}</td></tr>`;
      }
      s += `</table></div>`;
      if (liste.length > 30) s += `<p><button class="sec" onclick="afMsViele()">${msViele ? t("nur30") : t("mehrZeigen")}</button></p>`;
    }
    return s + `<p class="muted">${t("msFrueh")}</p><p class="muted">${t("msQuelle")} <a href="https://sportradar.com/content-hub/report/integrity-in-action-2025-global-analysis-trends/" target="_blank" rel="noopener">Sportradar, Integrity in Action 2025</a></p>`;
  }

  // ---------- Reiter ----------
  const REITER = ["beob", "einzel", "bewegung", "muster", "vereine", "schiri", "ligen", "faelle", "meldungen"];
  let reiter = "beob";
  try { reiter = localStorage.getItem("fb-af-reiter") || reiter; } catch (e) {}
  if (!REITER.includes(reiter)) reiter = "beob";
  $("afReiter").onclick = e => { const b = e.target.closest("button[data-r]"); if (b) { reiter = b.dataset.r; try { localStorage.setItem("fb-af-reiter", reiter); } catch (x) {} zeigen(); } };

  function zeigen() {
    $("afTitel").textContent = t("titel");
    $("afHinweis").textContent = t("hinweis");
    const mb = document.querySelector('#side [data-go="auffaellig"] span:last-child');
    if (mb) mb.textContent = t("titel");
    if (!D) { out.innerHTML = `<p class="empty">${t("keineDaten")}</p>`; return; }
    $("afStand").textContent = `${t("stand")} ${dd(D.stand)} · ${zahl(D.nSpiele)} ${t("spieleMitQuoten")}`;
    $("afReiter").innerHTML = REITER.map(k => `<button class="sec${k === reiter ? " on" : ""}" data-r="${k}">${t("r_" + k)}</button>`).join("");
    out.innerHTML = ({ beob, einzel, bewegung, muster, vereine, schiri, ligen, faelle, meldungen }[reiter])();
    const f = out.querySelector("#afFilter");
    if (f) f.onchange = () => { filter = { land: $("afLand").value, markt: $("afMarkt").value, ab: +$("afAb").value }; zeigen(); };
    const bf = out.querySelector("#afBwFilter");
    const mf = out.querySelectorAll("#afMsFilter, #afMsFilter + .row");
    mf.forEach(el => el.onchange = () => { msF = { fh: $("afMsFh").checked, ag: $("afMsAg").checked, st: $("afMsSt").value, ab: +$("afMsAb").value, land: $("afMsLand").value }; zeigen(); });
    if (bf) bf.onchange = () => { bwF = { land: $("afBwLand").value, m: $("afBwM").value, ab: +$("afBwAb").value, ok: $("afBwOk").checked }; zeigen(); };
  }

  // ---------- 0) Beobachtungsliste + nächste Spiele ----------
  const norm = x => String(x || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").toLowerCase().replace(/[^a-z0-9]/g, "");
  const gruende = v => v.gruende.map(x => `${esc(t("g_" + x[0]))} (${k1(x[1].toFixed(1))})`).join("<br>");
  function beob() {
    const V = D.beobVereine || [], R = D.beobSchiris || [];
    const K = (window.KOMMENDE && window.KOMMENDE.spiele) || [];
    const imVisier = new Map(V.map(v => [norm(v.name) + "|" + v.land, v]));
    const naechste = K.filter(g => imVisier.has(norm(g.heim) + "|" + g.land) || imVisier.has(norm(g.gast) + "|" + g.land))
      .sort((a, b) => (a.zeit || a.datum).localeCompare(b.zeit || b.datum));
    let s = `<p class="muted">${st("beobIntro", dd(D.ab5j))}</p><h3>${t("naechste")}</h3>`;
    if (!naechste.length) s += `<p class="empty">${K.length ? t("keinerDabei") : t("keineKommenden")}</p>`;
    else {
      s += `<div class="tablewrap"><table><tr><th>${t("datum")}</th><th class="l">${t("liga")}</th><th class="l">${t("heim")}</th><th class="l">${t("gast")}</th><th>1</th><th>X</th><th>2</th><th class="l">${t("warum")}</th></tr>`;
      for (const g of naechste.slice(0, 40)) {
        const vh = imVisier.get(norm(g.heim) + "|" + g.land), vg = imVisier.get(norm(g.gast) + "|" + g.land);
        const why = [vh, vg].filter(Boolean).map(v => `<b>${esc(v.name)}</b>: ${v.gruende.map(x => esc(t("g_" + x[0]))).join(", ")}`).join("<br>");
        s += `<tr><td>${dd(g.datum)}</td><td class="l">${landS(g.land)} · ${esc(g.ligaName || "")}</td><td class="l${vh ? " afVisier" : ""}">${esc(g.heim)}</td><td class="l${vg ? " afVisier" : ""}">${esc(g.gast)}</td><td>${q(g.q1)}</td><td>${q(g.qX)}</td><td>${q(g.q2)}</td><td class="l afUmbruch">${why}</td></tr>`;
      }
      s += `</table></div><p class="muted">${t("auchUnter")}</p>`;
    }
    s += `<h3>${st("imVisier", V.length)}</h3>`;
    if (!V.length) s += `<p class="empty">${t("keinVerein")}</p>`;
    else {
      s += `<div class="tablewrap"><table><tr><th class="l">${t("verein")}</th><th class="l">${t("land")}</th><th>${t("spiele")}</th><th class="l">${t("muster")}</th><th class="l">${t("bewertung")}</th></tr>`;
      for (const v of V) s += `<tr><td class="l"><b>${esc(v.name)}</b></td><td class="l">${landS(v.land)}</td><td>${v.n}</td><td class="l afUmbruch">${gruende(v)}</td><td class="l">${bewertung(v.zmax, D.grenzeVerein)}</td></tr>`;
      s += `</table></div>`;
    }
    s += `<h3>${st("schiriVisier", R.length)}</h3>`;
    if (!R.length) s += `<p class="empty">${t("keinSchiri")}</p>`;
    else {
      s += `<div class="tablewrap"><table><tr><th class="l">${t("schiri")}</th><th>${t("spiele")}</th><th class="l">${t("muster")}</th><th class="l">${t("bewertung")}</th></tr>`;
      for (const v of R) s += `<tr><td class="l"><b>${esc(v.name)}</b></td><td>${v.n}</td><td class="l afUmbruch">${gruende(v)}</td><td class="l">${bewertung(v.zmax, D.grenzeSchiri)}</td></tr>`;
      s += `</table></div><p class="muted">${t("schiriNur")}</p>`;
    }
    s += `<div class="warn">${t("spielerTrainer")}</div>`;
    return s + erkl(D.nVereine, D.grenzeVerein, st("vereineW"));
  }

  // ---------- 1) Einzelspiele: was tanzt aus der Reihe? ----------
  let filter = { land: "", markt: "", ab: 5 }, viele = false;
  window.afViele = () => { viele = !viele; zeigen(); };
  const MARKT = ["1x2", "htft", "erg", "rot", "karten", "ecken", "tore", "schuesse"];
  const gruppe = c => (c === "tore2hz" ? "tore" : c);
  const evOk = x => (!filter.markt || gruppe(x[0]) === filter.markt) && (x[2] == null ? x[0] === "schuesse" : x[2] >= Math.max(filter.ab, x[0] === "erg" ? D.grenzenEinzel.erg : 0));
  function einzel() {
    const alle = D.einzel || [];
    const laender = [...new Set(alle.map(g => g.land))].sort();
    const liste = alle.filter(g => (!filter.land || g.land === filter.land) && g.ev.some(evOk));
    let s = `<p class="muted">${st("einzelIntro", dd(D.ab1j), filter.ab)}</p><div class="warn">${st("geschaetzt")}</div>`;
    s += `<div class="row" id="afFilter"><div class="group"><b>${t("landD")}</b><select id="afLand"><option value="">${t("alleLaender")}</option>${laender.map(l => `<option value="${esc(l)}"${l === filter.land ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>` +
      `<div class="group"><b>${t("wasD")}</b><select id="afMarkt"><option value="">${t("alles")}</option>${MARKT.map(k => `<option value="${k}"${k === filter.markt ? " selected" : ""}>${t("m_" + k)}</option>`).join("")}</select></div>` +
      `<div class="group"><b>${t("quoteAb")}</b><select id="afAb">${[5, 8, 10, 15, 20, 30, 50, 100, 200].map(v => `<option${v === filter.ab ? " selected" : ""}>${v}</option>`).join("")}</select></div></div>`;
    s += `<p class="muted" style="margin:8px 0">${st("nPassen", liste.length)}</p>`;
    if (!liste.length) return s + `<p class="empty">${t("keineSpiele")}</p>`;
    const anz = viele ? 400 : 30;
    s += `<div class="tablewrap"><table><tr><th>${t("datum")}</th><th class="l">${t("liga")}</th><th class="l">${t("heim")}</th><th class="l">${t("gast")}</th><th>${t("pause")}</th><th>${t("ende")}</th><th>${t("quote1")}</th><th>X</th><th>2</th><th class="l">${t("wasTanzt")}</th><th class="l">${t("schiri")}</th></tr>`;
    for (const g of liste.slice(0, anz)) {
      const fav = g.q[0] <= g.q[2] ? 0 : 2;
      const chips = g.ev.filter(evOk).sort((a, b) => (b[2] || 0) - (a[2] || 0)).map(x => `<span class="afTag afEv-${gruppe(x[0])}">${esc(evText(x))}${x[2] != null ? ` · ${x[3] ? "≈" : ""}${q(x[2])}` : ""}</span>`).join(" ");
      s += `<tr><td>${dd(g.d)}</td><td class="l">${landS(g.land)} · ${esc(g.liga)}</td><td class="l${fav === 0 ? " afFav" : ""}">${esc(g.h)}</td><td class="l${fav === 2 ? " afFav" : ""}">${esc(g.a)}</td>` +
        `<td>${tz(g.ht[0], g.ht[1])}</td><td><b>${tz(g.ft[0], g.ft[1])}</b></td>${g.q.map((x, i) => `<td${i === fav ? ' class="afFav"' : ""}>${q(x)}</td>`).join("")}` +
        `<td class="l afUmbruch">${chips}</td><td class="l">${esc(g.sr || "–")}</td></tr>`;
    }
    s += `</table></div>`;
    if (liste.length > 30) s += `<p><button class="sec" onclick="afViele()">${viele ? t("nur30") : t("mehrZeigen")}</button> <span class="muted">${st("gezeigt", Math.min(anz, liste.length))}</span></p>`;
    return s + `<p class="muted">${st("einzelFuss")}</p>`;
  }

  // ---------- 2) Vereine / Schiedsrichter ----------
  function rangTabelle(zeilen, feld, grenze, mitLand) {
    if (!zeilen || !zeilen.length) return `<p class="empty">${t("zuWenig")}</p>`;
    const b = feld + "B", e = feld + "E", z = feld + "Z", n = { ue: "n", dr: "nh", ka: "nk" }[feld];
    let s = `<div class="tablewrap"><table><tr><th>#</th><th class="l">${t("name")}</th>${mitLand ? `<th class="l">${t("land")}</th>` : ""}<th>${t("spiele")}</th><th>${t("beobachtet")}</th><th>${t("erwartet")}</th><th>${t("zwert")}</th><th class="l">${t("bewertung")}</th></tr>`;
    zeilen.forEach((x, i) => {
      s += `<tr><td>${i + 1}</td><td class="l">${esc(x.name)}</td>${mitLand ? `<td class="l">${landS(x.land)}</td>` : ""}<td>${x[n]}</td><td><b>${k1(x[b])}</b></td><td>${k1(x[e])}</td><td>${k1(x[z].toFixed(1))}</td><td class="l">${bewertung(x[z], grenze)}</td></tr>`;
    });
    return s + `</table></div>`;
  }
  const erkl = (anz, grenze, was) => `<details><summary>${t("erklTitel")}</summary>${st("erkl", anz, k1(grenze), was)}</details>`;
  let vFeld = "ue", sFeld = "ue";
  window.afFeld = (w, f) => { if (w === "v") vFeld = f; else sFeld = f; zeigen(); };
  const feldKnoepfe = (w, akt) => `<div class="group" style="margin:6px 0 10px">${["ue", "dr", "ka"].map(f => `<button class="sec${akt === f ? " on" : ""}" onclick="afFeld('${w}','${f}')">${t("btn_" + f)}</button>`).join("")}</div>`;
  function vereine() {
    return `<p class="muted">${st("vereineIntro", dd(D.ab5j))}</p>` + feldKnoepfe("v", vFeld) + `<p class="muted">${t("f_" + vFeld)}</p>` +
      rangTabelle(D.ranglisten["verein_" + vFeld + "Z"], vFeld, D.grenzeVerein, true) + erkl(D.nVereine, D.grenzeVerein, st("vereineW"));
  }
  function schiri() {
    return `<p class="muted">${st("schiriIntro", dd(D.ab5j))}</p>` + feldKnoepfe("s", sFeld) + `<p class="muted">${t("f_" + sFeld)}</p>` +
      rangTabelle(D.ranglisten["schiri_" + sFeld + "Z"], sFeld, D.grenzeSchiri, false) + erkl(D.nSchiris, D.grenzeSchiri, st("schiriW"));
  }

  // ---------- 3) Ligen und „Lücken“ ----------
  function ligen() {
    const L = D.luecken || [];
    const besteZ = Math.max(0, ...L.map(x => x.z));
    let s = `<h3>${t("lTitel")}</h3><p class="muted">${st("lIntro", dd(D.ab5j))}</p>`;
    s += `<div class="warn">${besteZ >= D.grenzeMarkt ? st("lUeber", k1(D.grenzeMarkt)) : st("lEhrlich", k1(D.grenzeMarkt), k1(besteZ.toFixed(1)))}</div>`;
    s += `<div class="tablewrap"><table><tr><th class="l">${t("land")}</th><th class="l">${t("liga")}</th><th class="l">${t("tipp")}</th><th>${t("spiele")}</th><th>${t("treffer")}</th><th>${t("oQuote")}</th><th>${t("gewinn100")}</th><th>${t("zwert")}</th></tr>`;
    for (const x of L.slice(0, 40)) s += `<tr><td class="l">${landS(x.land)}</td><td class="l">${esc(x.liga)}</td><td class="l">${t("t_" + x.markt)}</td><td>${x.n}</td><td>${k1(x.treffer)} %</td><td>${q(x.quote)}</td><td class="${x.roi >= 0 ? "res-S" : "res-N"}">${x.roi > 0 ? "+" : ""}${k1(x.roi.toFixed(1))}</td><td>${k1(x.z.toFixed(1))}</td></tr>`;
    s += `</table></div><p class="muted">${st("lFuss", L.length)}</p>`;
    s += `<h3>${t("basisTitel")}</h3><p class="muted">${st("basisIntro", zahl(D.basis.reduce((a, b) => a + b.n, 0)))}</p>`;
    s += `<div class="tablewrap"><table><tr><th class="l">${t("favLaut")}</th><th>${t("spiele")}</th><th>${t("favHinten")}</th><th>${t("undGewinnt")}</th><th>${t("undRemis")}</th></tr>`;
    for (const b of D.basis) {
      const p = x => b.n ? k1((100 * x / b.n).toFixed(1)) + " %" : "–", ph = x => b.hinten ? Math.round(100 * x / b.hinten) + " %" : "–";
      s += `<tr><td class="l">${b.von}–${b.bis} % ${t("siegchance")}</td><td>${zahl(b.n)}</td><td>${p(b.hinten)}</td><td>${p(b.dreht)} <small class="muted">(${ph(b.dreht)} ${t("derRueck")})</small></td><td>${p(b.remis)}</td></tr>`;
    }
    s += `</table></div><h3>${t("ligenTitel")}</h3><p class="muted">${st("ligenIntro")}</p>`;
    s += `<div class="tablewrap"><table><tr><th class="l">${t("land")}</th><th class="l">${t("liga")}</th><th>${t("spiele")}</th><th>${t("ueBeob")}</th><th>${t("erwartet")}</th><th>z</th><th>${t("drBeob")}</th><th>${t("erwartet")}</th><th>z</th></tr>`;
    for (const x of D.ligen) s += `<tr><td class="l">${landS(x.land)}</td><td class="l">${esc(x.liga)}</td><td>${x.n}</td><td>${x.ueB}</td><td>${k1(x.ueE)}</td><td>${k1(x.ueZ.toFixed(1))}</td><td>${x.nh ? x.drB : "–"}</td><td>${x.nh ? k1(x.drE) : "–"}</td><td>${x.nh ? k1(x.drZ.toFixed(1)) : "–"}</td></tr>`;
    return s + `</table></div><p class="muted">${t("keineHZ")}</p>`;
  }

  // ---------- 4) Bekannte Fälle ----------
  const STATUS = { verurteilt: "afS1", sanktioniert: "afS2", ermittelt: "afS3", eingestellt: "afS4" };
  function faelle() {
    const F = D.faelle || {}, sp = lg();
    const tr = (o, feld) => (sp !== "de" && o.i18n && o.i18n[sp] && o.i18n[sp][feld]) || o[feld];
    let s = `<p class="muted">${esc((sp !== "de" && F.hinweisI18n && F.hinweisI18n[sp]) || F.hinweis || "")} ${t("geprueft")}: ${dd(F.geprueft)}.</p>`;
    for (const z of F.zahlen || []) s += `<div class="warn">📊 ${esc((sp !== "de" && z.textI18n && z.textI18n[sp]) || z.text)} <a href="${esc(z.quelle)}" target="_blank" rel="noopener">${esc(z.quelleName)}</a></div>`;
    const liste = (F.faelle || []).slice().sort((a, b) => b.datum.localeCompare(a.datum));
    for (const f of liste) {
      s += `<div class="afFall"><div class="afKopf"><b>${esc(tr(f, "titel"))}</b><span class="afTag ${STATUS[f.status] || ""}">${t("s_" + f.status)}</span></div>`;
      s += `<div class="muted">${landS(f.land)} · ${dd(f.datum)} · ${esc(tr(f, "statusText"))}</div><p>${esc(tr(f, "text"))}</p>`;
      if (f.vereine && f.vereine.length) s += `<div><b>${t("vereineD")}</b> ${f.vereine.map(esc).join(", ")}</div>`;
      const pers = tr(f, "personen") || [];
      if (pers.length) s += `<div><b>${t("personenD")}</b> ${pers.map(esc).join(", ")}</div>`;
      const spiele = (f.spiele || []).filter(x => x.d);
      if (spiele.length) {
        s += `<div class="tablewrap" style="margin-top:6px"><table><tr><th>${t("datum")}</th><th class="l">${t("spiel")}</th><th>${t("pause")}</th><th>${t("ende")}</th><th>${t("quote1")}</th><th>X</th><th>2</th></tr>`;
        for (const x of spiele) s += `<tr><td>${dd(x.d)}</td><td class="l">${esc(x.h)} – ${esc(x.a)}</td><td>${tz(x.ht[0], x.ht[1])}</td><td><b>${tz(x.ft[0], x.ft[1])}</b></td><td>${q(x.q[0])}</td><td>${q(x.q[1])}</td><td>${q(x.q[2])}</td></tr>`;
        s += `</table></div><p class="muted" style="margin:2px 0">${t("ausArchiv")}</p>`;
      }
      s += `<div class="afQuellen">${t("quellen")} ${(f.quellen || []).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join(" · ")}</div></div>`;
    }
    return s;
  }

  // ---------- 5) Aktuelle Meldungen ----------
  function meldungen() {
    const M = D.meldungen || [];
    let s = `<p class="muted">${t("meldIntro")}</p>`;
    if (!M.length) return s + `<p class="empty">${t("keineMeld")}</p>`;
    s += `<div class="tablewrap"><table><tr><th>${t("datum")}</th><th>${t("sprache")}</th><th class="l">${t("schlagzeile")}</th><th class="l">${t("quelle")}</th></tr>`;
    for (const m of M) s += `<tr><td>${dd(m.d)}</td><td>${esc(m.sprache).toUpperCase()}</td><td class="l afUmbruch"><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.titel)}</a></td><td class="l">${esc(m.quelle)}</td></tr>`;
    return s + `</table></div>`;
  }

  window.auffaelligLand = () => {
    const l = window.AKT_LAND;
    D = ALLES && l ? nurLand(ALLES, l) : ALLES;
    filter.land = bwF.land = msF.land = "";
    zeigen();
  };
  zeigen();
  // Sprachwechsel: die Seite übersetzt nur feste Texte, darum hier neu zeichnen
  const neu = () => setTimeout(zeigen, 0);
  document.addEventListener("DOMContentLoaded", neu);
  const lb = $("langBox");
  if (lb) lb.addEventListener("click", e => { if (e.target.closest(".langbtn")) neu(); });
})();
