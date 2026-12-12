// Design spectra of the three codes for the worked example (Fig. 5 of the paper).
// Usage (from the repository root):  node paper/figures/curves.js   -> writes paper/figures/curves.json
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..');
const J = (p) => require(path.join(root, 'src', 'js', p));
const RPA = J('rpa.js'), R24 = J('rpa2024.js'), EC8 = J('ec8.js');

const site03 = RPA.site('S3');
const c03 = RPA.spectrumCurve({ A: 0.25, Q: 1.2, R: 4, eta: RPA.eta(10), T1: site03.T1, T2: site03.T2 }, 4, 0.01);
const sp = R24.siteParams('VI', 'S3');
const c24 = R24.spectrumCurve({ A: 0.3, I: 1, S: sp.S, QF: 1, R: 4.5, T1: sp.T1, T2: sp.T2, T3: sp.T3 }, 4, 0.01);
const gp = EC8.groundParams(1, 'C');
const ce = EC8.spectrumCurve({ ag: 0.3 * 9.81, S: gp.S, TB: gp.TB, TC: gp.TC, TD: gp.TD, q: 3.6 }, 4, 0.01);

fs.writeFileSync(path.join(__dirname, 'curves.json'), JSON.stringify({ c03, c24, ce }));
