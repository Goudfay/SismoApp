/*
 * SismoApp — storey-by-storey checks (code-agnostic).
 * Distribution of V over the height, displacements, drifts, P-Δ, seismic joint,
 * Rayleigh period. Code-specific rules (displacement factor, drift limit,
 * joint formula) are passed in by the caller.
 *
 * Storey arrays are ordered bottom → top (index 0 = first storey above the base).
 * Units: lengths m, displacements given in mm (converted where needed), forces kN.
 */
(function (root) {
  'use strict';

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function num(x) { return isNum(x) ? x : 0; }

  /** Cumulative levels hi (m) from storey heights he. */
  function levels(he) {
    var h = 0;
    return he.map(function (e) { h += num(e); return h; });
  }

  /** Top force Ft = 0.07·T·V if T > 0.7 s, capped at 0.25·V; 0 otherwise. */
  function topForce(T, V) {
    if (!isNum(T) || !isNum(V)) return null;
    if (T <= 0.7) return 0;
    return Math.min(0.07 * T * V, 0.25 * V);
  }

  /**
   * Fi = (V − Ft)·Wi·hi / Σ(Wj·hj);  Vk = Ft + Σ_{i≥k} Fi.
   * Returns null when the storey data cannot carry a distribution.
   */
  function distribute(V, T, W, he, opts) {
    if (!isNum(V) || !W.length || W.length !== he.length) return null;
    var hi = levels(he);
    var wh = W.map(function (w, i) { return num(w) * hi[i]; });
    var sum = wh.reduce(function (a, b) { return a + b; }, 0);
    if (sum <= 0) return null;
    var Ft = opts && opts.noTopForce ? 0 : topForce(T, V); // EC8: no concentrated top force
    var F = wh.map(function (x) { return (V - Ft) * x / sum; });
    var Vk = new Array(F.length);
    var acc = Ft;
    for (var k = F.length - 1; k >= 0; k--) { acc += F[k]; Vk[k] = acc; }
    return { hi: hi, wh: wh, sumWh: sum, Ft: Ft, F: F, Vk: Vk };
  }

  /**
   * δk = factor·δek ; Δk = δk − δk−1 ; check Δk against a limit.
   * dek in mm. limitFn(he_m) → admissible drift in mm; checkFn(Δ_mm, lim_mm) → bool.
   */
  function displacements(dek, he, factor, limitFn, checkFn) {
    if (!isNum(factor)) return null;
    var prev = 0;
    return dek.map(function (d, i) {
      var de = isNum(d) ? d : null;
      var dk = de === null ? null : factor * de;
      var Dk = dk === null ? null : dk - prev;
      if (dk !== null) prev = dk;
      var lim = isNum(he[i]) ? limitFn(he[i]) : null;
      var ok = (Dk === null || lim === null) ? null : checkFn(Dk, lim);
      return { dek: de, dk: dk, Dk: Dk, lim: lim, ok: ok };
    });
  }

  /**
   * θk = Pk·Δk / (Vk·hk) ≤ 0.10, Pk = Σ_{i≥k} Wi.
   * Dk in mm, he in m, Vk in kN.
   */
  function pDelta(W, Dk, Vk, he, limits) {
    // RPA: ≤ 0.10 ok, ≤ 0.20 amplify, above unstable.
    // EC8: ≤ 0.10 ok, ≤ 0.20 amplify, ≤ 0.30 exact 2nd-order analysis, above not allowed.
    var L = limits || { ok: 0.10, amplify: 0.20, max: 0.20 };
    var n = W.length;
    var P = new Array(n), acc = 0;
    for (var k = n - 1; k >= 0; k--) { acc += num(W[k]); P[k] = acc; }
    var rows = [];
    var thMax = null;
    for (var i = 0; i < n; i++) {
      var th = null;
      if (isNum(Dk[i]) && isNum(Vk[i]) && Vk[i] > 0 && isNum(he[i]) && he[i] > 0) {
        th = P[i] * (Dk[i] / 1000) / (Vk[i] * he[i]);
        if (thMax === null || th > thMax) thMax = th;
      }
      var state = th === null ? null : (th <= L.ok ? 'ok' : (th <= L.amplify ? 'amplify' : (th <= L.max ? 'secondorder' : 'unstable')));
      rows.push({ Pk: P[i], theta: th, state: state, amp: state === 'amplify' ? 1 / (1 - th) : null });
    }
    return { rows: rows, thetaMax: thMax };
  }

  /**
   * Rayleigh period T = 2π √( Σ Wi δi² / (g Σ Fi δi) ) — W, F in kN, δ in mm.
   */
  function rayleigh(W, F, dek) {
    var a = 0, b = 0;
    for (var i = 0; i < W.length; i++) {
      if (!isNum(W[i]) || !isNum(F[i]) || !isNum(dek[i])) return null;
      var d = dek[i] / 1000;
      a += W[i] * d * d;
      b += F[i] * d;
    }
    if (b <= 0) return null;
    return 2 * Math.PI * Math.sqrt(a / (9.81 * b));
  }

  /**
   * Accidental torsion with a constant eccentricity e (m) at every level:
   * Mi = e·Fi (+ e·Ft at the top), storey torque Mk = Σ_{i≥k} Mi = e·Vk (kN·m).
   */
  function torsion(dist, e) {
    if (!dist || !isNum(e)) return null;
    var n = dist.F.length;
    var M = dist.F.map(function (f) { return f * e; });
    if (n) M[n - 1] += dist.Ft * e;
    var Mk = dist.Vk.map(function (v) { return v * e; });
    return { e: e, M: M, Mk: Mk };
  }

  var STOREYS = {
    torsion: torsion,
    levels: levels,
    topForce: topForce,
    distribute: distribute,
    displacements: displacements,
    pDelta: pDelta,
    rayleigh: rayleigh
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = STOREYS;
  else root.STOREYS = STOREYS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
