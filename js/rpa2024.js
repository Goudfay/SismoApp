/*
 * SismoApp — RPA 2024 (DTR B C 2-48) calculation engine.
 * Méthode statique équivalente (§ 4.2), spectre de calcul (§ 3.3.3),
 * déplacements (§ 4.5.2), joints, P-Δ, inter-étages (§ 5.8–5.10), ν (§ 7.4).
 * Pure functions only.
 */
(function (root) {
  'use strict';

  var node = typeof module !== 'undefined' && module.exports;
  var D = node ? require('./data-2024.js') : root.SISMO_DATA_2024;

  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  // ---- Zone, A, I --------------------------------------------------

  function communesOf(wilaya) {
    var z = D.ZONING[wilaya];
    if (!z || typeof z === 'string') return [];
    return Object.keys(z).filter(function (k) { return k !== '*'; })
      .sort(function (a, b) { return a.localeCompare(b, 'fr'); })
      .concat(['Autres communes']);
  }

  /** Zone '0'…'VI' or null when the commune is still needed. */
  function seismicZone(wilaya, commune) {
    var z = D.ZONING[wilaya];
    if (z == null) return null;
    if (typeof z === 'string') return z;
    if (!commune) return null;
    if (commune === 'Autres communes') return z['*'] || null;
    return z[commune] || null; // unknown name (e.g. other wilaya) → no zone
  }

  function coeffA(zone) { return zone === '0' ? 0 : (isNum(D.ZONE_A[zone]) ? D.ZONE_A[zone] : null); }

  function importance(group) {
    for (var i = 0; i < D.USAGE_GROUPS.length; i++) if (D.USAGE_GROUPS[i].id === group) return D.USAGE_GROUPS[i].I;
    return null;
  }

  /** Spectrum type: 1 for zones IV–VI, 2 for zones I–III. */
  function spectrumType(zone) {
    if (zone === 'IV' || zone === 'V' || zone === 'VI') return 1;
    if (zone === 'I' || zone === 'II' || zone === 'III') return 2;
    return null;
  }

  /** { type, S, T1, T2, T3 } or null (zone 0, unknown zone, site SS). */
  function siteParams(zone, siteId) {
    var t = spectrumType(zone);
    if (!t || !D.SPECTRUM[t][siteId]) return null;
    var p = D.SPECTRUM[t][siteId];
    return { type: t, S: p.S, T1: p.T1, T2: p.T2, T3: p.T3 };
  }

  // ---- R, QF -------------------------------------------------------

  function rSystem(cat) {
    for (var g = 0; g < D.R_SYSTEMS.length; g++) {
      var items = D.R_SYSTEMS[g].items;
      for (var i = 0; i < items.length; i++) {
        if (items[i].cat === cat) return Object.assign({ group: D.R_SYSTEMS[g].group, drift: D.R_SYSTEMS[g].drift }, items[i]);
      }
    }
    return null;
  }

  /** Criteria that apply to a system (Tableau 3.18). */
  function qfCriteria(sys) {
    if (!sys) return [];
    return (D.QF_CRITERIA[sys.w] || []).filter(function (c) { return !c.onlyRedundancy || sys.redundancy; });
  }

  /** QF = 1 + Σ Pq (Eqn. 3.23); category (c) → QF = 1. observed: { plan: bool, ... }. */
  function qualityFactor(sys, observed) {
    if (!sys) return null;
    var q = 1;
    qfCriteria(sys).forEach(function (c) { if (!observed[c.id]) q += c.pq; });
    return Math.round(q * 1000) / 1000;
  }

  // ---- Spectre de calcul (Eqn. 3.15) ------------------------------

  /** Sad/g(T) = A·I·S·[...]·QF/R, never below 0.2·A·I. */
  function designSpectrum(T, p) {
    var A = p.A, I = p.I, S = p.S, QF = p.QF, R = p.R, T1 = p.T1, T2 = p.T2, T3 = p.T3;
    if (![T, A, I, S, QF, R, T1, T2, T3].every(isNum) || R <= 0 || T < 0) return null;
    var k = A * I * S;
    var v;
    if (T < T1) v = k * (2 / 3 + (T / T1) * (2.5 * QF / R - 2 / 3));
    else if (T < T2) v = k * 2.5 * QF / R;
    else if (T < T3) v = k * 2.5 * QF / R * (T2 / T);
    else v = k * 2.5 * QF / R * (T2 * T3 / (T * T));
    return Math.max(v, 0.2 * A * I);
  }

  function spectrumCurve(p, tMax, step) {
    tMax = tMax || 4; step = step || 0.01;
    var pts = [], n = Math.round(tMax / step);
    for (var i = 0; i <= n; i++) {
      var t = Math.round(i * step * 1e6) / 1e6;
      var s = designSpectrum(t, p);
      if (s === null) return [];
      pts.push({ T: t, Sa: s });
    }
    return pts;
  }

  // ---- Période (§ 4.2.4) -------------------------------------------

  function empiricalPeriod(ctIndex, hN) {
    var sys = D.CT_SYSTEMS[ctIndex];
    if (!sys || !isNum(hN) || hN <= 0) return null;
    var t = sys.ct * Math.pow(hN, 0.75);
    return { CT: sys.ct, Tct: t, TD: null, minWithD: false, Temp: t };
  }

  /** Tableau 4.4 : Tcalcul < 1,3 Temp ⇒ T0 = Tcalcul ; sinon T0 = 1,3 Temp. Sans Tcalcul ⇒ Temp. */
  function retainedPeriod(Temp, Tcalc) {
    if (!isNum(Temp)) return null;
    var tMax = 1.3 * Temp;
    if (!isNum(Tcalc) || Tcalc <= 0) return { T: Temp, Tmax: tMax, state: 'none' };
    if (Tcalc < tMax) return { T: Tcalc, Tmax: tMax, state: Tcalc <= Temp ? 'rigide' : 'intermediaire' };
    return { T: tMax, Tmax: tMax, state: 'flexible' };
  }

  // ---- V (Eqn. 4.1, 4.2) -------------------------------------------

  /** λ = 0.85 if T0 ≤ 2·T2 and the building has more than 2 storeys, else 1. */
  function lambda(T0, T2, nLevels) {
    if (!isNum(T0) || !isNum(T2)) return null;
    return (T0 <= 2 * T2 && isNum(nLevels) && nLevels > 2) ? 0.85 : 1;
  }

  function baseShear(lam, Sad, W) {
    if (![lam, Sad, W].every(isNum)) return null;
    return lam * Sad * W;
  }

  /** § 4.3.5 : Vt ≥ 0,8 V, V computed with the empirical period (Eqn. 4.4). */
  function dynamicCheck(Vemp, Vt) {
    if (!isNum(Vemp)) return null;
    var v08 = 0.8 * Vemp;
    if (!isNum(Vt) || Vt <= 0) return { V08: v08, ratio: null, ok: null, factor: null, Vref: Vemp };
    var r = v08 / Vt;
    return { V08: v08, ratio: r, ok: Vt > v08, factor: r > 1 ? r : 1, Vref: Vemp };
  }

  // ---- Méthode statique : conditions d'application (§ 4.1.2) ------

  function staticMethod(p) {
    var reasons = [];
    if (p.zone === '0' || p.zone == null) return { ok: null, reasons: reasons };
    var hMax = (p.zone === 'IV' || p.zone === 'V' || p.zone === 'VI') ? 32 : 65;
    if (isNum(p.H) && p.H > hMax) reasons.push('hauteur ' + p.H + ' m > ' + hMax + ' m');
    if (p.regular === false) {
      var lim = (D.STATIC_LIMITS[p.zone] || {})[p.group];
      if (lim) {
        if (isNum(p.n) && p.n > lim[0]) reasons.push('bâtiment irrégulier : ' + p.n + ' niveaux > ' + lim[0]);
        if (isNum(p.H) && p.H > lim[1]) reasons.push('bâtiment irrégulier : ' + p.H + ' m > ' + lim[1] + ' m');
      }
    }
    return { ok: reasons.length === 0, hMax: hMax, reasons: reasons };
  }

  // ---- Storey rules (§ 4.5.2, 5.8, 5.10) ---------------------------

  function storeyRules(driftKey) {
    var d = D.DRIFT[driftKey] || D.DRIFT.ba;
    var pct = (d.ratio * 100).toLocaleString((typeof window !== 'undefined' && window.I18N) ? window.I18N.locale() : 'fr-FR', { maximumFractionDigits: 2 });
    return {
      label: 'RPA 2024',
      driftKey: driftKey,
      dispFactor: function (R, QF) { return isNum(R) && isNum(QF) && QF > 0 ? R / QF : null; },
      dispFormula: 'δk = (R / QF) · δek',
      driftLimit: function (he) { return d.ratio * he * 1000; },
      driftCheck: function (Dk, lim) { return D.NU_A * Dk <= lim; },
      driftUse: function (Dk, lim) { return isNum(Dk) && isNum(lim) && lim > 0 ? D.NU_A * Dk / lim : null; },
      driftRule: 'νA · Δk ≤ ' + pct + ' % hk (νA = 0,5 ; ' + d.label.toLowerCase() + ')',
      joint: function (d1, d2) {
        if (![d1, d2].every(isNum)) return null;
        return Math.max(Math.sqrt(d1 * d1 + d2 * d2), 40);
      },
      jointFormula: 'dmin = max( √(δ1² + δ2²) ; 40 mm )',
      // § 4.2.7: e = max(5 % of the floor dimension ⟂ to the action, theoretical eccentricity)
      torsionEcc: function (L, eTh) {
        if (!isNum(L) || L <= 0) return null;
        return Math.max(0.05 * L, isNum(eTh) ? Math.abs(eTh) : 0);
      },
      torsionRule: 'e = max(0,05 L ; e théorique), L ⟂ à l\'action, de part et d\'autre du centre de torsion',
      torsionDelta: null,
      articles: { dist: '§ 4.2.5 et 4.2.6', disp: '§ 4.5.2 et 5.10', pdelta: '§ 5.9', joint: '§ 5.8', torsion: '§ 4.2.7' }
    };
  }

  var RPA2024 = {
    communesOf: communesOf,
    seismicZone: seismicZone,
    coeffA: coeffA,
    importance: importance,
    spectrumType: spectrumType,
    siteParams: siteParams,
    rSystem: rSystem,
    qfCriteria: qfCriteria,
    qualityFactor: qualityFactor,
    designSpectrum: designSpectrum,
    spectrumCurve: spectrumCurve,
    empiricalPeriod: empiricalPeriod,
    retainedPeriod: retainedPeriod,
    lambda: lambda,
    baseShear: baseShear,
    dynamicCheck: dynamicCheck,
    staticMethod: staticMethod,
    storeyRules: storeyRules,
    NU_LIMIT: D.NU_LIMIT
  };

  if (node) module.exports = RPA2024;
  else root.RPA2024 = RPA2024;
})(typeof globalThis !== 'undefined' ? globalThis : this);
