// Suche: frei kombinierbare Bedingungen über alle Spiele (Karte „Suche“ in Vergleich.html).
// Braucht ALL, $, esc, LAENDER, ligaName, stLabel, MONATE aus Vergleich.html.
"use strict";
(function () {
  const r1 = (x, y) => x > y ? "1" : x < y ? "2" : "X";
  const has = (...v) => v.every(x => x != null);
  // Bedingungstypen: kind = res (1/X/2), score (h:a), range (von–bis), yn (ja/nein)
  const COND = [
    { id: "htres", label: "Halbzeit-Ergebnis (1/X/2)", kind: "res", get: g => has(g.htH, g.htA) ? r1(g.htH, g.htA) : null },
    { id: "ftres", label: "Endergebnis (1/X/2)", kind: "res", get: g => has(g.toreH, g.toreA) ? r1(g.toreH, g.toreA) : null },
    { id: "h2res", label: "Ergebnis 2. Halbzeit (1/X/2)", kind: "res", get: g => has(g.htH, g.htA, g.toreH, g.toreA) ? r1(g.toreH - g.htH, g.toreA - g.htA) : null },
    { id: "htscore", label: "Halbzeitstand genau", kind: "score", get: g => has(g.htH, g.htA) ? [g.htH, g.htA] : null },
    { id: "ftscore", label: "Endstand genau", kind: "score", get: g => has(g.toreH, g.toreA) ? [g.toreH, g.toreA] : null },
    { id: "goals", label: "Tore gesamt", kind: "range", get: g => has(g.toreH, g.toreA) ? g.toreH + g.toreA : null },
    { id: "goalsH", label: "Tore Heim", kind: "range", get: g => g.toreH },
    { id: "goalsA", label: "Tore Gast", kind: "range", get: g => g.toreA },
    { id: "goals1", label: "Tore 1. Halbzeit", kind: "range", get: g => has(g.htH, g.htA) ? g.htH + g.htA : null },
    { id: "goals2", label: "Tore 2. Halbzeit", kind: "range", get: g => has(g.htH, g.htA, g.toreH, g.toreA) ? g.toreH + g.toreA - g.htH - g.htA : null },
    { id: "btts", label: "Beide treffen", kind: "yn", get: g => has(g.toreH, g.toreA) ? (g.toreH > 0 && g.toreA > 0) : null },
    { id: "btts1", label: "Beide treffen in der 1. HZ", kind: "yn", get: g => has(g.htH, g.htA) ? (g.htH > 0 && g.htA > 0) : null },
    { id: "corn", label: "Ecken gesamt", kind: "range", get: g => has(g.eckenH, g.eckenA) ? g.eckenH + g.eckenA : null },
    { id: "cornH", label: "Ecken Heim", kind: "range", get: g => g.eckenH },
    { id: "cornA", label: "Ecken Gast", kind: "range", get: g => g.eckenA },
    { id: "cards", label: "Karten gesamt (Gelb + Rot)", kind: "range", get: g => has(g.gelbH, g.gelbA, g.rotH, g.rotA) ? g.gelbH + g.gelbA + g.rotH + g.rotA : null },
    { id: "cardsH", label: "Karten Heim (Gelb + Rot)", kind: "range", get: g => has(g.gelbH, g.rotH) ? g.gelbH + g.rotH : null },
    { id: "cardsA", label: "Karten Gast (Gelb + Rot)", kind: "range", get: g => has(g.gelbA, g.rotA) ? g.gelbA + g.rotA : null },
    { id: "red", label: "Rote Karte im Spiel", kind: "yn", get: g => has(g.rotH, g.rotA) ? (g.rotH + g.rotA > 0) : null },
    { id: "q1", label: "Quote 1 (Heimsieg)", kind: "range", dec: true, get: g => g.quote1 },
    { id: "qx", label: "Quote X (Remis)", kind: "range", dec: true, get: g => g.quoteX },
    { id: "q2", label: "Quote 2 (Auswärtssieg)", kind: "range", dec: true, get: g => g.quote2 },
    { id: "fav", label: "Favorit gewinnt", kind: "yn", get: g => {
      if (!has(g.quote1, g.quote2, g.toreH, g.toreA) || g.quote1 === g.quote2) return null;
      return r1(g.toreH, g.toreA) === (g.quote1 < g.quote2 ? "1" : "2"); } },
  ];
  const CID = Object.fromEntries(COND.map(c => [c.id, c]));
  const VORLAGEN = [
    ["HZ X / Ende 2", [["htres", "X"], ["ftres", "2"]]],
    ["HZ X / Ende 1", [["htres", "X"], ["ftres", "1"]]],
    ["Über 2,5 und Beide treffen", [["goals", 3, ""], ["btts", "ja"]]],
    ["0:0 zur Halbzeit", [["htscore", 0, 0]]],
  ];
  const num = v => { if (v === "" || v == null) return null; const x = parseFloat(String(v).replace(",", ".")); return isNaN(x) ? null : x; };

  // ---------- Oberfläche ----------
  const box = $("suBox");
  if (!box) return;
  const lands = new Set();
  const years = [...new Set(ALL.map(g => g.datum.slice(0, 4)))].sort();
  const seasons = [...new Set(ALL.map(g => g.saison))].sort();
  let teams = [];

  const _vbs = (typeof VERBAENDE !== "undefined" ? VERBAENDE : [["UEFA", "Europa (UEFA)"]]);
  const _vv = l => (window.VERBAND || {})[l] || "UEFA";
  // Kontinent-Buttons, Länder klappen als Liste auf (mehrere wählbar)
  const vbsSu = _vbs.filter(([k]) => LAENDER.some(l => _vv(l) === k));
  $("suLaender").innerHTML = `<button class="sec su-alle on"><span>Alle Länder</span></button>` +
    vbsSu.map(([k, n]) => `<button class="sec vb su-vb" data-v="${k}"><span>${esc(n)}</span><span class="vbl"></span><span class="pf">▾</span></button>`).join("");
  const pop = $("suPop");
  const malen = () => {
    $("suLaender").querySelector(".su-alle").classList.toggle("on", lands.size === 0);
    $("suLaender").querySelectorAll(".su-vb").forEach(b => {
      const gew = [...lands].filter(l => _vv(l) === b.dataset.v);
      b.classList.toggle("on", gew.length > 0);
      b.querySelector(".vbl").innerHTML = !gew.length ? "" : gew.length <= 2 ? " · " + gew.map(l => `<span>${esc(l)}</span>`).join(", ") : ` · ${gew.length} <span>Länder</span>`;
    });
    pop.querySelectorAll(".su-l").forEach(x => x.classList.toggle("on", lands.has(x.dataset.l)));
  };
  const zu = () => { pop.hidden = true; pop.dataset.v = ""; };
  $("suLaender").querySelector(".su-alle").onclick = () => { lands.clear(); zu(); malen(); };
  $("suLaender").querySelectorAll(".su-vb").forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    if (!pop.hidden && pop.dataset.v === b.dataset.v) return zu();
    pop.dataset.v = b.dataset.v;
    $("suPopBtns").innerHTML = LAENDER.filter(l => _vv(l) === b.dataset.v).map(l => `<button class="sec su-l" data-l="${esc(l)}">${esc(l)}</button>`).join("");
    $("suPopBtns").querySelectorAll(".su-l").forEach(x => x.onclick = () => { lands.clear(); lands.add(x.dataset.l); zu(); malen(); });
    pop.hidden = false; malen();
  });
  document.addEventListener("click", ev => { if (!pop.hidden && !pop.contains(ev.target)) zu(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && !pop.hidden) zu(); });
  $("suJahr").innerHTML = years.map(y => `<option>${y}</option>`).join("");
  $("suJahr").value = years[years.length - 1];
  $("suMonJahr").innerHTML = $("suJahr").innerHTML; $("suMonJahr").value = years[years.length - 1];
  $("suMonat").innerHTML = MONATE.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join("");
  $("suSaison").innerHTML = seasons.map(s => `<option>${s}</option>`).join("");
  $("suSaison").value = seasons[seasons.length - 1];
  function vorschlaege(spiele) {
    const sortiert = a => [...new Set(a)].sort((x, y) => x.localeCompare(y, "de")), opt = l => l.map(t => `<option value="${esc(t)}">`).join("");
    teams = sortiert(spiele.flatMap(g => [g.heim, g.gast]));
    $("suTeams").innerHTML = opt(teams);
    $("suSchiris").innerHTML = opt(sortiert(spiele.map(g => g.schiri).filter(Boolean)));
  }
  vorschlaege(ALL);
  // Länderseite: nur dieses Land (null = wieder alle)
  function setLand(l) {
    lands.clear(); if (l) lands.add(l);
    zu(); malen(); vorschlaege(l ? ALL.filter(g => g.land === l) : ALL);
    $("suTeam").value = ""; $("suSchiri").value = ""; $("suOut").innerHTML = "";
  }
  const zr = () => {
    const m = $("suZr").value;
    for (const [id, on] of [["suZrJahr", m === "jahr"], ["suZrSaison", m === "saison"], ["suZrMonat", m === "monat"], ["suZrDatum", m === "datum"], ["suZrN", m === "jahre"]]) $(id).hidden = !on;
  };
  $("suZr").onchange = zr; zr();

  function condRow(id, a, b) {
    const div = document.createElement("div");
    div.className = "group su-c";
    div.innerHTML = `<select class="su-typ">${COND.map(c => `<option value="${c.id}">${c.label}</option>`).join("")}</select><span class="su-par"></span><button class="sec su-x" title="Bedingung entfernen">✕</button>`;
    const typ = div.querySelector(".su-typ");
    typ.value = id || "htres";
    const par = () => {
      const c = CID[typ.value], p = div.querySelector(".su-par");
      if (c.kind === "res") p.innerHTML = `<select class="su-a"><option value="1">1</option><option value="X">X</option><option value="2">2</option></select>`;
      else if (c.kind === "yn") p.innerHTML = `<select class="su-a"><option value="ja">ja</option><option value="nein">nein</option></select>`;
      else if (c.kind === "score") p.innerHTML = `<input type="number" class="su-a" min="0" max="20" value="0" style="width:52px"> : <input type="number" class="su-b" min="0" max="20" value="0" style="width:52px">`;
      else p.innerHTML = `<span>von</span> <input type="number" class="su-a" min="0" step="${c.dec ? "0.05" : "1"}" style="width:70px"> <span>bis</span> <input type="number" class="su-b" min="0" step="${c.dec ? "0.05" : "1"}" style="width:70px"> <span class="muted">(leer = egal)</span>`;
    };
    typ.onchange = par; par();
    if (a != null) div.querySelector(".su-a").value = a;
    if (b != null && div.querySelector(".su-b")) div.querySelector(".su-b").value = b;
    div.querySelector(".su-x").onclick = () => div.remove();
    $("suConds").appendChild(div);
  }
  $("suAdd").onclick = () => condRow();
  $("suVorlagen").innerHTML = VORLAGEN.map((v, i) => `<button class="sec su-v" data-i="${i}">${v[0]}</button>`).join("");
  $("suVorlagen").querySelectorAll(".su-v").forEach(b => b.onclick = () => {
    $("suConds").innerHTML = "";
    VORLAGEN[+b.dataset.i][1].forEach(c => condRow(...c));
    suche();
  });
  condRow("htres", "X"); condRow("ftres", "2");

  // ---------- Suche ----------
  function baseGames() {
    const liga = $("suLiga").value, phase = $("suPhase").value, m = $("suZr").value;
    let von = null, bis = null;
    if (m === "jahr") { von = $("suJahr").value + "-01-01"; bis = $("suJahr").value + "-12-31"; }
    if (m === "monat") { von = `${$("suMonJahr").value}-${$("suMonat").value}-01`; bis = `${$("suMonJahr").value}-${$("suMonat").value}-31`; }
    if (m === "datum") { von = $("suVon").value || null; bis = $("suBis").value || null; }
    if (m === "jahre") { const d = new Date(); d.setFullYear(d.getFullYear() - +$("suN").value); von = d.toISOString().slice(0, 10); }
    const sv = num($("suStVon").value), sb = num($("suStBis").value);
    let team = $("suTeam").value.trim(), tErr = false;
    if (team && !teams.includes(team)) {
      const low = team.toLowerCase(), hit = teams.filter(t => t.toLowerCase().includes(low));
      if (hit.length === 1) team = hit[0]; else tErr = true;
    }
    const wo = $("suWo").value;
    const schiri = $("suSchiri").value.trim().toLowerCase();
    const gs = ALL.filter(g => (!lands.size || lands.has(g.land)) && (!liga || g.liga === +liga)
      && (m !== "saison" || g.saison === $("suSaison").value)
      && (!von || g.datum >= von) && (!bis || g.datum <= bis)
      && (!phase || g.phase === phase)
      && (sv == null || (g.spieltag != null && g.spieltag >= sv)) && (sb == null || (g.spieltag != null && g.spieltag <= sb))
      && (!team || tErr || (wo === "heim" ? g.heim === team : wo === "auswaerts" ? g.gast === team : (g.heim === team || g.gast === team)))
      && (!schiri || (g.schiri || "").toLowerCase().includes(schiri)));
    return { gs, team, tErr, monthly: m === "jahr" || m === "monat" || m === "saison" };
  }
  function readConds() {
    return [...document.querySelectorAll("#suConds .su-c")].map(div => {
      const c = CID[div.querySelector(".su-typ").value];
      const a = div.querySelector(".su-a").value, b = div.querySelector(".su-b") ? div.querySelector(".su-b").value : null;
      let test;
      if (c.kind === "res") test = v => v === a;
      else if (c.kind === "yn") test = v => v === (a === "ja");
      else if (c.kind === "score") { const x = num(a), y = num(b); test = v => v[0] === x && v[1] === y; }
      else { const lo = num(a), hi = num(b); test = v => (lo == null || v >= lo) && (hi == null || v <= hi); }
      return { c, test };
    });
  }
  let HITS = [], sortKey = "datum", sortDir = -1;
  const pc = (n, d) => d ? (Math.round(n / d * 1000) / 10).toFixed(1).replace(".", ",") + " %" : "–";
  const dd = iso => { const [y, m, d] = iso.split("-"); return `${d}.${m}.${y.slice(2)}`; };
  const sc = (x, y) => x == null || y == null ? "–" : `${x}:${y}`;
  const qq = v => v == null ? "–" : v.toFixed(2).replace(".", ",");
  function suche() {
    const { gs, team, tErr } = baseGames();
    const conds = readConds();
    const out = $("suOut");
    if (tErr) { out.innerHTML = `<p class="warn">Verein nicht gefunden. Bitte aus der Vorschlagsliste wählen.</p>`; return; }
    if (!conds.length) { out.innerHTML = `<p class="warn">Bitte mindestens eine Bedingung hinzufügen.</p>`; return; }
    let ohne = 0; const hits = [], mitDaten = [];
    for (const g of gs) {
      const vals = conds.map(k => k.c.get(g));
      if (vals.some(v => v == null)) { ohne++; continue; }
      mitDaten.push(g);
      if (conds.every((k, i) => k.test(vals[i]))) hits.push(g);
    }
    HITS = hits;
    const monthly = (() => { const ys = new Set(mitDaten.map(g => g.datum.slice(0, 4))); return ys.size <= 1; })();
    const grp = (arr, key) => { const m = new Map(); arr.forEach(g => { const k = key(g); m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const keyL = g => g.land + "|" + g.liga, keyT = g => monthly ? g.datum.slice(0, 7) : g.datum.slice(0, 4);
    const gl = grp(mitDaten, keyL), hl = grp(hits, keyL), gt = grp(mitDaten, keyT), ht = grp(hits, keyT);
    const lblT = k => monthly ? MONATE[+k.slice(5, 7) - 1] + " " + k.slice(0, 4) : k;
    const tab = (title, gm, hm, lbl) => `<div><h3>${title}</h3><div class="tablewrap"><table><thead><tr><th class="l">${title === "Nach Liga" ? "Liga" : (monthly ? "Monat" : "Jahr")}</th><th>Treffer</th><th>Spiele mit Daten</th><th>Anteil</th></tr></thead><tbody>` +
      [...gm.keys()].sort().map(k => `<tr><td class="l">${lbl(k)}</td><td>${hm.get(k) || 0}</td><td>${gm.get(k)}</td><td>${pc(hm.get(k) || 0, gm.get(k))}</td></tr>`).join("") + `</tbody></table></div></div>`;
    const lblL = k => { const [l, n] = k.split("|"); return `<span>${esc(l)}</span> · <span>${esc(ligaName(l, +n))}</span>`; };
    out.innerHTML = `<div class="tiles" style="margin-top:10px">
      <div class="tile"><div class="v">${hits.length}</div><div class="l">Treffer</div></div>
      <div class="tile"><div class="v">${pc(hits.length, mitDaten.length)}</div><div class="l">Anteil an Spielen mit Daten</div></div>
      <div class="tile"><div class="v">${mitDaten.length}</div><div class="l">Spiele mit Daten</div></div>
      <div class="tile"><div class="v">${ohne}</div><div class="l">ohne Daten (nicht gezählt)</div></div>
      <div class="tile"><div class="v">${gs.length}</div><div class="l">Spiele mit den Grundfiltern</div></div></div>
      ${team ? `<p class="muted"><span>Verein:</span> ${esc(team)}</p>` : ""}
      ${mitDaten.length ? "" : `<p class="warn">Für diese Auswahl gibt es in der Quelle keine Daten dazu.</p>`}
      <div class="two">${tab("Nach Liga", gl, hl, lblL)}${tab(monthly ? "Nach Monat" : "Nach Jahr", gt, ht, lblT)}</div>
      <h3><span>Passende Spiele</span> <button class="sec" id="suCsv" style="margin-left:10px;padding:4px 10px">Als CSV speichern</button></h3>
      <div id="suList"></div>`;
    $("suCsv").onclick = csv;
    sortKey = "datum"; sortDir = -1;
    liste();
  }
  const COLS = [["datum", "Datum"], ["land", "Land"], ["liga", "Liga"], ["saison", "Saison"], ["spieltag", "Spieltag"], ["heim", "Heim"], ["gast", "Gast"],
    ["ht", "HZ"], ["ft", "Endstand"], ["ecken", "Ecken"], ["karten", "Karten"], ["quote1", "1"], ["quoteX", "X"], ["quote2", "2"], ["schiri", "Schiedsrichter"]];
  const sortVal = (g, k) => k === "ht" ? (g.htH == null ? -1 : g.htH * 100 + g.htA) : k === "ft" ? g.toreH * 100 + g.toreA
    : k === "ecken" ? (g.eckenH == null ? -1 : g.eckenH + g.eckenA) : k === "karten" ? (g.gelbH == null ? -1 : g.gelbH + g.gelbA + g.rotH + g.rotA)
    : k === "spieltag" ? (g.phase === "Play-offs" ? 1000 : 0) + (g.spieltag || 0) : k === "schiri" ? (g.schiri || "") : (g[k] == null ? -1 : g[k]);
  function liste() {
    const arr = HITS.slice().sort((a, b) => { const x = sortVal(a, sortKey), y = sortVal(b, sortKey); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
    const MAX = 500;
    $("suList").innerHTML = (arr.length > MAX ? `<p class="muted"><span>Angezeigt werden die ersten 500 Spiele. Die CSV-Datei enthält alle.</span></p>` : "") +
      `<div class="tablewrap" style="max-height:520px;overflow:auto"><table><thead><tr>${COLS.map(([k, t]) => `<th data-k="${k}" style="cursor:pointer">${t}${k === sortKey ? (sortDir < 0 ? " ▼" : " ▲") : ""}</th>`).join("")}</tr></thead><tbody>` +
      arr.slice(0, MAX).map(g => `<tr><td>${dd(g.datum)}</td><td>${esc(g.land)}</td><td>${g.liga}</td><td>${g.saison}</td><td>${stLabel(g)}</td><td class="l">${esc(g.heim)}</td><td class="l">${esc(g.gast)}</td><td>${sc(g.htH, g.htA)}</td><td><b>${sc(g.toreH, g.toreA)}</b></td><td>${sc(g.eckenH, g.eckenA)}</td><td>${g.gelbH == null ? "–" : sc(g.gelbH + g.rotH, g.gelbA + g.rotA)}</td><td>${qq(g.quote1)}</td><td>${qq(g.quoteX)}</td><td>${qq(g.quote2)}</td><td class="l">${esc(g.schiri || "–")}</td></tr>`).join("") +
      `</tbody></table></div>`;
    $("suList").querySelectorAll("th[data-k]").forEach(th => th.onclick = () => {
      if (sortKey === th.dataset.k) sortDir = -sortDir; else { sortKey = th.dataset.k; sortDir = 1; }
      liste();
    });
  }
  function csv() {
    const T = window.I18N ? window.I18N.T : (s => s);
    const head = ["Datum", "Land", "Liga", "Saison", "Spieltag", "Phase", "Heim", "Gast", "HZ", "Endstand", "Ecken", "Gelb", "Rot", "Quote 1", "X", "2", "Schiedsrichter"].map(T);
    const cell = v => { v = v == null ? "" : String(v); return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    const rows = HITS.map(g => [g.datum, T(g.land), g.liga, g.saison, g.spieltag, T(g.phase === "Play-offs" ? "Play-offs" : "regulär"), g.heim, g.gast,
      g.htH == null ? "" : `${g.htH}–${g.htA}`, `${g.toreH}–${g.toreA}`, g.eckenH == null ? "" : `${g.eckenH}–${g.eckenA}`,
      g.gelbH == null ? "" : `${g.gelbH}–${g.gelbA}`, g.rotH == null ? "" : `${g.rotH}–${g.rotA}`,
      g.quote1 == null ? "" : String(g.quote1).replace(".", ","), g.quoteX == null ? "" : String(g.quoteX).replace(".", ","), g.quote2 == null ? "" : String(g.quote2).replace(".", ","), g.schiri || ""].map(cell).join(";"));
    const blob = new Blob(["﻿" + [head.join(";"), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "Suche_Fussball.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  $("suGo").onclick = suche;
  window.SUCHE = { suche, condRow, lands, setLand };
})();
