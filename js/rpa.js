/*
 * SismoApp — RPA 99 / Version 2003 calculation engine.
 * Méthode statique équivalente (Art. 4.2) + spectre de réponse (Art. 4.3.3)
 * + effort normal réduit (Art. 7.4.3.1).
 *
 * Pure functions only (no DOM). All results are full precision;
 * rounding is a display concern.
 */
(function (root) {
  'use strict';

  var D = (typeof module !== 'undefined' && module.exports)
    ? require('./data.js')
    : root.SISMO_DATA;

  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  // ---- Zone & A ---------------------------------------------------

  /** Communes list for a wilaya split by commune, or [] if the whole wilaya is one zone. */
  function communesOf(wilaya) {
    var t = D.COMMUNE_ZONE[wilaya];
    return t ? Object.keys(t) : [];
  }

  /** Seismic zone ('0','I','IIa','IIb','III') or null when unknown/incomplete. */
  function seismicZone(wilaya, commune) {
    var t = D.COMMUNE_ZONE[wilaya];
    if (t) {
      if (!commune) return null;
      return t[commune] || null; // unknown name (e.g. other wilaya) → no zone
    }
    return D.WILAYA_ZONE[wilaya] || null;
  }

  /** Coefficient d'accélération de zone A (Tableau 4.1). Zone 0 → 0. */
  function coeffA(zone, group) {
    if (zone === '0') return 0;
    var row = D.COEFF_A[zone];
    if (!row || !isNum(row[group])) return null;
    return row[group];
  }

  // ---- R ------------------------------------------------------------

  /** Find an R system by its category ("1a", "4b", ...). */
  function rSystem(cat) {
    for (var g = 0; g < D.R_SYSTEMS.length; g++) {
      var items = D.R_SYSTEMS[g].items;
      for (var i = 0; i < items.length; i++) if (items[i].cat === cat) return items[i];
    }
    return null;
  }

  /**
   * Share of vertical loads carried by walls (%), helper for choosing
   * between system 2 (> 20 %) and 4a / 4b (≤ 20 %) — Art. 3.4.
   */
  function wallLoadShare(nWalls, nColumns) {
    if (!isNum(nWalls) || !isNum(nColumns) || nWalls < 0 || nColumns < 0) return null;
    var tot = nWalls + nColumns;
    if (tot <= 0) return null;
    return 100 * nWalls / tot;
  }

  // ---- W ------------------------------------------------------------

  /** W = Σ (WGi + β·WQi), here with the totals WG and WQ (kN). */
  function weight(WG, WQ, beta) {
    if (!isNum(WG) || !isNum(WQ) || !isNum(beta)) return null;
    return WG + beta * WQ;
  }

  // ---- Q ------------------------------------------------------------

  /**
   * Q = 1 + Σ Pq  (Formule 4.4).
   * observed: { 1: bool, 2: bool, ... 6: bool } — true = critère observé (Pq = 0).
   */
  function qualityFactor(observed) {
    var q = 1;
    for (var i = 0; i < D.Q_CRITERIA.length; i++) {
      var c = D.Q_CRITERIA[i];
      if (!observed[c.id]) q += c.pq;
    }
    return Math.round(q * 1000) / 1000;
  }

  // ---- Regularity checks (Art. 3.5.1) -------------------------------

  function ratio(a, b) {
    if (!isNum(a) || !isNum(b) || a <= 0 || b <= 0) return null;
    return a / b;
  }

  /** Plan regularity: (l1+l2)/L ≤ 0.25, lx/Lx ≤ 0.25, ly/Ly ≤ 0.25, 0.25 ≤ Lx/Ly ≤ 4. */
  function planRegularity(p) {
    var r1 = (isNum(p.l1) && isNum(p.l2) && p.l1 >= 0 && p.l2 >= 0) ? ratio(p.l1 + p.l2, p.L) : null;
    var r2 = ratio(p.lx, p.Lx);
    var r3 = ratio(p.ly, p.Ly);
    var r4 = ratio(p.Lx, p.Ly);
    var checks = [
      { key: 'decroch', label: '(l1+l2)/L', value: r1, ok: r1 === null ? null : r1 <= 0.25, rule: '≤ 0,25' },
      { key: 'lxLx',    label: 'lx/Lx',     value: r2, ok: r2 === null ? null : r2 <= 0.25, rule: '≤ 0,25' },
      { key: 'lyLy',    label: 'ly/Ly',     value: r3, ok: r3 === null ? null : r3 <= 0.25, rule: '≤ 0,25' },
      { key: 'LxLy',    label: 'Lx/Ly',     value: r4, ok: r4 === null ? null : (r4 >= 0.25 && r4 <= 4), rule: '0,25 … 4' }
    ];
    return { checks: checks, regular: allOk(checks) };
  }

  /**
   * Elevation regularity.
   * mode 'retrait': BM/B ≥ 0.67 and Bi/Bi-1 ≥ 0.80 (setbacks)
   * mode 'base':    B'/B ≥ 0.67 (wider base over H/6)
   */
  function elevationRegularity(p) {
    var checks;
    if (p.mode === 'base') {
      var rb = ratio(p.Bp, p.B2);
      checks = [{ key: 'BpB', label: "B'/B", value: rb, ok: rb === null ? null : rb >= 0.67, rule: '≥ 0,67' }];
    } else {
      var r1 = ratio(p.BM, p.B);
      var r2 = ratio(p.Bi, p.Bi1);
      checks = [
        { key: 'BMB',  label: 'BM/B',     value: r1, ok: r1 === null ? null : r1 >= 0.67, rule: '≥ 0,67' },
        { key: 'BiBi', label: 'Bi/Bi-1',  value: r2, ok: r2 === null ? null : r2 >= 0.80, rule: '≥ 0,80' }
      ];
    }
    return { checks: checks, regular: allOk(checks) };
  }

  function allOk(checks) {
    var any = false;
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].ok === false) return false;
      if (checks[i].ok === true) any = true;
    }
    return any ? true : null;
  }

  // ---- ξ, η ---------------------------------------------------------

  /** ξ (%) — structure: 'portique'|'voile', material: 'ba'|'acier', fill: 'leger'|'dense'. */
  function damping(structure, material, fill) {
    if (structure === 'voile') return D.XI_TABLE.voile;
    var m = D.XI_TABLE.portique[material];
    if (!m) return null;
    return isNum(m[fill]) ? m[fill] : null;
  }

  /** η = √(7 / (2 + ξ)) ≥ 0.7  (Formule 4.3). */
  function eta(xi) {
    if (!isNum(xi)) return null;
    return Math.max(0.7, Math.sqrt(7 / (2 + xi)));
  }

  function site(id) {
    for (var i = 0; i < D.SITES.length; i++) if (D.SITES[i].id === id) return D.SITES[i];
    return null;
  }

  // ---- Période T (Art. 4.2.4) --------------------------------------

  /**
   * Empirical period in one direction.
   * T1 = CT · hN^(3/4); for CT systems 3 and 4 also T2 = 0.09 hN / √D and Temp = min(T1, T2).
   */
  function empiricalPeriod(ctIndex, hN, Dbase) {
    var sys = D.CT_SYSTEMS[ctIndex];
    if (!sys || !isNum(hN) || hN <= 0) return null;
    var tCt = sys.ct * Math.pow(hN, 0.75);
    var tD = (isNum(Dbase) && Dbase > 0) ? 0.09 * hN / Math.sqrt(Dbase) : null;
    var temp = (sys.minWithD && tD !== null) ? Math.min(tCt, tD) : tCt;
    return { CT: sys.ct, minWithD: sys.minWithD, Tct: tCt, TD: tD, Temp: temp };
  }

  /**
   * Period used for D (CGS practice, consistent with Art. 4.2.4 (4)):
   *   Tana ≤ Temp            → T = Temp
   *   Temp < Tana < 1.3 Temp → T = Tana
   *   Tana ≥ 1.3 Temp        → T = 1.3 Temp
   * Without an analytical period, T = Temp.
   */
  function retainedPeriod(Temp, Tana) {
    if (!isNum(Temp)) return null;
    var tMax = 1.3 * Temp;
    if (!isNum(Tana) || Tana <= 0) return { T: Temp, Tmax: tMax, kind: 'empirique', state: 'none' };
    if (Tana <= Temp) return { T: Temp, Tmax: tMax, kind: 'empirique', state: 'rigide' };
    if (Tana < tMax) return { T: Tana, Tmax: tMax, kind: 'analytique', state: 'intermediaire' };
    return { T: tMax, Tmax: tMax, kind: '1,3 × empirique', state: 'flexible' };
  }

  // ---- D (Formule 4.2) ---------------------------------------------

  function amplificationD(T, T2, etaV) {
    if (!isNum(T) || !isNum(T2) || !isNum(etaV) || T < 0) return null;
    if (T <= T2) return 2.5 * etaV;
    if (T <= 3.0) return 2.5 * etaV * Math.pow(T2 / T, 2 / 3);
    return 2.5 * etaV * Math.pow(T2 / 3.0, 2 / 3) * Math.pow(3.0 / T, 5 / 3);
  }

  // ---- V (Formule 4.1) & 0.8 V check (Art. 4.3.6) ------------------

  function baseShear(A, Dv, Q, W, R) {
    if (![A, Dv, Q, W, R].every(isNum) || R <= 0) return null;
    return A * Dv * Q * W / R;
  }

  /**
   * Vt (dynamic, modal combination) must be ≥ 0.8 V.
   * If not, dynamic results are amplified by r = 0.8 V / Vt.
   */
  function dynamicCheck(V, Vt) {
    if (!isNum(V)) return null;
    var v08 = 0.8 * V;
    if (!isNum(Vt) || Vt <= 0) return { V08: v08, ratio: null, ok: null, factor: null };
    var r = v08 / Vt;
    return { V08: v08, ratio: r, ok: Vt >= v08, factor: r > 1 ? r : 1 };
  }

  // ---- Spectre de réponse Sa/g (Formule 4.13) ----------------------

  function spectrum(T, p) {
    var A = p.A, Q = p.Q, R = p.R, e = p.eta, T1 = p.T1, T2 = p.T2;
    if (![T, A, Q, R, e, T1, T2].every(isNum) || R <= 0) return null;
    var k = 2.5 * e * 1.25 * A * (Q / R);
    if (T <= T1) return 1.25 * A * (1 + (T / T1) * (2.5 * e * (Q / R) - 1));
    if (T <= T2) return k;
    if (T <= 3.0) return k * Math.pow(T2 / T, 2 / 3);
    return k * Math.pow(T2 / 3.0, 2 / 3) * Math.pow(3.0 / T, 5 / 3);
  }

  function spectrumCurve(p, tMax, step) {
    tMax = tMax || 4; step = step || 0.01;
    var pts = [];
    var n = Math.round(tMax / step);
    for (var i = 0; i <= n; i++) {
      var t = Math.round(i * step * 1e6) / 1e6;
      var s = spectrum(t, p);
      if (s === null) return [];
      pts.push({ T: t, Sa: s });
    }
    return pts;
  }

  // ---- Effort normal réduit ν (Art. 7.4.3.1) ------------------------

  /** Section area Bc in cm² — shape 'carre' (a), 'rect' (a, b), 'circ' (Dc). */
  function sectionArea(shape, a, b, Dc) {
    if (shape === 'carre') return (isNum(a) && a > 0) ? a * a : null;
    if (shape === 'rect') return (isNum(a) && isNum(b) && a > 0 && b > 0) ? a * b : null;
    if (shape === 'circ') return (isNum(Dc) && Dc > 0) ? Math.PI * Dc * Dc / 4 : null;
    return null;
  }

  var FORCE_TO_N = { MN: 1e6, kN: 1e3, t: 1e4 }; // 1 t taken as 10 kN

  /** ν = Nd / (Bc · fc28) ≤ 0.30 — Nd in unit, Bc in cm², fc28 in MPa. */
  function reducedAxial(Nd, unit, Bc, fc28, limit) {
    var k = FORCE_TO_N[unit];
    if (!k || !isNum(Nd) || !isNum(Bc) || !isNum(fc28) || Bc <= 0 || fc28 <= 0) return null;
    var lim = isNum(limit) ? limit : 0.30; // 0,30 RPA 2003 ; 0,35 RPA 2024
    var nu = (Nd * k) / (Bc * 100 * fc28); // 1 cm²·MPa = 100 N
    return { nu: nu, limit: lim, ok: nu > 0 && nu <= lim };
  }

  // ---- Storey rules (Art. 4.4.3, 5.8, 5.10) -------------------------

  var storeyRules = {
    label: 'RPA 99 / Version 2003',
    /** δk = R · δek (Art. 4.4.3) */
    dispFactor: function (R) { return R; },
    dispFormula: 'δk = R · δek',
    /** Δk ≤ 1 % he (Art. 5.10) — returns mm for he in m */
    driftLimit: function (he) { return 0.01 * he * 1000; },
    driftCheck: function (Dk, lim) { return Dk <= lim; },
    /** utilisation of the drift limit (1 = at the limit) */
    driftUse: function (Dk, lim) { return isNum(Dk) && isNum(lim) && lim > 0 ? Dk / lim : null; },
    driftRule: 'Δk ≤ 1 % he',
    /** dmin = 15 mm + δ1 + δ2 ≥ 40 mm (Art. 5.8) */
    joint: function (d1, d2) {
      if (![d1, d2].every(isNum)) return null;
      return Math.max(15 + d1 + d2, 40);
    },
    jointFormula: 'dmin = 15 mm + δ1 + δ2 ≥ 40 mm',
    /** Art. 4.2.7: e = max(5 % of the floor dimension ⟂ to the action, theoretical eccentricity) */
    torsionEcc: function (L, eTh) {
      if (!isNum(L) || L <= 0) return null;
      return Math.max(0.05 * L, isNum(eTh) ? Math.abs(eTh) : 0);
    },
    torsionRule: 'e = max(0,05 L ; e théorique), L ⟂ à l\'action, de part et d\'autre du centre de torsion',
    torsionDelta: null,
    articles: { dist: 'Art. 4.2.5 et 4.2.6', disp: 'Art. 4.4.3 et 5.10', pdelta: 'Art. 5.9', joint: 'Art. 5.8', torsion: 'Art. 4.2.7' }
  };

  var RPA = {
    storeyRules: storeyRules,
    communesOf: communesOf,
    seismicZone: seismicZone,
    coeffA: coeffA,
    rSystem: rSystem,
    wallLoadShare: wallLoadShare,
    weight: weight,
    qualityFactor: qualityFactor,
    planRegularity: planRegularity,
    elevationRegularity: elevationRegularity,
    damping: damping,
    eta: eta,
    site: site,
    empiricalPeriod: empiricalPeriod,
    retainedPeriod: retainedPeriod,
    amplificationD: amplificationD,
    baseShear: baseShear,
    dynamicCheck: dynamicCheck,
    spectrum: spectrum,
    spectrumCurve: spectrumCurve,
    sectionArea: sectionArea,
    reducedAxial: reducedAxial
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RPA;
  } else {
    root.RPA = RPA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
