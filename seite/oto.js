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
    if (!k.scheine) return h + `<p class="empty">Noch kein Schein abgerechnet.</p>`;
    const monat = m => { try { return new Date(m + "-15T12:00:00").toLocaleDateString(lang(), { month: "long", year: "numeric" }); } catch (e) { return m; } };
    h += `<h3>Kasse pro Monat</h3>` + tab(["Monat"].concat(GELD), B.monate.map(b => `<tr><td class="l">${esc(monat(b.m))}</td>${geld(b)}</tr>`));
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
      tab(["Wettart", `${sp("Vertrauen")}: ${sp("sicher")}`, `${sp("Vertrauen")}: ${sp("riskant")}`], Object.keys(ART).map(m => `<tr><td class="l">${ART[m]}</td>${zelle(M[m + "s"])}${zelle(M[m + "r"])}</tr>`));
  }
  function schein(s, i, auf) {
    const st = !s.st ? sp("offen") : s.st === "g" ? `<span class="otPlus">✓ +${z0(s.aus - s.e)}</span>` : s.st === "t" ? `<span class="otMinus">${sp("teilweise")} ${vz(s.aus - s.e, z0)}</span>` : `<span class="otMinus">✗ ${sp("verloren")}</span>`;
    const erg = x => !x.erg ? "" : ` · <b>${x.erg[0]}:${x.erg[1]}</b>` + (x.erg[2] != null ? ` (${x.erg[2]}:${x.erg[3]})` : "") + (x.m === "EC" && x.erg[4] != null ? `, ${x.erg[4]} ${sp("Ecken")}` : "");
    return `<details class="otS"${auf ? " open" : ""}><summary><b class="otN">${sp("Schein")} ${i + 1} · ${s.n} ${sp("Spiele")}</b><span>${s.e} Lira</span><span>${s.sys.length > 1 ? `${sp("System")} ${s.sys[0]}–${s.n}, ${s.kol} ${sp("Kombinationen")}` : sp("Kombi: alles muss stimmen")}</span><span>${sp("Höchstgewinn (alle richtig)")} <b>${z0(s.max)}</b></span>${st}</summary>` +
      s.legs.map(x => `<div class="otL"><span class="otZ">${x.ok === 1 ? '<span class="otPlus">✓</span>' : x.ok === 0 ? '<span class="otMinus">✗</span>' : x.ok === -1 ? "↩" : "·"}</span>` +
        `<div><b>${esc(x.heim)} – ${esc(x.gast)}</b>${erg(x)}<br><small class="muted">${esc(uhr(x.zeit))} ${sp(esc(x.land))} · ${sp(ART[x.m])}: </small><b>${tipp(x)}</b> <span class="otRi${x.r ? "" : " si"}">${x.r ? "riskant" : "sicher"}</span>` +
        ` <small class="muted">${sp("Chance laut Statistik")} ${Math.round(100 * x.p)} %</small></div><b>${x.echt ? "" : "≈ "}${z2(x.q)}</b></div>`).join("") + `</details>`;
  }
  let wahl = "live";
  function zeigen() {
    const L = O.live, hat = L && O.tage && O.tage.length;
    $("otWahl").innerHTML = [["live", "Echte Vorhersagen"], ["rueck", "Rückprüfung"]].map(([k, n]) => `<button class="${wahl === k ? "" : "sec"}" data-ot="${k}" aria-pressed="${wahl === k}">${n}</button>`).join(" ");
    $("otWahl").querySelectorAll("[data-ot]").forEach(b => b.onclick = () => { wahl = b.dataset.ot; zeigen(); });
    let h = "";
    if (wahl === "rueck") h = `<p class="muted">Rückprüfung mit vergangenen Spielen seit Oktober 2025: So hätte das Programm gespielt. Jeder Tag kennt nur die Spiele davor.</p>` + kasse(O.rueck) + beweis(O.rueck);
    else if (!hat) h = `<p class="warn"><span>Noch keine Oto-Kupons. Die ersten Scheine kommen am nächsten Tag mit mindestens 5 passenden Spielen.</span></p>`;
    else h = kasse(L) + O.tage.map((t, i) => `<h3>${dd(t.d)}</h3><p class="muted" style="margin:0">${sp("Festgeschrieben")}: ${esc(new Date(t.fest).toLocaleString(lang(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` +
      t.s.map((s, j) => schein(s, j, !i && !j)).join("")).join("") + beweis(L);
    out.innerHTML = h + matrix() + `<p class="muted" style="font-size:12px">≈ = geschätzte Quote. Für Halbzeiten, Ecken und einige Tor-Wetten gibt es keine kostenlosen echten Quoten. Wir schätzen sie vorsichtig, mit 8 % Abzug für den Buchmacher.</p>`;
  }
  zeigen();
  new MutationObserver(zeigen).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
