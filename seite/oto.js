// Seite „Oto-Kupon“: automatische Übungs-Scheine (Spielgeld) mit Kasse, Beweis und Lern-Matrix. Daten: window.OTO (skripte/oto_kupon.py)
(function () {
  "use strict";
  const O = window.OTO, $ = id => document.getElementById(id), out = $("otOut");
  if (!out) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  if (!O) { out.innerHTML = `<p class="empty">Zurzeit keine Daten für den Oto-Kupon.</p>`; return; }
  const z0 = v => Math.round(v).toLocaleString("de-DE"), z2 = v => Number(v).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const z1 = v => Number(v).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const vz = (v, f) => { const x = f(Math.abs(v)); return /[1-9]/.test(x) ? (v < 0 ? "−" : "+") + x : x; };
  const farbe = (v, f) => `<span class="${v > 0 ? "otPlus" : v < 0 ? "otMinus" : ""}">${vz(v, f)}</span>`;
  const dd = d => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
  const lang = () => document.documentElement.lang || "de";
  const uhr = z => z ? new Date(z).toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" }) : "";
  const ART = { "1X2": "Heimsieg, Unentschieden, Gastsieg", OU: "Tore im Spiel", BTTS: "Beide Teams treffen", H1: "Tore 1. Halbzeit", H2: "Tore 2. Halbzeit", HR: "Ergebnis 1. Halbzeit", EC: "Ecken" };
  const sp = s => `<span>${s}</span>`;
  const linie = v => String(v).replace(".", ",");
  function tipp(x) {
    if (x.m === "1X2" || x.m === "HR") return x.t === "1" ? "1 (<span>Heim</span>)" : x.t === "X" ? "X (<span>Unentschieden</span>)" : "2 (<span>Gast</span>)";
    if (x.m === "BTTS") return sp(x.t === "J" ? "Ja" : "Nein");
    if (x.l === 0.5) return sp(x.t === "O" ? "Mindestens 1 Tor" : "Kein Tor");
    return `${sp(x.t === "O" ? "Über" : "Unter")} ${linie(x.l)}`;
  }
  const tab = (kopf, zeilen) => `<div class="tablewrap"><table><thead><tr>${kopf.map((k, i) => `<th${i ? "" : ' class="l"'}>${k}</th>`).join("")}</tr></thead><tbody>${zeilen.join("")}</tbody></table></div>`;
  const kachel = (v, l) => `<div class="tile"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  const geld = b => `<td>${farbe(b.zurueck - b.einsatz, z0)}</td><td>${z0(b.einsatz)}</td><td>${z0(b.zurueck)}</td><td>${b.scheine}</td><td>${b.gew}</td>`;
  const GELD = ["Plus / Minus", "Eingesetzt", "Zurückbekommen", "Scheine", "Gewonnen"];

  function kasse(B) {
    const k = B.kasse;
    let h = `<div class="tiles">${kachel(z0(k.einsatz), "Eingesetzt")}${kachel(z0(k.zurueck), "Zurückbekommen")}${kachel(farbe(k.zurueck - k.einsatz, z0), "Plus / Minus")}` +
      kachel(`${k.gew} <small>/ ${z0(k.scheine)}</small>`, "Scheine gewonnen") + `</div>`;
    if (!k.scheine) return `<h3>Kasse</h3>` + h + `<p class="empty">Noch kein Schein abgerechnet.</p>`;
    h = `<h3>Kasse</h3>` + h;
    h += `<h3>Welche Schein-Größe läuft am besten?</h3>` + tab(["Spiele pro Schein"].concat(GELD), B.groessen.map(b => `<tr><td class="l">${b.n}</td>${geld(b)}</tr>`));
    return h;
  }
  function beweis(B) {
    const g = B.beweis.gesamt;
    if (!g.n) return "";
    const ecken = B.beweis.markt.find(b => b.k === "EC");
    const zeile = (n, b, fett) => `<tr${fett ? ' style="font-weight:800"' : ""}><td class="l">${n}</td><td>${z0(b.n)}</td><td>${z0(b.ok)} (${Math.round(100 * b.ok / b.n)} %)</td><td>${z0(b.pm)} (${Math.round(100 * b.pm / b.n)} %)</td>` +
      `<td>${farbe(b.ok - b.pm, z0)}</td><td>${z1(100 * b.zurueck / b.n)}</td></tr>`;
    const urteil = g => g.n >= 100 && g.z >= 2 ? "✅ Mehr Treffer als erwartet. Das ist kaum noch Zufall." : g.n >= 100 && g.z <= -2 ? "❌ Weniger Treffer als erwartet. Die Statistik hilft hier bisher nicht." : "⏳ Noch nicht bewiesen: Der Unterschied kann Zufall sein.";
    return `<h3>Beweis: Kann unsere Statistik Spiele vorhersagen?</h3><p>${sp("Tore und Ergebnisse, verglichen mit den Buchmachern:")} <b>${sp(urteil(B.beweis.tore))}</b></p>` +
      (ecken ? `<p>${sp("Ecken, verglichen mit dem Liga-Durchschnitt:")} <b>${sp(urteil(ecken))}</b></p>` : "") +
      `<p class="muted">Hier zählt jeder Tipp einzeln, auch wenn der Schein verloren ging. „Erwartet“ = so viele Treffer wären es ohne unsere Statistik (nach den Quoten, bei Ecken nach dem Liga-Durchschnitt).</p>` +
      tab(["Wettart", "Tipps", "Treffer", "Erwartet", "Mehr Treffer", "Zurück je 100 Lira"], [zeile("Alle Tipps", g, true)].concat(B.beweis.markt.map(b => zeile(ART[b.k], b)))) +
      `<p class="muted">Mehr Treffer heißt noch nicht Gewinn: Der Buchmacher behält bei jedem Tipp einen Anteil.</p>`;
  }
  function matrix() {
    const M = {};
    (O.matrix || []).forEach(z => { M[z.m + z.s] = z; });
    const zelle = z => !z || z.n < 30 ? `<td class="muted">–</td>` : `<td style="background:rgba(174,225,36,${(z.v * 0.75).toFixed(2)})"><b>${Math.round(z.v * 100)} %</b><br><small>${z.n.toLocaleString("de-DE")} ${sp("geprüft")}<br>${sp("Mehr Treffer")}: ${vz(100 * (z.ok - z.pm) / z.n, z1)} %</small></td>`;
    return `<h3>Lern-Matrix</h3><p class="muted">Nach jedem Spiel prüft das Programm alle möglichen Tipps. Je Wettart lernt es, wie sehr es unserer Statistik glauben darf. Start war 50 %. Die nächsten Scheine benutzen diese Werte.</p>` +
      tab(["Wettart", `${sp("Vertrauen")}: ${sp("normale Quote")}`, `${sp("Vertrauen")}: ${sp("hohe Quote")}`], Object.keys(ART).map(m => `<tr><td class="l">${ART[m]}</td>${zelle(M[m + "s"])}${zelle(M[m + "r"])}</tr>`));
  }
  // Ein Schein wie ein gespielter Wettschein: jedes Spiel mit Wettart, Tipp, Quote und Ergebnis, unten Einsatz und Gewinn
  function schein(s, i, tag) {
    const istSys = s.sys.length > 1 || s.sys[0] < s.n, quote = s.legs.reduce((a, x) => a * (x.ok === -1 ? 1 : x.q), 1), richtig = s.legs.filter(x => x.ok === 1).length, fertig = s.legs.filter(x => x.ok != null).length;
    const [kl, st] = !s.st ? ["o", "Läuft noch"] : s.st === "g" ? ["g", "Schein gewonnen"] : s.st === "t" ? ["t", "Teilweise zurück"] : ["v", "Verloren"];
    const erg = x => {
      if (!x.erg) return `<span class="btWart">${sp(x.ok === -1 ? "Ausgefallen, zählt mit 1,00" : "Ergebnis folgt")}</span>`;
      const e = x.erg;
      return `<b class="btErg">${e[0]}:${e[1]}</b>` + (e[2] != null ? ` <small>(${sp("HZ")} ${e[2]}:${e[3]})</small>` : "") + (e[4] != null ? ` <small>· ${e[4]} ${sp("Ecken")}</small>` : "");
    };
    const zeile = (n, v, k) => `<div class="btZ${k || ""}">${sp(n)}<b>${v}</b></div>`;
    return `<article class="bt bt-${kl}"><header><div><b>${sp("Schein")} ${tag.slice(8, 10)}${tag.slice(5, 7)}${tag.slice(2, 4)}-${i + 1}</b><small>${s.n} ${sp("Spiele")} · ${istSys ? `${sp("System")} ${s.sys.length > 1 ? s.sys[0] + "–" : s.sys[0] + "/"}${s.n}` : sp("Kombi")}</small></div><span class="btSt">${st}</span></header>` +
      `<ol>` + s.legs.map(x => `<li class="${x.ok === 1 ? "ja" : x.ok === 0 ? "nein" : ""}"><span class="btH">${x.ok === 1 ? "✓" : x.ok === 0 ? "✗" : x.ok === -1 ? "↩" : "•"}</span><div>` +
        `<small class="muted">${x.datum.slice(8, 10)}.${x.datum.slice(5, 7)}. ${esc(uhr(x.zeit))} · ${sp(esc(x.land))} · ${esc(x.liga)}</small><div class="btM"><b>${esc(x.heim)} – ${esc(x.gast)}</b></div>` +
        `<div class="btT">${sp(ART[x.m])}: <b>${tipp(x)}</b></div><div class="btR">${erg(x)}</div></div><span class="btQ">${x.echt ? "" : "≈ "}${z2(x.q)}</span></li>`).join("") + `</ol><footer>` +
      (istSys ? "" : zeile("Gesamtquote", z2(quote))) + zeile("Richtige Tipps", `${richtig} / ${s.n}${fertig < s.n ? ` <small>(${s.n - fertig} ${sp("offen")})</small>` : ""}`) +
      (istSys ? zeile("Kombinationen", z0(s.kol)) + zeile("Einsatz pro Kombination", z2(s.e / s.kol)) : "") +
      zeile("Einsatz", z2(s.e) + " ₺") +
      (s.st ? zeile("Auszahlung", z2(s.aus) + " ₺") + zeile("Plus / Minus", farbe(s.aus - s.e, z2) + " ₺", " btG") : (s.ch ? zeile("Chance, dass alles stimmt", `1 : ${z0(1 / s.ch)}`) : "") + zeile("Höchstgewinn (alle richtig)", z2(s.max) + " ₺", " btG")) + `</footer></article>`;
  }
  function spieltag(t, auf) {
    const fertig = t.s.filter(s => s.st), plus = fertig.reduce((a, s) => a + s.aus - s.e, 0);
    return `<details class="otTag"${auf ? " open" : ""}><summary><b>${dd(t.d)}</b> <span>${t.s.length} ${sp("Scheine")}</span> <span>${fertig.length ? farbe(plus, z0) + " ₺" : sp("Läuft noch")}</span></summary>` +
      `<p class="muted" style="margin:6px 0">${sp("Festgeschrieben")}: ${esc(new Date(t.fest).toLocaleString(lang(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p><div class="btGitter">${t.s.map((s, i) => schein(s, i, t.d)).join("")}</div></details>`;
  }
  // Berichte je Woche und Monat (skripte/oto_kupon.py: berichte)
  const GRUND = { markt: "Quote stieg vor dem Spiel", rot: "Rote Karte", spaet: "Zur Pause richtig, dann gedreht", knapp: "Ein Tor oder eine Ecke fehlte", pech: "Mehr Torschüsse, trotzdem verloren",
    favorit: "Favorit hat enttäuscht", risiko: "Normales Risiko der Quote" };
  function berichte(B) {
    const monat = m => { try { return new Date(m + "-15T12:00:00").toLocaleDateString(lang(), { month: "long", year: "numeric" }); } catch (e) { return m; } };
    const ende = d => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 6); return x.toISOString().slice(0, 10); };
    const zl = (n, b) => `<tr><td class="l">${n}</td><td>${farbe(b.s.zurueck - b.s.einsatz, z0)}</td><td>${z0(b.s.einsatz)}</td><td>${b.s.gew} / ${b.s.scheine}</td><td>${b.ok} / ${b.n}</td><td>${z0(b.pm)}</td></tr>`;
    const kopf = n => [n, "Plus / Minus", "Eingesetzt", "Scheine gewonnen", "Richtige Tipps", "Erwartet"];
    return `<h3>Wochenberichte</h3>` + tab(kopf("Woche"), B.wochen.map(b => zl(`${dd(b.k).slice(0, 6)}–${dd(ende(b.k))}`, b))) +
      `<h3>Monatsberichte</h3>` + tab(kopf("Monat"), B.monate.map(b => zl(esc(monat(b.k)), b)));
  }
  function gruende(g) {
    const arten = Object.keys(ART).filter(m => g.gruende[m]), codes = Object.keys(GRUND), summe = c => arten.reduce((a, m) => a + (g.gruende[m][c] || 0), 0);
    if (!arten.length) return `<h3>Warum haben wir verloren?</h3><p class="empty">Noch keine verlorenen Tipps ausgewertet.</p>`;
    const alle = codes.reduce((a, c) => a + summe(c), 0), zl = (n, f, t) => `<tr${t ? ' style="font-weight:800"' : ""}><td class="l">${n}</td>` + codes.map(c => `<td>${f(c) || "–"}</td>`).join("") + `</tr>`;
    return `<h3>Warum haben wir verloren?</h3><p class="muted">Nach jedem Spiel sucht das Programm den wahrscheinlichsten Grund für jeden falschen Tipp und speichert ihn dauerhaft.</p>` +
      tab(["Wettart"].concat(codes.map(c => GRUND[c])), [zl("Alle Tipps", c => summe(c) && `${summe(c)} (${Math.round(100 * summe(c) / alle)} %)`, 1)].concat(arten.map(m => zl(ART[m], c => g.gruende[m][c])))) +
      (g.zu ? `<p>${sp("Unsere Quote verglichen mit der Schlussquote:")} <b>${vz(g.zu[1], z1)} %</b> <small>(${z0(g.zu[0])} ${sp("Tipps")})</small></p><p class="muted">Plus heißt: Wir waren früher dran als der Markt. Das ist das beste Zeichen für gute Tipps.</p>` : "");
  }
  function schema() {
    const S = O.schema || [], w = O.wLive || {};
    if (!S.length || !S[0].n) return "";
    const N = { 0: "Kombi: alles muss stimmen (unsere Scheine)", 1: "Einzel", 2: "2er-System", 3: "3er-System", 4: "4er-System" };
    const zl = (n, e, r, plus, g3, k) => `<tr><td class="l">${n}</td><td>${z1(100 * r / e)}</td><td>${plus} / ${k}</td><td>${g3}</td></tr>`;
    return `<h3>Spielschema: Welche Spielweise wäre besser?</h3><p class="muted">Dieselben Tipps, anders gespielt. Nur zum Vergleich, nicht in der Kasse.</p>` +
      tab(["Spielweise", "Zurück je 100 Lira", "Im Plus", "Mindestens 300 Lira Gewinn"], S.filter(x => x.n).map(x => zl(sp(N[x.k]), 100 * x.n, x.zurueck, x.plus, x.g300, x.n))
        .concat(w.scheine ? [zl(sp("Wert-Formel: Einzelwetten mit bester Quote"), w.einsatz, w.zurueck, w.gew, "–", w.scheine)] : []));
  }

  // Simulation: rechnet alle möglichen Ausgänge durch. Auszahlung je Ausgang mit betlib (MIT), danach zufällig gespielte Monate
  const SIM = { n: 5, q: 2.75, v: -8 };
  function simulation() {
    const { n, q, v } = SIM, p = Math.min(0.99, (1 + v / 100) / q), L = window.BETLIB, zeilen = [];
    for (const k of [1, 2, 3, 4, n].filter((k, i, a) => k <= n && a.indexOf(k) === i)) {
      const wette = new L.Bet(["single", "double", "treble"][k - 1] || "accumulator:" + k, 1), aus = [];
      for (let r = 0; r <= n; r++) {      // r Tipps richtig
        const e = wette.settle(Array.from({ length: n }, (_, i) => i < r ? new L.WinSelection({ winOdds: q }) : new L.LoseSelection()));
        let c = 1;
        for (let i = 0; i < r; i++) c = c * (n - i) / (i + 1);
        aus.push([c * p ** r * (1 - p) ** (n - r), 100 * e.totalReturn() / e.totalStake()]);
      }
      const m = [];
      for (let t = 0; t < 2000; t++) {
        let s = 0;
        for (let i = 0; i < 100; i++) { let z = Math.random(), j = 0; while (j < n && z >= aus[j][0]) z -= aus[j++][0]; s += aus[j][1] - 100; }
        m.push(s);
      }
      m.sort((a, b) => a - b);
      const w = f => 100 * aus.reduce((a, x) => a + (f(x[1]) ? x[0] : 0), 0), pr = x => x && x < 0.1 ? "< 0,1 %" : z1(x) + " %";
      zeilen.push(`<tr><td class="l">${k === n ? sp("Kombi") : k === 1 ? sp("Einzel") : `${k}${sp("er-System")}`}</td><td>${z1(aus.reduce((a, x) => a + x[0] * x[1], 0))}</td><td>${pr(w(x => x > 100))}</td><td>${pr(w(x => x >= 400))}</td><td>${z0(aus[n][1])}</td>` +
        `<td>${farbe(m[100], z0)}</td><td>${farbe(m[1000], z0)}</td><td>${farbe(m[1900], z0)}</td></tr>`);
    }
    return tab(["Spielweise", "Zurück je 100 Lira", "Im Plus", "Mindestens 300 Lira Gewinn", "Alles richtig", "100 Scheine: schlecht", "100 Scheine: normal", "100 Scheine: gut"], zeilen);
  }
  function simBox() {
    const wahl = (id, l, w) => `<select id="${id}">${l.map(([v, t]) => `<option value="${v}"${v === w ? " selected" : ""}>${t}</option>`).join("")}</select>`;
    return `<h3>Simulation: Einzel, System oder Kombi?</h3><p class="muted">Wähle Spiele und Quote. Das Programm rechnet alle Ausgänge durch und spielt 2.000-mal je 100 Scheine zu 100 Lira.</p><div class="group" style="flex-wrap:wrap;gap:10px;margin:8px 0">` +
      `<label>${sp("Spiele pro Schein")} ${wahl("otSn", Array.from({ length: 10 }, (_, i) => [i + 2, i + 2]), SIM.n)}</label><label>${sp("Quote je Spiel")} ${wahl("otSq", [1.6, 1.8, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 5].map(x => [x, z2(x)]), SIM.q)}</label>` +
      `<label>${sp("Vorteil je Tipp")} ${wahl("otSv", [[-8, "−8 % (Unterwetten)"], [-5, "−5 % (normaler Buchmacher)"], [0, "0 % (faire Quote)"], [2, "+2 % (Wert-Formel)"], [5, "+5 %"]], SIM.v)}</label></div><div id="otSim">${simulation()}</div>` +
      `<p class="muted" style="font-size:12px">„Schlecht“ und „gut“: Nur 5 von 100 Versuchen waren noch schlechter oder noch besser. Rechner: betlib von GitHub (MIT-Lizenz).</p>`;
  }

  function zeigen() {
    const L = O.live, T = (O.tage || []).filter(t => t.s.length);
    let h = T.length ? `<h3>Gespielte Scheine</h3>` + T.map((t, i) => spieltag(t, !i)).join("") : `<p class="warn"><span>Noch keine Scheine. Die ersten kommen für den 01.01.2027.</span></p>`;
    if (L) h += kasse(L) + (T.length ? berichte(O.berichte) + beweis(L) + gruende(O.berichte.gesamt) : "") + schema();
    out.innerHTML = h + simBox() + matrix() + `<h3>Regeln und Änderungen</h3><ul>${(O.regeln || []).map(x => `<li><b>${dd(x.d)}</b> ${sp(esc(x.t))}</li>`).join("")}</ul>` +
      `<p class="muted" style="font-size:12px">≈ = geschätzte Quote. Für Halbzeiten, Ecken und einige Tor-Wetten gibt es keine kostenlosen echten Quoten. Wir schätzen sie vorsichtig, mit 8 % Abzug für den Buchmacher.</p>`;
    [["otSn", "n"], ["otSq", "q"], ["otSv", "v"]].forEach(([id, k]) => $(id).onchange = e => { SIM[k] = +e.target.value; $("otSim").innerHTML = simulation(); });
  }
  zeigen();
  new MutationObserver(zeigen).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
