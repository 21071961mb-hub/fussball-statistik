// Seite „Modell“: Dixon-Coles-Wahrscheinlichkeiten für offene Spiele der 1.–3. Liga Deutschland (täglich neu berechnet)
(function () {
  "use strict";
  const M = window.MODELL || { spiele: [] };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const k1 = x => x.toFixed(1).replace(".", ",");
  const dd = d => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4);
  const box = $("moBox");
  if (!box) return;
  const ligen = [...new Set(M.spiele.map(s => s.liga))];
  $("moLiga").innerHTML = `<option value="">Alle Ligen</option>` + ligen.map(l => `<option>${esc(l)}</option>`).join("");
  const tage = [...new Set(M.spiele.map(s => s.datum))].slice(0, 30);
  $("moTag").innerHTML = `<option value="">Alle Tage</option>` + tage.map(d => `<option value="${d}">${dd(d)}</option>`).join("");
  function zeigen() {
    const l = $("moLiga").value, t = $("moTag").value, q = ($("moVerein").value || "").toLowerCase().trim();
    const rows = M.spiele.filter(s => (!l || s.liga === l) && (!t || s.datum === t) && (!q || (s.heim + " " + s.gast).toLowerCase().includes(q))).slice(0, 300);
    if (!M.spiele.length) { $("moOut").innerHTML = `<p class="empty">Zurzeit keine Modelldaten.</p>`; return; }
    if (!rows.length) { $("moOut").innerHTML = `<p class="empty">Keine Spiele.</p>`; return; }
    const z = (v, max) => `<td${v === max ? ' style="font-weight:800;background:#e3f6c4"' : ""} title="faire Quote ${k1(100 / v)}">${k1(v)} %</td>`;
    $("moOut").innerHTML = `<div class="tablewrap"><table><thead><tr><th>Datum</th><th>Liga</th><th class="l">Heim</th><th class="l">Gast</th>` +
      `<th>1</th><th>X</th><th>2</th><th>Ü2,5</th><th>Beide treffen</th><th>Wahrscheinlichstes Ergebnis</th><th>Erwartete Tore</th></tr></thead><tbody>` +
      rows.map(s => { const mx = Math.max(s.p1, s.pX, s.p2);
        return `<tr><td>${dd(s.datum)} ${esc(s.zeit || "")}</td><td><span>${esc(s.liga)}</span></td><td class="l">${esc(s.heim)}</td><td class="l">${esc(s.gast)}</td>` +
          z(s.p1, mx) + z(s.pX, mx) + z(s.p2, mx) + `<td>${k1(s.ue25)} %</td><td>${k1(s.btts)} %</td><td><b>${esc(s.tipp)}</b></td><td>${k1(s.xH)} : ${k1(s.xA)}</td></tr>`; }).join("") +
      `</tbody></table></div>`;
  }
  ["moLiga", "moTag"].forEach(id => $(id).addEventListener("change", zeigen));
  $("moVerein").addEventListener("input", zeigen);
  $("moStand").textContent = M.stand ? dd(M.stand) : "–";
  $("moN").textContent = String(M.trainiert || 0);
  zeigen();
})();
