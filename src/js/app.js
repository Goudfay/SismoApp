/*
 * SismoApp — UI controller.
 * State lives in one object, persisted in localStorage.
 * Every input change → compute() → render(). No "Update" button needed.
 */
(function () {
  'use strict';

  var D = window.SISMO_DATA;
  var RPA = window.RPA;
  var D24 = window.SISMO_DATA_2024;
  var R24 = window.RPA2024;
  var DEC8 = window.SISMO_DATA_EC8;
  var E8 = window.EC8;
  var STORE_KEY = 'sismoapp.state.v3';
  function is24(s) { return (s || state).code === 'rpa2024'; }
  function is8(s) { return (s || state).code === 'ec8'; }
  function is03(s) { return !is24(s) && !is8(s); }

  // ------------------------------------------------------------------
  // Defaults (same example as SismoApp V2.0 "Reset")
  // ------------------------------------------------------------------
  var DEFAULTS = {
    code: 'rpa2003',
    project: { name: "R+5 à usage d'habitation", author: 'DAANI Yahia', place: 'Tébessa, Tébessa' },
    raw: { wilaya: 'Chlef', commune: 'Harchoune', commune24: 'Autres communes', group: '1A', rCat: '4b', rCat24: '4', nWalls: 70, nCols: 300, betaIdx: 0, WG: 2000, WQ: 200 },
    // Eurocode 8 (EN 1998-1, recommended values)
    ec8: {
      agR: 2.94, importance: 'II', spType: 1, ground: 'B',
      material: 'concrete', ductility: 'DCM', system: 'frame', au: 1.3, alpha0: null,
      regularPlan: true, regularElev: true,
      psiCat: 'A', phi: 0.8, ctX: 1, ctY: 1,
      driftType: 'ductile', sameFloors: false
    },
    // RPA 2024 quality-factor criteria (true = observé)
    q24: {
      obsX: { plan: true, elev: true, niv: true, trav: true, red: true },
      obsY: { plan: true, elev: true, niv: true, trav: true, red: true }
    },
    q: {
      obsX: { 1: true, 2: true, 3: true, 4: true },
      obsY: { 1: true, 2: true, 3: true, 4: true },
      shared: { 5: true, 6: true },
      plan: { L: 15, l1: 1, l2: 1, Lx: 20, Ly: 15, lx: 1, ly: 1 },
      elev: { mode: 'base', B: 15, BM: 15, Bi: 15, Bi1: 15, B2: 15, Bp: 15 }
    },
    d: { Lx: 20, Ly: 15, H: 15, TanaX: 0.6, TanaY: 0.15, ctX: 2, ctY: 2, structure: 'portique', material: 'ba', fill: 'leger', site: 'S1', nLevels: 5 },
    v: { Ex: 1600, Ey: 2000 },
    nu: { shape: 'carre', a: 25, b: 30, Dc: 30, fc28: 25, Nd: 0.35, unit: 'MN' },
    // Storeys, bottom → top (example of the V2.0 Notice sheet). δek in mm.
    st: {
      rows: [
        { he: 3.06, W: 335.24, dx: 0.505, dy: 0.522, vx: null, vy: null },
        { he: 3.06, W: 308.59, dx: 1.518, dy: 1.584, vx: null, vy: null },
        { he: 3.06, W: 304.60, dx: 2.773, dy: 2.913, vx: null, vy: null },
        { he: 3.06, W: 299.98, dx: 4.062, dy: 4.293, vx: null, vy: null },
        { he: 3.06, W: 299.98, dx: 5.270, dy: 5.592, vx: null, vy: null }
      ],
      wSource: 'raw', vkSource: 'static', dir: 'x', driftType: 'auto',
      // accidental torsion: theoretical eccentricity (RPA), element position x and Le (EC8 δ)
      tors: { ethX: null, ethY: null, xX: null, LeX: null, xY: null, LeY: null, planar: true },
      j1x: null, j1y: null, j2x: 25.28, j2y: 30
    },
    ui: { page: 'home', navCollapsed: false, summaryHidden: false, compare: false, projectDefaults: 1, collapsed: {}, lang: 'fr', cmpAlign: true, cmpDir: 'x', cmpInReport: false }
  };
  // Which state sections the Reset button restores, per page.
  var RESET_SCOPE = { home: ['project'], raw: ['raw', 'ec8'], q: ['q', 'q24'], d: ['d'], spec: ['nu'], st: ['st'] };
  var ST_COLS = ['he', 'W', 'dx', 'dy', 'vx', 'vy'];
  // ui keys that an opened project file never overrides.
  var VIEWER_UI = ['page', 'lang', 'navCollapsed', 'summaryHidden', 'collapsed'];

  var state = load();
  var lastResult = null;
  var chart = null;

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  /**
   * Merge saved / imported state onto the defaults, keeping only values of the
   * expected type (a project file is untrusted input that ends up in the report HTML).
   */
  function merge(base, over) {
    var out = clone(base);
    if (!isObj(over)) return out;
    Object.keys(over).forEach(function (k) {
      if (!(k in out)) return;
      var d = out[k], v = over[k];
      if (isObj(d)) {
        if (!isObj(v)) return;
        // an empty default object is a free-form map of booleans (ui.collapsed)
        out[k] = Object.keys(d).length ? merge(d, v) : boolMap(v);
      } else if (Array.isArray(d)) {
        if (k === 'rows' && Array.isArray(v)) out[k] = cleanRows(v);
      } else if (d === null || typeof d === 'number') {
        // numeric fields (null = empty)
        if (v === null || isNum(v)) out[k] = v;
      } else if (typeof v === typeof d) {
        out[k] = v;
      }
    });
    return out;
  }
  function boolMap(v) {
    var o = {};
    Object.keys(v).forEach(function (k) { if (typeof v[k] === 'boolean') o[k] = v[k]; });
    return o;
  }
  /** Storey rows: numbers or null only. */
  function cleanRows(rows) {
    return rows.filter(isObj).slice(0, 200).map(function (r) {
      var o = {};
      ST_COLS.forEach(function (c) { o[c] = isNum(r[c]) ? r[c] : null; });
      return o;
    });
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var ks = path.split('.'); var last = ks.pop();
    var o = ks.reduce(function (o, k) { if (!isObj(o[k])) o[k] = {}; return o[k]; }, obj);
    o[last] = val;
  }
  function parseNum(s) {
    if (s == null) return null;
    var t = String(s).replace(/[\s  ]/g, '').replace(',', '.');
    // "2,040.5" (EN) → the comma is a thousands separator: drop it
    var raw = String(s);
    if (raw.indexOf('.') >= 0 && raw.indexOf(',') >= 0) t = raw.replace(/[\s  ,]/g, '');
    if (t === '') return null;
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
    return parseFloat(t);
  }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function fmt(x, d) {
    if (!isNum(x)) return '—';
    return x.toLocaleString(window.I18N ? I18N.locale() : 'fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtIn(x) { return isNum(x) ? (window.I18N && I18N.lang === 'en' ? String(x) : String(x).replace('.', ',')) : ''; }
  function T(s) { return window.I18N ? I18N.t(s) : s; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        var st = merge(DEFAULTS, saved);
        // One-time fill of the project block for states saved before it had defaults
        // (afterwards an emptied field stays empty).
        if (!(saved.ui && saved.ui.projectDefaults)) {
          Object.keys(DEFAULTS.project).forEach(function (k) {
            if (!st.project[k]) st.project[k] = DEFAULTS.project[k];
          });
        }
        return st;
      }
    } catch (e) { /* private mode / corrupted: fall back to defaults */ }
    return clone(DEFAULTS);
  }
  var saveTimer = null;
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }
  // Never lose the last edit when the tab is closed or reloaded quickly.
  window.addEventListener('pagehide', function () { if (saveTimer) saveNow(); });
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // ------------------------------------------------------------------
  // Select population
  // ------------------------------------------------------------------
  function fillSelect(sel, options, groups) {
    sel.innerHTML = '';
    if (groups) {
      groups.forEach(function (g) {
        var og = document.createElement('optgroup'); og.label = g.label;
        g.options.forEach(function (o) { og.appendChild(new Option(o.text, o.value)); });
        sel.appendChild(og);
      });
    } else {
      options.forEach(function (o) { sel.appendChild(new Option(o.text, o.value)); });
    }
  }

  /** Selects whose options depend on the selected code. */
  function populateCode() {
    var c24 = is24();
    var groups = c24 ? D24.USAGE_GROUPS : D.USAGE_GROUPS;
    fillSelect($('#selGroup'), groups.map(function (g) {
      return { value: g.id, text: 'Groupe ' + g.id + ' — ' + g.label + (c24 ? ' (I = ' + fmt(g.I, 2) + ')' : '') };
    }));
    var rs = c24 ? D24.R_SYSTEMS : D.R_SYSTEMS;
    fillSelect($('#selR'), null, rs.map(function (g) {
      return { label: g.group, options: g.items.map(function (it) {
        return { value: it.cat, text: it.cat + ' — ' + it.label + (c24 ? ' (R = ' + fmt(it.R, 1) + ')' : '') };
      }) };
    }));
    $('#selR').dataset.bind = c24 ? 'raw.rCat24' : 'raw.rCat';
    var c8 = is8();
    var ct = c8
      ? DEC8.CT.map(function (s, i) { return { value: String(i), text: 'Ct = ' + fmt(s.ct, 3) + ' — ' + s.label }; })
      : (c24 ? D24.CT_SYSTEMS : D.CT_SYSTEMS).map(function (s, i) { return { value: String(i), text: (i + 1) + ' — ' + s.label }; });
    fillSelect($('#selCtX'), ct);
    fillSelect($('#selCtY'), ct);
    $('#selCtX').dataset.bind = c8 ? 'ec8.ctX' : 'd.ctX';
    $('#selCtY').dataset.bind = c8 ? 'ec8.ctY' : 'd.ctY';
    var sites = (c8 ? DEC8.GROUND : c24 ? D24.SITES : D.SITES).map(function (s) { return { value: s.id, text: s.label }; });
    fillSelect($('#selSite'), sites);
    fillSelect($('#selSite2'), sites);
    $('#selSite').dataset.bind = $('#selSite2').dataset.bind = c8 ? 'ec8.ground' : 'd.site';
    if (!c24 && state.d.site === 'SS') state.d.site = 'S4';
    populateQ24();
    populateEc8();
    $('#app').dataset.code = state.code;
  }

  /** EC8 selects: importance, mass categories, structural types for the material, αu/α1 defaults. */
  function populateEc8() {
    fillSelect($('#selImp'), DEC8.IMPORTANCE.map(function (x) { return { value: x.id, text: 'Classe ' + x.id + ' (γI = ' + fmt(x.gammaI, 1) + ') — ' + x.label }; }));
    fillSelect($('#selPsi2'), DEC8.PSI2.map(function (x) { return { value: x.id, text: x.label + ' (ψ2 = ' + fmt(x.psi2, 1) + ')' }; }));
    fillSelect($('#selPhi'), DEC8.PHI.map(function (x) { return { value: String(x.v), text: x.label }; }));
    var list = DEC8.SYSTEMS[state.ec8.material] || [];
    fillSelect($('#selSys8'), list.map(function (x) { return { value: x.id, text: x.label }; }));
    if (!list.some(function (x) { return x.id === state.ec8.system; })) state.ec8.system = list[0].id;
    populateAu();
  }
  function populateAu() {
    var sys = E8.system(state.ec8.material, state.ec8.system);
    var opts = (sys && sys.au.length) ? sys.au.map(function (a) { return { value: String(a.v), text: fmt(a.v, 1) + ' — ' + a.label }; }) : [{ value: '', text: 'non utilisé' }];
    fillSelect($('#selAu'), [{ value: '', text: 'Valeurs par défaut…' }].concat(sys && sys.au.length ? opts : []));
    $('#selAu').disabled = !(sys && sys.au.length);
  }
  /** Reset αu/α1 to the system's first default value. */
  function defaultAu() {
    var sys = E8.system(state.ec8.material, state.ec8.system);
    state.ec8.au = sys && sys.au.length ? sys.au[sys.au.length - 1].v : null;
  }

  /** RPA 2024 QF rows: plan/elev always (also used for the static-method check), others per category. */
  function populateQ24() {
    var sys = R24.rSystem(state.raw.rCat24);
    var crit = R24.qfCriteria(sys);
    var rows = crit.slice();
    if (sys && sys.w === 'c') {
      rows = [{ id: 'plan', pq: null, label: 'Régularité en plan (§ 3.7.1 a) — pour les conditions de la méthode statique' },
              { id: 'elev', pq: null, label: 'Régularité en élévation (§ 3.7.1 b) — pour les conditions de la méthode statique' }];
    }
    var html = rows.map(function (c) {
      return '<tr data-crit="' + c.id + '"><td class="left">' + esc(c.label) + '</td><td>' + (c.pq === null ? '—' : fmt(c.pq, 2)) + '</td>' +
        '<td>' + tgl('q24.obsX.' + c.id) + '</td><td>' + tgl('q24.obsY.' + c.id) + '</td></tr>';
    }).join('');
    $('#qBody24').innerHTML = html;
    function tgl(path) {
      return '<label class="obs-toggle"><input type="checkbox" data-bind="' + path + '" data-type="bool"><span></span></label>';
    }
  }

  function populateStatic() {
    fillSelect($('#selWilaya'), D.WILAYAS.map(function (w, i) {
      var code = (i + 1 < 10 ? '0' : '') + (i + 1);
      return { value: w, text: code + ' — ' + w };
    }));
    fillSelect($('#selBeta'), D.BETA_TYPES.map(function (b, i) { return { value: String(i), text: b.label }; }));

    // Q criteria rows
    var body = $('#qBody'); body.innerHTML = '';
    D.Q_CRITERIA.forEach(function (c) {
      var tr = document.createElement('tr');
      tr.dataset.crit = c.id;
      var pq = fmt(c.pq, 2);
      if (c.shared) {
        tr.innerHTML = '<td class="left">' + c.id + '. ' + esc(c.label) + '</td><td>' + pq + '</td>' +
          '<td colspan="2">' + toggle('q.shared.' + c.id, 'X et Y') + '</td>';
      } else {
        tr.innerHTML = '<td class="left">' + c.id + '. ' + esc(c.label) + '</td><td>' + pq + '</td>' +
          '<td>' + toggle('q.obsX.' + c.id) + '</td><td>' + toggle('q.obsY.' + c.id) + '</td>';
      }
      body.appendChild(tr);
    });
    function toggle(path, extra) {
      return '<label class="obs-toggle"><input type="checkbox" data-bind="' + path + '" data-type="bool"><span></span>' +
        (extra ? '<small>' + extra + '</small>' : '') + '</label>';
    }
  }

  function populateCommunes() {
    var sel = $('#selCommune');
    // Each code has its own commune list, so each keeps its own selection.
    var key = is24() ? 'commune24' : 'commune';
    sel.dataset.bind = 'raw.' + key;
    var list = (is24() ? R24 : RPA).communesOf(state.raw.wilaya);
    if (!list.length) {
      fillSelect(sel, [{ value: '', text: 'Toute la wilaya' }]);
      sel.disabled = true;
      state.raw[key] = '';
    } else {
      fillSelect(sel, [{ value: '', text: 'Choisir la commune…' }].concat(list.map(function (c) { return { value: c, text: c }; })));
      sel.disabled = false;
      if (list.indexOf(state.raw[key]) < 0) state.raw[key] = '';
    }
    sel.value = state.raw[key];
  }

  // ------------------------------------------------------------------
  // Binding
  // ------------------------------------------------------------------
  function syncInputs() {
    populateCommunes();
    renderStEditor();
    $all('[data-bind]').forEach(function (el) {
      var v = getPath(state, el.dataset.bind);
      var type = el.dataset.type;
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.type === 'radio') el.checked = (String(v) === el.value);
      else if (el.tagName === 'SELECT') el.value = v == null ? '' : String(v);
      else if (type === 'text') el.value = v == null ? '' : v;
      else el.value = fmtIn(v);
      el.classList.remove('invalid');
    });
  }

  function onInput(e) {
    var el = e.target;
    if (!el.dataset || !el.dataset.bind) return;
    var path = el.dataset.bind;
    var type = el.dataset.type;
    var val;
    if (el.type === 'checkbox') val = el.checked;
    else if (el.type === 'radio') { if (!el.checked) return; val = el.value; }
    else if (type === 'text') val = el.value;
    else if (type === 'int') val = parseInt(el.value, 10);
    else {
      val = parseNum(el.value);
      if (Number.isNaN(val)) { el.classList.add('invalid'); return; }
      el.classList.remove('invalid');
    }
    setPath(state, path, val);
    if (path === 'ui.lang') { applyLang(); return; }
    if (path === 'code') {
      populateCode(); syncInputs();
      if (chart) { chart.destroy(); chart = null; }
    }
    if (path === 'raw.rCat24') { populateQ24(); syncInputs(); }
    if (path === 'ec8.material') { populateEc8(); defaultAu(); syncInputs(); }
    if (path === 'ec8.system') { populateAu(); defaultAu(); syncInputs(); }
    if (path === 'ec8.ground') { $all('[data-bind="ec8.ground"]').forEach(function (x) { x.value = val; }); }
    if (path === 'raw.wilaya') {
      // Drop communes that belong to the previous wilaya (both codes).
      if (RPA.communesOf(val).indexOf(state.raw.commune) < 0) state.raw.commune = '';
      if (R24.communesOf(val).indexOf(state.raw.commune24) < 0) state.raw.commune24 = '';
      populateCommunes();
    }
    if (path === 'd.site') { $all('[data-bind="d.site"]').forEach(function (s) { s.value = val; }); }
    update();
  }

  // ------------------------------------------------------------------
  // Compute
  // ------------------------------------------------------------------
  function compute(s) {
    var r = is8(s) ? compute8(s) : is24(s) ? compute24(s) : compute03(s);
    if (is24(s) && s.ui.compare) {
      // Same project under RPA 99/2003, for the spectrum overlay only.
      var r03 = compute03(s);
      r.cmp = { specX: r03.specX, zone: r03.zone };
    }
    r.st = computeStoreys(s, r);
    return r;
  }

  /** Inputs shared by both codes: W, ν section. */
  function computeCommon(s, r) {
    var bt = D.BETA_TYPES[s.raw.betaIdx];
    r.beta = bt ? bt.beta : null; // β (2003) = ψ (2024), same table
    r.Wraw = RPA.weight(s.raw.WG, s.raw.WQ, r.beta);
    var rows = s.st.rows || [];
    r.sumW = rows.reduce(function (a, x) { return a + (isNum(x.W) ? x.W : 0); }, 0);
    r.wFromStoreys = s.st.wSource === 'sum' && r.sumW > 0;
    r.W = r.wFromStoreys ? r.sumW : r.Wraw;
    r.Bc = RPA.sectionArea(s.nu.shape, s.nu.a, s.nu.b, s.nu.Dc);
  }

  function compute8(s) {
    var e = s.ec8;
    var r = { code: 'ec8' };
    computeCommon(s, r);
    // masses: m = Σ Gk + Σ ψE·Qk, ψE = φ·ψ2 (W kept in kN)
    var cat = DEC8.PSI2.filter(function (x) { return x.id === e.psiCat; })[0];
    r.psi2 = cat ? cat.psi2 : null;
    r.psiE = isNum(r.psi2) && isNum(e.phi) ? r.psi2 * e.phi : null;
    r.beta = r.psiE;
    r.Wraw = RPA.weight(s.raw.WG, s.raw.WQ, r.psiE);
    r.W = r.wFromStoreys ? r.sumW : r.Wraw;
    // seismic action
    r.imp = E8.importance(e.importance);
    r.gammaI = r.imp ? r.imp.gammaI : null;
    r.ag = E8.designAccel(e.agR, r.gammaI);
    r.gp = E8.groundParams(e.spType, e.ground);
    r.seis = r.gp ? E8.seismicity(r.ag, r.gp.S) : null;
    // behaviour factor
    r.bf = E8.behaviourFactor({ material: e.material, system: e.system, ductility: e.ductility, au: e.au,
      alpha0: e.alpha0, regularPlan: e.regularPlan, regularElev: e.regularElev });
    r.q = r.bf ? r.bf.q : null;
    r.R = r.q;            // shared storey code: ds = q·de
    r.Qx = r.Qy = null;   // no quality factor in EC8
    // period
    r.ex = E8.empiricalPeriod(e.ctX, s.d.H);
    r.ey = E8.empiricalPeriod(e.ctY, s.d.H);
    r.rx = r.ex ? E8.retainedPeriod(r.ex.Temp, s.d.TanaX) : null;
    r.ry = r.ey ? E8.retainedPeriod(r.ey.Temp, s.d.TanaY) : null;
    r.Tx = r.rx ? r.rx.T : null;
    r.Ty = r.ry ? r.ry.T : null;
    var g = r.gp;
    var p = g && isNum(r.ag) && isNum(r.q) ? { ag: r.ag, S: g.S, TB: g.TB, TC: g.TC, TD: g.TD, q: r.q } : null;
    var n = s.d.nLevels;
    r.SdX = p && isNum(r.Tx) ? E8.designSpectrum(r.Tx, p) : null;
    r.SdY = p && isNum(r.Ty) ? E8.designSpectrum(r.Ty, p) : null;
    r.lamX = g ? E8.lambda(r.Tx, g.TC, n) : null;
    r.lamY = g ? E8.lambda(r.Ty, g.TC, n) : null;
    r.Vx = E8.baseShear(r.lamX, r.SdX, r.W);
    r.Vy = E8.baseShear(r.lamY, r.SdY, r.W);
    r.chkX = r.chkY = null; // no Vt ≥ 0.8 V rule in EN 1998-1
    r.lfm = E8.lateralForceMethod(r.Tx, r.Ty, g ? g.TC : null, e.regularElev);
    r.nu = E8.normalisedAxial(s.nu.Nd, s.nu.unit, r.Bc, s.nu.fc28, e.ductility);
    r.specX = p ? E8.spectrumCurve(p, 4, 0.01) : [];
    r.specY = r.specX;
    r.specAt = function (ax, T) { return p ? E8.designSpectrum(T, p) : null; };
    return r;
  }

  function compute24(s) {
    var r = { code: 'rpa2024' };
    computeCommon(s, r);
    r.zone = R24.seismicZone(s.raw.wilaya, s.raw.commune24);
    r.A = r.zone == null ? null : R24.coeffA(r.zone);
    r.I = R24.importance(s.raw.group);
    r.rSys = R24.rSystem(s.raw.rCat24);
    r.R = r.rSys ? r.rSys.R : null;
    r.qfCrit = R24.qfCriteria(r.rSys);
    r.obsX = s.q24.obsX; r.obsY = s.q24.obsY;
    r.Qx = R24.qualityFactor(r.rSys, s.q24.obsX);
    r.Qy = R24.qualityFactor(r.rSys, s.q24.obsY);
    r.regular = !!(s.q24.obsX.plan && s.q24.obsX.elev && s.q24.obsY.plan && s.q24.obsY.elev);
    r.siteP = R24.siteParams(r.zone, s.d.site);
    r.ex = R24.empiricalPeriod(s.d.ctX, s.d.H);
    r.ey = R24.empiricalPeriod(s.d.ctY, s.d.H);
    r.rx = r.ex ? R24.retainedPeriod(r.ex.Temp, s.d.TanaX) : null;
    r.ry = r.ey ? R24.retainedPeriod(r.ey.Temp, s.d.TanaY) : null;
    r.Tx = r.rx ? r.rx.T : null;
    r.Ty = r.ry ? r.ry.T : null;
    var sp = r.siteP;
    var pX = sp && isNum(r.A) ? { A: r.A, I: r.I, S: sp.S, QF: r.Qx, R: r.R, T1: sp.T1, T2: sp.T2, T3: sp.T3 } : null;
    var pY = pX ? Object.assign({}, pX, { QF: r.Qy }) : null;
    var n = s.d.nLevels;
    ['x', 'y'].forEach(function (ax) {
      var p = ax === 'x' ? pX : pY, T = ax === 'x' ? r.Tx : r.Ty, e = ax === 'x' ? r.ex : r.ey;
      var U = ax.toUpperCase();
      r['Sad' + U] = p && isNum(T) ? R24.designSpectrum(T, p) : null;
      r['lam' + ax.toUpperCase()] = sp ? R24.lambda(T, sp.T2, n) : null;
      r['V' + ax] = R24.baseShear(r['lam' + U], r['Sad' + U], r.W);
      // § 4.3.5: 0,8 V with the empirical period
      var Vemp = (p && e) ? R24.baseShear(R24.lambda(e.Temp, sp.T2, n), R24.designSpectrum(e.Temp, p), r.W) : null;
      r['chk' + U] = R24.dynamicCheck(Vemp, ax === 'x' ? s.v.Ex : s.v.Ey);
    });
    r.nu = RPA.reducedAxial(s.nu.Nd, s.nu.unit, r.Bc, s.nu.fc28, R24.NU_LIMIT);
    r.specX = pX ? R24.spectrumCurve(pX, 4, 0.01) : [];
    r.specY = pY ? R24.spectrumCurve(pY, 4, 0.01) : [];
    r.specAt = function (ax, T) { var p = ax === 'x' ? pX : pY; return p ? R24.designSpectrum(T, p) : null; };
    r.static = R24.staticMethod({ zone: r.zone, group: s.raw.group, H: s.d.H, n: n, regular: r.regular });
    return r;
  }

  function compute03(s) {
    var r = { code: 'rpa2003' };
    computeCommon(s, r);
    // Zone, A
    r.zone = RPA.seismicZone(s.raw.wilaya, s.raw.commune);
    r.A = r.zone == null ? null : RPA.coeffA(r.zone, s.raw.group);
    // R
    r.rSys = RPA.rSystem(s.raw.rCat);
    r.R = r.rSys ? r.rSys.R : null;
    r.wallShare = RPA.wallLoadShare(s.raw.nWalls, s.raw.nCols);
    // Q
    var ox = { 1: s.q.obsX[1], 2: s.q.obsX[2], 3: s.q.obsX[3], 4: s.q.obsX[4], 5: s.q.shared[5], 6: s.q.shared[6] };
    var oy = { 1: s.q.obsY[1], 2: s.q.obsY[2], 3: s.q.obsY[3], 4: s.q.obsY[4], 5: s.q.shared[5], 6: s.q.shared[6] };
    r.obsX = ox; r.obsY = oy;
    r.Qx = RPA.qualityFactor(ox);
    r.Qy = RPA.qualityFactor(oy);
    r.plan = RPA.planRegularity(s.q.plan);
    r.elev = RPA.elevationRegularity(s.q.elev);
    // ξ, η, site
    r.xi = RPA.damping(s.d.structure, s.d.material, s.d.fill);
    r.eta = RPA.eta(r.xi);
    r.site = RPA.site(s.d.site);
    // Period
    r.ex = RPA.empiricalPeriod(s.d.ctX, s.d.H, s.d.Lx);
    r.ey = RPA.empiricalPeriod(s.d.ctY, s.d.H, s.d.Ly);
    r.rx = r.ex ? RPA.retainedPeriod(r.ex.Temp, s.d.TanaX) : null;
    r.ry = r.ey ? RPA.retainedPeriod(r.ey.Temp, s.d.TanaY) : null;
    r.Tx = r.rx ? r.rx.T : null;
    r.Ty = r.ry ? r.ry.T : null;
    var T2 = r.site ? r.site.T2 : null;
    r.Dx = RPA.amplificationD(r.Tx, T2, r.eta);
    r.Dy = RPA.amplificationD(r.Ty, T2, r.eta);
    // V
    r.Vx = RPA.baseShear(r.A, r.Dx, r.Qx, r.W, r.R);
    r.Vy = RPA.baseShear(r.A, r.Dy, r.Qy, r.W, r.R);
    r.chkX = RPA.dynamicCheck(r.Vx, s.v.Ex);
    r.chkY = RPA.dynamicCheck(r.Vy, s.v.Ey);
    // ν
    r.nu = RPA.reducedAxial(s.nu.Nd, s.nu.unit, r.Bc, s.nu.fc28);
    // Spectrum
    var base = r.site ? { A: r.A, R: r.R, eta: r.eta, T1: r.site.T1, T2: r.site.T2 } : null;
    r.specX = base ? RPA.spectrumCurve(Object.assign({ Q: r.Qx }, base), 4, 0.01) : [];
    r.specY = base ? RPA.spectrumCurve(Object.assign({ Q: r.Qy }, base), 4, 0.01) : [];
    r.specParamsX = base ? Object.assign({ Q: r.Qx }, base) : null;
    r.specParamsY = base ? Object.assign({ Q: r.Qy }, base) : null;
    r.specAt = function (ax, T) { var p = ax === 'x' ? r.specParamsX : r.specParamsY; return p ? RPA.spectrum(T, p) : null; };
    return r;
  }

  /** Code-specific storey rules (displacement factor, drift limit, joint). */
  function storeyRules(s, r) {
    if (is8(s)) return E8.storeyRules(s.ec8.driftType, r.imp ? r.imp.nu : 0.5, s.ec8.sameFloors);
    if (!is24(s)) return RPA.storeyRules;
    var key = s.st.driftType === 'auto' ? (r.rSys ? r.rSys.drift : 'ba') : s.st.driftType;
    return R24.storeyRules(key);
  }

  function computeStoreys(s, r) {
    var rows = s.st.rows || [];
    var n = rows.length;
    var col = function (k) { return rows.map(function (x) { return isNum(x[k]) ? x[k] : null; }); };
    var he = col('he'), W = col('W');
    var rules = storeyRules(s, r);
    var out = { n: n, rules: rules, hN: he.reduce(function (a, b) { return a + (b || 0); }, 0) };
    out.hi = STOREYS.levels(he);
    out.complete = n > 0 && he.every(function (x) { return x > 0; }) && W.every(function (x) { return x > 0; });
    ['x', 'y'].forEach(function (ax) {
      var V = ax === 'x' ? r.Vx : r.Vy, T = ax === 'x' ? r.Tx : r.Ty;
      var Q = ax === 'x' ? r.Qx : r.Qy;
      var dist = out.complete ? STOREYS.distribute(V, T, W, he, { noTopForce: !!rules.noTopForce }) : null;
      var vkMan = col('v' + ax);
      var Vk = s.st.vkSource === 'manual' ? vkMan : (dist ? dist.Vk : []);
      var factor = rules.dispFactor(r.R, Q);
      var disp = STOREYS.displacements(col('d' + ax), he, factor, rules.driftLimit, rules.driftCheck) || [];
      var pd = STOREYS.pDelta(W, disp.map(function (d) { return d.Dk; }), Vk, he, rules.pdLimits);
      var top = null;
      disp.forEach(function (d) { if (isNum(d.dk)) top = d.dk; });
      var j1 = isNum(s.st['j1' + ax]) ? s.st['j1' + ax] : top;
      var driftOk = disp.some(function (d) { return d.ok !== null; })
        ? disp.every(function (d) { return d.ok !== false; }) : null;
      // accidental torsion — eccentricity measured ⟂ to the action
      var U = ax.toUpperCase();
      var tz = s.st.tors || {};
      var L = ax === 'x' ? s.d.Ly : s.d.Lx;
      var planar = is8(s) && !!tz.planar;
      var e = rules.torsionEcc ? rules.torsionEcc(L, tz['eth' + U]) : null;
      if (planar && isNum(e)) e *= 2; // EC8 § 4.3.3.1(8): doubled eccentricity with planar models
      var Le = isNum(tz['Le' + U]) ? tz['Le' + U] : L;
      var xEl = isNum(tz['x' + U]) ? tz['x' + U] : (isNum(Le) ? Le / 2 : null);
      var tors = {
        L: L, e: e, planar: planar, Le: Le, x: xEl,
        res: STOREYS.torsion(dist, e),
        delta: rules.torsionDelta ? rules.torsionDelta(xEl, Le, planar) : null
      };
      out[ax] = {
        tors: tors,
        dist: dist, Vk: Vk, factor: factor, disp: disp, pd: pd, driftOk: driftOk,
        top: top, j1: j1, j2: s.st['j2' + ax], joint: rules.joint(j1, s.st['j2' + ax])
      };
    });
    return out;
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  function out(key, text, cls) {
    $all('[data-out="' + key + '"]').forEach(function (el) {
      el.textContent = text;
      if (cls !== undefined) {
        el.classList.remove('ok', 'bad', 'warn');
        if (cls) el.classList.add(cls);
      }
    });
  }
  function outHtml(key, html) { $all('[data-out="' + key + '"]').forEach(function (el) { el.innerHTML = html; }); }

  function render(r) {
    var s = state;
    // Summary
    out('A', fmt(r.A, 2));
    out('Dx', fmt(r.Dx, 3)); out('Dy', fmt(r.Dy, 3));
    out('Qx', fmt(r.Qx, 2)); out('Qy', fmt(r.Qy, 2));
    out('R', fmt(r.R, 1));
    out('W', fmt(r.W, 2));
    out('Vx', fmt(r.Vx, 2)); out('Vy', fmt(r.Vy, 2));
    out('V08x', r.chkX ? fmt(r.chkX.V08, 2) : '—');
    out('V08y', r.chkY ? fmt(r.chkY.V08, 2) : '—');
    renderCond('condX', r.chkX); renderCond('condY', r.chkY);
    out('ratioX', r.chkX && isNum(r.chkX.ratio) ? fmt(r.chkX.ratio, 3) : '—');
    out('ratioY', r.chkY && isNum(r.chkY.ratio) ? fmt(r.chkY.ratio, 3) : '—');
    var amp = [];
    if (r.chkX && r.chkX.ok === false) amp.push('X : × ' + fmt(r.chkX.factor, 3));
    if (r.chkY && r.chkY.ok === false) amp.push('Y : × ' + fmt(r.chkY.factor, 3));
    var c24 = is24(s), c8 = is8(s);
    var hint = '';
    var art08 = c24 ? '§ 4.3.5' : 'Art. 4.3.6';
    if (c8) {
      if (!isNum(r.ag)) hint = 'Saisir agR (page R-A-W).';
      else if (r.seis === 'verylow') hint = 'Sismicité très faible (ag·S ≤ 0,05 g) : l\'EN 1998-1 n\'a pas à être appliquée (§ 3.2.1(5)).';
      else if (r.seis === 'low') hint = 'Faible sismicité (ag·S ≤ 0,10 g) : dispositions simplifiées possibles (§ 3.2.1(4)).';
      if (r.lfm && r.lfm.ok === false) hint += (hint ? ' ' : '') + '⚠ Méthode des forces latérales non applicable (§ 4.3.3.2.1) : ' + r.lfm.reasons.join(' ; ') + ' — analyse modale requise.';
      if (r.ex && !r.ex.Hok) hint += (hint ? ' ' : '') + '⚠ H > 40 m : formule T1 = Ct·H^¾ hors domaine.';
    } else if (r.zone === '0') hint = c24 ? 'Zone 0 : sismicité très faible, le calcul au vent suffit (§ 3.1).' : 'Zone 0 : sismicité négligeable, A = 0.';
    else if (r.zone == null) hint = 'Choisir la commune (page R-A-W) pour obtenir la zone et A.';
    else if (c24 && s.d.site === 'SS') hint = 'Site SS : étude spécifique du site requise (§ 3.2.2), pas de spectre réglementaire.';
    else if (amp.length) hint = 'Vt < 0,8 V : majorer les résultats dynamiques (' + art08 + ') — ' + amp.join(' ; ');
    if (c24 && r.static && r.static.ok === false) hint += (hint ? ' ' : '') + '⚠ Méthode statique équivalente non applicable (§ 4.1.2) : ' + r.static.reasons.join(' ; ') + '.';
    if (r.wFromStoreys) hint = 'W = Σ Wi des étages (page Étages).' + (hint ? ' ' + hint : '');
    out('ampHint', hint);
    $('[data-out="ampHint"]').classList.toggle('warn', hint.indexOf('⚠') >= 0);

    // RAW
    var ZI = c24 ? D24.ZONE_INFO : D.ZONE_INFO;
    var zi = r.zone != null ? ZI[r.zone] : null;
    var needsCommune = (c24 ? R24 : RPA).communesOf(s.raw.wilaya).length > 0;
    out('zone', r.zone != null ? 'Zone ' + r.zone : '—');
    out('zoneLabel', zi ? zi.label : (needsCommune ? 'Choisir la commune' : '—'));
    var zb = $('#zoneBox');
    zb.style.background = zi ? zi.color : '';
    zb.style.color = zi ? zi.text : '';
    out('A2', fmt(r.A, 2));
    out('I', fmt(r.I, 2)); out('I2', fmt(r.I, 2));
    var grp = (c24 ? D24.USAGE_GROUPS : D.USAGE_GROUPS).filter(function (g) { return g.id === s.raw.group; })[0];
    out('groupLabel', grp ? 'Groupe ' + grp.id + ' — ' + grp.label : '');
    out('rCat', r.rSys ? r.rSys.cat : '—');
    out('rW', r.rSys && r.rSys.w ? '(' + r.rSys.w + ')' : '—');
    out('rBig', r.R != null ? 'R = ' + fmt(r.R, 1) : '—');
    $('#wallsBox').hidden = c24 || c8 || !(r.rSys && r.rSys.walls);
    out('wallShare', isNum(r.wallShare) ? fmt(r.wallShare, 2) + ' %' : '—');
    var wh = '';
    if (isNum(r.wallShare)) {
      if (r.wallShare > 20) wh = 'Voiles > 20 % des charges verticales ⇒ système 2 (voiles porteurs), R = 3,5.';
      else wh = 'Voiles ≤ 20 % des charges verticales ⇒ système 4a (interaction justifiée, portiques ≥ 25 % de l\'effort tranchant d\'étage), R = 5 — sinon 4b, R = 4.';
      var expect = r.wallShare > 20 ? ['2'] : ['4a', '4b'];
      if (r.rSys && expect.indexOf(r.rSys.cat) < 0) wh += ' ⚠ Le système choisi (' + r.rSys.cat + ') ne correspond pas.';
    }
    out('wallHint', wh);
    var wHintEl = $('[data-out="wallHint"]'); wHintEl.classList.toggle('warn', wh.indexOf('⚠') >= 0);
    out('beta', fmt(r.beta, 2));
    out('W2', fmt(r.Wraw, 2));

    // Q
    out('Qx2', fmt(r.Qx, 2)); out('Qy2', fmt(r.Qy, 2));
    if (is03(s)) {
      outHtml('planChecks', checksHtml(r.plan.checks));
      outHtml('elevChecks', checksHtml(r.elev.checks));
      var w3 = r.plan.regular === false && (s.q.obsX[3] || s.q.obsY[3]);
      var w4 = r.elev.regular === false && (s.q.obsX[4] || s.q.obsY[4]);
      var row3 = $('#qBody tr[data-crit="3"]'), row4 = $('#qBody tr[data-crit="4"]');
      if (row3) { row3.classList.toggle('warn', !!w3); row3.title = w3 ? 'Vérification de régularité en plan non satisfaite : critère à décocher (non observé).' : ''; }
      if (row4) { row4.classList.toggle('warn', !!w4); row4.title = w4 ? 'Vérification de régularité en élévation non satisfaite : critère à décocher (non observé).' : ''; }
      $('#app').dataset.elev = s.q.elev.mode;
    } else if (c24) {
      var wTxt = { a: 'Catégorie de pondération (a) : régularité, nombre de niveaux, travées.',
                   b: 'Catégorie de pondération (b) : régularité' + (r.rSys && r.rSys.redundancy ? ', redondance en plan (systèmes 4 et 5).' : ' (redondance : systèmes 4 et 5 seulement).'),
                   c: 'Catégorie de pondération (c) : QF = 1. La régularité reste utile pour les conditions de la méthode statique.' };
      out('qfCatText', r.rSys ? 'Système ' + r.rSys.cat + ' — ' + wTxt[r.rSys.w] : 'Choisir un système (page R-A-W).');
    }

    // D
    out('xi', isNum(r.xi) ? fmt(r.xi, 0) + ' %' : '—');
    out('eta', fmt(r.eta, 3));
    out('T1', r.site ? fmt(r.site.T1, 2) + ' s' : '—');
    out('T2', r.site ? fmt(r.site.T2, 2) + ' s' : '—');
    out('Dx2', fmt(r.Dx, 3)); out('Dy2', fmt(r.Dy, 3));
    if (c24) {
      var sp = r.siteP;
      out('spType', sp ? 'Type ' + sp.type : '—');
      out('S', sp ? fmt(sp.S, 2) : '—');
      out('T12', sp ? fmt(sp.T1, 2) + ' / ' + fmt(sp.T2, 2) + ' s' : '—');
      out('T3', sp ? fmt(sp.T3, 1) + ' s' : '—');
      out('SadX', fmt(r.SadX, 4)); out('SadY', fmt(r.SadY, 4));
      out('SadX2', fmt(r.SadX, 4)); out('SadY2', fmt(r.SadY, 4));
      out('lamX', fmt(r.lamX, 2)); out('lamY', fmt(r.lamY, 2));
      out('siteHint', s.d.site === 'SS' ? 'Site SS : étude spécifique requise.' :
        (sp ? 'Spectre type ' + sp.type + (sp.type === 1 ? ' (zones IV, V, VI)' : ' (zones I, II, III)') + ' · λ = 0,85 si T0 ≤ 2·T2 et plus de 2 niveaux.' : ''));
      var st = r.static;
      outHtml('staticRef', 'RPA 2024<br>§ 4.1.2 — Tableau 4.1<br>Méthode statique équivalente : ' +
        (st && st.ok !== null ? (st.ok ? 'applicable' : '<u>non applicable</u>') + '<br><small>h ≤ ' + st.hMax + ' m' + (st.reasons.length ? ' — ' + esc(st.reasons.join(' ; ')) : '') + '</small>' : '—'));
    }
    $('#selMat').disabled = s.d.structure === 'voile';
    $('#selFill').disabled = s.d.structure === 'voile';
    renderPeriod('x', r.ex, r.rx, s.d.TanaX);
    renderPeriod('y', r.ey, r.ry, s.d.TanaY);

    // ν
    $('#app').dataset.shape = s.nu.shape;
    out('Bc', fmt(r.Bc, 2));
    out('nuVal', r.nu ? fmt(r.nu.nu, 3) : '—', r.nu ? (r.nu.ok ? 'ok' : 'bad') : '');
    var nuEl = $('[data-out="nuVal"]');
    nuEl.classList.toggle('green', !!(r.nu && r.nu.ok));
    out('nuCond', r.nu ? (r.nu.ok ? 'Condition vérifiée' : 'Condition non vérifiée') : '', r.nu ? (r.nu.ok ? 'ok' : 'bad') : '');
    out('nuLim', c24 ? '0,35' : '0,30');
    if (c8) renderEc8(r);

    // spectrum
    var sh;
    if (!r.specX.length) sh = c8 ? 'Données incomplètes : vérifier agR, la classe de sol et q.' : 'Données incomplètes : vérifier A (zone/commune), R et le site.';
    else if (c8) sh = 'ag = ' + fmt(r.ag, 2) + ' m/s² · S = ' + fmt(r.gp.S, 2) + ' · q = ' + fmt(r.q, 2) + ' · TB = ' + fmt(r.gp.TB, 2) +
      ' · TC = ' + fmt(r.gp.TC, 2) + ' · TD = ' + fmt(r.gp.TD, 1) + ' s · plancher β·ag/g = ' + fmt(0.2 * r.ag / DEC8.G, 3);
    else if (c24) sh = 'A = ' + fmt(r.A, 2) + ' · I = ' + fmt(r.I, 2) + ' · S = ' + fmt(r.siteP.S, 2) + ' · R = ' + fmt(r.R, 1) + ' · QFx = ' + fmt(r.Qx, 2) + ' · QFy = ' + fmt(r.Qy, 2) +
      ' · T1 = ' + fmt(r.siteP.T1, 2) + ' · T2 = ' + fmt(r.siteP.T2, 2) + ' · T3 = ' + fmt(r.siteP.T3, 1) + ' s · plancher 0,2·A·I = ' + fmt(0.2 * r.A * r.I, 3) +
      (s.ui.compare ? (r.cmp && r.cmp.specX.length ? '' : ' · comparaison 2003 indisponible (commune 2003 non choisie)') : '');
    else sh = 'A = ' + fmt(r.A, 2) + ' · η = ' + fmt(r.eta, 3) + ' · R = ' + fmt(r.R, 1) + ' · Qx = ' + fmt(r.Qx, 2) + ' · Qy = ' + fmt(r.Qy, 2) +
      ' · T1 = ' + fmt(r.site.T1, 2) + ' s · T2 = ' + fmt(r.site.T2, 2) + ' s';
    out('specHint', sh);
    renderChart(r);
    renderStoreys(r);
    renderComparison();
  }

  // ------------------------------------------------------------------
  // Étages
  // ------------------------------------------------------------------
  /** Rebuild the storey input table (only on structural changes, to keep focus while typing). */
  function renderStEditor() {
    var body = $('#stBody');
    var rows = state.st.rows;
    var html = '';
    for (var i = rows.length - 1; i >= 0; i--) {
      var x = rows[i];
      html += '<tr data-i="' + i + '"><td class="lvl">' + (i + 1) + '</td>' +
        cell(i, 'he', x.he) + '<td class="calc" data-hi="' + i + '"></td>' + cell(i, 'W', x.W) +
        cell(i, 'dx', x.dx) + cell(i, 'dy', x.dy) +
        cell(i, 'vx', x.vx, 'vk-man') + cell(i, 'vy', x.vy, 'vk-man') + '</tr>';
    }
    body.innerHTML = html || '<tr><td colspan="8" class="lvl">Aucun étage — cliquer sur « Ajouter un étage ».</td></tr>';
    function cell(i, k, v, cls) {
      return '<td' + (cls ? ' class="' + cls + '"' : '') + '><input data-st-i="' + i + '" data-st-k="' + k +
        '" value="' + fmtIn(v) + '" inputmode="decimal" aria-label="Niveau ' + (i + 1) + ' ' + k + '"></td>';
    }
  }

  function onStInput(e) {
    var el = e.target;
    if (!el.dataset || el.dataset.stI === undefined) return;
    var v = parseNum(el.value);
    if (Number.isNaN(v)) { el.classList.add('invalid'); return; }
    el.classList.remove('invalid');
    state.st.rows[+el.dataset.stI][el.dataset.stK] = v;
    update();
  }

  function onStPaste(e) {
    var el = e.target;
    if (!el.dataset || el.dataset.stI === undefined) return;
    var text = (e.clipboardData || window.clipboardData).getData('text');
    if (!/[\t\n;]/.test(text.trim())) return; // single value: normal paste
    e.preventDefault();
    var lines = text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim() !== ''; });
    var display = state.st.rows.slice().reverse(); // top → bottom, like the table
    var r0 = display.length - 1 - (+el.dataset.stI);
    var c0 = ST_COLS.indexOf(el.dataset.stK);
    lines.forEach(function (line, li) {
      var cells = line.split(/\t|;/);
      var ri = r0 + li;
      while (display.length <= ri) display.push({ he: null, W: null, dx: null, dy: null, vx: null, vy: null });
      cells.forEach(function (c, ci) {
        var k = ST_COLS[c0 + ci];
        if (!k) return;
        var v = parseNum(c);
        if (!Number.isNaN(v)) display[ri][k] = v;
      });
    });
    state.st.rows = display.reverse();
    renderStEditor(); update();
    toast(lines.length + ' ligne(s) collée(s).');
  }

  function stAdd() {
    var rows = state.st.rows;
    var last = rows[rows.length - 1] || { he: 3.06, W: 300 };
    rows.push({ he: last.he, W: last.W, dx: null, dy: null, vx: null, vy: null });
    renderStEditor(); update();
  }
  function stDel() {
    if (!state.st.rows.length) return;
    state.st.rows.pop(); renderStEditor(); update();
  }
  function stClear() {
    state.st.rows.forEach(function (x) { x.dx = null; x.dy = null; x.vx = null; x.vy = null; });
    renderStEditor(); update();
  }

  function renderStoreys(r) {
    var st = r.st, s = state;
    $('#app').dataset.vk = s.st.vkSource;
    // hi column
    $all('[data-hi]').forEach(function (td) { td.textContent = fmt(st.hi[+td.dataset.hi], 2); });
    // info line
    var info = st.n + ' niveau(x) · h<sub>N</sub> = ' + fmt(st.hN, 2) + ' m · Σ W<sub>i</sub> = ' + fmt(r.sumW, 2) + ' kN';
    var warn = [];
    if (st.n && isNum(s.d.H) && Math.abs(st.hN - s.d.H) > 0.01) warn.push('h<sub>N</sub> de la page D = ' + fmt(s.d.H, 2) + ' m ≠ Σ h<sub>e</sub>');
    if (st.n && !r.wFromStoreys && isNum(r.Wraw) && Math.abs(r.sumW - r.Wraw) > 0.01 * r.Wraw) warn.push('Σ W<sub>i</sub> ≠ W de la page R-A-W (' + fmt(r.Wraw, 2) + ' kN)');
    if (st.n && !st.complete) warn.push('h<sub>e</sub> et W<sub>i</sub> doivent être renseignés pour tous les niveaux');
    var infoEl = $('[data-out="stInfo"]');
    infoEl.innerHTML = info + (warn.length ? '<br>⚠ ' + warn.join(' · ') : '');
    infoEl.classList.toggle('warn', warn.length > 0);

    var dx = st.x.dist, dy = st.y.dist;
    out('stT', fmt(r.Tx, 3) + ' / ' + fmt(r.Ty, 3));
    out('stV', fmt(r.Vx, 1) + ' / ' + fmt(r.Vy, 1));
    out('stFt', (dx ? fmt(dx.Ft, 1) : '—') + ' / ' + (dy ? fmt(dy.Ft, 1) : '—'));
    out('stSumW', fmt(r.sumW, 1));

    // distribution table
    var h = '<thead><tr><th>Niveau</th><th>h<sub>i</sub> (m)</th><th>W<sub>i</sub>·h<sub>i</sub></th><th>F<sub>x</sub> (kN)</th><th>V<sub>k,x</sub> (kN)</th><th>F<sub>y</sub> (kN)</th><th>V<sub>k,y</sub> (kN)</th></tr></thead><tbody>';
    if (dx || dy) {
      var any = dx || dy;
      for (var i = st.n - 1; i >= 0; i--) {
        h += '<tr><td class="lvl">' + (i + 1) + '</td><td>' + fmt(any.hi[i], 2) + '</td><td>' + fmt(any.wh[i], 1) + '</td>' +
          '<td>' + (dx ? fmt(dx.F[i], 2) : '—') + '</td><td>' + (dx ? fmt(dx.Vk[i], 2) : '—') + '</td>' +
          '<td>' + (dy ? fmt(dy.F[i], 2) : '—') + '</td><td>' + (dy ? fmt(dy.Vk[i], 2) : '—') + '</td></tr>';
      }
      h += '<tr class="sum"><td class="lvl">Σ</td><td></td><td>' + fmt(any.sumWh, 1) + '</td><td>' + (dx ? fmt(sumArr(dx.F), 2) : '—') +
        '</td><td></td><td>' + (dy ? fmt(sumArr(dy.F), 2) : '—') + '</td><td></td></tr>';
    } else {
      h += '<tr><td colspan="7" class="lvl">Données incomplètes (V, T ou étages).</td></tr>';
    }
    $('#stDistTable').innerHTML = h + '</tbody>';

    // displacements + P-Δ for the selected direction
    var ax = s.st.dir === 'y' ? 'y' : 'x';
    var a = st[ax];
    var rules = st.rules;
    outHtml('stRules', esc(rules.dispFormula) + ' (facteur ' + fmt(a.factor, 2) + ') · ' + esc(rules.driftRule) + ' · θ = P<sub>k</sub>Δ<sub>k</sub> / (V<sub>k</sub>h<sub>k</sub>) ≤ 0,10');
    var t = '<thead><tr><th>Niveau</th><th>h<sub>k</sub> (m)</th><th>δ<sub>ek</sub> (mm)</th><th>δ<sub>k</sub> (mm)</th><th>Δ<sub>k</sub> (mm)</th><th>Limite (mm)</th><th>Inter-étage</th>' +
      '<th>P<sub>k</sub> (kN)</th><th>V<sub>k</sub> (kN)</th><th>θ<sub>k</sub></th><th>P-Δ</th></tr></thead><tbody>';
    for (var k = st.n - 1; k >= 0; k--) {
      var d = a.disp[k] || {}, p = a.pd.rows[k] || {};
      var pdTxt = p.state === 'ok' ? 'OK' : p.state === 'amplify' ? '× ' + fmt(p.amp, 3) : p.state === 'secondorder' ? '2nd ordre' : p.state === 'unstable' ? (is8() ? 'θ > 0,30' : 'Instable') : '—';
      var pdCls = p.state === 'ok' ? 'ok' : p.state === 'amplify' || p.state === 'secondorder' ? 'amp' : p.state === 'unstable' ? 'bad' : '';
      t += '<tr><td class="lvl">' + (k + 1) + '</td><td>' + fmt(s.st.rows[k].he, 2) + '</td><td>' + fmt(d.dek, 3) + '</td><td>' + fmt(d.dk, 2) +
        '</td><td>' + fmt(d.Dk, 2) + '</td><td>' + fmt(d.lim, 2) + '</td><td class="' + (d.ok === null || d.ok === undefined ? '' : d.ok ? 'ok' : 'bad') + '">' +
        (d.ok === null || d.ok === undefined ? '—' : d.ok ? 'OK' : 'Non') + '</td><td>' + fmt(p.Pk, 1) + '</td><td>' + fmt(a.Vk[k], 2) +
        '</td><td>' + fmt(p.theta, 4) + '</td><td class="' + pdCls + '">' + pdTxt + '</td></tr>';
    }
    $('#stDispTable').innerHTML = t + '</tbody>';
    out('stDriftCond', a.driftOk === null ? '' : (a.driftOk ? 'Déplacements inter-étages : condition vérifiée' : 'Déplacements inter-étages : condition non vérifiée'),
      a.driftOk === null ? '' : (a.driftOk ? 'ok' : 'bad'));
    var tm = a.pd.thetaMax;
    var pdMsg = '', pdCls2 = '';
    if (isNum(tm)) {
      if (tm <= 0.10) { pdMsg = 'θ max = ' + fmt(tm, 4) + ' ≤ 0,10 : effet P-Δ négligeable'; pdCls2 = 'ok'; }
      else if (tm <= 0.20) { pdMsg = 'θ max = ' + fmt(tm, 4) + ' : amplifier les effets sismiques par 1/(1−θ) = ' + fmt(1 / (1 - tm), 3); pdCls2 = 'bad'; }
      else if (is8() && tm <= 0.30) { pdMsg = 'θ max = ' + fmt(tm, 4) + ' : 0,20 < θ ≤ 0,30, analyse du second ordre exacte requise (§ 4.4.2.2)'; pdCls2 = 'bad'; }
      else if (is8()) { pdMsg = 'θ max = ' + fmt(tm, 4) + ' > 0,30 : non admis (§ 4.4.2.2(4)), à redimensionner'; pdCls2 = 'bad'; }
      else { pdMsg = 'θ max = ' + fmt(tm, 4) + ' > 0,20 : structure potentiellement instable, à redimensionner'; pdCls2 = 'bad'; }
    }
    out('stPdCond', pdMsg, pdCls2);

    renderTorsion(r);

    // references follow the selected code
    if (is8()) {
      outHtml('stRefDist', 'EN 1998-1<br>§ 4.3.3.2.3<br>Distribution des forces sismiques horizontales');
      outHtml('stRefDisp', 'EN 1998-1<br>§ 4.3.4, 4.4.2.2, 4.4.3.2<br>Déplacements, effet P-Δ, limitation des dommages');
      outHtml('stRefJoint', 'EN 1998-1<br>§ 4.4.2.7<br>Joints sismiques');
    } else if (is24()) {
      outHtml('stRefDist', 'RPA 2024<br>§ 4.2.5 – 4.2.6<br>Distribution de la résultante des forces sismiques');
      outHtml('stRefDisp', 'RPA 2024<br>§ 4.5.2, 5.9, 5.10 — Tableau 5.2<br>Déplacements, effet P-Δ, inter-étages');
      outHtml('stRefJoint', 'RPA 2024<br>§ 5.8 — Eqn. 5.9<br>Joints sismiques');
    } else {
      outHtml('stRefDist', 'RPA 99 Version 2003<br>Art. 4.2.5 – 4.2.6<br>Distribution de la résultante des forces sismiques');
      outHtml('stRefDisp', 'RPA 99 Version 2003<br>Art. 4.4.3, 5.9, 5.10<br>Déplacements, effet P-Δ');
      outHtml('stRefJoint', 'RPA 99 Version 2003<br>Art. 5.8<br>Joints sismiques');
    }

    // joint
    out('stJointFormula', rules.jointFormula);
    out('stJx', fmt(st.x.joint, 2)); out('stJy', fmt(st.y.joint, 2));
    $all('[data-bind="st.j1x"],[data-bind="st.j1y"]').forEach(function (el) {
      var axx = el.dataset.bind.slice(-1);
      el.placeholder = 'auto : ' + fmt(st[axx].top, 2);
    });

    renderStChart(r);
  }

  function renderTorsion(r) {
    var st = r.st, rules = st.rules, tx = st.x.tors, ty = st.y.tors;
    out('stTorsRule', rules.torsionRule || '');
    out('tLx', fmt(tx.L, 2)); out('tLy', fmt(ty.L, 2));
    out('tEx', fmt(tx.e, 3) + (tx.planar ? ' (2 × 0,05 L)' : ''));
    out('tEy', fmt(ty.e, 3) + (ty.planar ? ' (2 × 0,05 L)' : ''));
    var base = function (t, V) { return t.res ? t.res.Mk[0] : (isNum(t.e) && isNum(V) ? t.e * V : null); };
    out('tMx', fmt(base(tx, r.Vx), 1)); out('tMy', fmt(base(ty, r.Vy), 1));
    out('tDx', fmt(tx.delta, 3)); out('tDy', fmt(ty.delta, 3));
    $all('[data-bind="st.tors.xX"],[data-bind="st.tors.xY"],[data-bind="st.tors.LeX"],[data-bind="st.tors.LeY"]').forEach(function (el) {
      var k = el.dataset.bind.split('.').pop(), t = k.slice(-1) === 'X' ? tx : ty;
      el.placeholder = 'auto : ' + fmt(k.charAt(0) === 'x' ? t.x : t.Le, 2);
    });
    var h = '<thead><tr><th>Niveau</th><th>F<sub>x</sub> (kN)</th><th>M<sub>x,i</sub> (kN·m)</th><th>M<sub>t,x</sub> (kN·m)</th>' +
      '<th>F<sub>y</sub> (kN)</th><th>M<sub>y,i</sub> (kN·m)</th><th>M<sub>t,y</sub> (kN·m)</th></tr></thead><tbody>';
    var dx = st.x.dist, dy = st.y.dist, mx = tx.res, my = ty.res;
    if (dx || dy) {
      for (var i = st.n - 1; i >= 0; i--) {
        var top = i === st.n - 1;
        h += '<tr><td class="lvl">' + (i + 1) + '</td>' +
          '<td>' + (dx ? fmt(dx.F[i] + (top ? dx.Ft : 0), 2) : '—') + '</td><td>' + (mx ? fmt(mx.M[i], 1) : '—') + '</td><td>' + (mx ? fmt(mx.Mk[i], 1) : '—') + '</td>' +
          '<td>' + (dy ? fmt(dy.F[i] + (top ? dy.Ft : 0), 2) : '—') + '</td><td>' + (my ? fmt(my.M[i], 1) : '—') + '</td><td>' + (my ? fmt(my.Mk[i], 1) : '—') + '</td></tr>';
      }
    } else {
      h += '<tr><td colspan="7" class="lvl">Données d\'étages incomplètes.</td></tr>';
    }
    $('#stTorsTable').innerHTML = h + '</tbody>';
    outHtml('stTorsHint', 'M<sub>i</sub> : moment de torsion appliqué au niveau i (force du niveau, F<sub>t</sub> incluse au sommet, × e) ; M<sub>t</sub> : moment de torsion d\'étage = e · V<sub>k</sub>, à appliquer dans les deux sens (± e). L = dimension du plancher ⟂ à l\'action (page Période &amp; D : L<sub>y</sub> pour l\'action X, L<sub>x</sub> pour l\'action Y).');
    var ref = is8() ? 'EN 1998-1<br>§ 4.3.2, 4.3.3.2.4, 4.3.3.3.3<br>Torsion accidentelle (e<sub>ai</sub> = ±0,05 L<sub>i</sub>, δ)'
      : is24() ? 'RPA 2024<br>§ 4.2.7<br>Effet de la torsion d\'axe vertical' : 'RPA 99 Version 2003<br>Art. 4.2.7<br>Effet de la torsion d\'axe vertical';
    outHtml('stRefTors', ref);
  }

  function sumArr(a) { return a.reduce(function (x, y) { return x + (isNum(y) ? y : 0); }, 0); }

  var stChart = null;
  function stChartConfig(r, forPrint) {
    var st = r.st;
    var labels = [];
    for (var i = st.n - 1; i >= 0; i--) labels.push(T('Niv.') + ' ' + (i + 1));
    var rev = function (arr) { return arr ? arr.slice().reverse() : []; };
    var ds = [];
    if (st.x.dist) ds.push({ type: 'bar', label: 'Fx (kN)', data: rev(st.x.dist.F), backgroundColor: 'rgba(0,32,96,.75)' });
    if (st.y.dist) ds.push({ type: 'bar', label: 'Fy (kN)', data: rev(st.y.dist.F), backgroundColor: 'rgba(228,108,10,.75)' });
    if (st.x.dist) ds.push({ type: 'line', label: 'Vk,x (kN)', data: rev(st.x.dist.Vk), borderColor: '#002060', borderWidth: 2, pointRadius: 3, stepped: false });
    if (st.y.dist) ds.push({ type: 'line', label: 'Vk,y (kN)', data: rev(st.y.dist.Vk), borderColor: '#e46c0a', borderDash: [6, 4], borderWidth: 2, pointRadius: 3 });
    return {
      type: 'bar',
      data: { labels: labels, datasets: ds },
      options: {
        indexAxis: 'y', responsive: !forPrint, maintainAspectRatio: false, animation: false,
        devicePixelRatio: forPrint ? 2 : undefined,
        plugins: { legend: { position: 'top', labels: { boxWidth: 16 } },
          title: { display: !!forPrint, text: T('Forces sismiques Fi et efforts tranchants Vk par niveau') },
          tooltip: { callbacks: { label: function (it) { return it.dataset.label + ' : ' + fmt(it.parsed.x, 2); } } } },
        scales: { x: { beginAtZero: true, title: { display: true, text: 'kN' }, ticks: { callback: function (v) { return fmt(v, 0); } } } }
      }
    };
  }
  function renderStChart(r) {
    if (typeof Chart === 'undefined') return;
    if (state.ui.page !== 'st' && !stChart) return;
    var cfg = stChartConfig(r, false);
    if (!stChart) stChart = new Chart($('#stChart'), cfg);
    else { stChart.data = cfg.data; stChart.options = cfg.options; stChart.update('none'); }
  }
  function stChartImage(r) {
    if (typeof Chart === 'undefined' || !r.st.x.dist) return null;
    var c = document.createElement('canvas');
    c.width = 900; c.height = Math.max(320, 60 + 42 * r.st.n);
    var tmp = new Chart(c, stChartConfig(r, true));
    var url = tmp.toBase64Image('image/png', 1);
    tmp.destroy();
    return url;
  }

  /** EC8-only outputs (summary, R-A-W, régularité, période, ν). */
  function renderEc8(r) {
    var s = state, e = s.ec8, g = r.gp, bf = r.bf;
    out('ag', fmt(r.ag, 2)); out('S8', g ? fmt(g.S, 2) : '—');
    out('SdX', fmt(r.SdX, 4)); out('SdY', fmt(r.SdY, 4));
    out('lamX', fmt(r.lamX, 2)); out('lamY', fmt(r.lamY, 2));
    out('q', fmt(r.q, 2));
    // seismic action
    out('gammaI', fmt(r.gammaI, 1));
    out('ag2', isNum(r.ag) ? fmt(r.ag, 2) + ' m/s²' : '—');
    out('agg', isNum(r.ag) ? fmt(r.ag / DEC8.G, 3) : '—');
    out('agSg', isNum(r.ag) && g ? fmt(r.ag * g.S / DEC8.G, 3) : '—');
    var sl = { verylow: ['Sismicité très faible', '#c3d1b7', '#000'], low: ['Faible sismicité', '#f2c418', '#000'], normal: ['Sismicité courante — EN 1998-1 applicable', '#d7191c', '#fff'] }[r.seis];
    out('seisLabel', sl ? sl[0] : '—');
    var sb = $('#seisBox'); sb.style.background = sl ? sl[1] : ''; sb.style.color = sl ? sl[2] : '';
    out('agHint', 'ag = γI · agR = ' + fmt(r.gammaI, 1) + ' × ' + fmt(e.agR, 2) + ' = ' + fmt(r.ag, 2) + ' m/s²');
    // behaviour factor
    out('q0', bf ? fmt(bf.q0, 2) : '—');
    out('kw', bf ? fmt(bf.kw, 2) : '—');
    out('qBig', bf ? 'q = ' + fmt(bf.q, 2) : '—');
    var qh = [];
    if (bf && bf.dcl) qh.push('DCL : q = 1,5, dimensionnement selon EN 1992 / EN 1993 sans règles de ductilité.');
    if (bf && isNum(bf.auEff)) qh.push('αu/α1 retenu = ' + fmt(bf.auEff, 3) + (e.regularPlan ? '' : ' (non régulier en plan : moyenne de 1,0 et ' + fmt(e.au, 2) + ')'));
    if (bf && !bf.dcl && e.regularElev === false) qh.push('Non régulier en élévation : q0 réduit de 20 %.');
    if (bf && !bf.dcl && bf.q0 * bf.kw < 1.5) qh.push('q plafonné inférieurement à 1,5.');
    out('qHint', qh.join(' '));
    var sys = bf ? bf.sys : E8.system(e.material, e.system);
    var showKw = e.material === 'concrete' && sys && sys.kw && e.ductility !== 'DCL';
    $all('.kw8').forEach(function (el) { el.style.display = showKw ? '' : 'none'; });
    out('psiE', fmt(r.psiE, 2));
    // Table 4.1 — consequences of regularity
    var rows = [[true, true, 'Plan', 'Forces latérales', 'Valeur de référence'], [true, false, 'Plan', 'Modale', 'Réduite'],
                [false, true, 'Spatial', 'Forces latérales', 'Valeur de référence'], [false, false, 'Spatial', 'Modale', 'Réduite']];
    $('#t41').innerHTML = rows.map(function (x) {
      var cur = x[0] === !!e.regularPlan && x[1] === !!e.regularElev;
      return '<tr' + (cur ? ' class="strong hl"' : '') + '><td>' + (x[0] ? 'Oui' : 'Non') + '</td><td>' + (x[1] ? 'Oui' : 'Non') + '</td><td>' + x[2] + '</td><td>' + x[3] + '</td><td>' + x[4] + '</td></tr>';
    }).join('');
    // period & spectrum
    out('S8b', g ? fmt(g.S, 2) : '—');
    out('TBC', g ? fmt(g.TB, 2) + ' / ' + fmt(g.TC, 2) + ' s' : '—');
    out('TD8', g ? fmt(g.TD, 1) + ' s' : '—');
    out('q2', fmt(r.q, 2));
    out('SdX2', fmt(r.SdX, 4)); out('SdY2', fmt(r.SdY, 4));
    out('siteHint', g ? 'Spectre type ' + g.type + ' · λ = 0,85 si T1 ≤ 2·TC et plus de 2 niveaux · méthode des forces latérales si T1 ≤ min(4·TC ; 2 s) = ' + fmt(Math.min(4 * g.TC, 2), 2) + ' s.' : '');
    var l = r.lfm;
    outHtml('lfmRef', 'EN 1998-1<br>§ 4.3.3.2.1<br>Méthode des forces latérales : ' +
      (l && l.ok !== null ? (l.ok ? 'applicable' : '<u>non applicable</u>') + '<br><small>T1 ≤ ' + fmt(l.limit, 2) + ' s et régularité en élévation' + (l.reasons.length ? ' — ' + esc(l.reasons.join(' ; ')) : '') + '</small>' : '—'));
    // ν
    var lim = r.nu ? r.nu.limit : DEC8.NU_D[e.ductility];
    out('nuLim8', isNum(lim) ? fmt(lim, 2) : '— (DCL)');
    if (r.nu && r.nu.ok === null) {
      out('nuCond', 'DCL : pas de limite EC8 sur νd (fcd = ' + fmt(r.nu.fcd, 2) + ' MPa)', '');
      out('nuVal', fmt(r.nu.nu, 3), '');
      $('[data-out="nuVal"]').classList.remove('green');
    }
  }

  function renderCond(key, chk) {
    if (!chk || chk.ok === null) { out(key, '', ''); return; }
    out(key, chk.ok ? 'Condition vérifiée' : 'Condition non vérifiée', chk.ok ? 'ok' : 'bad');
  }

  function checksHtml(checks) {
    return checks.map(function (c) {
      var cls = c.ok === null ? 'na' : (c.ok ? 'ok' : 'bad');
      var v = c.value === null ? '—' : fmt(c.value, 2) + (c.ok ? ' OK' : ' Non');
      return '<span class="check" title="' + esc(c.rule) + '">' + esc(c.label) + ' <b class="' + cls + '">' + v + '</b></span>';
    }).join('');
  }

  function renderPeriod(ax, e, rt, Tana) {
    out('CT' + ax, e ? fmt(e.CT, 3) : '—');
    out('Tct' + ax, e ? fmt(e.Tct, 3) : '—');
    out('TD' + ax, e && isNum(e.TD) ? fmt(e.TD, 3) + (e.minWithD ? '' : ' (n/a)') : '—');
    out('Temp' + ax, e ? fmt(e.Temp, 3) : '—');
    out('Tmax' + ax, rt ? fmt(rt.Tmax, 3) : '—');
    out('Tana' + ax, isNum(Tana) && Tana > 0 ? fmt(Tana, 3) : '—');
    out('T' + ax, rt ? fmt(rt.T, 3) + ' s' : '—');
    var kindTxt = is8()
      ? { none: 'T1 = Ct·H^¾', calcul: 'T1 issue du calcul dynamique' }
      : is24()
      ? { none: 'sans T calculée ⇒ T0 = T emp', rigide: 'T calc < 1,3 T emp ⇒ T0 = T calc', intermediaire: 'T calc < 1,3 T emp ⇒ T0 = T calc', flexible: 'T calc ≥ 1,3 T emp ⇒ T0 = 1,3 T emp' }
      : { none: 'pas de T analytique ⇒ T empirique', rigide: 'T ana ≤ T emp ⇒ T emp', intermediaire: 'T emp < T ana < 1,3 T emp ⇒ T ana', flexible: 'T ana ≥ 1,3 T emp ⇒ 1,3 T emp' };
    out('Tkind' + ax, rt ? kindTxt[rt.state] : '');
    // bar marker
    var bar = $('[data-out="bar' + ax.toUpperCase() + '"] em');
    if (!bar) return;
    if (!e || !isNum(Tana) || Tana <= 0) { bar.style.display = 'none'; return; }
    var t = e.Temp, pos;
    if (Tana <= t) pos = (Tana / t) / 3;
    else if (Tana < 1.3 * t) pos = 1 / 3 + ((Tana - t) / (0.3 * t)) / 3;
    else pos = 2 / 3 + Math.min(1, (Tana - 1.3 * t) / (1.3 * t)) / 3;
    pos = Math.max(0.01, Math.min(0.99, pos));
    bar.style.display = 'block';
    bar.style.left = (pos * 100) + '%';
    bar.dataset.v = fmt(Tana, 3) + ' s';
  }

  // ------------------------------------------------------------------
  // Chart
  // ------------------------------------------------------------------
  function chartConfig(r, forPrint) {
    var same = r.Qx === r.Qy;
    var c24 = r.code === 'rpa2024';
    var qn = c24 ? 'QF' : 'Q';
    var c8 = r.code === 'ec8';
    var sa = c8 ? 'Sd/g EN 1998-1 (q = ' + fmt(r.q, 2) + ')' : c24 ? 'Sad/g RPA 2024' : 'Sa/g';
    var ds = [{
      label: same ? sa : sa + T(' — sens X (') + qn + 'x = ' + fmt(r.Qx, 2) + ')',
      data: r.specX.map(function (p) { return { x: p.T, y: p.Sa }; }),
      borderColor: '#002060', backgroundColor: 'rgba(0,32,96,.08)', borderWidth: 2, pointRadius: 0, fill: true, tension: 0
    }];
    if (!same) {
      ds.push({
        label: sa + T(' — sens Y (') + qn + 'y = ' + fmt(r.Qy, 2) + ')',
        data: r.specY.map(function (p) { return { x: p.T, y: p.Sa }; }),
        borderColor: '#e46c0a', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false, tension: 0
      });
    }
    if (r.cmp && r.cmp.specX.length) {
      ds.push({
        label: T('Sa/g RPA 99/2003 (zone ' + r.cmp.zone + ', sens X)'),
        data: r.cmp.specX.map(function (p) { return { x: p.T, y: p.Sa }; }),
        borderColor: '#7f7f7f', borderDash: [3, 3], borderWidth: 2, pointRadius: 0, fill: false, tension: 0
      });
    }
    var marks = [];
    if (isNum(r.Tx) && r.specX.length) marks.push({ x: r.Tx, y: r.specAt('x', r.Tx), lbl: 'Tx' });
    if (isNum(r.Ty) && r.specY.length) marks.push({ x: r.Ty, y: r.specAt('y', r.Ty), lbl: 'Ty' });
    if (marks.length) {
      ds.push({
        type: 'scatter', label: T('T retenues'), data: marks, pointRadius: 6, pointHoverRadius: 7,
        pointBackgroundColor: '#ffd200', pointBorderColor: '#c00000', pointBorderWidth: 2, showLine: false
      });
    }
    return {
      type: 'line',
      data: { datasets: ds },
      options: {
        responsive: !forPrint, maintainAspectRatio: false, animation: false,
        devicePixelRatio: forPrint ? 2 : undefined,
        parsing: false,
        plugins: {
          title: { display: true, text: T(c8 ? 'Spectre de calcul EN 1998-1 (Eqn. 3.13 à 3.16), type ' + (r.gp ? r.gp.type : '') + ', sol ' + state.ec8.ground : c24 ? 'Spectre de calcul selon RPA 2024 (Eqn. 3.15)' : 'Spectre de réponse de calcul selon RPA 99 version 2003'), color: '#10203a', font: { size: 14, weight: '600' } },
          legend: { position: 'top', labels: { boxWidth: 18 } },
          tooltip: {
            callbacks: {
              title: function (items) { return items.length ? 'T = ' + fmt(items[0].parsed.x, 2) + ' s' : ''; },
              label: function (it) {
                var lbl = it.raw && it.raw.lbl ? it.raw.lbl + ' : ' : it.dataset.label + ' : ';
                return lbl + fmt(it.parsed.y, 4);
              }
            }
          }
        },
        interaction: { mode: 'nearest', axis: 'x', intersect: false },
        scales: {
          x: { type: 'linear', min: 0, max: 4, title: { display: true, text: T('Période T (s)') }, ticks: { stepSize: 0.25, callback: function (v) { return fmt(v, 2); } } },
          y: { min: 0, title: { display: true, text: 'Sa / g' }, ticks: { callback: function (v) { return fmt(v, 2); } } }
        }
      }
    };
  }

  function renderChart(r) {
    if (typeof Chart === 'undefined') return;
    var page = state.ui.page;
    if (page !== 'spec' && !chart) return; // build lazily when the page is shown
    var cfg = chartConfig(r, false);
    if (!chart) {
      chart = new Chart($('#specChart'), cfg);
    } else {
      chart.data = cfg.data;
      chart.options = cfg.options;
      chart.update('none');
    }
  }

  function chartImage(r) {
    if (typeof Chart === 'undefined' || !r.specX.length) return null;
    var c = document.createElement('canvas');
    c.width = 900; c.height = 480;
    c.style.width = '900px'; c.style.height = '480px';
    var tmp = new Chart(c, chartConfig(r, true));
    var url = tmp.toBase64Image('image/png', 1);
    tmp.destroy();
    return url;
  }

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------
  function update() {
    lastResult = compute(state);
    render(lastResult);
    save();
    refreshNoticeSoon();
  }

  function showPage(p) {
    if (!document.querySelector('.page[data-page="' + p + '"]')) p = 'home';
    state.ui.page = p;
    $all('.page').forEach(function (el) { el.classList.toggle('active', el.dataset.page === p); });
    $all('.nav-item[data-page]').forEach(function (el) { el.classList.toggle('active', el.dataset.page === p); });
    if (location.hash !== '#' + p) history.replaceState(null, '', '#' + p);
    if (p === 'spec' && lastResult) renderChart(lastResult);
    if (p === 'st' && lastResult) renderStChart(lastResult);
    if (p === 'cmp') renderComparison();
    save();
  }

  /** FR / EN: translate the page, reformat numbers, rebuild charts and the open note. */
  function applyLang() {
    I18N.set(state.ui.lang);
    $all('[name="lang"]').forEach(function (r) { r.checked = r.value === state.ui.lang; });
    if (chart) { chart.destroy(); chart = null; }
    if (stChart) { stChart.destroy(); stChart = null; }
    Object.keys(cmpCharts).forEach(function (k) { cmpCharts[k].destroy(); delete cmpCharts[k]; });
    populateCode();          // option texts carry numbers formatted for the language
    syncInputs();
    applyUi();
    update();
    if (paneOpen) renderNotice();
  }

  /** Collapsible panels (Étages): state kept in ui.collapsed. */
  function applyCollapsed() {
    $all('.collapsible').forEach(function (p) {
      var c = !!(state.ui.collapsed || {})[p.dataset.collapse];
      p.classList.toggle('collapsed', c);
      var b = p.querySelector('.bar-toggle'); if (b) b.setAttribute('aria-expanded', String(!c));
    });
  }

  function applyUi() {
    $('#app').classList.toggle('nav-collapsed', !!state.ui.navCollapsed);
    $('#app').classList.toggle('summary-hidden', !!state.ui.summaryHidden);
    $('#btnSummary').textContent = state.ui.summaryHidden ? 'Afficher le résumé' : 'Masquer le résumé';
    if (chart) setTimeout(function () { chart.resize(); }, 50);
  }

  function resetPage() {
    var scope = RESET_SCOPE[state.ui.page] || [];
    if (!scope.length) return;
    scope.forEach(function (k) { state[k] = clone(DEFAULTS[k]); });
    if (state.ui.page === 'raw') state.v = clone(DEFAULTS.v);
    syncInputs();
    update();
    toast('Valeurs par défaut rétablies.');
  }

  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function safeName(s) { return (s || 'projet').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'projet'; }

  function exportProject() {
    var data = { app: 'SismoApp', version: 3, savedAt: new Date().toISOString(), state: state };
    download('SismoApp_' + safeName(state.project.name) + '.json', JSON.stringify(data, null, 2), 'application/json');
  }

  function importProject(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var s = data && data.state ? data.state : data;
        if (!isObj(s) || !isObj(s.raw)) throw new Error('format');
        // Language and layout belong to the person reading, not to the project:
        // keep the current ones (the file's ui.lang used to tick EN/FR without translating).
        var keep = {};
        VIEWER_UI.forEach(function (k) { keep[k] = state.ui[k]; });
        state = merge(DEFAULTS, s);
        VIEWER_UI.forEach(function (k) { state.ui[k] = keep[k]; });
        populateCode(); syncInputs(); applyUi(); update();
        toast('Projet chargé : ' + file.name);
      } catch (e) {
        toast('Fichier non reconnu (projet SismoApp .json attendu).');
      }
    };
    reader.readAsText(file);
  }

  function exportCsv() {
    var r = lastResult;
    if (!r || !r.specX.length) { toast('Spectre indisponible : données incomplètes.'); return; }
    var en = window.I18N && I18N.lang === 'en';
    var sep = en ? ',' : ';';
    var num = function (x, d) { return en ? x.toFixed(d) : x.toFixed(d).replace('.', ','); };
    var lines = ['T (s)' + sep + 'Sa/g X' + sep + 'Sa/g Y'];
    for (var i = 0; i < r.specX.length; i++) {
      lines.push([num(r.specX[i].T, 2), num(r.specX[i].Sa, 5), num(r.specY[i].Sa, 5)].join(sep));
    }
    download('Spectre_RPA_' + safeName(state.project.name) + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  // ------------------------------------------------------------------
  // Comparaison des trois codes (même projet)
  // ------------------------------------------------------------------
  var CMP_CODES = [
    { id: 'rpa2003', label: 'RPA 99/2003', color: '#002060' },
    { id: 'rpa2024', label: 'RPA 2024', color: '#e46c0a' },
    { id: 'ec8', label: 'EC8', color: '#2e7d32' }
  ];
  var CMP_SITE_TO_GROUND = { S1: 'A', S2: 'B', S3: 'C', S4: 'D' };
  var CMP_GROUP_TO_CLASS = { '1A': 'IV', '1B': 'III', '2': 'II', '3': 'I' };
  var CMP_CT_TO_EC8 = [1, 0, 2, 2]; // RPA CT case → EC8 Ct row (0,075 / 0,085 / 0,050)

  /** Project state used for the comparison (EC8 inputs optionally aligned on the RPA project). */
  function cmpState(s) {
    var c = clone(s);
    c.ui.compare = false;
    c.cmpInfo = { agFrom: 'saisi' };
    if (s.ui.cmpAlign) {
      if (CMP_SITE_TO_GROUND[s.d.site]) c.ec8.ground = CMP_SITE_TO_GROUND[s.d.site];
      if (CMP_GROUP_TO_CLASS[s.raw.group]) c.ec8.importance = CMP_GROUP_TO_CLASS[s.raw.group];
      if (isNum(CMP_CT_TO_EC8[s.d.ctX])) c.ec8.ctX = CMP_CT_TO_EC8[s.d.ctX];
      if (isNum(CMP_CT_TO_EC8[s.d.ctY])) c.ec8.ctY = CMP_CT_TO_EC8[s.d.ctY];
      var z = R24.seismicZone(s.raw.wilaya, s.raw.commune24);
      var A = z == null ? null : R24.coeffA(z);
      if (isNum(A) && A > 0) { c.ec8.agR = A * DEC8.G; c.cmpInfo.agFrom = 'rpa2024'; }
      var t = R24.spectrumType(z);
      if (t) c.ec8.spType = t;
    }
    return c;
  }

  function computeComparison(s) {
    var c = cmpState(s);
    var out = { info: c.cmpInfo, state: c };
    CMP_CODES.forEach(function (k) {
      var sc = Object.assign({}, c, { code: k.id });
      var r = k.id === 'ec8' ? compute8(sc) : k.id === 'rpa2024' ? compute24(sc) : compute03(sc);
      r.st = computeStoreys(sc, r);
      out[k.id] = r;
    });
    return out;
  }

  function maxOf(arr) { var m = null; (arr || []).forEach(function (v) { if (isNum(v) && (m === null || v > m)) m = v; }); return m; }
  function driftUseMax(a, rules) {
    if (!a || !rules.driftUse) return null;
    return maxOf(a.disp.map(function (d) { return rules.driftUse(d.Dk, d.lim); }));
  }

  /** Rows of the comparison table: { label, v: [2003, 2024, EC8], d: digits, ratio, unit, group, check } */
  function cmpRows(cc) {
    var R = [cc.rpa2003, cc.rpa2024, cc.ec8];
    var rows = [];
    var g = function (t) { rows.push({ group: t }); };
    var row = function (label, f, d, opt) {
      opt = opt || {};
      rows.push({ label: label, v: R.map(function (r, i) { try { return f(r, i); } catch (e) { return null; } }), d: d, ratio: !!opt.ratio, unit: opt.unit || '', pct: !!opt.pct, check: opt.check });
    };
    var ax = ['x', 'y'];
    var W = function (r) { return r.W; };

    g('Action sismique');
    row('Zone / accélération', function (r, i) {
      if (i === 2) return isNum(r.ag) ? 'ag = ' + fmt(r.ag, 2) + ' m/s²' : null;
      return r.zone != null ? 'Zone ' + r.zone : null;
    });
    row('Accélération de calcul au rocher (g)', function (r, i) { return i === 0 ? r.A : i === 1 ? (isNum(r.A) ? r.A * r.I : null) : (isNum(r.ag) ? r.ag / DEC8.G : null); }, 3, { ratio: true });
    row('… avec l\'effet du site (g)', function (r, i) {
      if (i === 0) return r.A;
      if (i === 1) return r.siteP && isNum(r.A) ? r.A * r.I * r.siteP.S : null;
      return r.gp && isNum(r.ag) ? r.ag * r.gp.S / DEC8.G : null;
    }, 3, { ratio: true });
    // plateau ordinate, read in the middle of the constant branch (T1–T2 / TB–TC)
    row('Plateau du spectre de calcul Sa/g — X', function (r, i) {
      var a = i === 0 ? r.site : i === 1 ? r.siteP : r.gp;
      if (!a) return null;
      var t1 = i === 2 ? a.TB : a.T1, t2 = i === 2 ? a.TC : a.T2;
      return r.specAt('x', (t1 + t2) / 2);
    }, 4, { ratio: true });

    g('Comportement et période');
    row('Réduction effective (R/Q, R/QF, q) — X', function (r, i) { return i === 2 ? r.q : (isNum(r.R) && isNum(r.Qx) ? r.R / r.Qx : null); }, 2, { ratio: true });
    row('Réduction effective (R/Q, R/QF, q) — Y', function (r, i) { return i === 2 ? r.q : (isNum(r.R) && isNum(r.Qy) ? r.R / r.Qy : null); }, 2, { ratio: true });
    ax.forEach(function (a) {
      row('Période retenue T — ' + a.toUpperCase(), function (r) { return r['T' + a]; }, 3, { ratio: true, unit: 's' });
    });
    ax.forEach(function (a) {
      var U = a.toUpperCase();
      row('Ordonnée spectrale (D ; Sad/g ; Sd/g) — ' + U, function (r, i) {
        if (i === 0) return r['D' + a];
        return i === 1 ? r['Sad' + U] : r['Sd' + U];
      }, 4);
    });
    row('Coefficient λ — X', function (r, i) { return i === 0 ? null : r.lamX; }, 2);

    g('Effort tranchant à la base');
    ax.forEach(function (a) {
      row('V/W — ' + a.toUpperCase(), function (r) { return isNum(r['V' + a]) && isNum(r.W) && r.W > 0 ? r['V' + a] / r.W : null; }, 4, { ratio: true });
    });
    ax.forEach(function (a) {
      row('V — ' + a.toUpperCase(), function (r) { return r['V' + a]; }, 1, { ratio: true, unit: 'kN' });
    });
    row('Poids W', W, 1, { unit: 'kN' });
    row('Méthode statique applicable', function (r, i) {
      var o = i === 1 ? r.static : i === 2 ? r.lfm : null;
      return o && o.ok !== null ? (o.ok ? 'Oui' : 'Non') : '—';
    });

    g('Étages');
    row('Force en tête Ft — X', function (r) { return r.st.x.dist ? r.st.x.dist.Ft : null; }, 1, { unit: 'kN' });
    row('Part du dernier niveau (F + Ft) / V — X', function (r) {
      var d = r.st.x.dist; if (!d || !isNum(r.Vx) || !r.Vx) return null;
      return (d.F[d.F.length - 1] + d.Ft) / r.Vx;
    }, 1, { pct: true });
    ax.forEach(function (a) {
      row('Facteur des déplacements (R, R/QF, q) — ' + a.toUpperCase(), function (r) { return r.st[a].factor; }, 2, { ratio: true });
    });
    ax.forEach(function (a) {
      row('Déplacement au sommet δ — ' + a.toUpperCase(), function (r) { return r.st[a].top; }, 2, { ratio: true, unit: 'mm' });
    });
    ax.forEach(function (a) {
      row('Utilisation inter-étages max — ' + a.toUpperCase(), function (r) { return driftUseMax(r.st[a], r.st.rules); }, 0, { pct: true, check: 1 });
    });
    ax.forEach(function (a) {
      row('θ max (P-Δ) — ' + a.toUpperCase(), function (r) { return r.st[a].pd.thetaMax; }, 4, { check: 0.10 });
    });
    ax.forEach(function (a) {
      row('Joint sismique d min — ' + a.toUpperCase(), function (r) { return r.st[a].joint; }, 1, { ratio: true, unit: 'mm' });
    });
    row('Excentricité accidentelle e — X', function (r) { return r.st.x.tors.e; }, 3, { unit: 'm' });
    row('Moment de torsion à la base — X', function (r) { return r.st.x.tors.res ? r.st.x.tors.res.Mk[0] : null; }, 1, { ratio: true, unit: 'kN·m' });

    g('Poteau');
    row('Effort normal réduit ν', function (r) { return r.nu ? r.nu.nu : null; }, 3);
    row('Limite de ν', function (r) { return r.nu && isNum(r.nu.limit) ? r.nu.limit : '—'; }, 2);
    return rows;
  }

  function cmpCell(v, d, pct) {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'string') return v;
    return pct ? fmt(v * 100, d) + ' %' : fmt(v, d);
  }

  function renderComparison() {
    if (state.ui.page !== 'cmp') return;
    var cc = computeComparison(state);
    var c = cc.state;
    lastCmp = cc;
    // hypotheses
    var r3 = cc.rpa2003, r4 = cc.rpa2024, r8 = cc.ec8;
    var sys3 = r3.rSys ? r3.rSys.cat + ' — R = ' + fmt(r3.R, 1) : '—';
    var sys4 = r4.rSys ? r4.rSys.cat + ' — R = ' + fmt(r4.R, 1) + ' (' + r4.rSys.w + ')' : '—';
    var sys8 = r8.bf ? (c.ec8.material === 'steel' ? 'Acier' : 'Béton armé') + ', ' + c.ec8.ductility + ' — q = ' + fmt(r8.q, 2) : '—';
    var ground = DEC8.GROUND.filter(function (g) { return g.id === c.ec8.ground; })[0];
    var hyp = [
      ['Localisation', esc(c.raw.wilaya) + (c.raw.commune ? ' / ' + esc(c.raw.commune) : ''), esc(c.raw.wilaya) + (c.raw.commune24 ? ' / ' + esc(c.raw.commune24) : ''),
        'a<sub>gR</sub> = ' + fmt(c.ec8.agR, 2) + ' m/s²' + (cc.info.agFrom === 'rpa2024' ? ' (A·g RPA 2024)' : ' (saisi)')],
      ['Zone', r3.zone != null ? 'Zone ' + esc(r3.zone) : '—', r4.zone != null ? 'Zone ' + esc(r4.zone) : '—', 'Type ' + esc(String(c.ec8.spType))],
      ['Site / sol', esc(c.d.site), esc(c.d.site), ground ? esc(ground.id) : '—'],
      ['Groupe / classe', esc(c.raw.group), esc(c.raw.group) + ' (I = ' + fmt(r4.I, 2) + ')', 'Classe ' + esc(c.ec8.importance) + ' (γI = ' + fmt(r8.gammaI, 1) + ')'],
      ['Système', esc(sys3), esc(sys4), esc(sys8)],
      ['Qualité', 'Qx = ' + fmt(r3.Qx, 2) + ' · Qy = ' + fmt(r3.Qy, 2), 'QFx = ' + fmt(r4.Qx, 2) + ' · QFy = ' + fmt(r4.Qy, 2), c.ec8.regularPlan && c.ec8.regularElev ? 'Régulier' : 'Non régulier']
    ];
    $('#cmpHypTable').innerHTML = '<thead><tr><th class="lbl"></th>' + CMP_CODES.map(function (k) { return '<th style="color:' + k.color + '">' + k.label + '</th>'; }).join('') + '</tr></thead><tbody>' +
      hyp.map(function (h) { return '<tr><td class="lbl">' + h[0] + '</td><td>' + h[1] + '</td><td>' + h[2] + '</td><td>' + h[3] + '</td></tr>'; }).join('') + '</tbody>';
    var warn = [];
    if (r3.zone == null) warn.push('RPA 99/2003 : choisir la commune (page R-A-W, code RPA 99/2003).');
    if (r4.zone == null) warn.push('RPA 2024 : choisir la commune (page R-A-W, code RPA 2024).');
    if (state.ui.cmpAlign && state.d.site === 'SS') warn.push('Site SS : pas d\'équivalent EC8 ni de spectre RPA 2024.');
    outHtml('cmpWarn', warn.map(esc).join('<br>'));

    // results table
    var rows = cmpRows(cc);
    var h = '<thead><tr><th class="lbl">Paramètre</th>' + CMP_CODES.map(function (k) { return '<th style="color:' + k.color + '">' + k.label + '</th>'; }).join('') +
      '<th>2024 / 2003</th><th>EC8 / 2003</th></tr></thead><tbody>';
    rows.forEach(function (rw) {
      if (rw.group) { h += '<tr class="grp"><td colspan="6">' + esc(rw.group) + '</td></tr>'; return; }
      h += '<tr><td class="lbl">' + esc(rw.label) + (rw.unit ? ' (' + rw.unit + ')' : '') + '</td>';
      rw.v.forEach(function (v) {
        var cls = '';
        if (isNum(rw.check) && isNum(v)) cls = v <= rw.check ? 'ok' : 'bad';
        h += '<td class="' + cls + '">' + esc(cmpCell(v, rw.d, rw.pct)) + '</td>';
      });
      [1, 2].forEach(function (i) {
        var b = rw.v[0], v = rw.v[i];
        if (rw.ratio && isNum(b) && isNum(v) && b !== 0) {
          var q = v / b;
          h += '<td class="' + (q > 1.005 ? 'up' : q < 0.995 ? 'down' : '') + '">× ' + fmt(q, 2) + '</td>';
        } else h += '<td></td>';
      });
      h += '</tr>';
    });
    $('#cmpTable').innerHTML = h + '</tbody>';
    renderCmpCharts(cc);
  }

  var cmpCharts = {}, lastCmp = null;
  function cmpChart(id, cfg) {
    if (typeof Chart === 'undefined') return;
    if (cmpCharts[id]) cmpCharts[id].destroy();
    cmpCharts[id] = new Chart($('#' + id), cfg);
  }
  /**
   * Chart.js configurations of the comparison, shared by the page and the report.
   * kind: 'spec' | 'vw' | 'vk' | 'drift' ; ax: 'x' | 'y' ; forPrint: fixed size, no animation.
   */
  function cmpChartConfig(cc, kind, ax, forPrint) {
    var U = ax.toUpperCase();
    var base = { responsive: !forPrint, maintainAspectRatio: false, animation: false, devicePixelRatio: forPrint ? 2 : undefined };
    var n = cc.rpa2003.st.n, labels = [];
    for (var i = n - 1; i >= 0; i--) labels.push(T('Niv.') + ' ' + (i + 1));
    if (kind === 'spec') {
      var ds = [];
      CMP_CODES.forEach(function (k) {
        var r = cc[k.id], curve = ax === 'x' ? r.specX : r.specY;
        if (!curve.length) return;
        ds.push({ label: k.label, data: curve.map(function (p) { return { x: p.T, y: p.Sa }; }), borderColor: k.color, borderWidth: 2, pointRadius: 0, fill: false, tension: 0 });
        var Tv = r['T' + ax];
        if (isNum(Tv)) ds.push({ type: 'scatter', label: k.label + ' — T', data: [{ x: Tv, y: r.specAt(ax, Tv) }], pointRadius: 6, pointBackgroundColor: k.color, pointBorderColor: '#fff', pointBorderWidth: 2, showLine: false });
      });
      return { type: 'line', data: { datasets: ds }, options: Object.assign({}, base, { parsing: false,
        plugins: { title: { display: true, text: T('Spectres de calcul — sens ' + U) }, legend: { labels: { boxWidth: 14, filter: function (it) { return it.text.indexOf(' — T') < 0; } } } },
        scales: { x: { type: 'linear', min: 0, max: 4, title: { display: true, text: T('Période T (s)') } }, y: { min: 0, title: { display: true, text: 'Sa / g' }, ticks: { callback: function (v) { return fmt(v, 2); } } } } }) };
    }
    if (kind === 'vw') {
      return { type: 'bar', data: {
        labels: [T('Sens X'), T('Sens Y')],
        datasets: CMP_CODES.map(function (k) {
          var r = cc[k.id];
          return { label: k.label, backgroundColor: k.color, data: ['x', 'y'].map(function (a) { return isNum(r['V' + a]) && r.W ? r['V' + a] / r.W : null; }) };
        }) }, options: Object.assign({}, base, {
        plugins: { title: { display: true, text: T('Coefficient sismique V/W') }, tooltip: { callbacks: { label: function (it) { return it.dataset.label + ' : ' + fmt(it.parsed.y, 4); } } } },
        scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return fmt(v, 2); } } } } }) };
    }
    if (kind === 'vk') {
      return { type: 'line', data: { labels: labels,
        datasets: CMP_CODES.map(function (k) {
          var d = cc[k.id].st[ax].dist;
          return { label: k.label, data: d ? d.Vk.slice().reverse() : [], borderColor: k.color, backgroundColor: k.color, borderWidth: 2, pointRadius: 3 };
        }) }, options: Object.assign({}, base, { indexAxis: 'y',
        plugins: { title: { display: true, text: T('Effort tranchant d\'étage V') + 'k (kN) — ' + T('sens ' + U) } },
        scales: { x: { beginAtZero: true } } }) };
    }
    // drift utilisation
    return { type: 'bar', data: { labels: labels,
      datasets: CMP_CODES.map(function (k) {
        var r = cc[k.id], a = r.st[ax], rules = r.st.rules;
        return { label: k.label, backgroundColor: k.color, data: a.disp.map(function (d) { var u = rules.driftUse ? rules.driftUse(d.Dk, d.lim) : null; return isNum(u) ? u * 100 : null; }).reverse() };
      }) }, options: Object.assign({}, base, { indexAxis: 'y',
      plugins: { title: { display: true, text: T('Utilisation de la limite inter-étages (%) — sens ' + U) } },
      scales: { x: { beginAtZero: true, suggestedMax: 100, ticks: { callback: function (v) { return fmt(v, 0) + ' %'; } } } } }) };
  }

  function renderCmpCharts(cc) {
    var ax = state.ui.cmpDir === 'y' ? 'y' : 'x';
    cmpChart('cmpSpec', cmpChartConfig(cc, 'spec', ax, false));
    cmpChart('cmpVW', cmpChartConfig(cc, 'vw', ax, false));
    cmpChart('cmpVk', cmpChartConfig(cc, 'vk', ax, false));
    cmpChart('cmpDrift', cmpChartConfig(cc, 'drift', ax, false));
  }

  /** PNG data URL of one comparison chart, rendered off-screen for the report. */
  function cmpChartImage(cc, kind, ax) {
    if (typeof Chart === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = 760; c.height = 440;
    c.style.width = '760px'; c.style.height = '440px';
    // two charts per A4 row: larger type so labels stay readable once scaled down
    var fs = Chart.defaults.font.size;
    Chart.defaults.font.size = 19;
    try {
      var ch = new Chart(c, cmpChartConfig(cc, kind, ax, true));
      var url = ch.toBase64Image('image/png', 1);
      ch.destroy();
      return url;
    } finally {
      Chart.defaults.font.size = fs;
    }
  }

  function exportCmpCsv() {
    var cc = computeComparison(state);
    var en = window.I18N && I18N.lang === 'en';
    var sep = en ? ',' : ';';
    var num = function (v, d, pct) {
      if (v === null || v === undefined) return '';
      if (typeof v === 'string') return '"' + T(v).replace(/"/g, '""') + '"';
      var x = pct ? v * 100 : v;
      return en ? x.toFixed(d + (pct ? 0 : 2)) : x.toFixed(d + (pct ? 0 : 2)).replace('.', ',');
    };
    var lines = [[T('Paramètre'), 'RPA 99/2003', 'RPA 2024', 'EC8'].join(sep)];
    cmpRows(cc).forEach(function (rw) {
      if (rw.group) { lines.push('"' + T(rw.group) + '"'); return; }
      lines.push(['"' + T(rw.label) + (rw.unit ? ' (' + rw.unit + ')' : '') + (rw.pct ? ' (%)' : '') + '"'].concat(rw.v.map(function (v) { return num(v, rw.d, rw.pct); })).join(sep));
    });
    download('Comparaison_codes_' + safeName(state.project.name) + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  /** Comparison section for the calculation report (HTML string, French — translated with the note). */
  function cmpReportHtml() {
    var cc = computeComparison(state);
    var rows = cmpRows(cc);
    var h = '<h2>Comparaison des codes RPA 99/2003, RPA 2024 et EN 1998-1</h2><p class="art">Même projet calculé selon les trois codes' +
      (state.ui.cmpAlign ? ' — données EC8 alignées sur le projet RPA' : '') + '</p>';
    h += '<table><tr><th>Paramètre</th><th class="c">RPA 99/2003</th><th class="c">RPA 2024</th><th class="c">EC8</th></tr>';
    rows.forEach(function (rw) {
      if (rw.group) { h += '<tr><th colspan="4">' + esc(rw.group) + '</th></tr>'; return; }
      h += '<tr><td>' + esc(rw.label) + (rw.unit ? ' (' + rw.unit + ')' : '') + '</td>' + rw.v.map(function (v) { return '<td class="n">' + esc(cmpCell(v, rw.d, rw.pct)) + '</td>'; }).join('') + '</tr>';
    });
    h += '</table>';
    // charts: spectra and V/W, then storey shears and drift utilisation for X and Y (two per row)
    var pairs = [[['spec', 'x'], ['vw', 'x']], [['vk', 'x'], ['vk', 'y']], [['drift', 'x'], ['drift', 'y']]];
    var imgs = pairs.map(function (pr) {
      return pr.map(function (k) { return cmpChartImage(cc, k[0], k[1]); });
    });
    if (imgs[0][0]) {
      h += '<p class="art">Graphiques de la comparaison</p>';
      imgs.forEach(function (pr) {
        h += '<table class="cmp-imgs"><tr>' + pr.map(function (u) {
          return '<td>' + (u ? '<img class="chart" src="' + u + '" alt="">' : '') + '</td>';
        }).join('') + '</tr></table>';
      });
    }
    return h;
  }

  // ------------------------------------------------------------------
  // Note de calcul — right sliding pane (the note lives in an iframe so it
  // keeps its own print styles and prints alone)
  // ------------------------------------------------------------------
  var paneOpen = false, paneTimer = null;
  var CODE_NAMES = { rpa2003: 'RPA 99 / Version 2003', rpa2024: 'RPA 2024', ec8: 'EN 1998-1 (EC8)' };

  function noticeDoc() {
    var html = window.SismoReport.build(state, lastResult, chartImage(lastResult), { fmt: fmt, stChart: stChartImage(lastResult) });
    var title = 'Note de calcul' + (state.project.name ? ' — ' + state.project.name : '');
    if (state.ui.cmpInReport) html = html.replace('<p class="foot">', cmpReportHtml() + '<p class="foot">');
    html = window.I18N ? I18N.html(html) : html;
    title = T(title);
    return '<!doctype html><html lang="' + (window.I18N ? I18N.lang : 'fr') + '"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      'body{margin:0;background:#e9edf2}' +
      '.sheet{background:#fff;max-width:186mm;margin:14px auto;padding:14mm 12mm;box-shadow:0 1px 8px rgba(0,0,0,.18)}' +
      '@page{size:A4;margin:14mm 12mm}' +
      '@media print{body{background:#fff}.sheet{box-shadow:none;margin:0;padding:0;max-width:none}}' +
      '</style></head><body><div class="sheet"><div id="report">' + html + '</div></div></body></html>';
  }

  function renderNotice() {
    if (!lastResult) return;
    var fr = $('#npFrame');
    var y = 0;
    try { y = fr.contentWindow ? fr.contentWindow.scrollY : 0; } catch (e) { y = 0; }
    fr.onload = function () { try { fr.contentWindow.scrollTo(0, y); } catch (e) { /* ignore */ } };
    fr.srcdoc = noticeDoc();
    out('npCode', CODE_NAMES[state.code] || '');
  }

  function openNotice() {
    renderNotice();
    paneOpen = true;
    $('#noticePane').classList.add('open');
    $('#noticePane').setAttribute('aria-hidden', 'false');
    $('#npBackdrop').classList.add('open');
    setTimeout(function () { $('#npClose').focus(); }, 300);
  }

  function closeNotice() {
    paneOpen = false;
    $('#noticePane').classList.remove('open');
    $('#noticePane').setAttribute('aria-hidden', 'true');
    $('#npBackdrop').classList.remove('open');
  }

  /** Keep the open note in step with edits (debounced: charts are re-rendered). */
  function refreshNoticeSoon() {
    if (!paneOpen) return;
    clearTimeout(paneTimer);
    paneTimer = setTimeout(renderNotice, 600);
  }

  function printNotice() {
    var fr = $('#npFrame');
    if (!fr.srcdoc) renderNotice();
    var go = function () { fr.contentWindow.focus(); fr.contentWindow.print(); };
    if (fr.contentDocument && fr.contentDocument.readyState === 'complete' && fr.contentDocument.body && fr.contentDocument.body.firstChild) go();
    else fr.addEventListener('load', go, { once: true });
  }

  // ------------------------------------------------------------------
  // Init
  // ------------------------------------------------------------------
  function init() {
    I18N.set(state.ui.lang);
    populateStatic();
    populateCode();
    syncInputs();
    applyUi();

    document.addEventListener('input', onInput);
    document.addEventListener('change', onInput);

    $all('.nav-item[data-page]').forEach(function (b) {
      b.addEventListener('click', function () { showPage(b.dataset.page); });
    });
    $all('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { showPage(b.dataset.goto); });
    });
    $('#navToggle').addEventListener('click', function () {
      state.ui.navCollapsed = !state.ui.navCollapsed; applyUi(); save();
    });
    $('#btnSummary').addEventListener('click', function () {
      state.ui.summaryHidden = !state.ui.summaryHidden; applyUi(); save();
    });
    $('#btnReset').addEventListener('click', resetPage);
    $('#btnExport').addEventListener('click', exportProject);
    $('#fileImport').addEventListener('change', function (e) {
      if (e.target.files[0]) importProject(e.target.files[0]);
      e.target.value = '';
    });
    $('#btnCsv').addEventListener('click', exportCsv);
    $('#selAu').addEventListener('change', function (e) {
      var v = parseNum(e.target.value);
      if (isNum(v)) { state.ec8.au = v; syncInputs(); update(); }
      e.target.value = '';
    });
    $('#btnAgR').addEventListener('click', function () {
      var z = R24.seismicZone(state.raw.wilaya, state.raw.commune24);
      var A = z == null ? null : R24.coeffA(z);
      if (!isNum(A)) { toast('Choisir la wilaya / commune en mode RPA 2024 pour reprendre A.'); return; }
      state.ec8.agR = Math.round(A * DEC8.G * 1000) / 1000;
      syncInputs(); update();
      toast('agR = ' + fmt(A, 2) + ' × 9,81 = ' + fmt(state.ec8.agR, 2) + ' m/s² (zone ' + z + ' RPA 2024, ' + state.raw.wilaya + ') — approximation');
    });
    $('#stBody').addEventListener('input', onStInput);
    $('#stBody').addEventListener('paste', onStPaste);
    $('#stAdd').addEventListener('click', stAdd);
    $('#stDel').addEventListener('click', stDel);
    $('#stClear').addEventListener('click', stClear);
    $('#navPrint').addEventListener('click', openNotice);
    window.makeZoomable($('#mapZoom24'));
    $('#cmpCsv').addEventListener('click', exportCmpCsv);
    $('#npClose').addEventListener('click', closeNotice);
    $all('.collapsible .bar-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.closest('.collapsible').dataset.collapse;
        state.ui.collapsed = state.ui.collapsed || {};
        state.ui.collapsed[k] = !state.ui.collapsed[k];
        applyCollapsed(); save();
      });
    });
    $all('[data-print]').forEach(function (b) { b.addEventListener('click', openNotice); });
    applyCollapsed();
    $('#npBackdrop').addEventListener('click', closeNotice);
    $('#npRefresh').addEventListener('click', renderNotice);
    $('#npPrint').addEventListener('click', printNotice);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && paneOpen) closeNotice(); });
    window.addEventListener('hashchange', function () { showPage(location.hash.slice(1)); });

    update();
    var start = location.hash ? location.hash.slice(1) : state.ui.page;
    showPage(start);
  }

  // Expose for debugging / tests in the browser console
  window.SismoApp = {
    get state() { return state; },
    get result() { return lastResult; },
    compute: compute,
    defaults: function () { return clone(DEFAULTS); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
