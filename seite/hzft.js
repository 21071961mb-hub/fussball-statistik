// Seite „HZ/Endstand“: Rangliste der genauen Halbzeit-/Endstand-Ergebnisse (z. B. 0:0 / 1:0) aus allen geladenen Spielen.
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  if (!$("hfBox")) return;
  const G = (window.SPIELE || []).filter(g => g.htH != null && g.htA != null && g.toreH != null && g.toreA != null);
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  const laender = [...new Set(G.map(g => g.land))].sort((a, b) => a.localeCompare(b, "de"));
  $("hfLand").innerHTML = opt("", "Alle Länder") + laender.map(l => opt(l, l)).join("");
  const jahre = [...new Set(G.map(g => g.datum.slice(0, 4)))].sort().reverse();
  const saisons = [...new Set(G.map(g => String(g.saison)))].filter(s => s.includes("/")).sort().reverse();
  $("hfZeit").innerHTML = opt("", "Alle Jahre") + jahre.map(j => opt("j" + j, "Jahr " + j)).join("") + saisons.map(s => opt("s" + s, "Saison " + s)).join("");
  const k1 = x => x.toFixed(2).replace(".", ",");
  function zeigen() {
    const l = $("hfLand").value, li = $("hfLiga").value, z = $("hfZeit").value;
    const rows = G.filter(g => (!l || g.land === l) && (!li || String(g.liga) === li) &&
      (!z || (z[0] === "j" ? g.datum.startsWith(z.slice(1)) : String(g.saison) === z.slice(1))));
    const c = new Map();
    rows.forEach(g => { const k = `${g.htH}:${g.htA} / ${g.toreH}:${g.toreA}`; c.set(k, (c.get(k) || 0) + 1); });
    const top = [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
    const von = rows.length ? rows.reduce((m, g) => g.datum < m ? g.datum : m, "9") : "", bis = rows.length ? rows.reduce((m, g) => g.datum > m ? g.datum : m, "") : "";
    const dd = d => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4);
    $("hfInfo").textContent = rows.length ? `${rows.length} Spiele mit Halbzeitstand, ${dd(von)} bis ${dd(bis)}` : "Keine Spiele.";
    $("hfOut").innerHTML = !rows.length ? "" : `<div class="tablewrap"><table><thead><tr><th>Platz</th><th>Halbzeit / Endstand</th><th>Anzahl</th><th>Anteil</th></tr></thead><tbody>` +
      top.map(([k, n], i) => `<tr><td>${i + 1}</td><td><b>${k}</b></td><td>${n}</td><td>${k1(100 * n / rows.length)} %</td></tr>`).join("") + `</tbody></table></div>`;
  }
  ["hfLand", "hfLiga", "hfZeit"].forEach(id => $(id).addEventListener("change", zeigen));
  zeigen();
})();
