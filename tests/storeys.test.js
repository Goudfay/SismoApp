// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const ST = require('../src/js/storeys.js');
const RPA = require('../src/js/rpa.js');

const near = (a, b, tol = 1e-3) =>
  assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

// Example from the V2.0 Notice sheet (5 storeys, bottom → top)
const he = [3.06, 3.06, 3.06, 3.06, 3.06];
const W = [335.2398, 308.5942, 304.604, 299.9775, 299.9775];
const dekX = [0.505, 1.518, 2.773, 4.062, 5.27]; // mm

test('levels are cumulative', () => {
  const h = ST.levels(he);
  near(h[0], 3.06); near(h[4], 15.3);
});

test('Ft: 0 for T ≤ 0.7 s, 0.07TV otherwise, capped at 0.25V (V2.0 set it to 0)', () => {
  assert.equal(ST.topForce(0.5, 1000), 0);
  near(ST.topForce(1.0, 1000), 70);
  near(ST.topForce(4.0, 1000), 250, 1e-9);
});

test('distribution matches the V2.0 Notice when Ft = 0', () => {
  const d = ST.distribute(285.52, 0.381, W, he);
  near(d.sumWh, 13972.075, 1e-2);
  near(d.F[4], 93.7898, 1e-3);
  near(d.F[0], 20.9630, 1e-3);
  near(d.Vk[0], 285.52, 1e-9);
  near(d.Vk[4], d.F[4], 1e-9);
});

test('distribution subtracts Ft (V2.0 distributed V + Ft − Ft)', () => {
  const d = ST.distribute(1000, 1.0, W, he);
  near(d.Ft, 70);
  const sumF = d.F.reduce((a, b) => a + b, 0);
  near(sumF, 930, 1e-9);
  near(d.Vk[0], 1000, 1e-9);
  near(d.Vk[4], 70 + d.F[4], 1e-9);
});

test('displacements and drifts with RPA 2003 rules (δk = R δek, Δk ≤ 1 % he)', () => {
  const r = RPA.storeyRules;
  const rows = ST.displacements(dekX, he, r.dispFactor(5), r.driftLimit, r.driftCheck);
  near(rows[0].dk, 2.525); near(rows[1].Dk, 5.065);
  near(rows[0].lim, 30.6);
  assert.ok(rows.every(x => x.ok === true));
  near(rows[4].dk, 26.35);
});

test('P-Δ uses Pk = weight of storeys k and above (V2.0 used storey k only)', () => {
  const d = ST.distribute(285.52, 0.381, W, he);
  const rows = ST.displacements(dekX, he, 5, RPA.storeyRules.driftLimit, RPA.storeyRules.driftCheck);
  const p = ST.pDelta(W, rows.map(x => x.Dk), d.Vk, he);
  near(p.rows[0].Pk, 1548.393, 1e-3);
  near(p.rows[4].Pk, 299.9775, 1e-4);
  // θ1 = 1548.393 · 0.002525 / (285.52 · 3.06)
  near(p.rows[0].theta, 1548.393 * 0.002525 / (285.52 * 3.06), 1e-9);
  assert.equal(p.rows[0].state, 'ok');
  const big = ST.pDelta([1000], [500], [100], [3]);
  assert.equal(big.rows[0].state, 'unstable');
  const mid = ST.pDelta([1000], [45], [100], [3]); // θ = 0.15
  assert.equal(mid.rows[0].state, 'amplify');
  near(mid.rows[0].amp, 1 / 0.85);
});

test('seismic joint (RPA 2003)', () => {
  near(RPA.storeyRules.joint(21.08, 25.28), 61.36, 1e-9);
  assert.equal(RPA.storeyRules.joint(5, 5), 40);
});

test('Rayleigh period', () => {
  const d = ST.distribute(285.52, 0.381, W, he);
  const T = ST.rayleigh(W, d.F, dekX);
  assert.ok(T > 0.1 && T < 1, `T = ${T}`);
  assert.equal(ST.rayleigh(W, d.F, [1, 2, null, 4, 5]), null);
});
