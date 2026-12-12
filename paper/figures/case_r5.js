// Worked example of the SoftwareX paper, computed with the SismoApp engines.
// Usage (from the repository root):  node paper/figures/case_r5.js > paper/figures/case_r5.json
const path = require('path');
const root = path.join(__dirname, '..', '..');
const J = (p) => require(path.join(root, 'src', 'js', p));
const RPA = J('rpa.js'), R24 = J('rpa2024.js'), EC8 = J('ec8.js'), ST = J('storeys.js');
const s = require(path.join(root, 'examples', 'R5_Tipaza.json')).state;

const W = s.raw.WG + 0.2 * s.raw.WQ, H = s.d.H;
const Wi = s.st.rows.map((r) => r.W), he = s.st.rows.map((r) => r.he), n = Wi.length;
const out = {};

// RPA 99/2003
const A = RPA.coeffA(RPA.seismicZone(s.raw.wilaya), s.raw.group);
const R = RPA.rSystem(s.raw.rCat).R;
const eta = RPA.eta(RPA.damping(s.d.structure));
const T2 = RPA.site(s.d.site).T2;
const Q = RPA.qualityFactor({ ...s.q.shared, ...s.q.obsX });
const Tx = RPA.empiricalPeriod(s.d.ctX, H, s.d.Lx), Ty = RPA.empiricalPeriod(s.d.ctY, H, s.d.Ly);
const Dx = RPA.amplificationD(Tx.Temp, T2, eta), Dy = RPA.amplificationD(Ty.Temp, T2, eta);
const Vx = RPA.baseShear(A, Dx, Q, W, R), Vy = RPA.baseShear(A, Dy, Q, W, R);
out.rpa2003 = { A, R, Q, eta, Tx, Ty, Dx, Dy, Vx, Vy, VW: Vx / W,
  chkX: RPA.dynamicCheck(Vx, s.v.Ex), chkY: RPA.dynamicCheck(Vy, s.v.Ey), distX: ST.distribute(Vx, Tx.Temp, Wi, he) };

// RPA 2024
const z = R24.seismicZone(s.raw.wilaya), sp = R24.siteParams(z, s.d.site), sys = R24.rSystem(s.raw.rCat24);
const QF = R24.qualityFactor(sys, s.q24.obsX), T24 = R24.empiricalPeriod(s.d.ctX, H).Temp;
const Sad = R24.designSpectrum(T24, { A: R24.coeffA(z), I: R24.importance(s.raw.group), S: sp.S, QF, R: sys.R, T1: sp.T1, T2: sp.T2, T3: sp.T3 });
const V24 = R24.baseShear(R24.lambda(T24, sp.T2, n), Sad, W);
out.rpa2024 = { zone: z, sp, R: sys.R, QF, T: T24, Sad, V: V24, VW: V24 / W, ratio03: V24 / Vx, dist: ST.distribute(V24, T24, Wi, he) };

// Eurocode 8 (recommended values)
const e = s.ec8, gp = EC8.groundParams(e.spType, e.ground);
const q = EC8.behaviourFactor({ material: e.material, system: e.system, ductility: e.ductility, au: e.au, regularPlan: e.regularPlan, regularElev: e.regularElev }).q;
const T1 = EC8.empiricalPeriod(e.ctX, H).Temp;
const Sd = EC8.designSpectrum(T1, { ag: EC8.designAccel(e.agR, 1.0), S: gp.S, TB: gp.TB, TC: gp.TC, TD: gp.TD, q });
const Fb = EC8.baseShear(EC8.lambda(T1, gp.TC, n), Sd, W);
out.ec8 = { gp, q, T1, Sd, Fb, VW: Fb / W, ratio03: Fb / Vx, dist: ST.distribute(Fb, T1, Wi, he, { noTopForce: true }) };

console.log(JSON.stringify(out, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v), 1));
