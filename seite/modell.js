// Seite „Modell“: Dixon-Coles-Wahrscheinlichkeiten für kommende Spiele aller Länder + Bilanz der festgeschriebenen Tipps
(function () {
  "use strict";
  const M = window.MODELL || { spiele: [] };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const k1 = x => Number(x).toFixed(1).replace(".", ",");
  const k2 = x => Number(x).toFixed(2).replace(".", ",");
  const dd = d => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4);
  // „2026-12-30T15:00Z“ -> Uhrzeit des Geräts; „15:30“ (OpenLigaDB) bleibt
  const uhr = z => !z ? "" : z.length > 6 ? new Date(z).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : z;
  const box = $("moBox");
  if (!box) return;
  M.spiele.forEach(s => { s.land = s.land || "Deutschland"; });
  const einzig = a => [...new Set(a)];
  const laender = einzig(M.spiele.map(s => s.land)).sort((a, b) => a.localeCompare(b, "de"));
  function laenderFuellen() {
    const fest = window.AKT_LAND;  // Länderseite: nur dieses Land
    $("moLand").innerHTML = (fest ? "" : `<option value="">Alle Länder</option>`) + (fest ? [fest] : laender).map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
    const tage = einzig(M.spiele.filter(s => !fest || s.land === fest).map(s => s.datum)).slice(0, 30);
    $("moTag").innerHTML = `<option value="">Alle Tage</option>` + tage.map(d => `<option value="${d}">${dd(d)}</option>`).join("");
    $("moVerein").value = "";
  }
  function ligenFuellen() {
    const land = $("moLand").value;
    const ligen = einzig(M.spiele.filter(s => !land || s.land === land).map(s => s.land + "|" + s.liga)).sort((a, b) => a.localeCompare(b, "de"));
    $("moLiga").innerHTML = `<option value="">Alle Ligen</option>` + ligen.map(x => { const [l, n] = x.split("|");
      return `<option value="${esc(x)}">${esc(land ? n : l + ": " + n)}</option>`; }).join("");
  }
  function zeigen() {
    const land = $("moLand").value, l = $("moLiga").value, t = $("moTag").value, q = ($("moVerein").value || "").toLowerCase().trim();
    const rows = M.spiele.filter(s => (!land || s.land === land) && (!l || s.land + "|" + s.liga === l) && (!t || s.datum === t) &&
      (!q || (s.heim + " " + s.gast).toLowerCase().includes(q))).slice(0, 300);
    if (!M.spiele.length) { $("moOut").innerHTML = `<p class="empty">Zurzeit keine Modelldaten.</p>`; return; }
    if (!rows.length) { $("moOut").innerHTML = `<p class="empty">Keine Spiele.</p>`; return; }
    const z = (v, max) => `<td${v === max ? ' style="font-weight:800;background:#e3f6c4;color:#1c2b12"' : ""} title="faire Quote ${v > 0 ? k1(100 / v) : "–"}">${k1(v)} %</td>`;
    $("moOut").innerHTML = `<div class="tablewrap"><table><thead><tr><th>Datum</th><th class="l">Land</th><th class="l">Liga</th><th class="l">Heim</th><th class="l">Gast</th>` +
      `<th>1</th><th>X</th><th>2</th><th>Fester Tipp</th><th>Ü2,5</th><th>Beide treffen</th><th>Wahrscheinlichstes Ergebnis</th><th>Erwartete Tore</th></tr></thead><tbody>` +
      rows.map(s => { const mx = Math.max(s.p1, s.pX, s.p2);
        return `<tr><td>${dd(s.datum)} ${esc(uhr(s.zeit))}</td><td class="l">${esc(s.land)}</td><td class="l"><span>${esc(s.liga)}</span></td><td class="l">${esc(s.heim)}</td><td class="l">${esc(s.gast)}</td>` +
          z(s.p1, mx) + z(s.pX, mx) + z(s.p2, mx) + `<td>${s.fest ? `<b>${esc(s.fest)}</b>` : "–"}</td><td>${k1(s.ue25)} %</td><td>${k1(s.btts)} %</td><td><b>${esc(s.tipp)}</b></td><td>${k1(s.xH)} : ${k1(s.xA)}</td></tr>`; }).join("") +
      `</tbody></table></div>`;
  }
  function bilanzZeigen() {
    const o = $("moBilanz"), fest = window.AKT_LAND;
    let B = M.bilanz;
    if (B && fest) {
      const b = B.laender.find(x => x.land === fest);
      B = b && { gesamt: b, laender: [], letzte: B.letzte.filter(x => x.land === fest) };
    }
    if (!B || !(B.gesamt.n || B.gesamt.offen)) { o.innerHTML = `<p class="empty">Noch kein Tipp abgerechnet.</p>`; return; }
    const plus = v => (v > 0 ? "+" : v < 0 ? "−" : "") + k1(Math.abs(v));
    const zeile = (n, b, fett) => `<tr${fett ? ' style="font-weight:800"' : ""}><td class="l">${esc(n)}</td><td>${b.offen}</td><td>${b.n}</td>` +
      (b.n ? `<td>${b.ok} (${k1(100 * b.ok / b.n)} %)</td><td>${plus(b.zurueck - b.einsatz)}</td><td>${b.mOk} (${k1(100 * b.mOk / b.n)} %)</td><td>${plus(b.mZurueck - b.einsatz)}</td>` : `<td>–</td><td>–</td><td>–</td><td>–</td>`) + `</tr>`;
    let h = `<div class="tablewrap"><table><thead><tr><th class="l">Land</th><th>Noch offen</th><th>Abgerechnet</th><th>Treffer</th><th>Punkte</th><th>Favorit der Buchmacher</th><th>Punkte</th></tr></thead><tbody>` +
      zeile(fest || "Gesamt", B.gesamt, true) + B.laender.map(b => zeile(b.land, b)).join("") + `</tbody></table></div>`;
    if (!B.gesamt.n) h += `<p class="empty">Noch kein Tipp abgerechnet.</p>`;
    if (B.letzte.length) h += `<h3>Letzte Tipps</h3><div class="tablewrap"><table><thead><tr><th>Datum</th><th class="l">Land</th><th class="l">Heim</th><th class="l">Gast</th><th>Tipp</th><th>Quote</th><th>Ergebnis</th><th>Treffer</th></tr></thead><tbody>` +
      B.letzte.map(t => `<tr><td>${dd(t.datum)}</td><td class="l">${esc(t.land)}</td><td class="l">${esc(t.heim)}</td><td class="l">${esc(t.gast)}</td><td><b>${esc(t.tip)}</b></td><td>${k2(t.q)}</td><td>${esc(t.erg)}</td><td>${t.aus === t.tip ? "✓" : "✗"}</td></tr>`).join("") + `</tbody></table></div>`;
    o.innerHTML = h;
  }
  $("moLand").addEventListener("change", () => { ligenFuellen(); zeigen(); });
  ["moLiga", "moTag"].forEach(id => $(id).addEventListener("change", zeigen));
  $("moVerein").addEventListener("input", zeigen);
  $("moStand").textContent = M.stand ? dd(M.stand) : "–";
  $("moN").textContent = String(M.trainiert || 0);
  window.modellLand = () => { laenderFuellen(); ligenFuellen(); zeigen(); bilanzZeigen(); };
  window.modellLand();
})();
