// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const RPA = require('../src/js/rpa.js');
const D = require('../src/js/data.js');

const near = (a, b, tol = 1e-3) =>
  assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('all 58 wilayas resolve to a zone', () => {
  assert.equal(D.WILAYAS.length, 58);
  for (const w of D.WILAYAS) {
    const communes = RPA.communesOf(w);
    const z = communes.length ? RPA.seismicZone(w, communes[0]) : RPA.seismicZone(w);
    assert.ok(['0', 'I', 'IIa', 'IIb', 'III'].includes(z), `${w} → ${z}`);
  }
});

test('seismic zones by commune (Annexe I)', () => {
  assert.equal(RPA.seismicZone('Chlef', 'Harchoune'), 'IIb');
  assert.equal(RPA.seismicZone('Chlef', 'Les Autres Communes'), 'III');
  assert.equal(RPA.seismicZone('Medea', 'Boughzoul'), 'I');
  assert.equal(RPA.seismicZone('Msila', 'Les Autres Communes'), 'I');
  assert.equal(RPA.seismicZone('Alger'), 'III');
  assert.equal(RPA.seismicZone('Tebessa'), 'I');
  assert.equal(RPA.seismicZone('Adrar'), '0');
  assert.equal(RPA.seismicZone('Chlef', ''), null, 'commune required');
});

test('coefficient A (Tableau 4.1)', () => {
  assert.equal(RPA.coeffA('IIb', '1A'), 0.30);
  assert.equal(RPA.coeffA('III', '3'), 0.18);
  assert.equal(RPA.coeffA('I', '2'), 0.10);
  assert.equal(RPA.coeffA('0', '1A'), 0);
});

test('R (Tableau 4.3) — values fixed vs V2.0', () => {
  assert.equal(RPA.rSystem('2').R, 3.5, 'voiles porteurs');
  assert.equal(RPA.rSystem('4a').R, 5, 'mixte avec interaction');
  assert.equal(RPA.rSystem('4b').R, 4);
  assert.equal(RPA.rSystem('7').R, 6);
  assert.equal(RPA.rSystem('12').R, 2.5);
  near(RPA.wallLoadShare(70, 300), 18.919, 1e-3);
});

test('W and Q', () => {
  assert.equal(RPA.weight(2000, 200, 0.2), 2040);
  const all = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true };
  assert.equal(RPA.qualityFactor(all), 1);
  assert.equal(RPA.qualityFactor({ ...all, 2: false }), 1.05);
  assert.equal(RPA.qualityFactor({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false }), 1.35);
});

test('regularity checks', () => {
  const p = RPA.planRegularity({ l1: 1, l2: 1, L: 15, lx: 1, Lx: 15, ly: 1, Ly: 15 });
  assert.equal(p.regular, true);
  near(p.checks[0].value, 0.1333);
  const bad = RPA.planRegularity({ l1: 3, l2: 2, L: 15 });
  assert.equal(bad.regular, false);
  const e = RPA.elevationRegularity({ mode: 'base', Bp: 15, B2: 15 });
  assert.equal(e.regular, true);
  const e2 = RPA.elevationRegularity({ mode: 'retrait', BM: 6, B: 15, Bi: 10, Bi1: 12 });
  assert.equal(e2.checks[0].ok, false);
  assert.equal(e2.checks[1].ok, true);
});

test('ξ and η', () => {
  assert.equal(RPA.damping('portique', 'ba', 'leger'), 6);
  assert.equal(RPA.damping('portique', 'acier', 'dense'), 5);
  assert.equal(RPA.damping('voile'), 10);
  near(RPA.eta(6), 0.9354);
  near(RPA.eta(10), 0.7638);
  assert.equal(RPA.eta(50), 0.7, 'η floored at 0.7');
});

test('empirical period — min only for CT systems 3 & 4 (fixed vs V2.0)', () => {
  const s1 = RPA.empiricalPeriod(0, 15, 20);
  near(s1.Temp, 0.075 * Math.pow(15, 0.75));
  const s3 = RPA.empiricalPeriod(2, 15, 20);
  near(s3.Tct, 0.3811);
  near(s3.TD, 0.3019);
  near(s3.Temp, 0.3019);
});

test('retained period (CGS rule)', () => {
  assert.equal(RPA.retainedPeriod(0.3, 0.2).T, 0.3);
  near(RPA.retainedPeriod(0.3, 0.35).T, 0.35);
  near(RPA.retainedPeriod(0.3, 0.6).T, 0.39);
  assert.equal(RPA.retainedPeriod(0.3, null).T, 0.3);
});

test('D factor branches', () => {
  const e = RPA.eta(6);
  near(RPA.amplificationD(0.2, 0.3, e), 2.5 * e);
  near(RPA.amplificationD(0.6, 0.3, e), 2.5 * e * Math.pow(0.5, 2 / 3));
  near(RPA.amplificationD(4, 0.3, e), 2.5 * e * Math.pow(0.1, 2 / 3) * Math.pow(0.75, 5 / 3));
});

test('default project end to end', () => {
  const A = RPA.coeffA(RPA.seismicZone('Chlef', 'Harchoune'), '1A'); // 0.30
  const R = RPA.rSystem('2').R; // 3.5
  const W = RPA.weight(2000, 200, 0.2); // 2040
  const e = RPA.eta(RPA.damping('portique', 'ba', 'leger'));
  const T2 = RPA.site('S1').T2;
  const Tx = RPA.retainedPeriod(RPA.empiricalPeriod(2, 15, 20).Temp, 0.6).T;
  const Ty = RPA.retainedPeriod(RPA.empiricalPeriod(2, 15, 15).Temp, 0.15).T;
  near(Tx, 0.3925);
  near(Ty, 0.3486);
  const Dx = RPA.amplificationD(Tx, T2, e);
  const Dy = RPA.amplificationD(Ty, T2, e);
  near(Dx, 1.955, 2e-3);
  near(Dy, 2.116, 2e-3);
  const Vx = RPA.baseShear(A, Dx, 1, W, R);
  near(Vx, 0.3 * Dx * 2040 / 3.5);
  const chk = RPA.dynamicCheck(Vx, 1600);
  assert.equal(chk.ok, true);
  near(chk.ratio, 0.8 * Vx / 1600);
});

test('spectrum continuity at T1, T2, 3 s', () => {
  const p = { A: 0.3, Q: 1.05, R: 3.5, eta: RPA.eta(6), T1: 0.15, T2: 0.3 };
  near(RPA.spectrum(0, p), 1.25 * 0.3);
  near(RPA.spectrum(0.15, p), RPA.spectrum(0.1501, p), 1e-3);
  near(RPA.spectrum(0.3, p), RPA.spectrum(0.3001, p), 1e-3);
  near(RPA.spectrum(3, p), RPA.spectrum(3.0001, p), 1e-4);
  assert.equal(RPA.spectrumCurve(p, 4, 0.01).length, 401);
});

test('reduced axial force ν — kN factor fixed vs V2.0', () => {
  const Bc = RPA.sectionArea('carre', 25); // 625 cm²
  assert.equal(Bc, 625);
  near(RPA.reducedAxial(0.35, 'MN', Bc, 25).nu, 0.224);
  near(RPA.reducedAxial(350, 'kN', Bc, 25).nu, 0.224);
  near(RPA.reducedAxial(35, 't', Bc, 25).nu, 0.224);
  near(RPA.sectionArea('circ', null, null, 30), Math.PI * 225);
  assert.equal(RPA.reducedAxial(0.6, 'MN', Bc, 25).ok, false);
});
