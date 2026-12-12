// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const EC8 = require('../src/js/ec8.js');
const ST = require('../src/js/storeys.js');

const near = (a, b, tol = 1e-3) =>
  assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('ground parameters (Tables 3.2 / 3.3)', () => {
  assert.deepEqual(EC8.groundParams(1, 'C'), { type: 1, S: 1.15, TB: 0.2, TC: 0.6, TD: 2.0 });
  assert.deepEqual(EC8.groundParams(2, 'D'), { type: 2, S: 1.8, TB: 0.1, TC: 0.3, TD: 1.2 });
  assert.equal(EC8.groundParams(1, 'S1'), null);
});

test('importance γI and ag = γI·agR', () => {
  assert.equal(EC8.importance('III').gammaI, 1.2);
  near(EC8.designAccel(2.0, 1.2), 2.4);
});

test('design spectrum (3.13)–(3.16): branches, continuity, β·ag floor', () => {
  const p = { ag: 2.5, q: 3.9, ...EC8.groundParams(1, 'B') }; // S 1.2, TB .15, TC .5, TD 2
  const g = 9.81;
  near(EC8.designSpectrum(0, p), 2.5 * 1.2 * 2 / 3 / g);
  near(EC8.designSpectrum(0.3, p), 2.5 * 1.2 * 2.5 / 3.9 / g);
  near(EC8.designSpectrum(1.0, p), 2.5 * 1.2 * 2.5 / 3.9 * 0.5 / g);
  near(EC8.designSpectrum(0.1499, p), EC8.designSpectrum(0.15, p), 1e-3);
  near(EC8.designSpectrum(1.9999, p), EC8.designSpectrum(2.0, p), 1e-4);
  near(EC8.designSpectrum(3.9, p), 0.2 * 2.5 / g, 1e-12, 'lower bound β·ag');
});

test('behaviour factor q (Tables 5.1 / 6.2, § 5.2.2.2)', () => {
  // RC frame, multi-bay multi-storey, DCM: q0 = 3·1.3 = 3.9
  near(EC8.behaviourFactor({ material: 'concrete', system: 'frame', ductility: 'DCM', au: 1.3, regularPlan: true, regularElev: true }).q, 3.9);
  // DCH frame: 4.5·1.3 = 5.85
  near(EC8.behaviourFactor({ material: 'concrete', system: 'frame', ductility: 'DCH', au: 1.3, regularPlan: true, regularElev: true }).q, 5.85);
  // irregular in plan: αu/α1 = (1 + 1.3)/2 = 1.15
  near(EC8.behaviourFactor({ material: 'concrete', system: 'frame', ductility: 'DCM', au: 1.3, regularPlan: false, regularElev: true }).q, 3.45);
  // irregular in elevation: −20 %
  near(EC8.behaviourFactor({ material: 'concrete', system: 'frame', ductility: 'DCM', au: 1.3, regularPlan: true, regularElev: false }).q, 3.12);
  // uncoupled walls DCM q0 = 3.0, kw = (1+α0)/3 with α0 = 3 → 1
  near(EC8.behaviourFactor({ material: 'concrete', system: 'uncoupled', ductility: 'DCM', alpha0: 3, regularPlan: true, regularElev: true }).q, 3.0);
  // squat walls α0 = 0.5 → kw = 0.5
  near(EC8.behaviourFactor({ material: 'concrete', system: 'uncoupled', ductility: 'DCM', alpha0: 0.5, regularPlan: true, regularElev: true }).kw, 0.5);
  // q never below 1.5
  near(EC8.behaviourFactor({ material: 'concrete', system: 'pendulum', ductility: 'DCM', regularPlan: true, regularElev: false }).q, 1.5);
  near(EC8.behaviourFactor({ material: 'steel', system: 'mrf', ductility: 'DCH', au: 1.3, regularPlan: true, regularElev: true }).q, 6.5);
  near(EC8.behaviourFactor({ material: 'steel', system: 'cbfV', ductility: 'DCH', regularPlan: true, regularElev: true }).q, 2.5);
  assert.equal(EC8.behaviourFactor({ material: 'steel', system: 'mrf', ductility: 'DCL' }).q, 1.5);
});

test('period, λ, Fb, lateral force method conditions', () => {
  const e = EC8.empiricalPeriod(1, 15);
  near(e.Temp, 0.075 * Math.pow(15, 0.75));
  assert.equal(e.Hok, true);
  assert.equal(EC8.retainedPeriod(0.5, 0.62).T, 0.62);
  assert.equal(EC8.retainedPeriod(0.5, null).T, 0.5);
  assert.equal(EC8.lambda(0.5, 0.5, 5), 0.85);
  assert.equal(EC8.lambda(1.2, 0.5, 5), 1);
  near(EC8.baseShear(0.85, 0.2, 10000), 1700);
  assert.equal(EC8.lateralForceMethod(0.6, 0.5, 0.5, true).ok, true);
  const no = EC8.lateralForceMethod(2.1, 0.5, 0.6, false);
  assert.equal(no.ok, false);
  assert.equal(no.reasons.length, 2);
});

test('normalised axial force νd = NEd/(Ac·fcd)', () => {
  const r = EC8.normalisedAxial(1.0, 'MN', 1600, 25, 'DCM'); // 40×40, fcd = 16.67
  near(r.nu, 1e6 / (1600 * 100 * 25 / 1.5));
  assert.equal(r.limit, 0.65);
  assert.equal(EC8.normalisedAxial(1.0, 'MN', 1600, 25, 'DCL').ok, null);
});

test('storey rules: no top force, ds = q·de, ν·dr ≤ limit, θ up to 0.30, joint √', () => {
  const r = EC8.storeyRules('brittle', 0.5, false);
  near(r.driftLimit(3), 15);
  assert.equal(r.driftCheck(30, 15), true);
  assert.equal(r.driftCheck(31, 15), false);
  near(r.joint(30, 40), 50);
  near(EC8.storeyRules('ductile', 0.4, true).joint(30, 40), 35);
  const d = ST.distribute(1000, 1.5, [100, 100], [3, 3], { noTopForce: true });
  assert.equal(d.Ft, 0);
  near(d.F[1], 1000 * 600 / 900);
  const pd = ST.pDelta([1000], [75], [100], [3], r.pdLimits); // θ = 0.25
  assert.equal(pd.rows[0].state, 'secondorder');
  assert.equal(ST.pDelta([1000], [100], [100], [3], r.pdLimits).rows[0].state, 'unstable');
});
