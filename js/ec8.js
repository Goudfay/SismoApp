/*
 * SismoApp — Eurocode 8 (EN 1998-1:2004) engine, lateral force method.
 * Recommended values (no National Annex). Pure functions only.
 */
(function (root) {
  'use strict';

  var node = typeof module !== 'undefined' && module.exports;
  var D = node ? require('./data-ec8.js') : root.SISMO_DATA_EC8;

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function find(list, key, val) { for (var i = 0; i < list.length; i++) if (list[i][key] === val) return list[i]; return null; }

  function importance(id) { return find(D.IMPORTANCE, 'id', id); }

  /** { type, S, TB, TC, TD } for spectrum type 1/2 and ground type A–E. */
  function groundParams(type, ground) {
    var t = D.SPECTRUM[type];
    if (!t || !t[ground]) return null;
    var p = t[ground];
    return { type: +type, S: p.S, TB: p.TB, TC: p.TC, TD: p.TD };
  }

  /** ag = γI · agR (m/s²). */
  function designAccel(agR, gammaI) {
    if (!isNum(agR) || !isNum(gammaI)) return null;
    return agR * gammaI;
  }

  /** Seismicity level from ag·S (§ 3.2.1(4)–(5), recommended): 'verylow' ≤ 0.05 g, 'low' ≤ 0.10 g. */
  function seismicity(ag, S) {
    if (!isNum(ag) || !isNum(S)) return null;
    var x = ag * S / D.G;
    return x <= 0.05 ? 'verylow' : (x <= 0.10 ? 'low' : 'normal');
  }

  /** Design spectrum Sd(T)/g, Eqns (3.13)–(3.16). p: { ag (m/s²), S, TB, TC, TD, q }. */
  function designSpectrum(T, p) {
    if (![T, p.ag, p.S, p.TB, p.TC, p.TD, p.q].every(isNum) || p.q <= 0 || T < 0) return null;
    var ag = p.ag, S = p.S, q = p.q, v;
    if (T <= p.TB) v = ag * S * (2 / 3 + (T / p.TB) * (2.5 / q - 2 / 3));
    else if (T <= p.TC) v = ag * S * 2.5 / q;
    else if (T <= p.TD) v = Math.max(ag * S * 2.5 / q * (p.TC / T), D.BETA * ag);
    else v = Math.max(ag * S * 2.5 / q * (p.TC * p.TD / (T * T)), D.BETA * ag);
    return v / D.G;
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

  function system(material, id) { return find(D.SYSTEMS[material] || [], 'id', id); }

  /**
   * Behaviour factor (§ 5.2.2.2 concrete, § 6.3.2 steel).
   * p: { material, system, ductility 'DCL'|'DCM'|'DCH', au, alpha0, regularPlan, regularElev }
   */
  function behaviourFactor(p) {
    var sys = system(p.material, p.system);
    if (!sys) return null;
    if (p.ductility === 'DCL') return { q0: 1.5, kw: 1, q: 1.5, auEff: null, sys: sys, dcl: true };
    var row = sys[p.ductility];
    if (!row) return null;
    var auEff = null, q0 = row[0];
    if (row[1]) {
      var au = isNum(p.au) ? p.au : (sys.au[0] ? sys.au[0].v : 1);
      // § 5.2.2.2(6): irregular in plan → mean of 1.0 and the default value
      auEff = p.regularPlan === false ? (1 + au) / 2 : au;
      q0 *= auEff;
    }
    if (p.regularElev === false) q0 *= 0.8; // § 4.2.3.1(7), § 5.2.2.2(3)
    var kw = 1;
    if (p.material === 'concrete' && sys.kw) {
      kw = isNum(p.alpha0) && p.alpha0 > 0 ? Math.min(1, Math.max(0.5, (1 + p.alpha0) / 3)) : 1;
    }
    return { q0: q0, kw: kw, q: Math.max(1.5, q0 * kw), auEff: auEff, sys: sys };
  }

  /** § 4.3.3.2.2(3): T1 = Ct · H^(3/4), H ≤ 40 m. */
  function empiricalPeriod(ctIndex, H) {
    var c = D.CT[ctIndex];
    if (!c || !isNum(H) || H <= 0) return null;
    var t = c.ct * Math.pow(H, 0.75);
    return { CT: c.ct, Tct: t, TD: null, minWithD: false, Temp: t, Hok: H <= 40 };
  }

  /** T1 from a dynamic calculation when given, else the empirical value. */
  function retainedPeriod(Temp, Tcalc) {
    if (!isNum(Temp)) return null;
    if (isNum(Tcalc) && Tcalc > 0) return { T: Tcalc, Tmax: null, state: 'calcul' };
    return { T: Temp, Tmax: null, state: 'none' };
  }

  /** § 4.3.3.2.2(1): λ = 0.85 if T1 ≤ 2·TC and more than two storeys. */
  function lambda(T1, TC, n) {
    if (!isNum(T1) || !isNum(TC)) return null;
    return (T1 <= 2 * TC && isNum(n) && n > 2) ? 0.85 : 1;
  }

  /** Fb = Sd(T1) · m · λ — with Sd/g and W (kN): Fb = λ · Sd/g · W. */
  function baseShear(lam, Sdg, W) {
    if (![lam, Sdg, W].every(isNum)) return null;
    return lam * Sdg * W;
  }

  /** § 4.3.3.2.1(2): T1 ≤ min(4·TC, 2 s) and regular in elevation. */
  function lateralForceMethod(T1x, T1y, TC, regularElev) {
    var reasons = [];
    if (!isNum(TC)) return { ok: null, reasons: reasons };
    var lim = Math.min(4 * TC, 2.0);
    [['X', T1x], ['Y', T1y]].forEach(function (a) {
      if (isNum(a[1]) && a[1] > lim) reasons.push('T1,' + a[0].toLowerCase() + ' = ' + a[1].toFixed(3) + ' s > ' + lim.toFixed(2) + ' s');
    });
    if (regularElev === false) reasons.push('bâtiment non régulier en élévation');
    return { ok: reasons.length === 0, limit: lim, reasons: reasons };
  }

  /** νd = NEd / (Ac · fcd), fcd = fck / γc ; limit 0.65 (DCM) / 0.55 (DCH), none for DCL. */
  var FORCE_TO_N = { MN: 1e6, kN: 1e3, t: 1e4 };
  function normalisedAxial(Nd, unit, Ac, fck, ductility) {
    var k = FORCE_TO_N[unit];
    if (!k || ![Nd, Ac, fck].every(isNum) || Ac <= 0 || fck <= 0) return null;
    var fcd = fck / D.GAMMA_C;
    var nu = Nd * k / (Ac * 100 * fcd);
    var lim = D.NU_D[ductility] || null;
    return { nu: nu, fcd: fcd, limit: lim, ok: lim === null ? null : (nu > 0 && nu <= lim) };
  }

  /** Storey rules for the shared storey module. */
  function storeyRules(driftKey, nuDL, sameFloors) {
    var d = D.DRIFT[driftKey] || D.DRIFT.ductile;
    var nu = isNum(nuDL) ? nuDL : 0.5;
    var pct = (d.ratio * 100).toLocaleString((typeof window !== 'undefined' && window.I18N) ? window.I18N.locale() : 'fr-FR', { maximumFractionDigits: 2 });
    var nuTxt = nu.toLocaleString((typeof window !== 'undefined' && window.I18N) ? window.I18N.locale() : 'fr-FR');
    return {
      label: 'EN 1998-1',
      dispFactor: function (q) { return isNum(q) ? q : null; },
      dispFormula: 'ds = q · de',
      driftLimit: function (he) { return d.ratio * he * 1000; },
      driftCheck: function (dr, lim) { return nu * dr <= lim; },
      driftUse: function (dr, lim) { return isNum(dr) && isNum(lim) && lim > 0 ? nu * dr / lim : null; },
      driftRule: 'ν · dr ≤ ' + pct + ' % h (ν = ' + nuTxt + ' ; ' + d.label + ')',
      joint: function (d1, d2) {
        if (![d1, d2].every(isNum)) return null;
        return Math.sqrt(d1 * d1 + d2 * d2) * (sameFloors ? 0.7 : 1);
      },
      jointFormula: sameFloors ? 'Δ = 0,7 · √(Δ1² + Δ2²) (planchers aux mêmes niveaux)' : 'Δ = √(Δ1² + Δ2²)',
      noTopForce: true,
      distFormula: 'Fi = Fb · zi · mi / Σ zj · mj (pas de force en tête)',
      pdLimits: { ok: 0.10, amplify: 0.20, max: 0.30 },
      // § 4.3.2: eai = ±0,05·Li (accidental only; a theoretical eccentricity belongs to the model)
      torsionEcc: function (L) { return isNum(L) && L > 0 ? 0.05 * L : null; },
      torsionRule: 'eai = ± 0,05 Li, Li ⟂ à l\'action ; Mai = eai · Fi',
      // § 4.3.3.2.4: δ = 1 + 0,6·x/Le ; two planar models (§ 4.3.3.1(8)): 0,6 → 1,2
      torsionDelta: function (x, Le, planar) {
        if (!isNum(x) || !isNum(Le) || Le <= 0) return null;
        return 1 + (planar ? 1.2 : 0.6) * Math.abs(x) / Le;
      },
      articles: { dist: '§ 4.3.3.2.3', disp: '§ 4.3.4 et 4.4.3.2', pdelta: '§ 4.4.2.2', joint: '§ 4.4.2.7', torsion: '§ 4.3.2, 4.3.3.2.4, 4.3.3.3.3' }
    };
  }

  var EC8 = {
    importance: importance,
    groundParams: groundParams,
    designAccel: designAccel,
    seismicity: seismicity,
    designSpectrum: designSpectrum,
    spectrumCurve: spectrumCurve,
    system: system,
    behaviourFactor: behaviourFactor,
    empiricalPeriod: empiricalPeriod,
    retainedPeriod: retainedPeriod,
    lambda: lambda,
    baseShear: baseShear,
    lateralForceMethod: lateralForceMethod,
    normalisedAxial: normalisedAxial,
    storeyRules: storeyRules
  };

  if (node) module.exports = EC8;
  else root.EC8 = EC8;
})(typeof globalThis !== 'undefined' ? globalThis : this);
