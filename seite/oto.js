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
  const ART = { "1X2": "Heimsieg, Unentschieden, Gastsieg", OU: "Tore im Spiel", BTTS: "Beide Teams treffen", H1: "Tore 1. Halbzeit", H2: "Tore 2. Halbzeit", HR: "Ergebnis 1. Halbzeit", HF: "Halbzeit / Ende", EC: "Ecken" };
  const sp = s => `<span>${s}</span>`;
  const linie = v => String(v).replace(".", ",");
  function tipp(x) {
    if (x.m === "1X2" || x.m === "HR") return x.t === "1" ? "1 (<span>Heim</span>)" : x.t === "X" ? "X (<span>Unentschieden</span>)" : "2 (<span>Gast</span>)";
    if (x.m === "HF") return x.t.replace("/", " / ");
    if (x.m === "BTTS") return sp(x.t === "J" ? "Ja" : "Nein");
    if (x.l === 0.5) return sp(x.t === "O" ? "Mindestens 1 Tor" : "Kein Tor");
    return `${sp(x.t === "O" ? "Über" : "Unter")} ${linie(x.l)}`;
  }
  const tab = (kopf, zeilen) => `<div class="tablewrap"><table><thead><tr>${kopf.map((k, i) => `<th${i ? "" : ' class="l"'}>${k}</th>`).join("")}</tr></thead><tbody>${zeilen.join("")}</tbody></table></div>`;
  const kachel = (v, l) => `<div class="tile"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  const geld = b => `<td>${farbe(b.zurueck - b.einsatz, z0)}</td><td>${z0(b.einsatz)}</td><td>${z0(b.zurueck)}</td><td>${b.scheine}</td><td>${b.gew}</td>`;
  const GELD = ["Plus / Minus", "Eingesetzt", "Zurückbekommen", "Scheine", "Gewonnen"];

  const STRAT = { S1: "Strategie 1: 2 bis 11 Spiele", S2: "Strategie 2: Kernspiele", S3: "Strategie 3: Zwei Bankos" };
  function kasse(B) {
    const k = B.kasse;
    let h = `<div class="tiles">${kachel(z0(k.einsatz), "Eingesetzt")}${kachel(z0(k.zurueck), "Zurückbekommen")}${kachel(farbe(k.zurueck - k.einsatz, z0), "Plus / Minus")}` +
      kachel(`${k.gew} <small>/ ${z0(k.scheine)}</small>`, "Scheine gewonnen") + (k.scheine ? kachel("≈ " + z0(k.iddaa), "Zurück bei iddaa (geschätzt)") : "") + `</div>`;
    if (!k.scheine) return `<h3>Kasse</h3>` + h + `<p class="empty">Noch kein Schein abgerechnet.</p>`;
    h = `<h3>Kasse</h3>` + h;
    h += `<h3>Welche Schein-Größe läuft am besten?</h3>` + tab(["Spiele pro Schein"].concat(GELD), B.groessen.map(b => `<tr><td class="l">${b.n}</td>${geld(b)}</tr>`));
    if (B.strategien && B.strategien.length) h += `<h3>Welche Strategie läuft am besten?</h3>` + tab(["Strategie"].concat(GELD), B.strategien.map(b => `<tr><td class="l">${sp(STRAT[b.k] || b.k)}</td>${geld(b)}</tr>`));
    if (B.rollen && B.rollen.length) h += `<h3>Welche Rolle im Schema läuft am besten?</h3>` + tab(["Rolle"].concat(GELD), B.rollen.map(b => `<tr><td class="l">${sp(ROLLE[b.r])}</td>${geld(b)}</tr>`));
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
  // Warum dieser Tipp? Zahlen von vor dem Spiel (t.k = Kernspiele des Tages), danach auch, was passiert ist
  const ROLLE = { S: "Sicher", L: "Groß", N: "Unterwetten", M: "Mittel", R: "Riskant", J: "Joker", alt: "Alte Regel (nur 01.01.2027)" };
  const RTEXT = { S: "Nur Siege der Favoriten, immer anders gepaart. So kommt auch etwas zurück, wenn ein Spiel schiefgeht.", L: "Beide Bankos und weitere Favoriten auf einem Schein. Gewinnt seltener, zahlt aber mehr.", N: "Beide Bankos, dazu Unterwetten wie Tore, Ecken oder die Halbzeit.", M: "Zwei Favoriten gewinnen, ein Spiel endet unentschieden.", R: "Zwei Favoriten gewinnen, ein Spiel bringt eine Überraschung zwischen Halbzeit und Ende.", J: "Der Joker: zwei Favoriten und eine sehr hohe Quote. Er klappt selten, zahlt dann aber viel." };
  const TTEXT = { G: "Grundtipp: Sieg des Favoriten.", X: "Absicherung: Der Favorit gewinnt nicht, es wird unentschieden.", U: "Überraschung: von drei möglichen Wendungen die wahrscheinlichste.", J: "Joker: Der Gegner führt zur Pause, am Ende steht es unentschieden.",
    T: "Unterwette: Tore im Spiel, nach den Quoten der Buchmacher.", E: "Unterwette: Ecken, nach den Werten beider Vereine.", H: "Unterwette: Der Favorit führt zur Pause." };
  const SIGNAL = { 2: "Großer Verein gegen kleineren", 1: "Großer Verein gegen großen", 0: "Klarer Favorit" };
  const pz = p => z1(100 * p) + " %";
  function warum(s, t) {
    if (!s.r || !t.k) return "";
    return `<details class="btW"><summary>${sp("Warum dieser Schein?")}</summary><p>${sp(RTEXT[s.r])}</p><ul>` + s.legs.map(x => {
      const nachher = x.ok === 1 ? "✓ " + sp("Der Tipp war richtig.") : x.ok === 0 ? "✗ " + sp("Falsch, wahrscheinlicher Grund:") + " " + sp(GRUND[x.g] || GRUND.risiko) : "";
      return `<li><b>${esc(x.heim)} – ${esc(x.gast)}: ${tipp(x)}</b><br>${sp(TTEXT[x.r])} ${sp("Unsere Chance:")} <b>${pz(x.p)}</b>. ` +
        (x.echt ? `${sp("Nach den Quoten:")} ${pz(x.pm)}. ${sp("Quote echt:")} ${z2(x.q)}.` : `${sp("Quote geschätzt:")} ≈ ${z2(x.q)}.`) + (nachher ? `<br>${nachher}` : "") + `</li>`;
    }).join("") + `</ul></details>`;
  }
  // Alle durchgerechneten Wettarten je Kernspiel (k.w) und ob sie auf einem Schein stehen
  const WARUM = { "1X2": "Grundtipp des Tages: die einzige Wettart, die im Test fast ohne Verlust lief.", HR: "Auf Scheinen mit Unterwetten: Der Favorit führt zur Pause.", HF: "Wahrscheinlichster Verlauf. Auf die Scheine kommen seltene Wendungen mit hoher Quote.",
    OU: "Auf Scheinen mit Unterwetten, weil es echte Quoten gibt.", EC: "Auf Scheinen mit Unterwetten: Bei Ecken weiß unsere Statistik etwas mehr als der Durchschnitt.", H1: "Nur gerechnet: kein Vorteil im Test, Quote nur geschätzt.", H2: "Nur gerechnet: kein Vorteil im Test, Quote nur geschätzt.", BTTS: "Nur gerechnet: kein Vorteil im Test, Quote nur geschätzt." };
  function geprueft(t) {
    if (!t.k[0].w) return "";
    const gleich = (a, b) => a.m === b.m && a.l === b.l && a.t === b.t;
    return `<h4>${sp("Alle geprüften Wetten je Kernspiel")}</h4>` + t.k.map((k, i) => {
      const legs = t.s.map((s, n) => [n + 1, s.legs.find(x => x.heim === k.heim && x.land === k.land)]).filter(x => x[1]);
      const mehr = legs.map(x => x[1]).filter((x, j, a) => !k.w.some(w => gleich(w, x)) && a.findIndex(y => gleich(x, y)) === j);
      return `<details class="btW"><summary>${esc(k.heim)} – ${esc(k.gast)}${i < 2 ? " · " + sp("Banko") : ""}</summary>` + tab(["Wettart", "Tipp", "Chance", "Quote", "Auf Schein", "Warum"], k.w.concat(mehr).map(w => {
        const n = legs.filter(x => gleich(x[1], w)).map(x => x[0]), extra = mehr.includes(w);
        return `<tr><td class="l">${sp(ART[w.m])}</td><td>${n.length ? `<b>${tipp(w)}</b>` : tipp(w)}</td><td>${pz(w.p)}</td><td>${w.echt ? "" : "≈ "}${z2(w.q)}</td><td>${n.join(", ") || "–"}</td>` +
          `<td class="l">${sp(extra ? TTEXT[w.r] : !n.length && w.m !== "HF" && !/^Nur/.test(WARUM[w.m]) ? "Heute nur gerechnet: Hier steht ein anderer Tipp auf den Scheinen." : WARUM[w.m])}</td></tr>`;
      })) + `</details>`;
    }).join("");
  }
  function arten() {
    const A = O.arten || [];
    if (!A.length) return "";
    return `<h3>Welche Wettarten prüfen wir?</h3><p class="muted">Für jedes Kernspiel rechnet das Programm alle diese Wetten durch. Die Zahlen zeigen, was der beste Tipp in alten Spielen je 100 Lira zurückgebracht hätte, in zwei getrennten Zeiträumen.</p>` +
      tab(["Wettart", "Auf den Scheinen?", "2022 bis 2024", "2025 und 2026", "Quoten"], A.map(a => `<tr><td class="l">${sp(ART[a.m])}</td><td>${sp(a.s ? "Ja" : "Nur gerechnet")}</td><td>${z1(a.a)}</td><td>${z1(a.b)}</td><td>${sp(a.m === "1X2" ? "echt" : a.m === "OU" ? "meist echt" : "geschätzt")}</td></tr>`)) +
      `<p class="muted">Noch nicht möglich, weil Daten oder Quoten fehlen: Karten, Torschützen, genaues Ergebnis, Aufstellungen und Verletzte.</p>`;
  }
  function kern(t) {
    if (!t.k || !t.k.length) return "";
    const form = f => esc(f.f.split("").map(c => ({ S: "✓", U: "–", N: "✗" }[c])).join(" "));
    return `<h4>${sp("Die Kernspiele")}</h4>` + tab(["Spiel", "Bewertung", "Signal", "Chance 1 / X / 2", "Quoten 1 / X / 2", "Erwartete Tore", "Letzte 5 Spiele", "Zur Pause remis", "Zur Pause zurück", "Davon gedreht"], t.k.map((k, i) =>
      `<tr><td class="l"><b>${esc(k.heim)}</b><br>${esc(k.gast)}${i < 2 ? `<br><b class="otPlus">${sp("Banko")}</b>` : ""}</td><td><b>${k.b ? Math.round(100 * k.b) + " %" : "–"}</b></td><td>${sp(k.schwach ? "Schwächer, nur aufgefüllt" : SIGNAL[k.sig || 0])}</td><td>${k.p.map(x => Math.round(100 * x)).join(" / ")} %</td><td>${k.q.map(z2).join(" / ")}</td><td>${z1(k.tore[0])} : ${z1(k.tore[1])}</td>` +
      `<td>${k.v.map(form).join("<br>")}</td><td>${k.v.map(v => `${v.x} / ${v.n}`).join("<br>")}</td><td>${k.v.map(v => `${v.z} / ${v.n}`).join("<br>")}</td><td>${k.v.map(v => v.d).join("<br>")}</td></tr>`)) +
      (t.k.some(k => k.schwach) ? `<p class="warn"><span>${sp("Schwächerer Kern: An diesem Tag gab es keine drei Spiele mit passender Quote.")}</span></p>` : "") +
      `<p class="muted" style="font-size:12px">${sp("Bewertung = Chance, dass der Favorit gewinnt. Die zwei besten Spiele sind die Bankos, das dritte ist immer dabei, Spiel 4 bis 6 erst ab 50 %.")}</p>` +
      `<p class="muted" style="font-size:12px">✓ = ${sp("Sieg")}, – = ${sp("Unentschieden")}, ✗ = ${sp("Niederlage")}. ${sp("Pausen: letzte 20 Ligaspiele. Nicht dabei: Verletzte, Sperren, Aufstellung und Wetter.")}</p>` +
      `<p class="muted" style="font-size:12px">${sp("Signal: Große Vereine gewannen gegen kleinere in 2.090 alten Spielen etwas öfter, als die Quoten sagen. Form, Halbzeit-Muster, Ecken, Ruhetage und Schiedsrichter brachten im Test keinen Vorteil.")}</p>` +
      (t.c ? `<p>${sp("Mögliche Ausgänge für Halbzeit und Ende:")} ${t.k.map(() => 9).join(" × ")} = <b>${z0(t.c.n || 729)}</b>. ${sp("So stehen die Chancen für unsere 10 Scheine:")}</p><div class="tiles">${kachel(Math.round(100 * (1 - t.c.null)) + " %", "Etwas kommt zurück")}` +
        `${kachel(Math.round(100 * t.c.plus) + " %", "Tag im Plus")}${kachel(z0(t.c.je100), "Im Schnitt zurück je 100 Lira")}${kachel(z0(t.c.beste) + " ₺", "Bester Fall")}</div>` : "") +
      `<h4>${sp("Das Schema der 10 Scheine")}</h4>` + tab(["Schein", "Rolle"].concat(t.k.map((k, i) => `${esc(k.heim)}<br>${esc(k.gast)}${i < 2 ? `<br><span class="otPlus">${sp("Banko")}</span>` : ""}`), ["Gesamtquote", "Chance"], t.s.some(s => s.st) ? ["Plus / Minus"] : []), t.s.map((s, i) =>
        `<tr><td class="l">${i + 1}</td><td>${sp(ROLLE[s.r])}</td>${t.k.map(k => { const x = s.legs.find(x => x.heim === k.heim && x.land === k.land); return `<td${x && x.ok != null ? ` class="${x.ok === 1 ? "otPlus" : x.ok === 0 ? "otMinus" : ""}"` : ""}>${x ? `<b>${x.m === "1X2" || x.m === "HF" ? x.t.replace("/", " / ") : x.m === "HR" ? sp("HZ") + " " + x.t : (x.m === "EC" ? sp("Ecken") + " " : "") + tipp(x)}</b>` : "–"}</td>`; }).join("")}` +
        `<td>${s.legs.every(x => x.echt) ? "" : "≈ "}${z2(s.max / s.e)}</td><td>${pz(s.ch)}</td>${t.s.some(s => s.st) ? `<td>${s.st ? farbe(s.aus - s.e, z0) + " ₺" : "–"}</td>` : ""}</tr>`)) +
      `<p class="muted" style="font-size:12px">1 = ${sp("Heim")}, X = ${sp("Unentschieden")}, 2 = ${sp("Gast")}. ${sp("X / 2 heißt: zur Pause unentschieden, am Ende gewinnt der Gast.")}</p>` + geprueft(t);
  }

  // Ein Schein wie ein gespielter Wettschein: jedes Spiel mit Wettart, Tipp, Quote und Ergebnis, unten Einsatz und Gewinn
  function schein(s, i, t) {
    const echt = s.legs.filter(x => x.echt).length;
    const tag = t.d;
    const istSys = s.sys.length > 1 || s.sys[0] < s.n, quote = s.legs.reduce((a, x) => a * (x.ok === -1 ? 1 : x.q), 1), richtig = s.legs.filter(x => x.ok === 1).length, fertig = s.legs.filter(x => x.ok != null).length;
    const [kl, st] = !s.st ? ["o", "Läuft noch"] : s.st === "g" ? ["g", "Schein gewonnen"] : s.st === "t" ? ["t", "Teilweise zurück"] : ["v", "Verloren"];
    const erg = x => {
      if (!x.erg) return `<span class="btWart">${sp(x.ok === -1 ? "Ausgefallen, zählt mit 1,00" : "Ergebnis folgt")}</span>`;
      const e = x.erg;
      return `<b class="btErg">${e[0]}:${e[1]}</b>` + (e[2] != null ? ` <small>(${sp("HZ")} ${e[2]}:${e[3]})</small>` : "") + (e[4] != null ? ` <small>· ${e[4]} ${sp("Ecken")}</small>` : "");
    };
    const zeile = (n, v, k) => `<div class="btZ${k || ""}">${sp(n)}<b>${v}</b></div>`;
    return `<article class="bt bt-${kl}"><header><div><b>${sp("Schein")} ${tag.slice(8, 10)}${tag.slice(5, 7)}${tag.slice(2, 4)}-${i + 1}</b><small>${s.n} ${sp("Spiele")} · ${istSys ? `${sp("System")} ${s.sys.length > 1 ? s.sys[0] + "–" : s.sys[0] + "/"}${s.n}` : sp("Kombi")}${s.r ? " · " + sp(ROLLE[s.r]) : ""}${(t.k || []).some(k => k.schwach) ? " · " + sp("Schwächerer Kern") : ""}<br>${sp(STRAT[s.str || "S1"])}</small></div><span class="btSt">${st}</span></header>` +
      `<ol>` + s.legs.map(x => `<li class="${x.ok === 1 ? "ja" : x.ok === 0 ? "nein" : ""}"><span class="btH">${x.ok === 1 ? "✓" : x.ok === 0 ? "✗" : x.ok === -1 ? "↩" : "•"}</span><div>` +
        `<small class="muted">${x.datum.slice(8, 10)}.${x.datum.slice(5, 7)}. ${esc(uhr(x.zeit))} · ${sp(esc(x.land))} · ${esc(x.liga)}</small><div class="btM"><b>${esc(x.heim)} – ${esc(x.gast)}</b></div>` +
        `<div class="btT">${sp(ART[x.m])}: <b>${tipp(x)}</b>${(t.k || []).slice(0, 2).some(k => k.heim === x.heim && k.land === x.land) ? ` <small class="otPlus"><b>${sp("Banko")}</b></small>` : ""}${x.r ? ` <small class="muted">· ${sp("Chance")} ${pz(x.p)}</small>` : ""}</div><div class="btR">${erg(x)}</div></div><span class="btQ">${x.echt ? "" : "≈ "}${z2(x.q)}<small>${sp(x.echt ? "echt" : "geschätzt")}</small></span></li>`).join("") + `</ol><footer>` +
      zeile("Echte Quoten", `${echt} / ${s.n}`) +
      (istSys ? "" : zeile("Gesamtquote", z2(quote))) + zeile("Richtige Tipps", `${richtig} / ${s.n}${fertig < s.n ? ` <small>(${s.n - fertig} ${sp("offen")})</small>` : ""}`) +
      (istSys ? zeile("Kombinationen", z0(s.kol)) + zeile("Einsatz pro Kombination", z2(s.e / s.kol)) : "") +
      zeile("Einsatz", z2(s.e) + " ₺") +
      (s.st ? zeile("Auszahlung", z2(s.aus) + " ₺") + zeile("Plus / Minus", farbe(s.aus - s.e, z2) + " ₺", " btG") : (s.ch ? zeile("Chance, dass alles stimmt", `1 : ${z0(1 / s.ch)}`) : "") + zeile("Höchstgewinn (alle richtig)", z2(s.max) + " ₺", " btG")) +
      (s.i ? zeile("Bei iddaa ungefähr", "≈ " + z2(s.st ? s.i.aus : s.i.max) + " ₺") : "") + `</footer>${warum(s, t)}</article>`;
  }
  // Kleine Tabelle: derselbe Schein mit den Quoten englischer und europäischer Buchmacher und ungefähr bei iddaa
  function vergleich(t) {
    if (!t.s.every(s => s.i)) return "";
    const minus = (a, b) => a ? `<span class="${b < a ? "otMinus" : ""}">${b < a ? "−" : ""}${Math.round(100 * (1 - b / a))} %</span>` : "–";
    const zl = (n, a, b, fett) => `<tr${fett ? ' style="font-weight:800"' : ""}><td class="l">${n}</td><td>${z0(a)}</td><td>≈ ${z0(b)}</td><td>${minus(a, b)}</td></tr>`;
    const summe = f => t.s.reduce((a, s) => a + f(s), 0), fertig = t.s.filter(s => s.st);
    return `<h4>${sp("Was zahlt der Schein, wenn alles stimmt?")}</h4><div class="otKlein">` + tab(["Schein", "Europa-Quoten", "iddaa", "Unterschied"],
      t.s.map((s, i) => zl(`${i + 1}${s.st === "g" ? " ✓" : s.st === "v" ? " ✗" : ""}`, s.max, s.i.max))
        .concat(t.s.every(s => s.ch) ? [zl(sp("Zu erwarten, alle Scheine"), summe(s => s.ch * s.max), summe(s => s.ch * s.i.max), 1)] : [])
        .concat(fertig.length ? [zl(sp("Wirklich ausgezahlt"), fertig.reduce((a, s) => a + s.aus, 0), fertig.reduce((a, s) => a + s.i.aus, 0), 1)] : [])) +
      `</div><p class="muted" style="font-size:12px">${sp("In Lira, Einsatz 100 je Schein. Die iddaa-Zahlen sind geschätzt: Wir ziehen rund 15 % je Spiel ab. In der Kasse zählen die Europa-Quoten.")}</p>`;
  }
  function spieltag(t, auf) {
    const fertig = t.s.filter(s => s.st), plus = fertig.reduce((a, s) => a + s.aus - s.e, 0);
    return `<details class="otTag"${auf ? " open" : ""}><summary><b>${dd(t.d)}</b> <span>${t.s.length} ${sp("Scheine")}</span> <span>${fertig.length ? farbe(plus, z0) + " ₺" : sp("Läuft noch")}</span></summary>` +
      `<p class="muted" style="margin:6px 0">${sp("Festgeschrieben")}: ${esc(new Date(t.fest).toLocaleString(lang(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>${vergleich(t)}${kern(t)}<div class="btGitter">${t.s.map((s, i) => schein(s, i, t)).join("")}</div></details>`;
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

  function varianten() {
    const V = O.var || [], N = { regel: "Unsere Regel (Strategie 3)", s2: "Strategie 2: Kernspiele", ohne: "Ohne Joker", remis: "Unentschieden statt riskanter Tipps", favoriten: "Nur Favoriten statt Unterwetten" };
    if (!V.length || !V[0].tage) return "";
    return `<h3>Im Hintergrund mitgerechnet: andere Strategien</h3><p class="muted">Gleiche Spieltage, andere Einstellungen. Nur zum Vergleich, nicht in der Kasse. Die Quoten stammen aus einer anderen Quelle und weichen leicht ab.</p>` +
      tab(["Strategie", "Zurück je 100 Lira", "Plus / Minus", "Tage im Plus", "Bester Tag"], V.map(v => `<tr><td class="l">${sp(N[v.k])}</td><td>${z1(100 * v.zurueck / v.einsatz)}</td><td>${farbe(v.zurueck - v.einsatz, z0)}</td><td>${v.plus} / ${v.tage}</td><td>${z0(v.max)}</td></tr>`));
  }

  function zeugen() {
    const Z = O.zLive, T = O.zTipps || [];
    if (!Z) return "";
    const st = x => x.ok === 1 ? farbe(x.e * (x.q - 1), z0) : x.ok === 0 ? farbe(-x.e, z0) : x.ok === -1 ? "0" : sp("Offen");
    return `<h3>Im Hintergrund mitgerechnet: neue Formel mit zwei Zeugen</h3><p class="muted">Einzelwetten zu 100 Lira Spielgeld mit eigener Kasse, nicht in der Hauptkasse. Gespielt wird nur, wenn unsere Wert-Formel und die Wettbörse Betfair die beste Quote für zu hoch halten. Im Test mit alten Spielen kamen 107 von 100 Lira zurück, realistisch sind eher 102. An vielen Tagen gibt es keinen Tipp.</p>` +
      (T.length ? `<div class="tiles">${kachel(z0(Z.einsatz), "Eingesetzt")}${kachel(farbe(Z.zurueck - Z.einsatz, z0), "Plus / Minus")}${kachel(`${Z.gew} <small>/ ${Z.scheine}</small>`, "Gewonnen")}${kachel(Z.offen, "Offen")}</div>` +
        (Z.schluss ? `<p>${sp("Gegen die Schlussquoten gerechnet, je 100 Lira:")} <b>${z1(Z.schluss[1])}</b> <small>(${Z.schluss[0]} ${sp("Tipps")})</small></p><p class="muted">Über 100 heißt: Unsere Quote war besser als der Markt kurz vor dem Anstoß. Das zeigt früher als die Kasse, ob die Formel trägt.</p>` : "") +
        tab(["Spiel", "Datum", "Tipp", "Quote", "Ergebnis", "Plus / Minus"], T.map(x => `<tr><td class="l">${esc(x.heim)} – ${esc(x.gast)}</td><td>${dd(x.datum)}</td><td>${tipp(x)}</td><td>${z2(x.q)}</td><td>${x.erg ? `${x.erg[0]}:${x.erg[1]}` : "–"}</td><td>${st(x)}</td></tr>`))
        : `<p class="empty">Noch kein Tipp. Sobald beide zustimmen, steht er hier.</p>`);
  }

  function groessen() {
    const G = O.gr || [];
    if (!G.length || !G[0].scheine) return "";
    return `<h3>Im Hintergrund mitgerechnet: 2, 3, 4 oder 5 Spiele pro Schein</h3><p class="muted">Alle möglichen Scheine aus fünf Favoriten desselben Tages, nur mit echten Quoten. Nur zum Vergleich, nicht in der Kasse.</p>` +
      tab(["Spiele pro Schein", "Scheine", "Gewonnen", "Zurück je 100 Lira", "Bester Schein"], G.map(g => `<tr><td class="l">${g.n}</td><td>${z0(g.scheine)}</td><td>${z0(g.gew)} (${z1(100 * g.gew / g.scheine)} %)</td><td>${z1(100 * g.zurueck / g.einsatz)}</td><td>${z0(g.max)}</td></tr>`));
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
    if (L) h += kasse(L) + (T.length ? berichte(O.berichte) + beweis(L) + gruende(O.berichte.gesamt) : "") + zeugen() + varianten() + groessen() + schema();
    out.innerHTML = h + arten() + simBox() + matrix() + `<h3>Regeln und Änderungen</h3><ul>${(O.regeln || []).map(x => `<li><b>${dd(x.d)}</b> ${sp(esc(x.t))}</li>`).join("")}</ul>` +
      `<p class="muted" style="font-size:12px">Echte Quoten: Schnitt englischer und europäischer Buchmacher vor dem Spiel (football-data.co.uk), keine Live-Quoten. ≈ = geschätzte Quote. Für Halbzeiten, Ecken und einige Tor-Wetten gibt es keine kostenlosen echten Quoten. Wir schätzen sie vorsichtig, mit 8 % Abzug für den Buchmacher, bei Halbzeit / Ende mit 15 %.</p>`;
    [["otSn", "n"], ["otSq", "q"], ["otSv", "v"]].forEach(([id, k]) => $(id).onchange = e => { SIM[k] = +e.target.value; $("otSim").innerHTML = simulation(); });
  }
  zeigen();
  new MutationObserver(zeigen).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
