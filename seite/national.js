// Nationalmannschaft eines Landes: Aufstellung auf dem Spielfeld, Ersatzbank, Trainer, aktueller Kader und Länderspiele.
// Dazu die Aufstellungen aller alten Turnierspiele (spiel(…), Daten: inhalt/historie.bin, werden erst beim Öffnen eines Spiels geladen).
// Daten: window.NATIONAL (skripte/national_laden.py). start.js ruft window.NATIONALTEAM.zeichnen(…) auf und gibt seine Helfer mit.
"use strict";
window.NATIONALTEAM = (function () {
  const D = window.NATIONAL || { teams: {}, iso: {} };
  // Deutsch -> English, Français, Español, Türkçe, Italiano
  const X = {
    "Nationalmannschaft": ["National team", "Équipe nationale", "Selección nacional", "Milli takım", "Nazionale"],
    "Aufstellung auf dem Spielfeld, Ersatzspieler, Trainer und Länderspiele": ["Line-up on the pitch, substitutes, coach and internationals", "Composition sur le terrain, remplaçants, entraîneur et matchs", "Alineación en el campo, suplentes, entrenador y partidos", "Sahada kadro, yedekler, teknik direktör ve milli maçlar", "Formazione in campo, riserve, allenatore e partite"],
    "Trainer": ["Coach", "Entraîneur", "Entrenador", "Teknik direktör", "Allenatore"],
    "Trainer in diesem Spiel": ["Coach in this match", "Entraîneur lors de ce match", "Entrenador en este partido", "Bu maçtaki teknik direktör", "Allenatore in questa partita"],
    "Spiel": ["Match", "Match", "Partido", "Maç", "Partita"], "Formation": ["Formation", "Dispositif", "Sistema", "Diziliş", "Modulo"],
    "Eingewechselt": ["Came on", "Entrés en jeu", "Entraron", "Oyuna girenler", "Subentrati"],
    "Weitere Spieler im WM-Kader": ["Other players in the World Cup squad", "Autres joueurs du groupe (Mondial)", "Otros jugadores del plantel del Mundial", "Dünya Kupası kadrosundaki diğer oyuncular", "Altri convocati al Mondiale"],
    "Aktueller Kader": ["Current squad", "Effectif actuel", "Plantilla actual", "Güncel kadro", "Rosa attuale"],
    "Stand:": ["As of:", "État au :", "A fecha de:", "Tarih:", "Aggiornato al:"],
    "Tor": ["Goalkeepers", "Gardiens", "Porteros", "Kaleciler", "Portieri"], "Abwehr": ["Defenders", "Défenseurs", "Defensas", "Defans", "Difensori"],
    "Mittelfeld": ["Midfielders", "Milieux", "Centrocampistas", "Orta saha", "Centrocampisti"], "Angriff": ["Forwards", "Attaquants", "Delanteros", "Forvet", "Attaccanti"],
    "Nr.": ["No.", "N°", "N.º", "No", "N."], "Name": ["Name", "Nom", "Nombre", "Ad", "Nome"], "Verein": ["Club", "Club", "Club", "Kulüp", "Club"], "Alter": ["Age", "Âge", "Edad", "Yaş", "Età"],
    "Länderspiele": ["Internationals", "Matchs internationaux", "Partidos internacionales", "Milli maçlar", "Partite della nazionale"],
    "Einsätze": ["Caps", "Sélections", "Internacionalidades", "Milli maç", "Presenze"], "Tore": ["Goals", "Buts", "Goles", "Gol", "Gol"],
    "Nächste Länderspiele": ["Next internationals", "Prochains matchs", "Próximos partidos", "Sıradaki milli maçlar", "Prossime partite"], "Letzte Länderspiele": ["Latest internationals", "Derniers matchs", "Últimos partidos", "Son milli maçlar", "Ultime partite"],
    "Datum": ["Date", "Date", "Fecha", "Tarih", "Data"], "Heim": ["Home", "Domicile", "Local", "Ev sahibi", "Casa"], "Gast": ["Away", "Extérieur", "Visitante", "Deplasman", "Trasferta"],
    "Ergebnis": ["Result", "Résultat", "Resultado", "Sonuç", "Risultato"], "Wettbewerb": ["Competition", "Compétition", "Competición", "Turnuva", "Competizione"],
    "Für dieses Land haben die freien Quellen keine Aufstellung aus den letzten drei Jahren. Unten steht der aktuelle Kader.": ["The free sources have no line-up for this country from the last three years. The current squad is below.", "Les sources libres n'ont pas de composition de ce pays sur les trois dernières années. L'effectif actuel est plus bas.", "Las fuentes libres no tienen alineación de este país de los últimos tres años. Abajo está la plantilla actual.", "Ücretsiz kaynaklarda bu ülkenin son üç yıldan kadro dizilişi yok. Güncel kadro aşağıda.", "Le fonti libere non hanno formazioni di questo paese degli ultimi tre anni. Sotto trovi la rosa attuale."],
    "So stand die Mannschaft in diesem Spiel. Freie Quellen haben Aufstellungen nur von großen Turnieren.": ["This is how the team lined up in this match. Free sources only have line-ups from major tournaments.", "Voici la composition lors de ce match. Les sources libres n'ont que les compositions des grands tournois.", "Así formó el equipo en este partido. Las fuentes libres solo tienen alineaciones de los grandes torneos.", "Takım bu maçta böyle dizildi. Ücretsiz kaynaklarda sadece büyük turnuvaların dizilişleri var.", "Così la squadra è scesa in campo in questa partita. Le fonti libere hanno solo le formazioni dei grandi tornei."],
    "Achtung: Diese Aufstellung ist älter als ein Jahr. Heute spielen zum Teil andere, siehe aktueller Kader.": ["Note: this line-up is more than a year old. Some players are different today, see the current squad.", "Attention : cette composition a plus d'un an. Certains joueurs ont changé, voir l'effectif actuel.", "Atención: esta alineación tiene más de un año. Hoy juegan en parte otros, mira la plantilla actual.", "Dikkat: Bu diziliş bir yıldan eski. Bugün kısmen başka oyuncular oynuyor, güncel kadroya bak.", "Attenzione: questa formazione ha più di un anno. Oggi alcuni giocatori sono diversi, vedi la rosa attuale."],
    "Heute: voraussichtliche Elf": ["Today: probable eleven", "Aujourd'hui : onze probable", "Hoy: once probable", "Bugün: tahmini 11", "Oggi: undici probabile"],
    "Unsere Schätzung, keine offizielle Aufstellung.": ["Our estimate, not an official line-up.", "Notre estimation, pas une composition officielle.", "Nuestra estimación, no es una alineación oficial.", "Bu bizim tahminimiz, resmî diziliş değil.", "Nostra stima, non è una formazione ufficiale."],
    "Nur Spieler aus dem aktuellen Kader, auf den Plätzen, auf denen sie sonst spielen. Der Kader wird viermal am Tag neu geladen.": ["Only players from the current squad, in the positions they usually play. The squad is reloaded four times a day.", "Uniquement des joueurs de l'effectif actuel, à leurs postes habituels. L'effectif est rechargé quatre fois par jour.", "Solo jugadores de la plantilla actual, en sus posiciones habituales. La plantilla se actualiza cuatro veces al día.", "Sadece güncel kadrodaki oyuncular, genelde oynadıkları mevkilerde. Kadro günde dört kez yenilenir.", "Solo giocatori della rosa attuale, nei ruoli abituali. La rosa si aggiorna quattro volte al giorno."],
    "Weitere Spieler im aktuellen Kader": ["Other players in the current squad", "Autres joueurs de l'effectif actuel", "Otros jugadores de la plantilla actual", "Güncel kadrodaki diğer oyuncular", "Altri giocatori della rosa attuale"],
    "Ersatzbank": ["Bench", "Banc", "Banquillo", "Yedekler", "Panchina"],
    "Aufstellung": ["Line-up", "Composition", "Alineación", "Diziliş", "Formazione"], "Aufstellungen": ["Line-ups", "Compositions", "Alineaciones", "Dizilişler", "Formazioni"],
    "Schließen": ["Close", "Fermer", "Cerrar", "Kapat", "Chiudi"], "Ausgabe": ["Edition", "Édition", "Edición", "Yıl", "Edizione"], "Turnier": ["Tournament", "Tournoi", "Torneo", "Turnuva", "Torneo"],
    "Aufstellung wird geladen …": ["Loading line-up …", "Chargement de la composition …", "Cargando la alineación …", "Diziliş yükleniyor …", "Caricamento della formazione …"],
    "Die Aufstellung konnte nicht geladen werden.": ["The line-up could not be loaded.", "La composition n'a pas pu être chargée.", "No se pudo cargar la alineación.", "Diziliş yüklenemedi.", "Impossibile caricare la formazione."],
    "Für dieses Spiel haben unsere freien Quellen keine geprüfte Aufstellung.": ["Our free sources have no verified line-up for this match.", "Nos sources libres n'ont pas de composition vérifiée pour ce match.", "Nuestras fuentes libres no tienen una alineación comprobada de este partido.", "Ücretsiz kaynaklarımızda bu maçın kontrol edilmiş dizilişi yok.", "Le nostre fonti libere non hanno una formazione verificata per questa partita."],
    "Die Quelle nennt hier nur Abwehr, Mittelfeld und Angriff. Wer links und wer rechts spielte, ist nicht belegt.": ["The source only gives defence, midfield and attack here. Who played left or right is not documented.", "La source n'indique que défense, milieu et attaque. Le côté gauche ou droit n'est pas attesté.", "La fuente solo indica defensa, medio y ataque. No consta quién jugó por la izquierda o la derecha.", "Kaynak burada sadece defans, orta saha ve forvet diyor. Kimin solda, kimin sağda oynadığı belli değil.", "La fonte indica solo difesa, centrocampo e attacco. Non è documentato chi giocasse a sinistra o a destra."],
    "Mit Aufstellung:": ["With line-ups:", "Avec composition :", "Con alineación:", "Dizilişi olan:", "Con formazione:"], "von": ["of", "sur", "de", "/", "di"],
    "Tippe auf 👕, um beide Mannschaften auf dem Spielfeld zu sehen.": ["Tap 👕 to see both teams on the pitch.", "Touchez 👕 pour voir les deux équipes sur le terrain.", "Toca 👕 para ver a los dos equipos en el campo.", "İki takımı sahada görmek için 👕 işaretine dokun.", "Tocca 👕 per vedere le due squadre in campo."],
    "Welche Jahre sind vollständig?": ["Which years are complete?", "Quelles années sont complètes ?", "¿Qué años están completos?", "Hangi yıllar tam?", "Quali anni sono completi?"],
    "Jede Aufstellung ist mit einer zweiten Quelle abgeglichen (Datum, Länder, Ergebnis und Torschützen). Was fehlt, erfinden wir nicht.": ["Every line-up is checked against a second source (date, teams, result and scorers). We do not make up what is missing.", "Chaque composition est vérifiée avec une deuxième source (date, équipes, résultat, buteurs). Nous n'inventons pas ce qui manque.", "Cada alineación se comprueba con una segunda fuente (fecha, equipos, resultado y goleadores). No inventamos lo que falta.", "Her diziliş ikinci bir kaynakla karşılaştırıldı (tarih, ülkeler, sonuç ve golcüler). Eksik olanı uydurmuyoruz.", "Ogni formazione è confrontata con una seconda fonte (data, squadre, risultato e marcatori). Non inventiamo ciò che manca."],
    "Alle großen Turniere seit": ["All major tournaments since", "Tous les grands tournois depuis", "Todos los grandes torneos desde", "Bütün büyük turnuvalar, ilk yıl:", "Tutti i grandi tornei dal"],
    "Die Formation ist aus den Positionen abgeleitet.": ["The formation is derived from the positions.", "Le dispositif est déduit des positions.", "El sistema se deduce de las posiciones.", "Diziliş, oyuncuların mevkilerinden çıkarılmıştır.", "Il modulo è ricavato dalle posizioni."],
    "Für dieses Land gibt es noch keine Daten zur Nationalmannschaft.": ["No national team data for this country yet.", "Pas encore de données sur l'équipe nationale de ce pays.", "Aún no hay datos de la selección de este país.", "Bu ülkenin milli takımı için henüz veri yok.", "Ancora nessun dato sulla nazionale di questo paese."],
    "Aufstellungen, Kader und Trainer:": ["Line-ups, squad and coach:", "Compositions, effectif et entraîneur :", "Alineaciones, plantilla y entrenador:", "Diziliş, kadro ve teknik direktör:", "Formazioni, rosa e allenatore:"],
    "gekürzt und umgeformt": ["shortened and reformatted", "abrégé et remanié", "resumido y reformateado", "kısaltılıp düzenlendi", "abbreviato e rielaborato"],
    "Freundschaftsspiel": ["Friendly", "Match amical", "Amistoso", "Hazırlık maçı", "Amichevole"], "WM": ["World Cup", "Coupe du monde", "Mundial", "Dünya Kupası", "Mondiali"], "EM": ["Euro", "Euro", "Eurocopa", "Avrupa Şampiyonası", "Europei"],
    "WM-Qualifikation": ["World Cup qualifying", "Qualif. Coupe du monde", "Clasificación Mundial", "Dünya Kupası elemeleri", "Qualificazioni mondiali"], "EM-Qualifikation": ["Euro qualifying", "Qualif. Euro", "Clasificación Eurocopa", "Avrupa Şampiyonası elemeleri", "Qualificazioni europee"],
    "Asien-Cup": ["Asian Cup", "Coupe d'Asie", "Copa Asiática", "Asya Kupası", "Coppa d'Asia"]
  };
  const WETT = { "Friendly": "Freundschaftsspiel", "FIFA World Cup": "WM", "UEFA Euro": "EM", "FIFA World Cup qualification": "WM-Qualifikation", "UEFA Euro qualification": "EM-Qualifikation", "UEFA Nations League": "Nations League", "AFC Asian Cup": "Asien-Cup" };
  const LANGS = ["en", "fr", "es", "tr", "it"];
  const t = s => { const i = LANGS.indexOf(document.documentElement.lang); return i < 0 || !X[s] ? s : X[s][i]; };
  const tag = d => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
  const wett = w => t(WETT[w] || w);

  // ---------- Aufstellung: Reihen von hinten nach vorne ----------
  function reihen(start) {
    const R = { gk: [], ab: [], dm: [], mf: [], om: [], st: [] };
    for (const p of start) {
      const k = p[0];
      (k === "GK" ? R.gk : /^(HB|RH|CH|LH)$/.test(k) ? R.mf : /B$|^SW$|^DF$|^RWN$/.test(k) ? R.ab : /DM$/.test(k) ? R.dm : /^(R?CM|LCM|RM|LM|MF)$/.test(k) ? R.mf : /AM$|^[RL]W$/.test(k) ? R.om : R.st).push(p);
    }
    // jede Reihe von rechts nach links; die Reihenfolge der Quelle bleibt, wo sie keine Seite nennt
    const seite = p => ({ OR: 0, IR: .5, RF: .4, IL: 1.5, OL: 2, LF: 1.6, RCB: .5, LCB: 1.5, RCM: .5, LCM: 1.5, RCF: .5, LCF: 1.5 }[p[0]] ?? (/^R/.test(p[0]) ? 0 : /^L/.test(p[0]) ? 2 : 1));
    for (const k in R) R[k] = R[k].map((p, i) => [seite(p), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
    // Außenstürmer ohne Zehner dahinter spielen vorne mit (4-3-3)
    if (R.om.length && !R.om.some(p => /AM$/.test(p[0]))) {
      const rechts = R.om.filter(p => p[0] === "RW"), links = R.om.filter(p => p[0] === "LW");
      R.st = [...rechts, ...R.st, ...links]; R.om = [];
    }
    return [R.gk, R.ab, R.dm, R.mf, R.om, R.st].filter(x => x.length);
  }
  const formation = r => r.slice(1).map(x => x.length).join("-");
  const kurzname = n => { const w = n.split(" "); return w.length < 2 ? n : /^(de|da|di|van|von|der|den|dos|el|al|le|la|ter|ten|mac|st\.?)$/i.test(w[w.length - 2]) ? w.slice(-2).join(" ") : /^(jr\.?|júnior|junior|neto|filho)$/i.test(w[w.length - 1]) ? w.slice(-2).join(" ") : w[w.length - 1]; };

  // ---------- Spielfeld ----------
  function feld(start, esc, ganzerName) {
    const r = reihen(start), n = r.length - 1;
    // Nachname reicht; bei gleichem Nachnamen mit Anfangsbuchstabe, bei chinesischen und koreanischen Namen (Familienname zuerst) ganz
    const kurzn = start.map(p => kurzname(p[2]));
    const schild = p => { const k = kurzname(p[2]); return ganzerName ? p[2] : kurzn.filter(x => x === k).length > 1 && k !== p[2] ? `${p[2][0]}. ${k}` : k; };
    const spieler = (p, x, y) => `<li class="naSp${p[0] === "GK" ? " tw" : ""}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" title="${esc(p[2])}"><span class="naNr">${p[1] || "•"}</span><span class="naNa" translate="no">${esc(schild(p))}</span></li>`;
    // In der Quelle steht jede Reihe von rechts nach links; wir spielen nach oben. Ab fünf Spielern in einer Reihe stehen sie versetzt, sonst überdecken sich die Namen
    const punkte = r.map((z, i) => { const y = i === 0 ? 90 : 73 - (n > 1 ? (i - 1) * 60 / (n - 1) : 0); return z.map((p, j) => spieler(p, 100 - (j + .5) * 100 / z.length, z.length > 4 && j % 2 ? y + (n > 4 ? 4 : 6) : y)).join(""); }).join("");
    return `<div class="naFeld"><svg viewBox="0 0 68 96" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".35"><rect x="2" y="2" width="64" height="92"/><path d="M2 48H66M14 2V16H54V2M25 2V7H43V2M14 94V80H54V94M25 94V89H43V94M27 16A9 9 0 0 0 41 16M27 80A9 9 0 0 1 41 80"/><circle cx="34" cy="48" r="9"/></g></svg><ol>${punkte}</ol></div>`;
  }
  const FAMILIE_ZUERST = ["cn", "kr", "kp", "vn", "tw", "hk"];
  const min = m => m && m !== "?" ? `<small>${m}′</small>` : "";
  const liste = (titel, l, esc) => l.length ? `<h3>${titel}</h3><ul class="naBank">${l.map(p => `<li><span class="naNr">${p[1] || "•"}</span><span translate="no">${esc(p[2])}</span>${min(p[3])}</li>`).join("")}</ul>` : "";
  const grob = start => start.some(p => /^(DF|MF|FW)$/.test(p[0]));
  const GROB = "Die Quelle nennt hier nur Abwehr, Mittelfeld und Angriff. Wer links und wer rechts spielte, ist nicht belegt.";
  const quelle = () => `<p class="muted" style="font-size:12px">${t("Aufstellungen, Kader und Trainer:")} <a href="https://en.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, ${t("gekürzt und umgeformt")}), openfootball (CC0). ${t("Länderspiele")}: martj42/international_results (CC0).</p>`;

  // ---------- Ein Turnierspiel mit beiden Mannschaften ----------
  let H = null;
  const historie = () => H || (H = (window.HISTORIE_DATEN ? Promise.resolve(window.HISTORIE_DATEN) : window.geheimHolen("historie")).catch(e => { H = null; throw e; }));
  // s = Zeile aus den Turnierdaten; hilfe.name(n) = übersetzter Ländername, hilfe.iso(n) = Flagge
  async function spiel(box, s, hilfe) {
    const { esc, flagge, name, iso } = hilfe, key = s.slice(0, 3).join("|");
    box.dataset.spiel = key;
    const kopf = `<div class="row naSpKopf"><h2>${flagge(iso(s[1]), "klein")} ${esc(name(s[1]))} ${s[3]}:${s[4]} ${esc(name(s[2]))} ${flagge(iso(s[2]), "klein")}</h2><span class="muted">${tag(s[0])}</span><button class="sec" data-zu>${t("Schließen")}</button></div>`;
    const zeige = x => { if (box.dataset.spiel === key) box.innerHTML = kopf + x; };
    if (!s[7]) return zeige(`<p class="muted">${t("Für dieses Spiel haben unsere freien Quellen keine geprüfte Aufstellung.")}</p>`);
    zeige(`<p class="muted">${t("Aufstellung wird geladen …")}</p>`);
    let d;
    try { d = (await historie()).spiele[key]; if (!d) throw new Error("fehlt"); } catch (e) { return zeige(`<p class="warn">${t("Die Aufstellung konnte nicht geladen werden.")}</p>`); }
    zeige(`<div class="naZwei">` + d.map((x, i) => { const n = s[i + 1]; return `<div><div class="row naTeam"><h3>${flagge(iso(n), "klein")} ${esc(name(n))}</h3><span class="naForm"><b>${t("Formation")}:</b> ${formation(reihen(x[1]))}</span></div>${feld(x[1], esc, FAMILIE_ZUERST.includes(iso(n)))}` +
      `<div class="naSeite">${x[0] ? `<h3>${t("Trainer in diesem Spiel")}</h3><p class="naTr" translate="no">👔 ${esc(x[0])}</p>` : ""}${liste(t("Eingewechselt"), x[2], esc)}${liste(t("Ersatzbank"), x[3], esc)}</div></div>`; }).join("") + `</div>` +
      `<p class="muted">${d.some(x => grob(x[1])) ? t(GROB) + " " : ""}${t("Die Formation ist aus den Positionen abgeleitet.")}</p>${quelle()}`);
  }

  // ---------- Seite eines Landes ----------
  function zeichnen(box, iso, hilfe, wahl) {
    const { esc, flagge, isoName, landname } = hilfe, T = D.teams[iso];
    if (!T || (!T.kader.length && !T.elf.length && !T.spiele.length)) { box.innerHTML = `<section class="card"><p class="empty">${t("Für dieses Land gibt es noch keine Daten zur Nationalmannschaft.")}</p></section>`; return; }
    const team = n => D.iso[n] ? isoName(D.iso[n], n) : n, mitFl = n => `<span class="tm">${flagge(D.iso[n], "klein")}<span>${esc(team(n))}</span></span>`;
    // "heute" = Schätzung aus dem aktuellen Kader (Vorgabe), sonst Nummer eines echten Spiels
    const heute = T.heute && (wahl == null || wahl === "heute"), e = heute ? T.heute : T.elf[Math.min(wahl || 0, T.elf.length - 1)];
    let h = `<section class="card naKarte"><div class="naKopf">${flagge(iso)}<div><h2>${t("Nationalmannschaft")}: ${esc(landname)}</h2>${T.trainer ? `<p><b>${t("Trainer")}:</b> <span translate="no">${esc(T.trainer)}</span></p>` : ""}</div></div>`;
    if (e) {
      h += `<div class="row naWahl"><label class="group"><b>${t("Spiel")}:</b> <select id="naSpiel">${T.heute ? `<option value="heute"${heute ? " selected" : ""}>${t("Heute: voraussichtliche Elf")}</option>` : ""}${T.elf.map((x, i) => `<option value="${i}"${x === e ? " selected" : ""}>${tag(x.datum)} · ${esc(team(x.gegner))} ${x.tore[0]}:${x.tore[1]} · ${esc(wett(x.t))}</option>`).join("")}</select></label><span class="naForm"><b>${t("Formation")}:</b> ${formation(reihen(e.start))}</span></div>`;
      const alt = !heute && (Date.now() - Date.parse(e.datum)) / 864e5 > 365;
      h += (heute ? `<p class="warn"><b>${t("Unsere Schätzung, keine offizielle Aufstellung.")}</b> ${t("Nur Spieler aus dem aktuellen Kader, auf den Plätzen, auf denen sie sonst spielen. Der Kader wird viermal am Tag neu geladen.")}</p>` : "") +
        (alt ? `<p class="warn">${t("Achtung: Diese Aufstellung ist älter als ein Jahr. Heute spielen zum Teil andere, siehe aktueller Kader.")}</p>` : "") +
        `<div class="naRaster">${feld(e.start, esc, FAMILIE_ZUERST.includes(iso))}<div class="naSeite">` +
        (heute ? `${T.trainer ? `<h3>${t("Trainer")}</h3><p class="naTr" translate="no">👔 ${esc(T.trainer)}</p>` : ""}${liste(t("Weitere Spieler im aktuellen Kader"), e.bank, esc)}`
          : `${e.trainer ? `<h3>${t("Trainer in diesem Spiel")}</h3><p class="naTr" translate="no">👔 ${esc(e.trainer)}</p>` : ""}${liste(t("Eingewechselt"), e.ein, esc)}${liste(t(e.t === "FIFA World Cup" && e.datum > "2026" ? "Weitere Spieler im WM-Kader" : "Ersatzbank"), e.bank, esc)}`) + `</div></div>` +
        `<p class="muted">${heute ? "" : t("So stand die Mannschaft in diesem Spiel. Freie Quellen haben Aufstellungen nur von großen Turnieren.") + " "}${!heute && grob(e.start) ? t(GROB) + " " : ""}${t("Die Formation ist aus den Positionen abgeleitet.")}</p>`;
    } else h += `<p class="muted">${t("Für dieses Land haben die freien Quellen keine Aufstellung aus den letzten drei Jahren. Unten steht der aktuelle Kader.")}</p>`;
    h += `</section>`;

    if (T.kader.length) {
      const alter = g => { if (!g) return "–"; const a = new Date(), j = a.getFullYear() - +g.slice(0, 4); return `${a.getMonth() + 1}`.padStart(2, "0") + "-" + `${a.getDate()}`.padStart(2, "0") < g.slice(5) ? j - 1 : j; };
      h += `<section class="card"><h2>${t("Aktueller Kader")}</h2>${T.kaderStand ? `<p class="muted" style="margin-top:0">${t("Stand:")} ${tag(T.kaderStand)}</p>` : ""}<div class="tablewrap"><table class="naKader"><tr><th>${t("Nr.")}</th><th class="l">${t("Name")}</th><th class="l">${t("Verein")}</th><th>${t("Alter")}</th><th>${t("Einsätze")}</th><th>${t("Tore")}</th></tr>` +
        [["GK", "Tor"], ["DF", "Abwehr"], ["MF", "Mittelfeld"], ["FW", "Angriff"]].map(([k, n]) => { const l = T.kader.filter(p => p[1] === k); return l.length ? `<tr class="naGr"><th class="l" colspan="6">${t(n)}</th></tr>` + l.map(p => `<tr><td>${p[0] || "–"}</td><td class="l" translate="no"><b>${esc(p[2])}</b></td><td class="l" translate="no">${esc(p[3])}</td><td>${alter(p[4])}</td><td>${p[5] == null ? "–" : p[5]}</td><td>${p[6] == null ? "–" : p[6]}</td></tr>`).join("") : ""; }).join("") + `</table></div></section>`;
    }
    const offen = T.spiele.filter(s => s[3] == null), fertig = T.spiele.filter(s => s[3] != null).reverse();
    const tab = l => `<div class="tablewrap"><table><tr><th>${t("Datum")}</th><th class="l">${t("Heim")}</th><th>${t("Ergebnis")}</th><th class="l">${t("Gast")}</th><th class="l">${t("Wettbewerb")}</th></tr>${l.map(s => `<tr><td>${tag(s[0])}</td><td class="l">${mitFl(s[1])}</td><td><b>${s[3] == null ? "–" : s[3] + ":" + s[4]}</b></td><td class="l">${mitFl(s[2])}</td><td class="l">${esc(wett(s[5]))}</td></tr>`).join("")}</table></div>`;
    if (T.spiele.length) h += `<section class="card"><h2>${t("Länderspiele")}</h2>${offen.length ? `<h3>${t("Nächste Länderspiele")}</h3>${tab(offen)}` : ""}${fertig.length ? `<h3>${t("Letzte Länderspiele")}</h3>${tab(fertig)}` : ""}</section>`;
    box.innerHTML = h + `<section class="card" id="naAlt"></section>` + quelle();
    frueher(box.querySelector("#naAlt"), T.name, hilfe);
    const s = box.querySelector("#naSpiel");
    if (s) s.onchange = () => { const y = scrollY; zeichnen(box, iso, hilfe, s.value === "heute" ? "heute" : +s.value); scrollTo(0, y); box.querySelector("#naSpiel").focus({ preventScroll: true }); };
  }
  // Alle Turnierspiele dieses Landes seit 1916, nach Turnier und Jahr
  let altWahl = {};
  function frueher(box, land, hilfe) {
    const { esc, flagge, name, iso, tuName } = hilfe, l = [];
    for (const T of (window.TURNIERE || { turniere: [] }).turniere) if (T.art === "land") for (const a of T.ausgaben) { const sp = a.spiele.filter(s => s[3] != null && (s[1] === land || s[2] === land)); if (sp.length) l.push({ id: T.id, jahr: a.jahr, sp, d: sp[0][0], n: sp.filter(s => s[7]).length }); }
    if (!l.length) { box.remove(); return; }
    l.sort((a, b) => a.d < b.d ? 1 : -1);
    const ids = [...new Set(l.map(x => x.id))];
    if (altWahl.land !== land) altWahl = { land, id: (l.find(x => x.n) || l[0]).id, jahr: "" };
    const da = l.filter(x => x.id === altWahl.id), w = da.find(x => x.jahr === altWahl.jahr) || da.find(x => x.n) || da[0];
    box.innerHTML = `<h2>${t("Alle großen Turniere seit")} ${l[l.length - 1].d.slice(0, 4)}</h2><div class="row naWahl"><label class="group"><b>${t("Turnier")}:</b> <select id="naTu">${ids.map(i => `<option value="${i}"${i === w.id ? " selected" : ""}>${esc(tuName(i))}</option>`).join("")}</select></label>` +
      `<label class="group"><b>${t("Ausgabe")}:</b> <select id="naJahr">${da.map(x => `<option${x === w ? " selected" : ""} value="${esc(x.jahr)}">${esc(x.jahr)}${x.n ? " 👕" : ""}</option>`).join("")}</select></label></div>` +
      `<p class="muted">${t("Mit Aufstellung:")} ${w.n} ${t("von")} ${w.sp.length}. ${w.n ? t("Tippe auf 👕, um beide Mannschaften auf dem Spielfeld zu sehen.") : ""}</p><div class="tablewrap"><table><tr><th>${t("Datum")}</th><th class="l">${t("Heim")}</th><th>${t("Ergebnis")}</th><th class="l">${t("Gast")}</th><th></th></tr>` +
      w.sp.map(s => `<tr><td>${tag(s[0])}</td>${[1, 2].map(i => `<td class="l"><span class="tm">${flagge(iso(s[i]), "klein")}<span>${esc(name(s[i]))}</span></span></td>`).join(`<td><b>${s[3]}:${s[4]}</b></td>`)}<td>${knopf(w.id, w.jahr, s)}</td></tr>`).join("") + `</table></div>`;
    box.onchange = e => { altWahl = e.target.id === "naTu" ? { land, id: e.target.value, jahr: "" } : { land, id: w.id, jahr: e.target.value }; const f = e.target.id; frueher(box, land, hilfe); box.querySelector("#" + f).focus({ preventScroll: true }); };
  }
  const knopf = (id, jahr, s) => s[7] ? `<a class="naAuf" href="#/turnier/${id}/${encodeURIComponent(jahr)}/${encodeURIComponent(s.slice(0, 3).join("|"))}" title="${t("Aufstellung")}" aria-label="${t("Aufstellung")}">👕</a>` : "";
  // Übersicht je Turnier: wie viele Spiele jeder Ausgabe haben eine Aufstellung
  const abdeckung = T => `<details class="naAbd"><summary>${t("Welche Jahre sind vollständig?")}</summary><p class="muted">${t("Jede Aufstellung ist mit einer zweiten Quelle abgeglichen (Datum, Länder, Ergebnis und Torschützen). Was fehlt, erfinden wir nicht.")}</p><div class="naJahre">${T.ausgaben.map(a => { const g = a.spiele.filter(s => s[3] != null), n = g.filter(s => s[7]).length; return `<a href="#/turnier/${T.id}/${encodeURIComponent(a.jahr)}" class="${n === g.length ? "voll" : n ? "teil" : "leer"}"><b>${a.jahr}</b> ${n}/${g.length}</a>`; }).join("")}</div></details>`;
  return { t, zeichnen, spiel, knopf, abdeckung, hat: iso => { const T = D.teams[iso]; return !!T && (T.kader.length + T.elf.length + T.spiele.length) > 0; }, reihen, formation, letzte: iso => (D.teams[iso] || { elf: [] }).elf[0], trainer: iso => (D.teams[iso] || {}).trainer || "" };
})();
