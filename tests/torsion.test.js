// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const ST = require('../src/js/storeys.js');
const RPA = require('../src/js/rpa.js');
const R24 = require('../src/js/rpa2024.js');
const EC8 = require('../src/js/ec8.js');

const near = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('storey torques Mi = e·Fi (+ e·Ft at top), Mk = e·Vk', () => {
  const d = ST.distribute(1000, 1.0, [100, 100], [3, 3]); // Ft = 70
  const t = ST.torsion(d, 0.75);
  near(t.M[0], 0.75 * d.F[0]);
  near(t.M[1], 0.75 * (d.F[1] + d.Ft));
  near(t.Mk[0], 0.75 * 1000);
  near(t.M[0] + t.M[1], t.Mk[0]);
  assert.equal(ST.torsion(null, 1), null);
});

test('RPA 2003 / 2024: e = max(0,05 L ; e théorique)', () => {
  near(RPA.storeyRules.torsionEcc(15), 0.75);
  near(RPA.storeyRules.torsionEcc(15, 1.2), 1.2);
  near(RPA.storeyRules.torsionEcc(15, -0.3), 0.75);
  near(R24.storeyRules('ba').torsionEcc(20, 0.5), 1.0);
  assert.equal(RPA.storeyRules.torsionDelta, null);
});

test('EC8: eai = 0,05 L, δ = 1 + 0,6 x/Le (1,2 with two planar models)', () => {
  const r = EC8.storeyRules('ductile', 0.5, false);
  near(r.torsionEcc(15), 0.75);
  near(r.torsionDelta(7.5, 15, false), 1.3);
  near(r.torsionDelta(7.5, 15, true), 1.6);
  assert.equal(r.torsionDelta(7.5, 0, true), null);
});

test('drift utilisation: 2003 Δ/lim, 2024 0,5Δ/lim, EC8 ν·dr/lim', () => {
  near(RPA.storeyRules.driftUse(15, 30), 0.5);
  near(R24.storeyRules('ba').driftUse(30, 22.5), 30 * 0.5 / 22.5);
  near(EC8.storeyRules('ductile', 0.4, false).driftUse(20, 22.5), 0.4 * 20 / 22.5);
  assert.equal(RPA.storeyRules.driftUse(null, 30), null);
});
