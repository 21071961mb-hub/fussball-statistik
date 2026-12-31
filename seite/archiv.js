// Spielarchiv: alle Spiele seit 2000 mit Quoten. Daten liegen verschlüsselt in inhalt/archiv.bin
// und werden erst beim ersten Suchen geladen (mit demselben Zugangscode wie die Seite).
(function () {
  const $ = id => document.getElementById(id);
  const box = $("arBox");
  if (!box) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const dd = d => d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(2, 4) : "";
  const q = v => v == null ? "–" : v.toFixed(2).replace(".", ",");
  const norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  let A = null, laden = null;

  function code() {
    try { return sessionStorage.getItem("fb-z") || localStorage.getItem("fb-zugang"); } catch (e) { return null; }
  }
  async function hole(datei = "archiv") {
    const c = code() || prompt("Zugangscode");
    if (!c) throw new Error("code");
    const buf = await (await fetch("inhalt/" + datei + ".bin?v=" + (window.ARCHIV_STAND || ""), { cache: "no-cache" })).arrayBuffer();
    const b = new Uint8Array(buf);
    if (b.length < 40 || String.fromCharCode(b[0], b[1], b[2]) !== "FB1") throw new Error("netz");
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(c), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b.slice(3, 19), iterations: window.ARCHIV_RUNDEN || 600000, hash: "SHA-256" },
      k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(19, 31) }, key, b.slice(31));
    const txt = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const d = JSON.parse(txt);
    if (d.vereine) d.vn = d.vereine.map(norm);
    return d;
  }
  window.geheimHolen = hole;   // auch für die alten Aufstellungen (national.js)
  function f(i, c) { return A.s[c][i]; }
  // auch für „Kommende Spiele“: dasselbe Archiv nur einmal laden und entschlüsseln
  window.archivHolen = () => (laden = laden || hole()).catch(e => { laden = null; throw e; });

  // Vereinssuche tolerant: jedes eingegebene Wort muss im Namen vorkommen; gängige andere Schreibweisen
  const ALIAS = { munchen: "munich", munih: "munich", munich: "munich", bvb: "dortmund", s04: "schalke", hsv: "hamburg", muenchen: "munich", bayernmunchen: "bayernmunich", monchengladbach: "gladbach", moenchengladbach: "gladbach",
    koln: "koln", cologne: "koln", mailand: "milan", rom: "roma", turin: "torino", lissabon: "lisbon", sporting: "sp", fener: "fenerbahce",
    gs: "galatasaray", fb: "fenerbahce", bjk: "besiktas", psg: "parissg", paris: "paris", atletico: "atl", athletic: "ath", real: "real", manchester: "man", newyork: "ny", losangeles: "la" };
  function passend(q) {
    const w = q.split(/[\s.\-']+/).map(norm).filter(Boolean);
    const hat = (v, x) => v.includes(x) || (ALIAS[x] && v.includes(ALIAS[x]));
    const ok = new Set();
    A.vn.forEach((v, i) => { if (hat(v, norm(q)) || w.every(x => hat(v, x))) ok.add(i); });
    if (!ok.size && w.length > 1)  // sonst reicht das längste Wort (z. B. „Sporting Lissabon“)
      { const lw = w.slice().sort((x, y) => y.length - x.length)[0]; A.vn.forEach((v, i) => { if (hat(v, lw)) ok.add(i); }); }
    return ok;
  }
  // Länderauswahl und Vereinsvorschläge; auf einer Länderseite (window.AKT_LAND) steht das Land fest
  function landListe() {
    if (!A) return;
    const sel = $("arLand"), alt = sel.value, fest = window.AKT_LAND;
    sel.innerHTML = `<option value="">alle Länder</option>` + A.laender.map((l, i) => `<option value="${i}">${esc(l)}</option>`).join("") + (fest ? `<option value="-1"></option>` : "");
    let namen = A.vereine;
    if (fest) {
      const nr = A.laender.indexOf(fest), da = new Set();
      sel.value = String(nr);  // -1 = dieses Land steht nicht im Archiv, also keine Treffer
      for (let i = 0; i < A.n; i++) if (A.s.land[i] === nr) { da.add(A.s.heim[i]); da.add(A.s.gast[i]); }
      namen = [...da].map(i => A.vereine[i]).sort((a, b) => a.localeCompare(b, "de"));
    } else sel.value = alt;
    $("arVereine").innerHTML = namen.map(v => `<option value="${esc(v)}">`).join("");
  }
  window.archivLand = () => {
    $("arLand").value = "";
    ["arA", "arB"].forEach(id => $(id).value = "");
    $("arOut").innerHTML = "";
    landListe();
  };
  // Vorschläge: Archiv schon beim ersten Klick ins Feld laden
  async function vorladen() {
    if (A) return;
    try { A = await (laden = laden || hole()); } catch (e) { laden = null; return; }
    landListe();
  }
  ["arA", "arB"].forEach(id => $(id).addEventListener("focus", vorladen, { once: true }));
  function land() { const s = $("arLand"); return s.value; }
  async function suche() {
    const out = $("arOut");
    if (!A) {
      out.innerHTML = `<p class="muted"><span>Spiele werden geladen …</span></p>`;
      try { A = await (laden = laden || hole()); }
      catch (e) { laden = null; out.innerHTML = `<p class="warn"><span>Das Archiv konnte nicht geladen werden.</span></p>`; return; }
      landListe();
    }
    const ta = $("arA").value.trim(), tb = $("arB").value.trim(), von = $("arVon").value, bis = $("arBis").value, l = land();
    if (!ta && !tb && !von && !bis) { out.innerHTML = `<p class="warn"><span>Bitte einen Verein oder ein Datum eingeben.</span></p>`; return; }
    const okA = ta ? passend(ta) : null, okB = tb ? passend(tb) : null;
    if ((okA && !okA.size) || (okB && !okB.size)) { out.innerHTML = `<p class="warn"><span>Verein nicht gefunden. Bitte aus der Vorschlagsliste wählen.</span></p>`; return; }
    const H = A.s.heim, G = A.s.gast, D = A.s.datum, LA = A.s.land, hits = [];
    for (let i = A.n - 1; i >= 0; i--) {
      if (von && D[i] < von) continue;
      if (bis && D[i] > bis) continue;
      if (l !== "" && LA[i] !== +l) continue;
      const h = H[i], g = G[i];
      if (okA && okB) { if (!((okA.has(h) && okB.has(g)) || (okA.has(g) && okB.has(h)))) continue; }
      else if (okA) { if (!okA.has(h) && !okA.has(g)) continue; }
      else if (okB) { if (!okB.has(h) && !okB.has(g)) continue; }
      hits.push(i);
    }
    const MAX = 500;
    if (!hits.length) { out.innerHTML = `<p class="warn"><span>Keine Spiele gefunden.</span></p>`; return; }
    const cls = (on) => on ? ` style="background:#d8f3dc;font-weight:700"` : "";
    out.innerHTML = `<p class="muted"><b>${hits.length}</b> <span>Spiele gefunden</span>${hits.length > MAX ? ` · <span>Angezeigt werden die ersten 500 Spiele.</span>` : ""} · <span>Auf ein Spiel klicken für die Zusammenfassung.</span></p>
      <div class="tablewrap" style="max-height:560px;overflow:auto"><table><thead><tr><th>Datum</th><th>Land</th><th>Liga</th><th class="l">Heim</th><th class="l">Gast</th><th>HZ</th><th>Endstand</th><th>1</th><th>X</th><th>2</th><th>Ü2,5</th><th>U2,5</th></tr></thead><tbody>` +
      hits.slice(0, MAX).map(i => {
        const th = f(i, "toreH"), ta2 = f(i, "toreA"), r = th > ta2 ? 1 : th < ta2 ? 2 : 0, ue = th + ta2 > 2.5;
        return `<tr data-i="${i}" style="cursor:pointer"><td>${dd(D[i])}</td><td>${esc(A.laender[LA[i]])}</td><td>${f(i, "liga")}</td><td class="l">${esc(A.vereine[H[i]])}</td><td class="l">${esc(A.vereine[G[i]])}</td>` +
          `<td>${f(i, "htH") == null ? "–" : f(i, "htH") + ":" + f(i, "htA")}</td><td><b>${th}:${ta2}</b></td>` +
          `<td${cls(r === 1)}>${q(f(i, "quote1"))}</td><td${cls(r === 0)}>${q(f(i, "quoteX"))}</td><td${cls(r === 2)}>${q(f(i, "quote2"))}</td>` +
          `<td${cls(ue && f(i, "o25") != null)}>${q(f(i, "o25"))}</td><td${cls(!ue && f(i, "u25") != null)}>${q(f(i, "u25"))}</td></tr>`;
      }).join("") + `</tbody></table></div>`;
    out.querySelectorAll("tr[data-i]").forEach(tr => tr.onclick = () => detail(+tr.dataset.i));
  }

  function ahErgebnis(diff, line) {
    const teile = Math.abs((line * 4) % 2) === 1 ? [line - 0.25, line + 0.25] : [line];
    const w = teile.reduce((s, x) => s + Math.sign(diff + x), 0) / teile.length;
    return w === 1 ? "gewonnen" : w === 0.5 ? "halb gewonnen" : w === 0 ? "Einsatz zurück" : w === -0.5 ? "halb verloren" : "verloren";
  }
  function detail(i) {
    const v = c => f(i, c), th = v("toreH"), ta = v("toreA"), r = th > ta ? 1 : th < ta ? 2 : 0;
    const paar = (a, b) => a == null ? "–" : a + " : " + b;
    const zeile = (t, a, b) => `<tr><td class="l"><span>${t}</span></td><td>${a == null ? "–" : a}</td><td>${b == null ? "–" : b}</td></tr>`;
    const ok = on => on ? ` style="background:#d8f3dc;font-weight:700"` : "";
    const lig = (A.lig[A.laender[v("land")]] || {})[v("liga")] || "";
    let quoten;
    if (v("quote1") == null && v("o25") == null) quoten = `<p class="warn"><span>Für dieses Spiel gibt es keine Quoten.</span></p>`;
    else {
      quoten = `<table><thead><tr><th class="l">Markt</th><th>Tipp</th><th>Quote</th><th>eingetroffen</th></tr></thead><tbody>` +
        [["1X2", "1", v("quote1"), r === 1], ["1X2", "X", v("quoteX"), r === 0], ["1X2", "2", v("quote2"), r === 2],
         ["Über/Unter 2,5", "Über 2,5", v("o25"), th + ta > 2.5], ["Über/Unter 2,5", "Unter 2,5", v("u25"), th + ta < 2.5]]
          .filter(x => x[2] != null)
          .map(([m, t, qq, on]) => `<tr${ok(on)}><td class="l"><span>${m}</span></td><td><span>${t}</span></td><td>${q(qq)}</td><td>${on ? "✔" : ""}</td></tr>`).join("");
      if (v("ah") != null && v("ahH") != null) {
        const ln = v("ah"), sh = (ln > 0 ? "+" : "") + String(ln).replace(".", ",");
        const sa = (-ln > 0 ? "+" : "") + String(-ln).replace(".", ",");
        const eh = ahErgebnis(th - ta, ln), ea = ahErgebnis(ta - th, -ln);
        quoten += `<tr${ok(eh.indexOf("gewonnen") === 0)}><td class="l"><span>Asian Handicap</span></td><td><span>Heim</span> ${sh}</td><td>${q(v("ahH"))}</td><td><span>${eh}</span></td></tr>` +
                  `<tr${ok(ea.indexOf("gewonnen") === 0)}><td class="l"><span>Asian Handicap</span></td><td><span>Gast</span> ${sa}</td><td>${q(v("ahA"))}</td><td><span>${ea}</span></td></tr>`;
      }
      quoten += `</tbody></table><p class="muted" style="font-size:12px"><span>Quoten vor dem Spiel (Durchschnitt der Buchmacher). Grün = eingetroffen.</span></p>`;
    }
    const schiri = v("schiri") >= 0 && v("schiri") != null ? A.schiris[v("schiri")] : null;
    const m = document.createElement("div");
    m.id = "arModal";
    m.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:50;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 10px";
    m.innerHTML = `<div class="card" style="max-width:640px;width:100%;margin:0">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b>${dd(v("datum"))} · ${esc(A.laender[v("land")])} · ${v("liga")}. ${esc(lig)}</b><button class="sec" id="arZu">✕</button></div>
      <h2 style="margin:10px 0 4px;text-align:center">${esc(A.vereine[v("heim")])} <span style="white-space:nowrap">${th} : ${ta}</span> ${esc(A.vereine[v("gast")])}</h2>
      <p class="muted" style="text-align:center;margin:0 0 10px"><span>Halbzeit</span> ${paar(v("htH"), v("htA"))}${schiri ? ` · <span>Schiedsrichter</span>: ${esc(schiri)}` : ""}</p>
      <table><thead><tr><th class="l"></th><th>${esc(A.vereine[v("heim")])}</th><th>${esc(A.vereine[v("gast")])}</th></tr></thead><tbody>
      ${zeile("Ecken", v("eckenH"), v("eckenA"))}${zeile("Gelbe Karten", v("gelbH"), v("gelbA"))}${zeile("Rote Karten", v("rotH"), v("rotA"))}
      ${zeile("Schüsse", v("schuesseH"), v("schuesseA"))}${zeile("Schüsse aufs Tor", v("aufsTorH"), v("aufsTorA"))}${zeile("Elo-Stärke vor dem Spiel", v("eloH"), v("eloA"))}
      </tbody></table>
      <h3><span>Quoten vor dem Spiel</span></h3>${quoten}</div>`;
    document.body.appendChild(m);
    const zu = () => m.remove();
    m.onclick = e => { if (e.target === m) zu(); };
    $("arZu").onclick = zu;
  }
  $("arGo").onclick = suche;

  // ---------- Schiedsrichter-Liste (FIFA 2026 + Liga-Schiedsrichter) ----------
  let SR = null;
  const key = (ini, nach) => (ini || "").slice(0, 1).toLowerCase() + "|" + norm(nach);
  function datenKey(n) { const t = n.trim().split(/\s+/); return t.length < 2 ? "|" + norm(t[0]) : key(t[0], t[t.length - 1]); }
  function listenKey(n) {  // FIFA-Schreibweise: NACHNAME Vorname
    const t = n.trim().split(/\s+/), gross = t.filter(x => x === x.toUpperCase() && /[A-ZÀ-Þ]/.test(x)), rest = t.filter(x => !gross.includes(x));
    if (!gross.length) return datenKey(n);  // normale Schreibweise: Vorname Nachname
    if (!rest.length) return "|" + norm(t[t.length - 1]);
    return key(rest[0], gross[gross.length - 1]);
  }
  function statistik() {
    const m = {};
    for (const g of (window.SPIELE || [])) {
      if (!g.schiri) continue;
      const k = g.land + "#" + datenKey(g.schiri), s = m[k] || (m[k] = { name: g.schiri, n: 0, nk: 0, gelb: 0, rot: 0, heim: 0 });
      s.n++; if (g.toreH > g.toreA) s.heim++;
      if (g.gelbH != null) { s.nk++; s.gelb += g.gelbH + g.gelbA; s.rot += g.rotH + g.rotA; }
    }
    return m;
  }
  const lsel = $("srLand");
  if (lsel) {
    lsel.innerHTML += Object.keys(window.LIGANAMEN || {}).sort((a, b) => a.localeCompare(b, "de")).map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
    $("srGo").onclick = async () => {
      const out = $("srOut"), l = lsel.value, rolle = $("srRolle").value;
      if (!l) { out.innerHTML = `<p class="warn"><span>Bitte ein Land wählen.</span></p>`; return; }
      if (!SR) {
        out.innerHTML = `<p class="muted"><span>Liste wird geladen …</span></p>`;
        try { SR = await hole("schiris"); SR.stat = statistik(); }
        catch (e) { out.innerHTML = `<p class="warn"><span>Die Liste konnte nicht geladen werden.</span></p>`; return; }
      }
      const ord = { "Schiedsrichter": 0, "VAR": 1, "Assistent": 2 };
      const rows = SR.r.filter(r => r[0] === l && (!rolle || r[2] === rolle))
        .sort((a, b) => (ord[a[2]] - ord[b[2]]) || (b[5] - a[5]) || a[1].localeCompare(b[1]));
      if (!rows.length) { out.innerHTML = `<p class="warn"><span>Für dieses Land gibt es keine Einträge.</span></p>`; return; }
      const k1 = x => x == null ? "–" : x.toFixed(2).replace(".", ",");
      out.innerHTML = `<p class="muted"><b>${rows.length}</b> <span>Einträge</span> · <span>Klick auf einen Namen mit Spielen zeigt seine Spiele in der Suche.</span></p>
        <div class="tablewrap" style="max-height:560px;overflow:auto"><table><thead><tr><th class="l">Name</th><th>Aufgabe</th><th>FIFA seit</th><th class="l">Status</th><th>Spiele bei uns</th><th>Ø Gelb</th><th>Ø Rot</th><th>Heimsiege</th></tr></thead><tbody>` +
        rows.map(r => {
          const s = SR.stat[l + "#" + listenKey(r[1])];
          return `<tr${s ? ` data-n="${esc(s.name)}" style="cursor:pointer"` : ""}><td class="l">${s ? `<a href="#suBox">${esc(r[1])}</a>` : esc(r[1])}${r[4] ? " ♀" : ""}</td><td><span>${esc(r[2])}</span></td><td>${r[3] || "–"}</td>` +
            `<td class="l">${r[5] ? "FIFA" : `<span>Liga</span>: ${esc(r[6])}`}</td><td>${s ? s.n : "–"}</td><td>${s && s.nk ? k1(s.gelb / s.nk) : "–"}</td><td>${s && s.nk ? k1(s.rot / s.nk) : "–"}</td><td>${s ? Math.round(100 * s.heim / s.n) + " %" : "–"}</td></tr>`;
        }).join("") + `</tbody></table></div><p class="muted" style="font-size:12px"><span>Quelle: FIFA-Liste der internationalen Schiedsrichter 2026 und Listen der Ligen 2026/27. Nur privat, nicht kommerziell. „Spiele bei uns“ nur, wo unsere Daten Schiedsrichter enthalten.</span></p>`;
      out.querySelectorAll("tr[data-n]").forEach(tr => tr.onclick = ev => {
        ev.preventDefault();
        $("suSchiri").value = tr.dataset.n;
        if (window.zeigeTab) zeigeTab("suche");
        $("suGo").click();
      });
    };
  }
  // Länderseite: Liste dieses Landes gleich zeigen
  window.schiriLand = () => {
    if (!lsel) return;
    $("srOut").innerHTML = "";
    if (!window.AKT_LAND) return;
    lsel.value = window.AKT_LAND;
    $("srGo").click();
  };
  ["arA", "arB"].forEach(id => $(id).addEventListener("keydown", e => { if (e.key === "Enter") suche(); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $("arModal")) $("arModal").remove(); });
})();
