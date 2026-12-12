/*
 * SismoApp — printable notice ("Print Notice" in V2.0).
 * Builds an HTML report from the current state + computed result.
 * The browser's print dialog then saves it as PDF.
 */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CSS = [
    '#report{font-family:"Times New Roman",Georgia,serif;color:#000;font-size:11pt;line-height:1.35}',
    '#report h1{font-size:15pt;text-align:center;margin:0 0 2mm}',
    '#report .dtr{text-align:center;font-weight:bold;font-size:10.5pt;margin:0}',
    '#report .sub{text-align:center;font-style:italic;margin:1mm 0 5mm}',
    '#report h2{font-size:12.5pt;background:#dbe5f1;border-left:4px solid #1f3864;padding:1.5mm 3mm;margin:6mm 0 1mm;break-after:avoid}',
    '#report .art{font-size:9.5pt;color:#1f3864;font-style:italic;margin:0 0 2mm 1mm}',
    '#report table{width:100%;border-collapse:collapse;margin:1mm 0 2mm;break-inside:avoid}',
    '#report th,#report td{border:1px solid #7f7f7f;padding:1.2mm 2mm;vertical-align:top}',
    '#report th{background:#f2f2f2;text-align:left;font-weight:bold}',
    '#report td.n{text-align:right;white-space:nowrap}',
    '#report td.c,#report th.c{text-align:center}',
    '#report .ok{color:#007a33;font-weight:bold}',
    '#report .bad{color:#c00000;font-weight:bold}',
    '#report .rformula{font-style:italic;margin:1mm 0 2mm 2mm}',
    '#report .meta td{border:none;padding:.6mm 2mm}',
    '#report .meta{margin-bottom:3mm;border-top:2px solid #1f3864;border-bottom:2px solid #1f3864}',
    '#report img.chart{break-inside:avoid;width:100%;max-height:105mm;object-fit:contain;border:1px solid #bfbfbf}',
    '#report .foot{margin-top:6mm;font-size:9pt;color:#555;text-align:center;border-top:1px solid #999;padding-top:2mm}',
    '#report .page-break{break-before:page}',
    '#report .note{font-size:9.5pt;color:#333;margin:1mm 0 2mm 2mm}',
    '#report table.cmp-imgs td{border:none;padding:1mm;width:50%;vertical-align:top}',
    '#report table.cmp-imgs img.chart{max-height:70mm}'
  ].join('\n');

  function build(s, r, chartUrl, h) {
    if (r.code === 'rpa2024') return build24(s, r, chartUrl, h);
    if (r.code === 'ec8') return build8(s, r, chartUrl, h);
    var f = h.fmt;
    var D = root.SISMO_DATA;
    var today = new Date().toLocaleDateString(root.I18N ? root.I18N.locale() : 'fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    var grp = D.USAGE_GROUPS.filter(function (g) { return g.id === s.raw.group; })[0];
    var bt = D.BETA_TYPES[s.raw.betaIdx];
    var zi = r.zone != null ? D.ZONE_INFO[r.zone] : null;
    var html = [];
    var okTxt = function (b) { return b === null || b === undefined ? '—' : (b ? '<span class="ok">Condition vérifiée</span>' : '<span class="bad">Condition non vérifiée</span>'); };
    var row = function (k, v, unit) { return '<tr><th>' + k + '</th><td class="n">' + v + '</td><td>' + (unit || '') + '</td></tr>'; };

    html.push('<style>' + CSS + '</style>');
    html.push('<p class="dtr">DOCUMENT TECHNIQUE RÉGLEMENTAIRE DTR B C 2 48</p>');
    html.push('<p class="dtr">RÈGLES PARASISMIQUES ALGÉRIENNES RPA 99 / VERSION 2003</p>');
    html.push('<h1>Note de calcul sismique — Méthode statique équivalente</h1>');
    html.push('<p class="sub">Établie avec SismoApp (Université Larbi Tébessi — Tébessa)</p>');

    html.push('<table class="meta"><tr><td><b>Projet :</b> ' + esc(s.project.name || '—') + '</td><td><b>Lieu :</b> ' + esc(s.project.place || (s.raw.commune ? s.raw.commune + ', ' : '') + s.raw.wilaya) + '</td></tr>' +
      '<tr><td><b>Établi par :</b> ' + esc(s.project.author || '—') + '</td><td><b>Date :</b> ' + esc(today) + '</td></tr></table>');

    // 1. Données générales
    html.push('<h2>1. Données générales</h2><p class="art">RPA 99 / 2003 — Art. 3.1, 3.2, 3.3 ; Tableaux 4.1, 4.2, 4.3, 4.7</p>');
    html.push('<table><tr><th>Wilaya / commune</th><td colspan="2">' + esc(s.raw.wilaya) + (s.raw.commune ? ' / ' + esc(s.raw.commune) : '') + '</td></tr>' +
      '<tr><th>Zone sismique</th><td colspan="2">' + (r.zone != null ? 'Zone ' + esc(r.zone) + ' — ' + esc(zi.label) : '—') + '</td></tr>' +
      '<tr><th>Groupe d\'usage</th><td colspan="2">' + (grp ? 'Groupe ' + esc(grp.id) + ' — ' + esc(grp.label) : '—') + '</td></tr>' +
      row('Coefficient d\'accélération de zone A', f(r.A, 2), 'sans unité') +
      '<tr><th>Système de contreventement</th><td colspan="2">' + (r.rSys ? esc(r.rSys.cat) + ' — ' + esc(r.rSys.label) : '—') + '</td></tr>' +
      row('Coefficient de comportement R', f(r.R, 1), 'sans unité') +
      '<tr><th>Site</th><td colspan="2">' + (r.site ? esc(r.site.label) : '—') + '</td></tr>' +
      row('Périodes caractéristiques T1 / T2', r.site ? f(r.site.T1, 2) + ' / ' + f(r.site.T2, 2) : '—', 's') +
      row('Amortissement critique ξ', f(r.xi, 0), '%') +
      row('Facteur de correction d\'amortissement η = √(7/(2+ξ)) ≥ 0,7', f(r.eta, 3), 'sans unité') +
      '</table>');

    // 2. Poids
    html.push('<h2>2. Poids total de la structure W</h2><p class="art">RPA 99 / 2003 — Art. 4.2.3, Tableau 4.5</p>');
    html.push('<p class="rformula">W = W<sub>G</sub> + β · W<sub>Q</sub></p>');
    html.push('<table>' + row('W<sub>G</sub> : charges permanentes et équipements fixes', f(s.raw.WG, 2), 'kN') +
      row('W<sub>Q</sub> : charges d\'exploitation', f(s.raw.WQ, 2), 'kN') +
      row('β : coefficient de pondération' + (bt ? ' (' + esc(bt.label) + ')' : ''), f(r.beta, 2), 'sans unité') +
      row('<b>W : poids total</b>', '<b>' + f(r.W, 2) + '</b>', 'kN') + '</table>');

    // 3. Q
    html.push('<h2>3. Facteur de qualité Q</h2><p class="art">RPA 99 / 2003 — Art. 4.2.3, Tableau 4.4 — Q = 1 + Σ P<sub>q</sub></p>');
    html.push('<table><tr><th>Critère q</th><th class="c">P<sub>q</sub></th><th class="c">Sens X</th><th class="c">Sens Y</th></tr>');
    D.Q_CRITERIA.forEach(function (c) {
      var ox = r.obsX[c.id], oy = r.obsY[c.id];
      var cell = function (o) { return '<td class="c">' + (o ? 'Observé (0)' : '<span class="bad">Non observé (' + f(c.pq, 2) + ')</span>') + '</td>'; };
      html.push('<tr><td>' + c.id + '. ' + esc(c.label) + '</td><td class="c">' + f(c.pq, 2) + '</td>' + cell(ox) + cell(oy) + '</tr>');
    });
    html.push('<tr><th colspan="2">Facteur de qualité</th><th class="c">Qx = ' + f(r.Qx, 2) + '</th><th class="c">Qy = ' + f(r.Qy, 2) + '</th></tr></table>');
    var regLine = function (title, res) {
      var parts = res.checks.filter(function (c) { return c.value !== null; }).map(function (c) {
        return esc(c.label) + ' = ' + f(c.value, 2) + ' (' + esc(c.rule) + ') ' + (c.ok ? '<span class="ok">OK</span>' : '<span class="bad">Non</span>');
      });
      return parts.length ? '<p class="note"><b>' + title + ' :</b> ' + parts.join(' ; ') + '</p>' : '';
    };
    html.push(regLine('Régularité en plan (Art. 3.5.1)', r.plan));
    html.push(regLine('Régularité en élévation (Art. 3.5.1)', r.elev));

    // 4. Période
    html.push('<h2>4. Estimation de la période fondamentale T</h2><p class="art">RPA 99 / 2003 — Art. 4.2.4, Tableau 4.6</p>');
    html.push('<p class="rformula">T = C<sub>T</sub> · h<sub>N</sub><sup>3/4</sup> ; pour les cas 3 et 4 : T = min(C<sub>T</sub> · h<sub>N</sub><sup>3/4</sup> ; 0,09 h<sub>N</sub> / √D)</p>');
    var per = function (lbl, e, rt, ct, Dd, Tana) {
      return '<tr><th>' + lbl + '</th>' +
        '<td class="c">' + (isNum(ct) ? ct + 1 : '—') + '</td><td class="n">' + (e ? f(e.CT, 3) : '—') + '</td>' +
        '<td class="n">' + f(Dd, 2) + '</td>' +
        '<td class="n">' + (e ? f(e.Tct, 3) : '—') + '</td>' +
        '<td class="n">' + (e && e.minWithD ? f(e.TD, 3) : '—') + '</td>' +
        '<td class="n">' + (e ? f(e.Temp, 3) : '—') + '</td>' +
        '<td class="n">' + (rt ? f(rt.Tmax, 3) : '—') + '</td>' +
        '<td class="n">' + (Tana > 0 ? f(Tana, 3) : '—') + '</td>' +
        '<td class="n"><b>' + (rt ? f(rt.T, 3) : '—') + '</b></td></tr>';
    };
    html.push('<table><tr><th></th><th class="c">Cas</th><th class="c">C<sub>T</sub></th><th class="c">D (m)</th><th class="c">C<sub>T</sub>h<sub>N</sub><sup>3/4</sup></th><th class="c">0,09h<sub>N</sub>/√D</th><th class="c">T<sub>emp</sub></th><th class="c">1,3 T<sub>emp</sub></th><th class="c">T<sub>ana</sub></th><th class="c">T retenue (s)</th></tr>' +
      per('Sens X', r.ex, r.rx, s.d.ctX, s.d.Lx, s.d.TanaX) + per('Sens Y', r.ey, r.ry, s.d.ctY, s.d.Ly, s.d.TanaY) + '</table>');
    html.push('<p class="note">h<sub>N</sub> = ' + f(s.d.H, 2) + ' m. Période retenue pour D : T<sub>ana</sub> ≤ T<sub>emp</sub> ⇒ T = T<sub>emp</sub> ; T<sub>emp</sub> &lt; T<sub>ana</sub> &lt; 1,3 T<sub>emp</sub> ⇒ T = T<sub>ana</sub> ; T<sub>ana</sub> ≥ 1,3 T<sub>emp</sub> ⇒ T = 1,3 T<sub>emp</sub>.</p>');

    // 5. D
    html.push('<h2>5. Facteur d\'amplification dynamique moyen D</h2><p class="art">RPA 99 / 2003 — Art. 4.2.3, Formule 4.2</p>');
    html.push('<p class="rformula">D = 2,5η si 0 ≤ T ≤ T2 ; D = 2,5η (T2/T)<sup>2/3</sup> si T2 ≤ T ≤ 3 s ; D = 2,5η (T2/3)<sup>2/3</sup> (3/T)<sup>5/3</sup> si T ≥ 3 s</p>');
    html.push('<table><tr><th></th><th class="c">T (s)</th><th class="c">T2 (s)</th><th class="c">η</th><th class="c">D</th></tr>' +
      '<tr><th>Sens X</th><td class="n">' + f(r.Tx, 3) + '</td><td class="n">' + (r.site ? f(r.site.T2, 2) : '—') + '</td><td class="n">' + f(r.eta, 3) + '</td><td class="n"><b>' + f(r.Dx, 3) + '</b></td></tr>' +
      '<tr><th>Sens Y</th><td class="n">' + f(r.Ty, 3) + '</td><td class="n">' + (r.site ? f(r.site.T2, 2) : '—') + '</td><td class="n">' + f(r.eta, 3) + '</td><td class="n"><b>' + f(r.Dy, 3) + '</b></td></tr></table>');

    // 6. V
    html.push('<h2>6. Force sismique totale V</h2><p class="art">RPA 99 / 2003 — Art. 4.2.3, Formule 4.1</p>');
    html.push('<p class="rformula">V = (A · D · Q / R) · W</p>');
    html.push('<table><tr><th></th><th class="c">A</th><th class="c">D</th><th class="c">Q</th><th class="c">R</th><th class="c">W (kN)</th><th class="c">V (kN)</th></tr>' +
      '<tr><th>Sens X</th><td class="n">' + f(r.A, 2) + '</td><td class="n">' + f(r.Dx, 3) + '</td><td class="n">' + f(r.Qx, 2) + '</td><td class="n">' + f(r.R, 1) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vx, 2) + '</b></td></tr>' +
      '<tr><th>Sens Y</th><td class="n">' + f(r.A, 2) + '</td><td class="n">' + f(r.Dy, 3) + '</td><td class="n">' + f(r.Qy, 2) + '</td><td class="n">' + f(r.R, 1) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vy, 2) + '</b></td></tr></table>');

    // 7. 0.8 V
    html.push('<h2>7. Résultante des forces sismiques de calcul</h2><p class="art">RPA 99 / 2003 — Art. 4.3.6 — V<sub>t</sub> ≥ 0,80 V</p>');
    var chk = function (lbl, c, Vt, V) {
      return '<tr><th>' + lbl + '</th><td class="n">' + f(Vt, 2) + '</td><td class="n">' + f(V, 2) + '</td><td class="n">' + (c ? f(c.V08, 2) : '—') + '</td>' +
        '<td class="n">' + (c && c.ratio != null ? f(c.ratio, 3) : '—') + '</td><td class="c">' + (c ? okTxt(c.ok) : '—') +
        (c && c.ok === false ? '<br>majoration × ' + f(c.factor, 3) : '') + '</td></tr>';
    };
    html.push('<table><tr><th></th><th class="c">V<sub>t</sub> dynamique (kN)</th><th class="c">V statique (kN)</th><th class="c">0,8 V (kN)</th><th class="c">0,8 V / V<sub>t</sub></th><th class="c">Résultat</th></tr>' +
      chk('Sens X', r.chkX, s.v.Ex, r.Vx) + chk('Sens Y', r.chkY, s.v.Ey, r.Vy) + '</table>');

    // 8. Spectre
    html.push('<h2>8. Spectre de réponse de calcul</h2><p class="art">RPA 99 / 2003 — Art. 4.3.3, Formule 4.13</p>');
    if (chartUrl) html.push('<img class="chart" src="' + chartUrl + '" alt="Spectre de réponse">');
    html.push('<table>' + row('Coefficient d\'accélération de zone A', f(r.A, 2), '') +
      row('Facteur de correction d\'amortissement η', f(r.eta, 3), '') +
      row('Coefficient de comportement R', f(r.R, 1), '') +
      row('Facteur de qualité Qx / Qy', f(r.Qx, 2) + ' / ' + f(r.Qy, 2), '') +
      row('Périodes caractéristiques T1 / T2', r.site ? f(r.site.T1, 2) + ' / ' + f(r.site.T2, 2) : '—', 's') + '</table>');

    // 9. ν
    var shape = { carre: 'Carré a = ' + f(s.nu.a, 0) + ' cm', rect: 'Rectangulaire a × b = ' + f(s.nu.a, 0) + ' × ' + f(s.nu.b, 0) + ' cm', circ: 'Circulaire D = ' + f(s.nu.Dc, 0) + ' cm' }[s.nu.shape];
    html.push('<h2>9. Effort normal réduit ν</h2><p class="art">RPA 99 / 2003 — Art. 7.4.3.1</p>');
    html.push('<p class="rformula">ν = N<sub>d</sub> / (B<sub>c</sub> · f<sub>c28</sub>) ≤ 0,30</p>');
    html.push('<table><tr><th>Section du poteau</th><td colspan="2">' + esc(shape) + '</td></tr>' +
      row('B<sub>c</sub> : section brute', f(r.Bc, 2), 'cm²') +
      row('f<sub>c28</sub>', f(s.nu.fc28, 1), 'MPa') +
      row('N<sub>d</sub> : effort normal de calcul', f(s.nu.Nd, 3), esc(s.nu.unit) + (s.nu.unit === 't' ? ' (1 t = 10 kN)' : '')) +
      row('<b>ν</b>', '<b>' + (r.nu ? f(r.nu.nu, 3) : '—') + '</b>', r.nu ? okTxt(r.nu.ok) : '') + '</table>');

    if (r.st && r.st.n) html.push(storeySections(s, r, h, f));

    html.push('<p class="foot">SismoApp — méthode statique équivalente RPA 99 / Version 2003 — document généré le ' + esc(today) +
      '. Les résultats doivent être vérifiés par un ingénieur qualifié.</p>');
    return html.join('\n');
  }

  /** Notice according to RPA 2024. */
  function build24(s, r, chartUrl, h) {
    var f = h.fmt;
    var D = root.SISMO_DATA, D24 = root.SISMO_DATA_2024;
    var today = new Date().toLocaleDateString(root.I18N ? root.I18N.locale() : 'fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    var grp = D24.USAGE_GROUPS.filter(function (g) { return g.id === s.raw.group; })[0];
    var bt = D.BETA_TYPES[s.raw.betaIdx];
    var zi = r.zone != null ? D24.ZONE_INFO[r.zone] : null;
    var sp = r.siteP;
    var site = D24.SITES.filter(function (x) { return x.id === s.d.site; })[0];
    var html = [];
    var okTxt = function (b) { return b === null || b === undefined ? '—' : (b ? '<span class="ok">Condition vérifiée</span>' : '<span class="bad">Condition non vérifiée</span>'); };
    var row = function (k, v, unit) { return '<tr><th>' + k + '</th><td class="n">' + v + '</td><td>' + (unit || '') + '</td></tr>'; };

    html.push('<style>' + CSS + '</style>');
    html.push('<p class="dtr">DOCUMENT TECHNIQUE RÉGLEMENTAIRE DTR B C 2-48</p>');
    html.push('<p class="dtr">RÈGLES PARASISMIQUES ALGÉRIENNES RPA 2024</p>');
    html.push('<h1>Note de calcul sismique — Méthode statique équivalente</h1>');
    html.push('<p class="sub">Établie avec SismoApp (Université Larbi Tébessi — Tébessa)</p>');
    html.push('<table class="meta"><tr><td><b>Projet :</b> ' + esc(s.project.name || '—') + '</td><td><b>Lieu :</b> ' + esc(s.project.place || (s.raw.commune24 ? s.raw.commune24 + ', ' : '') + s.raw.wilaya) + '</td></tr>' +
      '<tr><td><b>Établi par :</b> ' + esc(s.project.author || '—') + '</td><td><b>Date :</b> ' + esc(today) + '</td></tr></table>');

    // 1
    html.push('<h2>1. Données générales</h2><p class="art">RPA 2024 — § 3.1 à 3.6 ; Tableaux 3.2, 3.3/3.4, 3.10, 3.17 ; Annexe A</p>');
    html.push('<table><tr><th>Wilaya / commune</th><td colspan="2">' + esc(s.raw.wilaya) + (s.raw.commune24 ? ' / ' + esc(s.raw.commune24) : '') + '</td></tr>' +
      '<tr><th>Zone sismique</th><td colspan="2">' + (r.zone != null ? 'Zone ' + esc(r.zone) + ' — ' + esc(zi.label) : '—') + '</td></tr>' +
      row('Coefficient d\'accélération de zone A (Tr = 475 ans)', f(r.A, 2), 'sans unité') +
      '<tr><th>Groupe d\'importance</th><td colspan="2">' + (grp ? 'Groupe ' + esc(grp.id) + ' — ' + esc(grp.label) : '—') + '</td></tr>' +
      row('Coefficient d\'importance I', f(r.I, 2), 'sans unité') +
      '<tr><th>Classe de site</th><td colspan="2">' + (site ? esc(site.label) : '—') + '</td></tr>' +
      row('Spectre', sp ? 'Type ' + sp.type : '—', '') +
      row('Coefficient de site S', sp ? f(sp.S, 2) : '—', '') +
      row('Périodes T1 / T2 / T3', sp ? f(sp.T1, 2) + ' / ' + f(sp.T2, 2) + ' / ' + f(sp.T3, 1) : '—', 's') +
      '<tr><th>Système de contreventement</th><td colspan="2">' + (r.rSys ? esc(r.rSys.cat) + ' — ' + esc(r.rSys.label) + ' (pondération ' + esc(r.rSys.w) + ')' : '—') + '</td></tr>' +
      row('Coefficient de comportement R', f(r.R, 1), 'sans unité') +
      row('Nombre de niveaux / hauteur h<sub>N</sub>', f(s.d.nLevels, 0) + ' / ' + f(s.d.H, 2), 'm') + '</table>');
    if (r.static && r.static.ok !== null) {
      html.push('<p class="note"><b>Méthode statique équivalente (§ 4.1.2, Tableau 4.1) :</b> ' + (r.static.ok ? '<span class="ok">applicable</span>' :
        '<span class="bad">non applicable</span> — ' + esc(r.static.reasons.join(' ; '))) + ' (bâtiment ' + (r.regular ? 'régulier' : 'irrégulier') + ', h ≤ ' + r.static.hMax + ' m).</p>');
    }

    // 2
    html.push('<h2>2. Poids sismique total W</h2><p class="art">RPA 2024 — § 4.2.3, Eqn. 4.3, Tableau 4.2</p>');
    html.push('<p class="rformula">W = Σ W<sub>i</sub> ; W<sub>i</sub> = W<sub>Gi</sub> + ψ · W<sub>Qi</sub></p>');
    html.push('<table>' + row('W<sub>G</sub> : charges permanentes et équipements fixes', f(s.raw.WG, 2), 'kN') +
      row('W<sub>Q</sub> : charges d\'exploitation', f(s.raw.WQ, 2), 'kN') +
      row('ψ : coefficient d\'accompagnement' + (bt ? ' (' + esc(bt.label) + ')' : ''), f(r.beta, 2), 'sans unité') +
      row('<b>W</b>' + (r.wFromStoreys ? ' (Σ W<sub>i</sub> des étages)' : ''), '<b>' + f(r.W, 2) + '</b>', 'kN') + '</table>');

    // 3
    html.push('<h2>3. Facteur de qualité QF</h2><p class="art">RPA 2024 — § 3.8, Eqn. 3.23, Tableau 3.18 — QF = 1 + Σ P<sub>q</sub></p>');
    if (r.rSys && r.rSys.w === 'c') {
      html.push('<p class="note">Catégorie de pondération (c) : QF = 1.</p>');
    } else {
      var t = '<table><tr><th>Critère q</th><th class="c">P<sub>q</sub></th><th class="c">Sens X</th><th class="c">Sens Y</th></tr>';
      (r.qfCrit || []).forEach(function (c) {
        var cell = function (o) { return '<td class="c">' + (o ? 'Observé (0)' : '<span class="bad">Non observé (' + f(c.pq, 2) + ')</span>') + '</td>'; };
        t += '<tr><td>' + esc(c.label) + '</td><td class="c">' + f(c.pq, 2) + '</td>' + cell(r.obsX[c.id]) + cell(r.obsY[c.id]) + '</tr>';
      });
      html.push(t + '<tr><th colspan="2">Facteur de qualité</th><th class="c">QFx = ' + f(r.Qx, 2) + '</th><th class="c">QFy = ' + f(r.Qy, 2) + '</th></tr></table>');
    }

    // 4
    html.push('<h2>4. Période fondamentale T<sub>0</sub></h2><p class="art">RPA 2024 — § 4.2.4, Eqn. 4.4, Tableaux 4.3 et 4.4</p>');
    html.push('<p class="rformula">T<sub>emp</sub> = C<sub>T</sub> · h<sub>N</sub><sup>3/4</sup> ; T<sub>calcul</sub> &lt; 1,3 T<sub>emp</sub> ⇒ T<sub>0</sub> = T<sub>calcul</sub> ; sinon T<sub>0</sub> = 1,3 T<sub>emp</sub></p>');
    var per = function (lbl, e, rt, ct, Tc) {
      return '<tr><th>' + lbl + '</th><td class="c">' + (isNum(ct) ? ct + 1 : '—') + '</td><td class="n">' + (e ? f(e.CT, 3) : '—') + '</td><td class="n">' + (e ? f(e.Temp, 3) : '—') +
        '</td><td class="n">' + (rt ? f(rt.Tmax, 3) : '—') + '</td><td class="n">' + (Tc > 0 ? f(Tc, 3) : '—') + '</td><td class="n"><b>' + (rt ? f(rt.T, 3) : '—') + '</b></td></tr>';
    };
    html.push('<table><tr><th></th><th class="c">Cas</th><th class="c">C<sub>T</sub></th><th class="c">T<sub>emp</sub> (s)</th><th class="c">1,3 T<sub>emp</sub></th><th class="c">T<sub>calcul</sub></th><th class="c">T<sub>0</sub> (s)</th></tr>' +
      per('Sens X', r.ex, r.rx, s.d.ctX, s.d.TanaX) + per('Sens Y', r.ey, r.ry, s.d.ctY, s.d.TanaY) + '</table>');

    // 5
    html.push('<h2>5. Spectre de calcul et force sismique totale V</h2><p class="art">RPA 2024 — § 3.3.3 (Eqn. 3.15), § 4.2.3 (Eqn. 4.1, 4.2)</p>');
    html.push('<p class="rformula">V = λ · S<sub>ad</sub>/g(T<sub>0</sub>) · W ; λ = 0,85 si T<sub>0</sub> ≤ 2·T2 et plus de 2 niveaux, sinon 1 ; S<sub>ad</sub>/g ≥ 0,2·A·I</p>');
    html.push('<table><tr><th></th><th class="c">T<sub>0</sub> (s)</th><th class="c">QF</th><th class="c">S<sub>ad</sub>/g (T<sub>0</sub>)</th><th class="c">λ</th><th class="c">W (kN)</th><th class="c">V (kN)</th></tr>' +
      '<tr><th>Sens X</th><td class="n">' + f(r.Tx, 3) + '</td><td class="n">' + f(r.Qx, 2) + '</td><td class="n">' + f(r.SadX, 4) + '</td><td class="n">' + f(r.lamX, 2) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vx, 2) + '</b></td></tr>' +
      '<tr><th>Sens Y</th><td class="n">' + f(r.Ty, 3) + '</td><td class="n">' + f(r.Qy, 2) + '</td><td class="n">' + f(r.SadY, 4) + '</td><td class="n">' + f(r.lamY, 2) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vy, 2) + '</b></td></tr></table>');

    // 6
    html.push('<h2>6. Résultante des forces sismiques de calcul</h2><p class="art">RPA 2024 — § 4.3.5 — V<sub>t</sub> ≥ 0,80 V (V avec la période empirique)</p>');
    var chk = function (lbl, c, Vt) {
      return '<tr><th>' + lbl + '</th><td class="n">' + f(Vt, 2) + '</td><td class="n">' + (c ? f(c.Vref, 2) : '—') + '</td><td class="n">' + (c ? f(c.V08, 2) : '—') + '</td>' +
        '<td class="n">' + (c && c.ratio != null ? f(c.ratio, 3) : '—') + '</td><td class="c">' + (c ? okTxt(c.ok) : '—') + (c && c.ok === false ? '<br>majoration × ' + f(c.factor, 3) : '') + '</td></tr>';
    };
    html.push('<table><tr><th></th><th class="c">V<sub>t</sub> dynamique (kN)</th><th class="c">V (T<sub>emp</sub>) (kN)</th><th class="c">0,8 V (kN)</th><th class="c">0,8 V / V<sub>t</sub></th><th class="c">Résultat</th></tr>' +
      chk('Sens X', r.chkX, s.v.Ex) + chk('Sens Y', r.chkY, s.v.Ey) + '</table>');

    // 7
    html.push('<h2>7. Spectre de calcul</h2><p class="art">RPA 2024 — § 3.3.3, Eqn. 3.15</p>');
    if (chartUrl) html.push('<img class="chart" src="' + chartUrl + '" alt="Spectre de calcul RPA 2024">');

    // 8
    var shape = { carre: 'Carré a = ' + f(s.nu.a, 0) + ' cm', rect: 'Rectangulaire a × b = ' + f(s.nu.a, 0) + ' × ' + f(s.nu.b, 0) + ' cm', circ: 'Circulaire D = ' + f(s.nu.Dc, 0) + ' cm' }[s.nu.shape];
    html.push('<h2>8. Effort normal réduit ν</h2><p class="art">RPA 2024 — § 7.4, Eqn. 7.5</p>');
    html.push('<p class="rformula">ν = N<sub>d</sub> / (B<sub>c</sub> · f<sub>c28</sub>) ≤ 0,35</p>');
    html.push('<table><tr><th>Section du poteau</th><td colspan="2">' + esc(shape) + '</td></tr>' +
      row('B<sub>c</sub>', f(r.Bc, 2), 'cm²') + row('f<sub>c28</sub>', f(s.nu.fc28, 1), 'MPa') +
      row('N<sub>d</sub>', f(s.nu.Nd, 3), esc(s.nu.unit) + (s.nu.unit === 't' ? ' (1 t = 10 kN)' : '')) +
      row('<b>ν</b>', '<b>' + (r.nu ? f(r.nu.nu, 3) : '—') + '</b>', r.nu ? okTxt(r.nu.ok) : '') + '</table>');

    if (r.st && r.st.n) html.push(storeySections(s, r, h, f).replace(/<h2>1(\d)\./g, function (m, d) { return '<h2>' + (+d + 9) + '.'; }));

    html.push('<p class="foot">SismoApp — méthode statique équivalente RPA 2024 (DTR B C 2-48) — document généré le ' + esc(today) +
      '. Les résultats doivent être vérifiés par un ingénieur qualifié.</p>');
    return html.join('\n');
  }

  /** Notice according to EN 1998-1 (recommended values). */
  function build8(s, r, chartUrl, h) {
    var f = h.fmt, E = s.ec8, DE = root.SISMO_DATA_EC8;
    var today = new Date().toLocaleDateString(root.I18N ? root.I18N.locale() : 'fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    var g = r.gp, bf = r.bf;
    var ground = DE.GROUND.filter(function (x) { return x.id === E.ground; })[0];
    var cat = DE.PSI2.filter(function (x) { return x.id === E.psiCat; })[0];
    var html = [];
    var row = function (k, v, unit) { return '<tr><th>' + k + '</th><td class="n">' + v + '</td><td>' + (unit || '') + '</td></tr>'; };
    var okTxt = function (b) { return b === null || b === undefined ? '—' : (b ? '<span class="ok">Condition vérifiée</span>' : '<span class="bad">Condition non vérifiée</span>'); };

    html.push('<style>' + CSS + '</style>');
    html.push('<p class="dtr">EN 1998-1:2004 — EUROCODE 8 : CALCUL DES STRUCTURES POUR LEUR RÉSISTANCE AUX SÉISMES</p>');
    html.push('<p class="dtr">Partie 1 : règles générales, actions sismiques et règles pour les bâtiments — valeurs recommandées</p>');
    html.push('<h1>Note de calcul sismique — Méthode des forces latérales</h1>');
    html.push('<p class="sub">Établie avec SismoApp (Université Larbi Tébessi — Tébessa)</p>');
    html.push('<table class="meta"><tr><td><b>Projet :</b> ' + esc(s.project.name || '—') + '</td><td><b>Lieu :</b> ' + esc(s.project.place || s.raw.wilaya) + '</td></tr>' +
      '<tr><td><b>Établi par :</b> ' + esc(s.project.author || '—') + '</td><td><b>Date :</b> ' + esc(today) + '</td></tr></table>');
    html.push('<p class="note">Aucune Annexe nationale algérienne n\'existe pour l\'EN 1998-1 : les paramètres déterminés au niveau national (γ<sub>I</sub>, S, T<sub>B</sub>, T<sub>C</sub>, T<sub>D</sub>, β, ν, ψ…) prennent les valeurs recommandées. a<sub>gR</sub> est une donnée du projet.</p>');

    // 1
    html.push('<h2>1. Action sismique</h2><p class="art">EN 1998-1 — § 3.1, 3.2.1, 3.2.2 ; Tableaux 3.1 à 3.3, 4.3</p>');
    html.push('<table>' + row('Accélération de référence a<sub>gR</sub>', f(E.agR, 3), 'm/s²') +
      row('Classe d\'importance / γ<sub>I</sub>', esc(E.importance) + ' / ' + f(r.gammaI, 1), '') +
      row('<b>a<sub>g</sub> = γ<sub>I</sub>·a<sub>gR</sub></b>', '<b>' + f(r.ag, 3) + '</b>', 'm/s² (' + f(r.ag / DE.G, 3) + ' g)') +
      '<tr><th>Classe de sol</th><td colspan="2">' + (ground ? esc(ground.label) : '—') + '</td></tr>' +
      row('Spectre', g ? 'Type ' + g.type : '—', '') +
      row('S / T<sub>B</sub> / T<sub>C</sub> / T<sub>D</sub>', g ? f(g.S, 2) + ' / ' + f(g.TB, 2) + ' / ' + f(g.TC, 2) + ' / ' + f(g.TD, 1) : '—', 's') +
      row('a<sub>g</sub>·S', isNum(r.ag) && g ? f(r.ag * g.S / DE.G, 3) : '—', 'g') + '</table>');

    // 2
    html.push('<h2>2. Masse sismique</h2><p class="art">EN 1998-1 — § 3.2.4, 4.2.4, Tableau 4.2 ; EN 1990 Tableau A1.1</p>');
    html.push('<p class="rformula">m = Σ G<sub>k,j</sub> + Σ ψ<sub>E,i</sub>·Q<sub>k,i</sub> ; ψ<sub>E,i</sub> = φ·ψ<sub>2,i</sub> (exprimé ici en poids, kN)</p>');
    html.push('<table>' + row('Σ G<sub>k</sub>', f(s.raw.WG, 2), 'kN') + row('Σ Q<sub>k</sub>', f(s.raw.WQ, 2), 'kN') +
      row('ψ<sub>2</sub>' + (cat ? ' (' + esc(cat.label) + ')' : ''), f(r.psi2, 1), '') + row('φ', f(E.phi, 1), '') +
      row('ψ<sub>E</sub> = φ·ψ<sub>2</sub>', f(r.psiE, 2), '') +
      row('<b>W = m·g</b>' + (r.wFromStoreys ? ' (Σ W<sub>i</sub> des étages)' : ''), '<b>' + f(r.W, 2) + '</b>', 'kN') + '</table>');

    // 3
    html.push('<h2>3. Régularité et coefficient de comportement q</h2><p class="art">EN 1998-1 — § 4.2.3, Tableau 4.1 ; § 5.2.2.2, Tableau 5.1 ; § 6.3.2, Tableau 6.2</p>');
    html.push('<table><tr><th>Régulier en plan / en élévation</th><td colspan="2">' + (E.regularPlan ? 'Oui' : 'Non') + ' / ' + (E.regularElev ? 'Oui' : 'Non') + '</td></tr>' +
      '<tr><th>Matériau / type structural</th><td colspan="2">' + (E.material === 'steel' ? 'Acier' : 'Béton armé') + ' — ' + (bf ? esc(bf.sys.label) : '—') + '</td></tr>' +
      row('Classe de ductilité', esc(E.ductility), '') +
      row('α<sub>u</sub>/α<sub>1</sub> retenu', bf && isNum(bf.auEff) ? f(bf.auEff, 3) : '—', '') +
      row('q<sub>0</sub>' + (E.regularElev ? '' : ' (réduit de 20 %, non régulier en élévation)'), bf ? f(bf.q0, 2) : '—', '') +
      row('k<sub>w</sub>', bf ? f(bf.kw, 2) : '—', '') +
      row('<b>q = q<sub>0</sub>·k<sub>w</sub> ≥ 1,5</b>', '<b>' + f(r.q, 2) + '</b>', '') + '</table>');

    // 4
    html.push('<h2>4. Période fondamentale T<sub>1</sub></h2><p class="art">EN 1998-1 — § 4.3.3.2.2</p>');
    html.push('<p class="rformula">T<sub>1</sub> = C<sub>t</sub> · H<sup>3/4</sup> (H ≤ 40 m), ou T<sub>1</sub> issue d\'un calcul dynamique</p>');
    var per = function (lbl, e, rt, Tc) {
      return '<tr><th>' + lbl + '</th><td class="n">' + (e ? f(e.CT, 3) : '—') + '</td><td class="n">' + (e ? f(e.Temp, 3) : '—') + '</td><td class="n">' +
        (Tc > 0 ? f(Tc, 3) : '—') + '</td><td class="n"><b>' + (rt ? f(rt.T, 3) : '—') + '</b></td></tr>';
    };
    html.push('<table><tr><th></th><th class="c">C<sub>t</sub></th><th class="c">C<sub>t</sub>·H<sup>3/4</sup> (s)</th><th class="c">T calculée (s)</th><th class="c">T<sub>1</sub> (s)</th></tr>' +
      per('Sens X', r.ex, r.rx, s.d.TanaX) + per('Sens Y', r.ey, r.ry, s.d.TanaY) + '</table>');
    html.push('<p class="note">H = ' + f(s.d.H, 2) + ' m ; ' + f(s.d.nLevels, 0) + ' niveaux.</p>');
    if (r.lfm && r.lfm.ok !== null) {
      html.push('<p class="note"><b>Méthode des forces latérales (§ 4.3.3.2.1) :</b> ' + (r.lfm.ok ? '<span class="ok">applicable</span>' :
        '<span class="bad">non applicable</span> — ' + esc(r.lfm.reasons.join(' ; '))) + ' (T<sub>1</sub> ≤ min(4·T<sub>C</sub> ; 2 s) = ' + f(r.lfm.limit, 2) + ' s, régularité en élévation).</p>');
    }

    // 5
    html.push('<h2>5. Effort tranchant à la base F<sub>b</sub></h2><p class="art">EN 1998-1 — § 3.2.2.5 (Eqn. 3.13 à 3.16), § 4.3.3.2.2 (Eqn. 4.5)</p>');
    html.push('<p class="rformula">F<sub>b</sub> = S<sub>d</sub>(T<sub>1</sub>) · m · λ ; λ = 0,85 si T<sub>1</sub> ≤ 2·T<sub>C</sub> et plus de 2 niveaux, sinon 1,0 ; S<sub>d</sub>(T) ≥ β·a<sub>g</sub> (β = 0,2)</p>');
    html.push('<table><tr><th></th><th class="c">T<sub>1</sub> (s)</th><th class="c">S<sub>d</sub>(T<sub>1</sub>)/g</th><th class="c">λ</th><th class="c">W (kN)</th><th class="c">F<sub>b</sub> (kN)</th></tr>' +
      '<tr><th>Sens X</th><td class="n">' + f(r.Tx, 3) + '</td><td class="n">' + f(r.SdX, 4) + '</td><td class="n">' + f(r.lamX, 2) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vx, 2) + '</b></td></tr>' +
      '<tr><th>Sens Y</th><td class="n">' + f(r.Ty, 3) + '</td><td class="n">' + f(r.SdY, 4) + '</td><td class="n">' + f(r.lamY, 2) + '</td><td class="n">' + f(r.W, 2) + '</td><td class="n"><b>' + f(r.Vy, 2) + '</b></td></tr></table>');

    // 6
    html.push('<h2>6. Spectre de calcul</h2><p class="art">EN 1998-1 — § 3.2.2.5</p>');
    if (chartUrl) html.push('<img class="chart" src="' + chartUrl + '" alt="Spectre de calcul EN 1998-1">');

    // 7
    var shape = { carre: 'Carré a = ' + f(s.nu.a, 0) + ' cm', rect: 'Rectangulaire a × b = ' + f(s.nu.a, 0) + ' × ' + f(s.nu.b, 0) + ' cm', circ: 'Circulaire D = ' + f(s.nu.Dc, 0) + ' cm' }[s.nu.shape];
    html.push('<h2>7. Effort normal réduit ν<sub>d</sub> des poteaux</h2><p class="art">EN 1998-1 — § 5.4.3.2.1(3) (DCM), § 5.5.3.2.1(3) (DCH)</p>');
    html.push('<p class="rformula">ν<sub>d</sub> = N<sub>Ed</sub> / (A<sub>c</sub> · f<sub>cd</sub>) ; f<sub>cd</sub> = f<sub>ck</sub> / 1,5 ; ν<sub>d</sub> ≤ 0,65 (DCM), 0,55 (DCH)</p>');
    html.push('<table><tr><th>Section du poteau</th><td colspan="2">' + esc(shape) + '</td></tr>' +
      row('A<sub>c</sub>', f(r.Bc, 2), 'cm²') + row('f<sub>ck</sub> / f<sub>cd</sub>', f(s.nu.fc28, 1) + ' / ' + (r.nu ? f(r.nu.fcd, 2) : '—'), 'MPa') +
      row('N<sub>Ed</sub>', f(s.nu.Nd, 3), esc(s.nu.unit) + (s.nu.unit === 't' ? ' (1 t = 10 kN)' : '')) +
      row('<b>ν<sub>d</sub></b>', '<b>' + (r.nu ? f(r.nu.nu, 3) : '—') + '</b>', r.nu ? (r.nu.ok === null ? 'DCL : pas de limite EN 1998-1' : okTxt(r.nu.ok)) : '') + '</table>');

    if (r.st && r.st.n) html.push(storeySections(s, r, h, f).replace(/<h2>1(\d)\./g, function (m, d) { return '<h2>' + (+d + 8) + '.'; }));

    html.push('<p class="foot">SismoApp — méthode des forces latérales EN 1998-1 (valeurs recommandées) — document généré le ' + esc(today) +
      '. Les résultats doivent être vérifiés par un ingénieur qualifié.</p>');
    return html.join('\n');
  }

  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  /** Sections 10–13: storey distribution, displacements, P-Δ, seismic joint. */
  function storeySections(s, r, h, f) {
    var st = r.st, rules = st.rules, n = st.n, html = [];
    var okCell = function (ok) { return ok === null || ok === undefined ? '<td class="c">—</td>' : '<td class="c">' + (ok ? '<span class="ok">OK</span>' : '<span class="bad">Non</span>') + '</td>'; };

    // 10. Distribution
    html.push('<h2>10. Distribution de la résultante des forces sismiques selon la hauteur</h2><p class="art">' + esc(rules.label) + ' — ' + esc(rules.articles.dist) + '</p>');
    html.push(rules.noTopForce
      ? '<p class="rformula">F<sub>i</sub> = F<sub>b</sub> · z<sub>i</sub>·m<sub>i</sub> / Σ z<sub>j</sub>·m<sub>j</sub> (pas de force en tête) ; V<sub>k</sub> = Σ<sub>i≥k</sub> F<sub>i</sub></p>'
      : '<p class="rformula">F<sub>t</sub> = 0,07·T·V si T &gt; 0,7 s (F<sub>t</sub> ≤ 0,25 V), sinon F<sub>t</sub> = 0 ; F<sub>i</sub> = (V − F<sub>t</sub>)·W<sub>i</sub>·h<sub>i</sub> / Σ W<sub>j</sub>·h<sub>j</sub> ; V<sub>k</sub> = F<sub>t</sub> + Σ<sub>i≥k</sub> F<sub>i</sub></p>');
    var dx = st.x.dist, dy = st.y.dist;
    if (dx || dy) {
      html.push('<table><tr><th></th><th class="c">T (s)</th><th class="c">V (kN)</th><th class="c">F<sub>t</sub> (kN)</th></tr>' +
        '<tr><th>Sens X</th><td class="n">' + f(r.Tx, 3) + '</td><td class="n">' + f(r.Vx, 2) + '</td><td class="n">' + (dx ? f(dx.Ft, 2) : '—') + '</td></tr>' +
        '<tr><th>Sens Y</th><td class="n">' + f(r.Ty, 3) + '</td><td class="n">' + f(r.Vy, 2) + '</td><td class="n">' + (dy ? f(dy.Ft, 2) : '—') + '</td></tr></table>');
      var any = dx || dy;
      var t = '<table><tr><th class="c">Niveau</th><th class="c">h<sub>e</sub> (m)</th><th class="c">h<sub>i</sub> (m)</th><th class="c">W<sub>i</sub> (kN)</th><th class="c">W<sub>i</sub>·h<sub>i</sub></th><th class="c">F<sub>x</sub> (kN)</th><th class="c">V<sub>k,x</sub> (kN)</th><th class="c">F<sub>y</sub> (kN)</th><th class="c">V<sub>k,y</sub> (kN)</th></tr>';
      for (var i = n - 1; i >= 0; i--) {
        t += '<tr><td class="c">' + (i + 1) + '</td><td class="n">' + f(s.st.rows[i].he, 2) + '</td><td class="n">' + f(any.hi[i], 2) + '</td><td class="n">' + f(s.st.rows[i].W, 2) +
          '</td><td class="n">' + f(any.wh[i], 1) + '</td><td class="n">' + (dx ? f(dx.F[i], 2) : '—') + '</td><td class="n">' + (dx ? f(dx.Vk[i], 2) : '—') +
          '</td><td class="n">' + (dy ? f(dy.F[i], 2) : '—') + '</td><td class="n">' + (dy ? f(dy.Vk[i], 2) : '—') + '</td></tr>';
      }
      html.push(t + '<tr><th class="c">Σ</th><td class="n">' + f(st.hN, 2) + '</td><td></td><td class="n">' + f(r.sumW, 2) + '</td><td class="n">' + f(any.sumWh, 1) + '</td><td colspan="4"></td></tr></table>');
      if (h.stChart) html.push('<img class="chart" src="' + h.stChart + '" alt="Forces Fi et efforts tranchants Vk">');
    } else {
      html.push('<p class="note">Données d\'étages incomplètes.</p>');
    }
    if (r.wFromStoreys) html.push('<p class="note">Le poids W utilisé pour V est Σ W<sub>i</sub> des étages = ' + f(r.sumW, 2) + ' kN.</p>');

    // 11 & 12. Displacements + P-Δ, per direction
    html.push('<h2>11. Déplacements et déplacements inter-étages</h2><p class="art">' + esc(rules.label) + ' — ' + esc(rules.articles.disp) + '</p>');
    html.push('<p class="rformula">' + esc(rules.dispFormula) + ' ; Δ<sub>k</sub> = δ<sub>k</sub> − δ<sub>k−1</sub> ; ' + esc(rules.driftRule) + '</p>');
    ['x', 'y'].forEach(function (ax) {
      var a = st[ax];
      var t = '<table><tr><th class="c" colspan="7">Sens ' + ax.toUpperCase() + ' — facteur ' + f(a.factor, 2) + '</th></tr><tr><th class="c">Niveau</th><th class="c">h<sub>k</sub> (m)</th><th class="c">δ<sub>ek</sub> (mm)</th><th class="c">δ<sub>k</sub> (mm)</th><th class="c">Δ<sub>k</sub> (mm)</th><th class="c">Limite (mm)</th><th class="c">Résultat</th></tr>';
      for (var k = n - 1; k >= 0; k--) {
        var d = a.disp[k] || {};
        t += '<tr><td class="c">' + (k + 1) + '</td><td class="n">' + f(s.st.rows[k].he, 2) + '</td><td class="n">' + f(d.dek, 3) + '</td><td class="n">' + f(d.dk, 2) +
          '</td><td class="n">' + f(d.Dk, 2) + '</td><td class="n">' + f(d.lim, 2) + '</td>' + okCell(d.ok) + '</tr>';
      }
      html.push(t + '</table>');
    });

    html.push('<h2>12. Justification vis-à-vis de l\'effet P-Δ</h2><p class="art">' + esc(rules.label) + ' — ' + esc(rules.articles.pdelta) + '</p>');
    html.push('<p class="rformula">θ<sub>k</sub> = P<sub>k</sub>·Δ<sub>k</sub> / (V<sub>k</sub>·h<sub>k</sub>) ≤ 0,10 ; P<sub>k</sub> = Σ<sub>i≥k</sub> W<sub>i</sub> ; V<sub>k</sub> ' + (s.st.vkSource === 'manual' ? 'issu de l\'analyse dynamique' : 'de la distribution statique') + '</p>');
    var t2 = '<table><tr><th class="c">Niveau</th><th class="c">P<sub>k</sub> (kN)</th><th class="c">V<sub>k,x</sub> (kN)</th><th class="c">θ<sub>x</sub></th><th class="c">V<sub>k,y</sub> (kN)</th><th class="c">θ<sub>y</sub></th><th class="c">Résultat X</th><th class="c">Résultat Y</th></tr>';
    var stTxt = function (p) {
      if (!p || !p.state) return '—';
      return p.state === 'ok' ? '<span class="ok">OK</span>' : p.state === 'amplify' ? '× ' + f(p.amp, 3) : p.state === 'secondorder' ? '2<sup>nd</sup> ordre' : '<span class="bad">Instable</span>';
    };
    for (var k2 = n - 1; k2 >= 0; k2--) {
      var px = st.x.pd.rows[k2], py = st.y.pd.rows[k2];
      t2 += '<tr><td class="c">' + (k2 + 1) + '</td><td class="n">' + f(px.Pk, 1) + '</td><td class="n">' + f(st.x.Vk[k2], 2) + '</td><td class="n">' + f(px.theta, 4) +
        '</td><td class="n">' + f(st.y.Vk[k2], 2) + '</td><td class="n">' + f(py.theta, 4) + '</td><td class="c">' + stTxt(px) + '</td><td class="c">' + stTxt(py) + '</td></tr>';
    }
    html.push(t2 + '</table>');
    var tm = Math.max(st.x.pd.thetaMax || 0, st.y.pd.thetaMax || 0);
    var maxT = rules.pdLimits ? rules.pdLimits.max : 0.20;
    html.push('<p class="note">θ max = ' + f(tm, 4) + ' — ' + (tm <= 0.10 ? '<span class="ok">effets du 2<sup>e</sup> ordre négligeables</span>' :
      tm <= 0.20 ? 'effets à amplifier par 1/(1−θ<sub>k</sub>)' : tm <= maxT ? 'analyse du second ordre exacte requise' : '<span class="bad">structure potentiellement instable, à redimensionner</span>') + '</p>');

    // 13. Joint
    html.push('<h2>13. Justification de la largeur des joints sismiques</h2><p class="art">' + esc(rules.label) + ' — ' + esc(rules.articles.joint) + '</p>');
    html.push('<p class="rformula">' + esc(rules.jointFormula) + '</p>');
    html.push('<table><tr><th></th><th class="c">δ<sub>1</sub> (mm)</th><th class="c">δ<sub>2</sub> (mm)</th><th class="c">d<sub>min</sub> (mm)</th></tr>' +
      '<tr><th>Sens X</th><td class="n">' + f(st.x.j1, 2) + '</td><td class="n">' + f(st.x.j2, 2) + '</td><td class="n"><b>' + f(st.x.joint, 2) + '</b></td></tr>' +
      '<tr><th>Sens Y</th><td class="n">' + f(st.y.j1, 2) + '</td><td class="n">' + f(st.y.j2, 2) + '</td><td class="n"><b>' + f(st.y.joint, 2) + '</b></td></tr></table>');
    html.push('<p class="note">δ<sub>1</sub>, δ<sub>2</sub> : déplacements maximaux des deux blocs au sommet du bloc le moins élevé (torsion et rotation des fondations comprises).</p>');

    // 14. Accidental torsion
    var tx = st.x.tors, ty = st.y.tors;
    if (tx && ty) {
      html.push('<h2>14. Torsion accidentelle</h2><p class="art">' + esc(rules.label) + ' — ' + esc(rules.articles.torsion || '') + '</p>');
      html.push('<p class="rformula">' + esc(rules.torsionRule || '') + ' ; M<sub>t,k</sub> = e · V<sub>k</sub></p>');
      var trow = '<table><tr><th></th><th class="c">L ⟂ (m)</th><th class="c">e (m)</th><th class="c">M<sub>t</sub> à la base (kN·m)</th>' +
        (tx.delta !== null ? '<th class="c">x (m)</th><th class="c">L<sub>e</sub> (m)</th><th class="c">δ</th>' : '') + '</tr>';
      [['Action X', tx], ['Action Y', ty]].forEach(function (a) {
        var t = a[1];
        trow += '<tr><th>' + a[0] + '</th><td class="n">' + f(t.L, 2) + '</td><td class="n">' + f(t.e, 3) + '</td><td class="n"><b>' + (t.res ? f(t.res.Mk[0], 1) : '—') + '</b></td>' +
          (tx.delta !== null ? '<td class="n">' + f(t.x, 2) + '</td><td class="n">' + f(t.Le, 2) + '</td><td class="n"><b>' + f(t.delta, 3) + '</b></td>' : '') + '</tr>';
      });
      html.push(trow + '</table>');
      if (tx.planar) html.push('<p class="note">Deux modèles plans (EN 1998-1 § 4.3.3.1(8)) : excentricité accidentelle doublée et δ = 1 + 1,2·x/L<sub>e</sub>.</p>');
      if (tx.res || ty.res) {
        var tt = '<table><tr><th class="c">Niveau</th><th class="c">M<sub>x,i</sub> (kN·m)</th><th class="c">M<sub>t,x</sub> (kN·m)</th><th class="c">M<sub>y,i</sub> (kN·m)</th><th class="c">M<sub>t,y</sub> (kN·m)</th></tr>';
        for (var k3 = st.n - 1; k3 >= 0; k3--) {
          tt += '<tr><td class="c">' + (k3 + 1) + '</td><td class="n">' + (tx.res ? f(tx.res.M[k3], 1) : '—') + '</td><td class="n">' + (tx.res ? f(tx.res.Mk[k3], 1) : '—') +
            '</td><td class="n">' + (ty.res ? f(ty.res.M[k3], 1) : '—') + '</td><td class="n">' + (ty.res ? f(ty.res.Mk[k3], 1) : '—') + '</td></tr>';
        }
        html.push(tt + '</table>');
      }
      html.push('<p class="note">Moments à appliquer de part et d\'autre du centre de torsion (± e).</p>');
    }
    return html.join('\n');
  }

  root.SismoReport = { build: build };
})(window);
