// Nationalmannschaft eines Landes: Aufstellung auf dem Spielfeld, Ersatzbank, Trainer, aktueller Kader und Länderspiele.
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
      (k === "GK" ? R.gk : /B$|^SW$|^DF$/.test(k) ? R.ab : /DM$/.test(k) ? R.dm : /^(R?CM|LCM|RM|LM|MF)$/.test(k) ? R.mf : /AM$|^[RL]W$/.test(k) ? R.om : R.st).push(p);
    }
    // Außenstürmer ohne Zehner dahinter spielen vorne mit (4-3-3)
    if (R.om.length && !R.om.some(p => /AM$/.test(p[0]))) {
      const rechts = R.om.filter(p => p[0] === "RW"), links = R.om.filter(p => p[0] === "LW");
      R.st = [...rechts, ...R.st, ...links]; R.om = [];
    }
    return [R.gk, R.ab, R.dm, R.mf, R.om, R.st].filter(x => x.length);
  }
  const formation = r => r.slice(1).map(x => x.length).join("-");
  const kurzname = n => { const w = n.split(" "); return w.length < 2 ? n : /^(de|da|di|van|von|der|den|dos|el|al|le|la|ter|ten|mac|st\.?)$/i.test(w[w.length - 2]) ? w.slice(-2).join(" ") : /^(jr\.?|júnior|junior|neto|filho)$/i.test(w[w.length - 1]) ? w.slice(-2).join(" ") : w[w.length - 1]; };

  function zeichnen(box, iso, hilfe, wahl) {
    const { esc, flagge, isoName, landname } = hilfe, T = D.teams[iso];
    if (!T || (!T.kader.length && !T.elf.length && !T.spiele.length)) { box.innerHTML = `<section class="card"><p class="empty">${t("Für dieses Land gibt es noch keine Daten zur Nationalmannschaft.")}</p></section>`; return; }
    const team = n => D.iso[n] ? isoName(D.iso[n], n) : n, mitFl = n => `<span class="tm">${flagge(D.iso[n], "klein")}<span>${esc(team(n))}</span></span>`;
    const e = T.elf[Math.min(wahl || 0, T.elf.length - 1)];
    let h = `<section class="card naKarte"><div class="naKopf">${flagge(iso)}<div><h2>${t("Nationalmannschaft")}: ${esc(landname)}</h2>${T.trainer ? `<p><b>${t("Trainer")}:</b> <span translate="no">${esc(T.trainer)}</span></p>` : ""}</div></div>`;
    if (e) {
      const r = reihen(e.start), n = r.length - 1;
      h += `<div class="row naWahl"><label class="group"><b>${t("Spiel")}:</b> <select id="naSpiel">${T.elf.map((x, i) => `<option value="${i}"${x === e ? " selected" : ""}>${tag(x.datum)} · ${esc(team(x.gegner))} ${x.tore[0]}:${x.tore[1]} · ${esc(wett(x.t))}</option>`).join("")}</select></label><span class="naForm"><b>${t("Formation")}:</b> ${formation(r)}</span></div>`;
      const alt = (Date.now() - Date.parse(e.datum)) / 864e5 > 365;
      // Nachname reicht; bei gleichem Nachnamen mit Anfangsbuchstabe, bei chinesischen Namen (Familienname zuerst) ganz
      const kurzn = e.start.map(p => kurzname(p[2]));
      const schild = p => { const k = kurzname(p[2]); return iso === "cn" ? p[2] : kurzn.filter(x => x === k).length > 1 && k !== p[2] ? `${p[2][0]}. ${k}` : k; };
      const spieler = (p, x, y) => `<li class="naSp${p[0] === "GK" ? " tw" : ""}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" title="${esc(p[2])}"><span class="naNr">${p[1]}</span><span class="naNa" translate="no">${esc(schild(p))}</span></li>`;
      // In der Quelle steht jede Reihe von rechts nach links; wir spielen nach oben
      const feld = r.map((z, i) => { const y = i === 0 ? 90 : 73 - (n > 1 ? (i - 1) * 60 / (n - 1) : 0); return z.map((p, j) => spieler(p, 100 - (j + .5) * 100 / z.length, y)).join(""); }).join("");
      const liste = (titel, l) => l.length ? `<h3>${titel}</h3><ul class="naBank">${l.map(p => `<li><span class="naNr">${p[1]}</span><span translate="no">${esc(p[2])}</span>${p[3] ? `<small>${p[3]}′</small>` : ""}</li>`).join("")}</ul>` : "";
      h += (alt ? `<p class="warn">${t("Achtung: Diese Aufstellung ist älter als ein Jahr. Heute spielen zum Teil andere, siehe aktueller Kader.")}</p>` : "") + `<div class="naRaster"><div class="naFeld"><svg viewBox="0 0 68 96" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".35"><rect x="2" y="2" width="64" height="92"/><path d="M2 48H66M14 2V16H54V2M25 2V7H43V2M14 94V80H54V94M25 94V89H43V94M27 16A9 9 0 0 0 41 16M27 80A9 9 0 0 1 41 80"/><circle cx="34" cy="48" r="9"/></g></svg><ol>${feld}</ol></div>` +
        `<div class="naSeite">${e.trainer ? `<h3>${t("Trainer in diesem Spiel")}</h3><p class="naTr" translate="no">👔 ${esc(e.trainer)}</p>` : ""}${liste(t("Eingewechselt"), e.ein)}${liste(t("Weitere Spieler im WM-Kader"), e.bank)}</div></div>` +
        `<p class="muted">${t("So stand die Mannschaft in diesem Spiel. Freie Quellen haben Aufstellungen nur von großen Turnieren.")} ${t("Die Formation ist aus den Positionen abgeleitet.")}</p>`;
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
    box.innerHTML = h + `<p class="muted" style="font-size:12px">${t("Aufstellungen, Kader und Trainer:")} <a href="https://en.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, ${t("gekürzt und umgeformt")}), openfootball (CC0). ${t("Länderspiele")}: martj42/international_results (CC0).</p>`;
    const s = box.querySelector("#naSpiel");
    if (s) s.onchange = () => { const y = scrollY; zeichnen(box, iso, hilfe, +s.value); scrollTo(0, y); box.querySelector("#naSpiel").focus({ preventScroll: true }); };
  }
  return { t, zeichnen, hat: iso => { const T = D.teams[iso]; return !!T && (T.kader.length + T.elf.length + T.spiele.length) > 0; }, reihen, formation, letzte: iso => (D.teams[iso] || { elf: [] }).elf[0], trainer: iso => (D.teams[iso] || {}).trainer || "" };
})();
