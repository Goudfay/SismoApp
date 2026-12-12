// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const R24 = require('../src/js/rpa2024.js');
const D24 = require('../src/js/data-2024.js');
const D03 = require('../src/js/data.js');

const near = (a, b, tol = 1e-3) =>
  assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('Annex A: every wilaya resolves (58), split wilayas have a default group', () => {
  assert.equal(Object.keys(D24.ZONING).length, 58);
  for (const w of D03.WILAYAS) {
    assert.ok(w in D24.ZONING, `missing ${w}`);
    const z = D24.ZONING[w];
    if (typeof z !== 'string') assert.ok('*' in z, `${w} lacks default group`);
    const c = R24.communesOf(w);
    const zone = c.length ? R24.seismicZone(w, c[0]) : R24.seismicZone(w);
    assert.ok(['0', 'I', 'II', 'III', 'IV', 'V', 'VI'].includes(zone), `${w} → ${zone}`);
  }
});

test('Annex A spot checks (pages 179–187)', () => {
  assert.equal(R24.seismicZone('Alger'), 'VI');
  assert.equal(R24.seismicZone('Chlef', 'Autres communes'), 'VI');
  assert.equal(R24.seismicZone('Chlef', 'Taougrite'), 'V');
  assert.equal(R24.seismicZone('Medea', 'Boghar'), 'IV');
  assert.equal(R24.seismicZone('Medea', 'Boughezoul'), 'II');
  assert.equal(R24.seismicZone('Mascara', 'Oued Taria'), 'III');
  assert.equal(R24.seismicZone('Oran', 'Tafraoui'), 'V');
  assert.equal(R24.seismicZone('Tebessa', 'Ouenza'), 'III');
  assert.equal(R24.seismicZone('Tebessa', 'Autres communes'), 'II');
  assert.equal(R24.seismicZone('Ouled Djellal'), 'II');
  assert.equal(R24.seismicZone('Chlef', ''), null);
});

test('A (Tableau 3.2), I (Tableau 3.10), spectrum type', () => {
  assert.equal(R24.coeffA('VI'), 0.30);
  assert.equal(R24.coeffA('I'), 0.07);
  assert.equal(R24.coeffA('0'), 0);
  assert.equal(R24.importance('1A'), 1.4);
  assert.equal(R24.importance('3'), 0.8);
  assert.equal(R24.spectrumType('IV'), 1);
  assert.equal(R24.spectrumType('III'), 2);
  assert.deepEqual(R24.siteParams('V', 'S3'), { type: 1, S: 1.3, T1: 0.15, T2: 0.6, T3: 2.0 });
  assert.deepEqual(R24.siteParams('II', 'S4'), { type: 2, S: 1.8, T1: 0.1, T2: 0.5, T3: 1.2 });
  assert.equal(R24.siteParams('V', 'SS'), null);
});

test('R (Tableau 3.17) and QF (Tableau 3.18)', () => {
  assert.equal(R24.rSystem('1').R, 5.5);
  assert.equal(R24.rSystem('5').R, 4.5);
  assert.equal(R24.rSystem('10').R, 6.5);
  assert.equal(R24.rSystem('9').w, 'c');
  const all = { plan: true, elev: true, niv: true, trav: true, red: true };
  assert.equal(R24.qualityFactor(R24.rSystem('1'), all), 1);
  assert.equal(R24.qualityFactor(R24.rSystem('1'), { plan: false, elev: false, niv: false, trav: false }), 1.55);
  assert.equal(R24.qualityFactor(R24.rSystem('5'), { plan: false, elev: true, red: false }), 1.1);
  // redundancy criterion only for systems 4 and 5
  assert.equal(R24.qualityFactor(R24.rSystem('6'), { plan: true, elev: true, red: false }), 1);
  assert.equal(R24.qualityFactor(R24.rSystem('9'), {}), 1, 'category c → QF = 1');
});

test('design spectrum (Eqn. 3.15) branches, continuity and 0.2·A·I floor', () => {
  const p = { A: 0.25, I: 1.0, QF: 1.0, R: 4.5, ...R24.siteParams('V', 'S2') }; // S 1.2, T1 .1, T2 .5, T3 2
  near(R24.designSpectrum(0, p), 0.25 * 1.2 * 2 / 3);
  const plateau = 0.25 * 1.2 * 2.5 / 4.5;
  near(R24.designSpectrum(0.3, p), plateau);
  near(R24.designSpectrum(1.0, p), plateau * 0.5);
  near(R24.designSpectrum(0.0999, p), R24.designSpectrum(0.1, p), 1e-3);
  near(R24.designSpectrum(1.9999, p), R24.designSpectrum(2.0, p), 1e-4);
  near(R24.designSpectrum(3.9, p), 0.2 * 0.25, 1e-12, 'floor 0.2·A·I');
});

test('period (Tableau 4.4) and λ (Eqn. 4.2)', () => {
  const e = R24.empiricalPeriod(0, 15);
  near(e.Temp, 0.075 * Math.pow(15, 0.75));
  assert.equal(R24.retainedPeriod(0.4, 0.3).T, 0.3, 'Tcalc below Temp is kept in 2024');
  near(R24.retainedPeriod(0.4, 0.6).T, 0.52);
  assert.equal(R24.retainedPeriod(0.4, null).T, 0.4);
  assert.equal(R24.lambda(0.5, 0.4, 5), 0.85);
  assert.equal(R24.lambda(0.9, 0.4, 5), 1);
  assert.equal(R24.lambda(0.5, 0.4, 2), 1);
});

test('V = λ·Sad(T0)·W and Vt ≥ 0.8 V', () => {
  const p = { A: 0.3, I: 1.2, QF: 1.25, R: 4.5, ...R24.siteParams('VI', 'S3') };
  const T0 = 0.5, Sad = R24.designSpectrum(T0, p);
  near(Sad, 0.3 * 1.2 * 1.3 * 2.5 * 1.25 / 4.5);
  const V = R24.baseShear(R24.lambda(T0, p.T2, 6), Sad, 10000);
  near(V, 0.85 * Sad * 10000);
  const ok = R24.dynamicCheck(V, 0.9 * V);
  assert.equal(ok.ok, true);
  near(ok.ratio, 0.8 / 0.9);
  const ko = R24.dynamicCheck(V, 0.7 * V);
  assert.equal(ko.ok, false);
  near(ko.factor, 0.8 / 0.7);
});

test('static method conditions (§ 4.1.2, Tableau 4.1)', () => {
  assert.equal(R24.staticMethod({ zone: 'V', group: '2', H: 30, n: 9, regular: true }).ok, true);
  assert.equal(R24.staticMethod({ zone: 'V', group: '2', H: 40, n: 12, regular: true }).ok, false);
  assert.equal(R24.staticMethod({ zone: 'III', group: '2', H: 60, n: 18, regular: true }).ok, true);
  const irr = R24.staticMethod({ zone: 'V', group: '1A', H: 15, n: 5, regular: false });
  assert.equal(irr.ok, false);
  assert.equal(irr.reasons.length, 2);
});

test('storey rules: δk = (R/QF)·δek, νA·Δk ≤ 0,75 % hk (BA), joint √(δ1²+δ2²) ≥ 40 mm', () => {
  const r = R24.storeyRules('ba');
  near(r.dispFactor(4.5, 1.25), 3.6);
  near(r.driftLimit(3), 22.5);
  assert.equal(r.driftCheck(44, 22.5), true);
  assert.equal(r.driftCheck(46, 22.5), false);
  near(r.joint(30, 40), 50);
  assert.equal(r.joint(10, 10), 40);
  near(R24.storeyRules('acier').driftLimit(3), 30);
});
