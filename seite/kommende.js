// Kommende Spiele mit aktuellen Quoten + Übungs-Spielschein (nur Spielpunkte, kein echtes Geld).
// Daten: window.KOMMENDE = { stand, spiele: [...], erg: { "Land|Heim|Gast": [[Datum, Tore H, Tore A, (HZ H, HZ A)], ...] } }
// Scheine werden nur im Browser dieses Geräts gespeichert (localStorage) und mit unseren täglichen Ergebnissen ausgewertet.
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const box = $("koBox");
  if (!box) return;
  const K = window.KOMMENDE || { spiele: [], erg: {} };
  const SP = K.spiele || [];
  const BYID = {};
  SP.forEach(g => BYID[g.id] = g);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const q = v => v == null ? "–" : Number(v).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Zahlen mit Tausenderpunkt: 1.000,00 · 100.000,00 · 1.000.000,00
  const z2 = v => Number(v).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tz = v => Number(v).toLocaleString("de-DE");
  const pz = v => Math.round(v) + " %";
  const dd = d => d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4) : "";
  const linie = v => (v > 0 ? "+" : "") + String(v).replace(".", ",");
  const lang = () => document.documentElement.lang || "de";
  const tagName = d => { try { return new Date(d + "T12:00:00").toLocaleDateString(lang(), { weekday: "long" }); } catch (e) { return ""; } };
  const uhr = g => g.zeit ? new Date(g.zeit).toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" }) : "";
  const anstoss = g => g.zeit ? Date.parse(g.zeit) : Date.parse(g.datum + "T23:59:00");
  const gesperrt = g => Date.now() >= anstoss(g);
  const SPEICHER = "fb-scheine", ENTWURF = "fb-schein-entwurf";
  const lies = (k, alt) => { try { return JSON.parse(localStorage.getItem(k)) || alt; } catch (e) { return alt; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // ---------- Märkte ----------
  // m = Markt, t = Tipp; Text für die Anzeige
  const MARKT = { "1X2": "1X2", "OU": "Über/Unter 2,5", "AH": "Asian Handicap", "DC": "Doppelte Chance", "DNB": "Unentschieden = Einsatz zurück", "BTTS": "Beide Teams treffen" };
  // Unterwetten, die sich aus den 1X2-Quoten berechnen lassen (keine Buchmacher-Quote, darum als „berechnet“ gekennzeichnet)
  const r2 = x => Math.max(1.01, Math.round(x * 100) / 100);
  SP.forEach(g => {
    if (!(g.q1 && g.qX && g.q2)) return;
    g.dc1X = r2(1 / (1 / g.q1 + 1 / g.qX)); g.dc12 = r2(1 / (1 / g.q1 + 1 / g.q2)); g.dcX2 = r2(1 / (1 / g.qX + 1 / g.q2));
    g.dnb1 = r2(g.q1 * (g.qX - 1) / g.qX); g.dnb2 = r2(g.q2 * (g.qX - 1) / g.qX);
  });
  // als HTML: feste Wörter in <span>, damit die Übersetzung greift
  function tippText(p) {
    if (p.m === "1X2") return p.t === "1" ? "1 (<span>Heim</span>)" : p.t === "X" ? "X (<span>Unentschieden</span>)" : "2 (<span>Gast</span>)";
    if (p.m === "OU") return p.t === "O" ? "<span>Über 2,5</span>" : "<span>Unter 2,5</span>";
    if (p.m === "DC") return p.t;
    if (p.m === "DNB") return p.t === "1" ? "1 (<span>Heim</span>)" : "2 (<span>Gast</span>)";
    if (p.m === "BTTS") return p.t === "J" ? "<span>Ja</span>" : "<span>Nein</span>";
    return `<span>${p.t === "H" ? "Heim" : "Gast"}</span> ${linie(p.t === "H" ? p.ah : -p.ah)}`;
  }
  // Abkürzungen Heim/Gast auf den Quoten-Knöpfen je Sprache
  const KURZ = { de: ["H", "G"], en: ["H", "A"], fr: ["D", "E"], es: ["L", "V"], tr: ["E", "D"], it: ["C", "T"] };
  const kurz = i => (KURZ[lang()] || KURZ.de)[i];
  function quoteVon(g, m, t) {
    if (m === "1X2") return t === "1" ? g.q1 : t === "X" ? g.qX : g.q2;
    if (m === "OU") return t === "O" ? g.o25 : g.u25;
    if (m === "DC") return g["dc" + t];
    if (m === "DNB") return g["dnb" + t];
    if (m === "BTTS") return t === "J" ? g.bttsJ : g.bttsN;
    return t === "H" ? g.ahH : g.ahA;
  }
  // Faktor für den Gewinn: 0 = verloren, 1 = Einsatz zurück, Quote = gewonnen (beim Asian Handicap auch halbe Ergebnisse)
  function faktor(p, th, ta) {
    if (p.m === "1X2") { const r = th > ta ? "1" : th < ta ? "2" : "X"; return r === p.t ? p.q : 0; }
    if (p.m === "OU") { const ue = th + ta > 2.5; return (p.t === "O") === ue ? p.q : 0; }
    if (p.m === "DC") { const r = th > ta ? "1" : th < ta ? "2" : "X"; return p.t.includes(r) ? p.q : 0; }
    if (p.m === "DNB") { if (th === ta) return 1; return (th > ta) === (p.t === "1") ? p.q : 0; }
    if (p.m === "BTTS") return (th > 0 && ta > 0) === (p.t === "J") ? p.q : 0;
    const diff = p.t === "H" ? th - ta : ta - th, ln = p.t === "H" ? p.ah : -p.ah;
    const teile = Math.abs((ln * 4) % 2) === 1 ? [ln - 0.25, ln + 0.25] : [ln];
    return teile.reduce((s, x) => { const w = Math.sign(diff + x); return s + (w > 0 ? p.q : w === 0 ? 1 : 0); }, 0) / teile.length;
  }
  function ergebnisFuer(p) {
    if (p.erg) return p.erg;
    const liste = (K.erg || {})[`${p.land}|${p.heim}|${p.gast}`] || [];
    const von = new Date(Date.parse(p.datum) - 3 * 864e5).toISOString().slice(0, 10);
    const bis = new Date(Date.parse(p.datum) + 30 * 864e5).toISOString().slice(0, 10);
    const e = liste.filter(x => x[0] >= von && x[0] <= bis).sort((a, b) => a[0] < b[0] ? -1 : 1)[0];
    return e ? [e[1], e[2]] : null;
  }

  // ---------- Spielschein (Entwurf) ----------
  // Einsatz wie bei iddaa (Nesine, Bilyoner …): 1 Punkt pro Kombination (Kolon) × Misli.
  // Kupon-Betrag = Kombinationen × Misli und muss mindestens 100 sein (Mindest-Misli wird automatisch gesetzt).
  const KOLON = 1, MIN_KUPON = 100, MAX_MISLI = 10000;
  let schein = lies(ENTWURF, { tipps: [], misli: 0, v: 2 });
  if (schein.v !== 2) { schein.misli = 0; schein.v = 2; }  // alte Entwürfe (100 Punkte × Misli): Misli neu, startet beim Minimum
  const minMisli = kol => Math.min(MAX_MISLI, Math.ceil(MIN_KUPON / (KOLON * Math.max(1, kol))));
  const misliRoh = () => Math.round(Number(schein.misli) || 0);
  const misli = kol => Math.min(MAX_MISLI, Math.max(minMisli(kol), misliRoh()));
  schein.tipps = (schein.tipps || []).filter(p => BYID[p.id] && !gesperrt(BYID[p.id]));
  let offen = false;  // Handy: Schein aufgeklappt?
  const gesamtQuote = tipps => tipps.reduce((s, p) => s * p.q, 1);
  // ---------- Systemwetten ----------
  // e[k] = Summe der Produkte über alle k-er Kombinationen (elementarsymmetrische Summe), ohne alle Kombinationen aufzuzählen
  function esym(werte) { const e = [1]; werte.forEach(x => { for (let k = e.length; k >= 1; k--) e[k] = (e[k] || 0) + (e[k - 1] || 0) * x; }); return e; }
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  // Wie bei iddaa (Bilyoner, Nesine): Banko-Spiele stehen in jeder Kombination. Die System-Zahl k zählt nur die
  // übrigen Spiele: k aus m (m = Spiele ohne Banko). Kolon = Summe C(m, k). Nichts gewählt = Kombi (alle müssen stimmen).
  const systemeVon = (n, sys) => { const l = (sys || []).filter(k => k >= 1 && k <= n); return l.length ? [...new Set(l)].sort((a, b) => a - b) : [n]; };
  const frei = tipps => tipps.filter(p => !p.banko), bankos = tipps => tipps.filter(p => p.banko);
  const sysListe = (tipps, sys) => systemeVon(frei(tipps).length, sys);
  const istKombi = (tipps, sys) => { const l = sysListe(tipps, sys); return l.length === 1 && l[0] === frei(tipps).length; };
  const kolonen = (tipps, sys) => sysListe(tipps, sys).reduce((s, k) => s + binom(frei(tipps).length, k), 0);
  const hoechstGewinn = (tipps, sys, pro) => {
    const e = esym(frei(tipps).map(p => p.q)), b = bankos(tipps).reduce((x, p) => x * p.q, 1);
    return sysListe(tipps, sys).reduce((s, k) => s + (e[k] || 0), 0) * b * pro;
  };
  const systemText = (tipps, sys) => {
    if (istKombi(tipps, sys)) return "";
    const b = bankos(tipps).length;
    return `<span>System</span> ${sysListe(tipps, sys).join(", ")} <span>aus</span> ${frei(tipps).length}` + (b ? ` + ${b} <span>Banko</span>` : "");
  };
  function tippen(id, m, t) {
    const g = BYID[id];
    if (!g) return;
    if (gesperrt(g)) { filterAufbauen(); liste(); return; }  // inzwischen angepfiffen: Liste neu zeichnen
    const qq = quoteVon(g, m, t);
    if (!qq) return;
    const alt = schein.tipps.findIndex(p => p.id === id);
    const gleich = alt >= 0 && schein.tipps[alt].m === m && schein.tipps[alt].t === t;
    if (alt >= 0) schein.tipps.splice(alt, 1);  // pro Spiel nur ein Tipp (wie bei den Wettanbietern)
    if (!gleich) {
      if (schein.tipps.length >= 20) { hinweis("Höchstens 20 Spiele pro Schein."); return; }
      schein.tipps.push({ id, m, t, q: qq, ah: m === "AH" ? g.ah : undefined, datum: g.datum, zeit: g.zeit, land: g.land, liga: g.liga, heim: g.heim, gast: g.gast });
    }
    schreib(ENTWURF, schein);
    zeichneQuoten(); zeichneSchein();
  }
  let hinweisText = "";
  function hinweis(t) { hinweisText = t; zeichneSchein(); setTimeout(() => { hinweisText = ""; zeichneSchein(); }, 3500); }
  function speichern() {
    schein.tipps = schein.tipps.filter(p => !gesperrt(BYID[p.id] || p));
    if (!schein.tipps.length) return;
    const sys = sysListe(schein.tipps, schein.system), kol = kolonen(schein.tipps, sys);
    const roh = misliRoh();
    if (roh > MAX_MISLI) { hinweis("Höchstens 10.000 Misli."); return; }
    if (roh > 0 && roh < minMisli(kol)) { schein.misli = minMisli(kol); schreib(ENTWURF, schein); hinweis("Der Kupon-Betrag muss mindestens 100 sein. Misli wurde angepasst, bitte prüfen und noch einmal speichern."); return; }
    const m = misli(kol), e = KOLON * m;
    const alle = lies(SPEICHER, []);
    alle.unshift({ nr: (alle.reduce((m, s) => Math.max(m, s.nr || 0), 0) + 1), erstellt: new Date().toISOString(), einsatz: e * kol, proKolon: e, misli: m, system: sys,
                   tipps: schein.tipps.map(p => Object.assign({}, p)) });
    schreib(SPEICHER, alle);
    schein = { tipps: [], misli: 0, system: [], v: 2 };
    schreib(ENTWURF, schein);
    zeichneQuoten(); zeichneSchein(true); zeichneScheine();
  }
  function zeichneSchein(gespeichert) {
    const el = $("koSchein");
    if (!el) return;
    const n = schein.tipps.length, gq = gesamtQuote(schein.tipps);
    el.classList.toggle("leer", !n && !gespeichert);
    el.classList.toggle("auf", offen);
    let h = `<div class="ssKopf" id="koSchKopf"><b>🎟️ <span>Spielschein</span> (${n})</b>` +
      (n ? `<span class="ssQ"><span>Quote</span> ${z2(gq)}</span>` : "") + `<span class="ssPfeil">${offen ? "▼" : "▲"}</span></div><div class="ssInhalt">`;
    if (gespeichert) h += `<p class="ssOk"><span>Schein gespeichert. Du findest ihn unter „Meine Spielscheine“.</span></p>`;
    if (!n) h += `<p class="muted"><span>Klicke auf eine Quote, um sie auf den Schein zu legen.</span></p>`;
    else {
      const zeigB = n >= 3 && ((schein.system || []).length || schein.tipps.some(p => p.banko));
      h += `<div class="ssListe">` + schein.tipps.map(p => `<div class="ssT${p.banko ? " bk" : ""}"><div><div class="ssSp">${esc(p.heim)} – ${esc(p.gast)}</div>` +
        `<div class="muted"><span>${esc(MARKT[p.m])}</span>: <b>${tippText(p)}</b></div></div><b>${z2(p.q)}</b>` +
        (zeigB ? `<button class="ssB${p.banko ? " on" : ""}" data-banko="${esc(p.id)}" title="Banko">B</button>` : "") +
        `<button class="ssX" data-weg="${esc(p.id)}" title="Entfernen">✕</button></div>`).join("") + `</div>`;
      const fm = frei(schein.tipps).length, nb = n - fm;
      const sys = sysListe(schein.tipps, schein.system), kol = kolonen(schein.tipps, sys), istSys = !istKombi(schein.tipps, sys);
      const mm = minMisli(kol), m = misli(kol), e = KOLON * m;
      h += istSys ? "" : `<div class="ssZeile"><span>Gesamtquote</span><b>${z2(gq)}</b></div>`;
      if (n >= 3) h += `<div class="ssSys"><div class="ssSysT"><span>System</span> <small class="muted"><span>(mehrere möglich, nichts gewählt = Kombi, alle müssen stimmen)</span></small></div>` +
        `<div class="ssSysK">${Array.from({ length: fm }, (_, i) => i + 1).map(k => `<button class="${(schein.system || []).includes(k) ? "on" : "sec"}" data-sys="${k}">${k}<small>/${fm}</small></button>`).join("")}</div>` +
        (nb ? `<p class="muted ssBText">${nb} <span>Banko</span> · <span>Banko-Spiele stehen in jeder Kombination und müssen stimmen.</span></p>`
            : istSys ? `<p class="muted ssBText"><span>Mit „B“ kannst du ein Spiel als Banko markieren.</span></p>` : "") +
        `</div>`;
      const schnell = [...new Set([mm, 100, 200, 500, 1000, 2000, 5000].filter(x => x >= mm && x <= MAX_MISLI))].sort((a, b) => a - b).slice(0, 7);
      h += `<div class="ssZeile"><span>Kombinationen</span><b>${tz(kol)}</b></div>` +
        `<div class="ssZeile"><label for="koMisli"><span>Mehrfach</span> <small class="muted">(<span>mindestens</span> ${tz(mm)})</small></label><input type="number" id="koMisli" min="${mm}" max="${MAX_MISLI}" step="1" value="${esc(schein.misli || mm)}"></div>` +
        `<div class="ssSchnell">${schnell.map(x => `<button class="${m === x ? "on" : "sec"}" data-misli="${x}">${tz(x)}×</button>`).join("")}</div>` +
        `<p class="muted ssMin" id="koMinHinweis"${misliRoh() > 0 && misliRoh() < mm ? "" : " hidden"}><span>Kupon-Betrag mindestens 100: es wird mit dem Mindest-Misli gerechnet.</span></p>` +
        `<div class="ssZeile"><span>Einsatz pro Kombination</span><b id="koPro">${z2(e)}</b></div>` +
        `<div class="ssZeile"><span>Kupon-Betrag</span><b id="koGesamt">${z2(e * kol)}</b></div>` +
        `<div class="ssZeile ssGewinn"><span>${istSys ? "Höchstgewinn (alle richtig)" : "Möglicher Gewinn"}</span><b id="koMoegl">${z2(hoechstGewinn(schein.tipps, sys, e))}</b></div>` +
        `<button id="koSpeichern" style="width:100%">Schein speichern</button>` +
        `<button class="sec" id="koLeeren" style="width:100%;margin-top:6px">Schein leeren</button>`;
    }
    if (hinweisText) h += `<p class="warn"><span>${esc(hinweisText)}</span></p>`;
    h += `<p class="ssUeben"><span>Nur zum Üben: Spielpunkte, kein echtes Geld.</span></p></div>`;
    el.innerHTML = h;
    $("koSchKopf").onclick = () => { offen = !offen; zeichneSchein(); };
    el.querySelectorAll("[data-weg]").forEach(b => b.onclick = () => { schein.tipps = schein.tipps.filter(p => p.id !== b.dataset.weg); schreib(ENTWURF, schein); zeichneQuoten(); zeichneSchein(); });
    el.querySelectorAll("[data-misli]").forEach(b => b.onclick = () => { schein.misli = +b.dataset.misli; schreib(ENTWURF, schein); zeichneSchein(); });
    const inp = $("koMisli");
    if (inp) inp.oninput = () => {
      schein.misli = inp.value; schreib(ENTWURF, schein);
      const sys = sysListe(schein.tipps, schein.system), kol = kolonen(schein.tipps, sys), v = KOLON * misli(kol);
      $("koMoegl").textContent = z2(hoechstGewinn(schein.tipps, sys, v));
      $("koGesamt").textContent = z2(v * kol);
      $("koPro").textContent = z2(v);
      $("koMinHinweis").hidden = !(misliRoh() > 0 && misliRoh() < minMisli(kol));
      el.querySelectorAll("[data-misli]").forEach(b => b.className = +b.dataset.misli === misli(kol) ? "on" : "sec");
    };
    el.querySelectorAll("[data-banko]").forEach(b => b.onclick = () => {
      const p = schein.tipps.find(x => x.id === b.dataset.banko);
      if (!p) return;
      if (!p.banko && frei(schein.tipps).length <= 1) { hinweis("Mindestens ein Spiel muss ohne Banko bleiben."); return; }
      p.banko = !p.banko;
      const fm = frei(schein.tipps).length;
      schein.system = (schein.system || []).filter(k => k <= fm);
      schreib(ENTWURF, schein); zeichneSchein();
    });
    el.querySelectorAll("[data-sys]").forEach(b => b.onclick = () => {
      const k = +b.dataset.sys, l = schein.system || [];
      schein.system = l.includes(k) ? l.filter(x => x !== k) : l.concat(k);
      schreib(ENTWURF, schein); zeichneSchein();
    });
    if ($("koSpeichern")) $("koSpeichern").onclick = speichern;
    if ($("koLeeren")) $("koLeeren").onclick = () => { schein.tipps = []; schreib(ENTWURF, schein); zeichneQuoten(); zeichneSchein(); };
  }

  // ---------- Liste der kommenden Spiele ----------
  // Nur Spiele, die noch nicht angepfiffen sind (angepfiffene kann man nicht mehr tippen, darum gar nicht erst zeigen)
  const offeneSpiele = () => SP.filter(g => !gesperrt(g));
  let LAENDER = [], TAGE = [];
  function filterAufbauen() {
    const fest = window.AKT_LAND, os = offeneSpiele().filter(g => !fest || g.land === fest);  // Länderseite: nur dieses Land
    LAENDER = fest ? [fest] : [...new Set(os.map(g => g.land))].sort((a, b) => a.localeCompare(b, "de"));
    TAGE = [...new Set(os.map(g => g.datum))].sort();
    $("koLand").innerHTML = (fest ? "" : `<option value="">Alle Länder</option>`) + LAENDER.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
    $("koTag").innerHTML = `<option value="">Alle Tage</option>` + TAGE.map(d => `<option value="${d}">${esc(tagName(d))}, ${dd(d)}</option>`).join("");
    if (!fest) try { const l = localStorage.getItem("fb-ko-land"); if (l && LAENDER.includes(l)) $("koLand").value = l; } catch (e) {}
    $("koLand").onchange = () => { try { localStorage.setItem("fb-ko-land", $("koLand").value); } catch (e) {} liste(); };
    $("koTag").onchange = liste;
  }
  function knopf(g, m, t, label) {
    const qq = quoteVon(g, m, t);
    if (!qq) return `<button class="qb" disabled><small>${label}</small><b>–</b></button>`;
    const an = schein.tipps.some(p => p.id === g.id && p.m === m && p.t === t);
    return `<button class="qb${an ? " on" : ""}" data-id="${esc(g.id)}" data-m="${m}" data-t="${t}"${gesperrt(g) ? " disabled" : ""}><small>${label}</small><b>${q(qq)}</b></button>`;
  }
  function liste() {
    const l = $("koLand").value, d = $("koTag").value;
    const sp = offeneSpiele().filter(g => (!l || g.land === l) && (!d || g.datum === d));
    const out = $("koOut");
    if (!offeneSpiele().length) { out.innerHTML = `<p class="warn"><span>Zurzeit gibt es keine kommenden Spiele mit Quoten. Die Liste wird jeden Morgen neu geladen.</span></p>`; return; }
    if (!sp.length) { out.innerHTML = `<p class="warn"><span>Für diese Auswahl gibt es keine Spiele.</span></p>`; return; }
    let h = "", tag = "", lg = "";
    sp.forEach(g => {
      if (g.datum !== tag) { tag = g.datum; lg = ""; h += `<h3 class="koTag">${esc(tagName(g.datum))}, ${dd(g.datum)}</h3>`; }
      const ligaKey = g.land + g.liga;
      if (ligaKey !== lg) { lg = ligaKey; h += `<div class="koLiga"><span>${esc(g.land)}</span> · ${esc(g.ligaName || g.liga + ". Liga")}</div>`; }
      const ahL = g.ah != null ? linie(g.ah) : "";
      h += `<div class="koSp${gesperrt(g) ? " zu" : ""}" data-sp="${esc(g.id)}">` +
        `<div class="koInfo" data-info="${esc(g.id)}" title="Archiv-Infos zeigen"><span class="koZeit">${esc(uhr(g)) || "–"}</span>` +
        `<span class="koTeams"><b>${esc(g.heim)}</b> <span class="muted">–</span> <b>${esc(g.gast)}</b>${gesperrt(g) ? ` <span class="koLaeuft"><span>angepfiffen</span></span>` : ""}</span>` +
        `<span class="koMehr"><span>+ Unterwetten</span> ℹ️</span></div>` +
        `<div class="koQ"><div class="qg"><span class="qt">1X2</span>${knopf(g, "1X2", "1", "1")}${knopf(g, "1X2", "X", "X")}${knopf(g, "1X2", "2", "2")}</div>` +
        (g.o25 ? `<div class="qg"><span class="qt">2,5</span>${knopf(g, "OU", "O", "<span>Über</span>")}${knopf(g, "OU", "U", "<span>Unter</span>")}</div>` : "") +
        (g.ah != null && g.ahH ? `<div class="qg"><span class="qt">AH</span>${knopf(g, "AH", "H", kurz(0) + " " + ahL)}${knopf(g, "AH", "A", kurz(1) + " " + linie(-g.ah))}</div>` : "") +
        `</div><div class="koDetail" hidden></div></div>`;
    });
    out.innerHTML = `<p class="muted"><b>${sp.length}</b> <span>Spiele</span> · <span>Quoten: Durchschnitt mehrerer Buchmacher</span> · <span>Stand</span> ${esc(K.stand ? new Date(K.stand).toLocaleString(lang(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "–")}</p>` + h;
    out.querySelectorAll(".qb[data-id]").forEach(b => b.onclick = () => tippen(b.dataset.id, b.dataset.m, b.dataset.t));
    out.querySelectorAll("[data-info]").forEach(b => b.onclick = () => detail(b.dataset.info));
  }
  function zeichneQuoten() {
    document.querySelectorAll("#koOut .qb[data-id]").forEach(b => b.classList.toggle("on", schein.tipps.some(p => p.id === b.dataset.id && p.m === b.dataset.m && p.t === b.dataset.t)));
  }

  // ---------- Archiv-Infos zu einem Spiel ----------
  const norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  function vereinNr(A, n) {
    let i = A.vereine.indexOf(n);
    if (i >= 0) return i;
    const x = norm(n);
    return A.vereine.findIndex(v => norm(v) === x);
  }
  async function detail(id) {
    const g = BYID[id], wrap = document.querySelector(`.koSp[data-sp="${CSS.escape(id)}"] .koDetail`);
    if (!g || !wrap) return;
    if (!wrap.hidden) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const roh = [g.q1, g.qX, g.q2].map(x => x ? 1 / x : 0), summe = roh.reduce((a, b) => a + b, 0);
    const pr = summe ? roh.map(x => x / summe * 100) : null;
    let kopf = pr ? `<p><span>Die Quoten bedeuten ungefähr</span>: <b>${esc(g.heim)}</b> ${pz(pr[0])} · <span>Unentschieden</span> ${pz(pr[1])} · <b>${esc(g.gast)}</b> ${pz(pr[2])}</p>` : "";
    if (g.schiri) kopf += `<p><span>Schiedsrichter</span>: <b>${esc(g.schiri)}</b></p>`;
    kopf = unterwetten(g) + kopf;
    wrap.innerHTML = kopf + `<p class="muted"><span>Archiv wird geladen …</span></p>`;
    knoepfeVerbinden(wrap);
    let A;
    try { A = await window.archivHolen(); } catch (e) { wrap.innerHTML = kopf + `<p class="warn"><span>Das Archiv konnte nicht geladen werden.</span></p>`; knoepfeVerbinden(wrap); return; }
    const S = A.s, hN = vereinNr(A, g.heim), gN = vereinNr(A, g.gast);
    const gr = on => on ? ` class="hit"` : "";
    const zeileSpiel = (i, sicht) => {
      const th = S.toreH[i], ta = S.toreA[i], r = th > ta ? 1 : th < ta ? 2 : 0, ue = th + ta > 2.5;
      let k = "";
      if (sicht != null) { const eig = S.heim[i] === sicht ? th : ta, geg = S.heim[i] === sicht ? ta : th; k = eig > geg ? "S" : eig < geg ? "N" : "U"; }
      const hz = S.htH[i] == null ? "–" : S.htH[i] + ":" + S.htA[i];
      return `<tr><td>${dd(S.datum[i])}</td><td class="l">${esc(A.vereine[S.heim[i]])}</td><td><b>${th}:${ta}</b></td><td class="muted">${hz}</td><td class="l">${esc(A.vereine[S.gast[i]])}</td>` +
        (sicht != null ? `<td><span class="fm fm${k}">${k}</span></td>` : "") +
        `<td${gr(r === 1 && S.quote1[i] != null)}>${q(S.quote1[i])}</td><td${gr(r === 0 && S.quoteX[i] != null)}>${q(S.quoteX[i])}</td><td${gr(r === 2 && S.quote2[i] != null)}>${q(S.quote2[i])}</td>` +
        `<td${gr(ue && S.o25[i] != null)}>${q(S.o25[i])}</td><td${gr(!ue && S.u25[i] != null)}>${q(S.u25[i])}</td></tr>`;
    };
    const kopfZeile = sicht => `<thead><tr><th>Datum</th><th class="l">Heim</th><th>Endstand</th><th>HZ</th><th class="l">Gast</th>${sicht ? "<th></th>" : ""}<th>1</th><th>X</th><th>2</th><th>Ü2,5</th><th>U2,5</th></tr></thead>`;
    let h = kopf;
    // 1) direkte Duelle
    const duelle = [];
    if (hN >= 0 && gN >= 0) for (let i = A.n - 1; i >= 0 && duelle.length < 6; i--) if ((S.heim[i] === hN && S.gast[i] === gN) || (S.heim[i] === gN && S.gast[i] === hN)) duelle.push(i);
    h += `<h4><span>Direkte Duelle</span></h4>`;
    if (!duelle.length) h += `<p class="muted"><span>Keine direkten Duelle im Archiv.</span></p>`;
    else {
      let sh = 0, u = 0, sg = 0;
      duelle.forEach(i => { const w = S.toreH[i] === S.toreA[i] ? 0 : (S.toreH[i] > S.toreA[i]) === (S.heim[i] === hN) ? 1 : 2; if (w === 1) sh++; else if (w === 2) sg++; else u++; });
      h += `<p class="muted">${esc(g.heim)} ${sh} · <span>Unentschieden</span> ${u} · ${esc(g.gast)} ${sg} (<span>letzte</span> ${duelle.length})</p>` +
        `<div class="tablewrap"><table>${kopfZeile(false)}<tbody>${duelle.map(i => zeileSpiel(i)).join("")}</tbody></table></div>`;
    }
    // 2) Form
    const form = (nr, name) => {
      if (nr < 0) return `<div><h4>${esc(name)}</h4><p class="muted"><span>Verein nicht im Archiv gefunden.</span></p></div>`;
      const l = [];
      for (let i = A.n - 1; i >= 0 && l.length < 6; i--) if (S.heim[i] === nr || S.gast[i] === nr) l.push(i);
      const tore = l.reduce((s, i) => s + S.toreH[i] + S.toreA[i], 0), ue = l.filter(i => S.toreH[i] + S.toreA[i] > 2.5).length;
      return `<div><h4>${esc(name)}: <span>letzte</span> ${l.length}</h4><p class="muted"><span>Ø Tore pro Spiel</span> ${z2(l.length ? tore / l.length : 0)} · <span>Über 2,5</span> ${ue}/${l.length}</p>` +
        `<div class="tablewrap"><table>${kopfZeile(true)}<tbody>${l.map(i => zeileSpiel(i, nr)).join("")}</tbody></table></div></div>`;
    };
    h += `<h4><span>Aktuelle Form</span></h4><p class="muted"><span>Grün = diese Quote ist eingetroffen.</span></p><div class="koForm">${form(hN, g.heim)}${form(gN, g.gast)}</div>`;
    h += statistik(A, S, hN, gN, g);
    // 3) Schiedsrichter-Werte
    if (g.schiri && A.schiris) {
      const sn = A.schiris.indexOf(g.schiri);
      if (sn >= 0) {
        let n = 0, t = 0, gelb = 0, ng = 0, hs = 0;
        for (let i = 0; i < A.n; i++) if (S.schiri[i] === sn) {
          n++; t += S.toreH[i] + S.toreA[i]; if (S.toreH[i] > S.toreA[i]) hs++;
          if (S.gelbH[i] != null) { gelb += S.gelbH[i] + S.gelbA[i]; ng++; }
        }
        if (n) h += `<h4><span>Schiedsrichter</span> ${esc(g.schiri)}</h4><p class="muted">${n} <span>Spiele</span> · <span>Ø Tore pro Spiel</span> ${z2(t / n)} · <span>Ø Gelbe Karten</span> ${ng ? z2(gelb / ng) : "–"} · <span>Heimsiege</span> ${pz(hs / n * 100)}</p>`;
      }
    }
    // 4) ähnliche Quoten in dieser Liga
    const ln = A.laender.indexOf(g.land);
    if (ln >= 0 && g.q1) {
      let n = 0, s1 = 0, sx = 0, s2 = 0, ue = 0;
      for (let i = 0; i < A.n; i++) {
        if (S.land[i] !== ln || S.liga[i] !== g.liga || S.quote1[i] == null || Math.abs(S.quote1[i] - g.q1) > 0.1) continue;
        n++; const a = S.toreH[i], b = S.toreA[i];
        if (a > b) s1++; else if (a < b) s2++; else sx++;
        if (a + b > 2.5) ue++;
      }
      if (n >= 20) h += `<h4><span>Ähnliche Quoten im Archiv</span></h4><p class="muted"><span>Spiele dieser Liga mit Heimquote</span> ${q(g.q1 - 0.1)}–${q(g.q1 + 0.1)}: <b>${n}</b>. ` +
        `<span>Ausgang</span>: 1 ${pz(s1 / n * 100)} · X ${pz(sx / n * 100)} · 2 ${pz(s2 / n * 100)} · <span>Über 2,5</span> ${pz(ue / n * 100)}` +
        (pr ? ` (<span>die Quote sagt für 1</span> ${pz(pr[0])})` : "") + `</p>`;
    }
    wrap.innerHTML = h;
    knoepfeVerbinden(wrap);
  }
  function knoepfeVerbinden(el) { el.querySelectorAll(".qb[data-id]").forEach(b => b.onclick = () => tippen(b.dataset.id, b.dataset.m, b.dataset.t)); }

  // Unterwetten eines Spiels (klickbar wie die Hauptquoten)
  function unterwetten(g) {
    const zeile = (titel, knoepfe, notiz) => `<div class="uwZeile"><div class="uwTitel"><span>${titel}</span>${notiz ? ` <small class="muted"><span>${notiz}</span></small>` : ""}</div><div class="uwK">${knoepfe}</div></div>`;
    let h = `<h4><span>Unterwetten</span></h4><div class="uw">`;
    h += zeile("1X2", knopf(g, "1X2", "1", "1") + knopf(g, "1X2", "X", "X") + knopf(g, "1X2", "2", "2"));
    if (g.dc1X) h += zeile("Doppelte Chance", knopf(g, "DC", "1X", "1X") + knopf(g, "DC", "12", "12") + knopf(g, "DC", "X2", "X2"), "berechnet");
    if (g.dnb1) h += zeile("Unentschieden = Einsatz zurück", knopf(g, "DNB", "1", "1") + knopf(g, "DNB", "2", "2"), "berechnet");
    if (g.o25) h += zeile("Über/Unter 2,5", knopf(g, "OU", "O", "<span>Über</span>") + knopf(g, "OU", "U", "<span>Unter</span>"));
    if (g.ah != null && g.ahH) h += zeile("Asian Handicap", knopf(g, "AH", "H", kurz(0) + " " + linie(g.ah)) + knopf(g, "AH", "A", kurz(1) + " " + linie(-g.ah)));
    h += g.bttsJ ? zeile("Beide Teams treffen", knopf(g, "BTTS", "J", "<span>Ja</span>") + knopf(g, "BTTS", "N", "<span>Nein</span>"))
      : zeile("Beide Teams treffen", `<span class="muted"><span>keine Quote</span></span>`);
    h += `</div><p class="muted uwNotiz"><span>„berechnet“ = aus den 1X2-Quoten ausgerechnet, keine echte Buchmacher-Quote. Mehr Unterwetten gibt es bei den kostenlosen Quellen leider nicht.</span></p>`;
    return h;
  }
  // Statistik für Unterwetten aus den letzten 10 Spielen beider Teams (Archiv)
  function statistik(A, S, hN, gN, g) {
    const letzte = nr => { const l = []; for (let i = A.n - 1; i >= 0 && l.length < 10; i--) if (S.heim[i] === nr || S.gast[i] === nr) l.push(i); return l; };
    const wert = (l, f) => { const v = l.map(f).filter(x => x != null); return v.length ? v : null; };
    const anteil = (l, f) => { const v = wert(l, f); return v ? pz(v.filter(Boolean).length / v.length * 100) : "–"; };
    const schnitt = (l, f) => { const v = wert(l, f); return v ? z2(v.reduce((a, b) => a + b, 0) / v.length) : "–"; };
    const spalte = nr => {
      if (nr < 0) return null;
      const l = letzte(nr), tor = i => S.toreH[i] + S.toreA[i];
      return [anteil(l, i => S.toreH[i] > 0 && S.toreA[i] > 0), anteil(l, i => tor(i) > 1.5), anteil(l, i => tor(i) > 2.5), anteil(l, i => tor(i) > 3.5),
              anteil(l, i => S.htH[i] == null ? null : S.htH[i] + S.htA[i] > 0.5), schnitt(l, i => S.eckenH[i] == null ? null : S.eckenH[i] + S.eckenA[i]),
              schnitt(l, i => S.gelbH[i] == null ? null : S.gelbH[i] + S.gelbA[i]), l.length];
    };
    const a = spalte(hN), b = spalte(gN);
    if (!a && !b) return "";
    const namen = ["Beide Teams treffen", "Über 1,5 Tore", "Über 2,5 Tore", "Über 3,5 Tore", "Tor in der 1. Halbzeit", "Ø Ecken pro Spiel", "Ø Gelbe Karten pro Spiel"];
    return `<h4><span>Unterwetten-Statistik</span> (<span>letzte</span> 10 <span>Spiele</span>)</h4><div class="tablewrap"><table><thead><tr><th class="l"></th><th>${esc(g.heim)}</th><th>${esc(g.gast)}</th></tr></thead><tbody>` +
      namen.map((n, i) => `<tr><td class="l"><span>${n}</span></td><td>${a ? a[i] : "–"}</td><td>${b ? b[i] : "–"}</td></tr>`).join("") + `</tbody></table></div>`;
  }

  // ---------- Meine Spielscheine ----------
  function auswerten(s) {
    let offenN = 0, neu = false;
    s.tipps.forEach(p => {
      if (p.fk == null) {
        const e = ergebnisFuer(p);
        if (e) { p.erg = e; p.fk = faktor(p, e[0], e[1]); neu = true; }
        else if (Date.now() > Date.parse(p.zeit || p.datum) + 10 * 864e5) { p.fk = 1; p.ausfall = true; neu = true; }  // kein Ergebnis nach 10 Tagen: zählt wie Quote 1,00
      }
      if (p.fk == null) offenN++;
    });
    const sys = sysListe(s.tipps, s.system), pro = s.proKolon || s.einsatz;
    // Kombinationen nur aus entschiedenen Tipps sind fertig; solche mit offenen Tipps können noch gewinnen,
    // wenn genug Tipps nicht verloren sind. Banko-Spiele stehen in jeder Kombination.
    const B = bankos(s.tipps), F = frei(s.tipps);
    const bOffen = B.some(p => p.fk == null), bVerloren = B.some(p => p.fk === 0);
    const bFaktor = bOffen ? 0 : B.reduce((x, p) => x * p.fk, 1);
    const fertig = F.filter(p => p.fk != null), nichtVerloren = F.filter(p => p.fk == null || p.fk > 0).length;
    const ef = esym(fertig.map(p => p.fk));
    const bisher = sys.reduce((x, k) => x + (ef[k] || 0), 0) * bFaktor * pro;
    const nochOffen = offenN > 0 && !bVerloren && sys.some(k => nichtVerloren >= k);
    const ausz = Math.round(bisher * 100) / 100;
    const status = nochOffen ? "offen" : ausz > s.einsatz + 1e-9 ? "gewonnen" : ausz <= 1e-9 ? "verloren" : Math.abs(ausz - s.einsatz) < 0.005 ? "zurück" : "teilweise";
    return { status, auszahlung: nochOffen ? null : ausz, bisher: ausz, neu, offenN };
  }
  let scheinFilter = "alle", loeschNr = null;
  function zeichneScheine() {
    const out = $("ssOut");
    if (!out) return;
    const alle = lies(SPEICHER, []);
    let geaendert = false;
    const info = alle.map(s => { const a = auswerten(s); if (a.neu) geaendert = true; return a; });
    if (geaendert) schreib(SPEICHER, alle);
    const fertig = info.filter(a => a.status !== "offen");
    const einsatzF = alle.reduce((s, x, i) => s + (info[i].status !== "offen" ? x.einsatz : 0), 0);
    const ausz = fertig.reduce((s, a) => s + a.auszahlung, 0), bilanz = ausz - einsatzF;
    const tile = (t, v, cls) => `<div class="tile"><div class="v${cls ? " " + cls : ""}">${v}</div><div class="muted"><span>${t}</span></div></div>`;
    let h = `<div class="tiles">` + tile("Scheine", alle.length) + tile("offen", info.filter(a => a.status === "offen").length) +
      tile("gewonnen", info.filter(a => a.status === "gewonnen").length) + tile("Einsatz (ausgewertet)", z2(einsatzF)) +
      tile("Auszahlung", z2(ausz)) + tile("Bilanz", (bilanz > 0 ? "+" : "") + z2(bilanz), bilanz > 0 ? "plus" : bilanz < 0 ? "minus" : "") + `</div>`;
    h += `<div class="row" style="margin:12px 0">${[["alle", "Alle"], ["offen", "Offen"], ["fertig", "Ausgewertet"]].map(([k, t]) => `<button class="${scheinFilter === k ? "on" : "sec"}" data-f="${k}">${t}</button>`).join("")}</div>`;
    if (!alle.length) h += `<p class="muted"><span>Noch keine Scheine. Gehe zu „Kommende Spiele“, klicke auf Quoten und speichere deinen ersten Schein.</span></p>`;
    alle.forEach((s, i) => {
      const a = info[i];
      if (scheinFilter === "offen" && a.status !== "offen") return;
      if (scheinFilter === "fertig" && a.status === "offen") return;
      const gq = gesamtQuote(s.tipps), sysT = systemText(s.tipps, s.system), pro = s.proKolon || s.einsatz;
      h += `<div class="schein st-${a.status === "zurück" ? "zurueck" : a.status}"><div class="schKopf"><b><span>Schein</span> #${s.nr}</b>` +
        `<span class="muted">${esc(new Date(s.erstellt).toLocaleString(lang(), { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }))}</span>` +
        (sysT ? `<span class="sysBadge">${sysT} · ${tz(kolonen(s.tipps, s.system))} <span>Kombinationen</span> × ${z2(pro)}</span>` : "") +
        (s.misli > 1 ? `<span class="sysBadge">${s.misli} <span>Mehrfach</span></span>` : "") +
        `<span class="badge"><span>${a.status}</span></span></div>` +
        `<div class="tablewrap"><table><thead><tr><th>Datum</th><th class="l">Spiel</th><th class="l">Tipp</th><th>Quote</th><th>Ergebnis</th><th></th></tr></thead><tbody>` +
        s.tipps.map(p => {
          const sym = p.fk == null ? "⏳" : p.ausfall ? "–" : p.fk === 0 ? "✘" : p.fk === 1 ? "↺" : p.fk < p.q ? "½✔" : "✔";
          return `<tr class="${p.fk == null ? "" : p.fk === 0 ? "tipNein" : "tipJa"}"><td>${dd(p.datum)}</td><td class="l">${esc(p.heim)} – ${esc(p.gast)}</td>` +
            `<td class="l">${tippText(p)}${p.banko ? ` <span class="bkTag">B</span>` : ""}</td><td>${z2(p.q)}</td><td>${p.erg ? `<b>${p.erg[0]}:${p.erg[1]}</b>` : p.ausfall ? `<span>kein Ergebnis</span>` : "–"}</td><td>${sym}</td></tr>`;
        }).join("") + `</tbody></table></div>` +
        `<div class="schFuss">${sysT ? "" : `<span><span>Gesamtquote</span> <b>${z2(gq)}</b></span>`}<span><span>Einsatz</span> <b>${z2(s.einsatz)}</b></span>` +
        (a.status === "offen" ? `<span><span>${sysT ? "Höchstgewinn (alle richtig)" : "Möglicher Gewinn"}</span> <b>${z2(hoechstGewinn(s.tipps, s.system, pro))}</b></span>` +
          (sysT && a.bisher > 0 ? `<span><span>bisher sicher</span> <b>${z2(a.bisher)}</b></span>` : "")
          : `<span><span>Auszahlung</span> <b>${z2(a.auszahlung)}</b></span>`) +
        `<button class="sec klein" data-del="${s.nr}">${loeschNr === s.nr ? "Wirklich löschen?" : "Löschen"}</button></div></div>`;
    });
    if (alle.length) h += `<div class="row" style="margin-top:12px"><button class="sec" id="ssAlleWeg">${loeschNr === "alle" ? "Wirklich alle löschen?" : "Alle Scheine löschen"}</button></div>`;
    out.innerHTML = h;
    out.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { scheinFilter = b.dataset.f; zeichneScheine(); });
    out.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      const nr = +b.dataset.del;
      if (loeschNr !== nr) { loeschNr = nr; zeichneScheine(); return; }
      loeschNr = null; schreib(SPEICHER, lies(SPEICHER, []).filter(s => s.nr !== nr)); zeichneScheine();
    });
    if ($("ssAlleWeg")) $("ssAlleWeg").onclick = () => {
      if (loeschNr !== "alle") { loeschNr = "alle"; zeichneScheine(); return; }
      loeschNr = null; schreib(SPEICHER, []); zeichneScheine();
    };
  }

  window.kommendeLand = () => { filterAufbauen(); liste(); };
  filterAufbauen();
  liste();
  zeichneSchein();
  zeichneScheine();
  document.querySelectorAll('#side [data-go="scheine"]').forEach(b => b.addEventListener("click", () => { loeschNr = null; zeichneScheine(); }));
  // Wochentage und Uhrzeiten in der gewählten Sprache
  // Sprache wird erst nach dem Laden gesetzt: dann Wochentage/Uhrzeiten einmal in dieser Sprache neu zeichnen
  document.addEventListener("DOMContentLoaded", () => { const l = $("koLand").value; filterAufbauen(); $("koLand").value = l; liste(); zeichneScheine(); });
  document.addEventListener("click", e => {
    if (!e.target.closest || !e.target.closest(".langbtn")) return;
    const l = $("koLand").value, d = $("koTag").value;
    filterAufbauen(); $("koLand").value = l; $("koTag").value = d; liste(); zeichneScheine();
  });
  // PC: Spielschein nie über den Kopf ziehen (dort liegen Anleitung und Sprachknöpfe)
  function scheinHoehe() {
    const el = $("koSchein"), kopf = document.querySelector("header");
    if (!el) return;
    if (window.innerWidth <= 800 || !kopf) { el.style.maxHeight = ""; return; }
    const oben = Math.max(20, kopf.getBoundingClientRect().bottom + 12);
    el.style.maxHeight = Math.max(160, window.innerHeight - oben - 18) + "px";
  }
  window.addEventListener("scroll", scheinHoehe, { passive: true });
  window.addEventListener("resize", scheinHoehe);
  document.addEventListener("DOMContentLoaded", scheinHoehe);
  scheinHoehe();
})();
