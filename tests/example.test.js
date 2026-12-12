// The worked example of the SoftwareX paper (examples/R5_Tipaza.json):
// the base shears printed in the paper must stay what the engines compute.
const test = require('node:test');
const assert = require('node:assert/strict');
const RPA = require('../src/js/rpa.js');
const R24 = require('../src/js/rpa2024.js');
const EC8 = require('../src/js/ec8.js');
const ST = require('../src/js/storeys.js');
const s = require('../examples/R5_Tipaza.json').state;

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const W = s.raw.WG + 0.2 * s.raw.WQ;
const n = s.st.rows.length;

test('example file: RPA 99/2003, V = 3593.06 kN (note: 3603.15 kN)', () => {
  const zone = RPA.seismicZone(s.raw.wilaya);
  assert.equal(zone, 'III');
  const A = RPA.coeffA(zone, s.raw.group);
  const R = RPA.rSystem(s.raw.rCat).R;
  const eta = RPA.eta(RPA.damping(s.d.structure));
  const T2 = RPA.site(s.d.site).T2;
  const all = (o) => ({ ...s.q.shared, ...o });
  const Qx = RPA.qualityFactor(all(s.q.obsX));
  assert.equal(Qx, 1.2);
  const Tx = RPA.empiricalPeriod(s.d.ctX, s.d.H, s.d.Lx).Temp;
  const Ty = RPA.empiricalPeriod(s.d.ctY, s.d.H, s.d.Ly).Temp;
  near(Tx, 0.312, 5e-4);
  near(Ty, 0.453, 5e-4);
  const Vx = RPA.baseShear(A, RPA.amplificationD(Tx, T2, eta), Qx, W, R);
  near(Vx, 3593.06, 0.01);
  assert.equal(RPA.dynamicCheck(Vx, s.v.Ex).ok, true);
  const dist = ST.distribute(Vx, Tx, s.st.rows.map((r) => r.W), s.st.rows.map((r) => r.he));
  near(dist.F[n - 1], 1026.59, 0.01);
});

test('example file: RPA 2024 (zone VI), V = 4620.78 kN', () => {
  const zone = R24.seismicZone(s.raw.wilaya);
  assert.equal(zone, 'VI');
  const sp = R24.siteParams(zone, s.d.site);
  const sys = R24.rSystem(s.raw.rCat24);
  const QF = R24.qualityFactor(sys, s.q24.obsX);
  const T = R24.empiricalPeriod(s.d.ctX, s.d.H).Temp;
  const Sad = R24.designSpectrum(T, { A: R24.coeffA(zone), I: R24.importance(s.raw.group), S: sp.S, QF, R: sys.R, T1: sp.T1, T2: sp.T2, T3: sp.T3 });
  near(R24.baseShear(R24.lambda(T, sp.T2, n), Sad, W), 4620.78, 0.01);
});

test('example file: Eurocode 8 (recommended values), Fb = 5109.52 kN', () => {
  const e = s.ec8;
  const gp = EC8.groundParams(e.spType, e.ground);
  const q = EC8.behaviourFactor({ material: e.material, system: e.system, ductility: e.ductility, au: e.au,
    regularPlan: e.regularPlan, regularElev: e.regularElev }).q;
  near(q, 3.6, 1e-9);
  const T1 = EC8.empiricalPeriod(e.ctX, s.d.H).Temp;
  const Sd = EC8.designSpectrum(T1, { ag: EC8.designAccel(e.agR, 1.0), S: gp.S, TB: gp.TB, TC: gp.TC, TD: gp.TD, q });
  near(EC8.baseShear(EC8.lambda(T1, gp.TC, n), Sd, W), 5109.52, 0.01);
});
