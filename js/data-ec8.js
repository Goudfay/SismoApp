/*
 * SismoApp — Eurocode 8 (EN 1998-1:2004) data, recommended values
 * (no Algerian National Annex). Clause / table numbers refer to EN 1998-1.
 */
(function (root) {
  'use strict';

  // § 4.2.5, Table 4.3 — importance classes, γI (recommended)
  var IMPORTANCE = [
    { id: 'I',   gammaI: 0.8, nu: 0.5, label: 'Bâtiments d\'importance mineure (agricoles…)' },
    { id: 'II',  gammaI: 1.0, nu: 0.5, label: 'Bâtiments courants' },
    { id: 'III', gammaI: 1.2, nu: 0.4, label: 'Bâtiments dont la résistance est importante (écoles, salles…)' },
    { id: 'IV',  gammaI: 1.4, nu: 0.4, label: 'Bâtiments vitaux pour la protection civile (hôpitaux, casernes…)' }
  ];

  // § 3.1.2, Table 3.1 — ground types
  var GROUND = [
    { id: 'A', label: 'A : Rocher (vs,30 > 800 m/s)' },
    { id: 'B', label: 'B : Sable très dense, gravier, argile très raide (360–800 m/s)' },
    { id: 'C', label: 'C : Sable dense ou moyennement dense, argile raide (180–360 m/s)' },
    { id: 'D', label: 'D : Sol lâche à moyennement dense, argile molle (< 180 m/s)' },
    { id: 'E', label: 'E : Alluvions de surface (5–20 m) sur matériau plus raide' }
  ];

  // Tables 3.2 (Type 1) and 3.3 (Type 2) — S, TB, TC, TD
  var SPECTRUM = {
    1: { A: { S: 1.00, TB: 0.15, TC: 0.4, TD: 2.0 },
         B: { S: 1.20, TB: 0.15, TC: 0.5, TD: 2.0 },
         C: { S: 1.15, TB: 0.20, TC: 0.6, TD: 2.0 },
         D: { S: 1.35, TB: 0.20, TC: 0.8, TD: 2.0 },
         E: { S: 1.40, TB: 0.15, TC: 0.5, TD: 2.0 } },
    2: { A: { S: 1.00, TB: 0.05, TC: 0.25, TD: 1.2 },
         B: { S: 1.35, TB: 0.05, TC: 0.25, TD: 1.2 },
         C: { S: 1.50, TB: 0.10, TC: 0.25, TD: 1.2 },
         D: { S: 1.80, TB: 0.10, TC: 0.30, TD: 1.2 },
         E: { S: 1.60, TB: 0.05, TC: 0.25, TD: 1.2 } }
  };
  var BETA = 0.2; // § 3.2.2.5(4) lower bound factor

  // Structural types and basic behaviour factor q0 (concrete: Table 5.1, steel: Table 6.2).
  // q0 values per ductility class; 'au' = multiplied by αu/α1; kw: walls use kw = (1+α0)/3.
  // auOptions: default αu/α1 values (§ 5.2.2.2(5), § 6.3.2(3)).
  var SYSTEMS = {
    concrete: [
      { id: 'frame',     label: 'Système à ossature (portiques)', DCM: [3.0, true], DCH: [4.5, true], kw: false,
        au: [{ v: 1.1, label: 'Bâtiment à un niveau' }, { v: 1.2, label: 'Plusieurs niveaux, une travée' }, { v: 1.3, label: 'Plusieurs niveaux, plusieurs travées' }] },
      { id: 'dualFrame', label: 'Système mixte équivalent à une ossature', DCM: [3.0, true], DCH: [4.5, true], kw: false,
        au: [{ v: 1.3, label: 'Mixte équivalent à une ossature' }] },
      { id: 'dualWall',  label: 'Système mixte équivalent à des voiles', DCM: [3.0, true], DCH: [4.5, true], kw: true,
        au: [{ v: 1.2, label: 'Mixte équivalent à des voiles' }] },
      { id: 'coupled',   label: 'Système de voiles couplés', DCM: [3.0, true], DCH: [4.5, true], kw: true,
        au: [{ v: 1.2, label: 'Voiles couplés' }] },
      { id: 'uncoupled', label: 'Système de voiles non couplés', DCM: [3.0, false], DCH: [4.0, true], kw: true,
        au: [{ v: 1.0, label: 'Deux voiles non couplés par direction' }, { v: 1.1, label: 'Autres systèmes de voiles non couplés' }] },
      { id: 'torsional', label: 'Système à noyau (souple en torsion)', DCM: [2.0, false], DCH: [3.0, false], kw: true, au: [] },
      { id: 'pendulum',  label: 'Système en pendule inversé', DCM: [1.5, false], DCH: [2.0, false], kw: false, au: [] }
    ],
    steel: [
      { id: 'mrf',      label: 'Portiques autostables', DCM: [4, false], DCH: [5, true], kw: false,
        au: [{ v: 1.1, label: 'Un niveau' }, { v: 1.2, label: 'Plusieurs niveaux, une travée' }, { v: 1.3, label: 'Plusieurs niveaux, plusieurs travées' }] },
      { id: 'cbfX',     label: 'Triangulation centrée — diagonales (X)', DCM: [4, false], DCH: [4, false], kw: false, au: [] },
      { id: 'cbfV',     label: 'Triangulation centrée — en V', DCM: [2, false], DCH: [2.5, false], kw: false, au: [] },
      { id: 'ebf',      label: 'Triangulation excentrée', DCM: [4, false], DCH: [5, true], kw: false, au: [{ v: 1.2, label: 'Triangulation excentrée' }] },
      { id: 'pendulum', label: 'Pendule inversé', DCM: [2, false], DCH: [2, true], kw: false, au: [{ v: 1.0, label: 'Pendule inversé' }] },
      { id: 'mrfCbf',   label: 'Portiques + triangulation centrée', DCM: [4, false], DCH: [4, true], kw: false, au: [{ v: 1.2, label: 'Portiques + triangulation centrée' }] },
      { id: 'infillC',  label: 'Portiques avec remplissage en contact (non connecté)', DCM: [2, false], DCH: [2, false], kw: false, au: [] },
      { id: 'infillI',  label: 'Portiques avec remplissage isolé', DCM: [4, false], DCH: [5, true], kw: false,
        au: [{ v: 1.1, label: 'Un niveau' }, { v: 1.2, label: 'Plusieurs niveaux, une travée' }, { v: 1.3, label: 'Plusieurs niveaux, plusieurs travées' }] }
    ]
  };

  // § 4.3.3.2.2 — Ct
  var CT = [
    { ct: 0.085, label: 'Portiques spatiaux en acier' },
    { ct: 0.075, label: 'Portiques spatiaux en béton et triangulations excentrées en acier' },
    { ct: 0.050, label: 'Autres structures' }
  ];

  // EN 1990 Table A1.1 — ψ2 ; EN 1998-1 Table 4.2 — φ ; ψE = φ·ψ2
  var PSI2 = [
    { id: 'A', psi2: 0.3, label: 'Cat. A : habitation, résidentiel' },
    { id: 'B', psi2: 0.3, label: 'Cat. B : bureaux' },
    { id: 'C', psi2: 0.6, label: 'Cat. C : lieux de réunion' },
    { id: 'D', psi2: 0.6, label: 'Cat. D : commerces' },
    { id: 'E', psi2: 0.8, label: 'Cat. E : stockage' },
    { id: 'F', psi2: 0.6, label: 'Cat. F : circulation, véhicules ≤ 30 kN' },
    { id: 'H', psi2: 0.0, label: 'Cat. H : toitures' }
  ];
  var PHI = [
    { v: 1.0, label: 'φ = 1,0 : toit / cat. D–F, archives' },
    { v: 0.8, label: 'φ = 0,8 : niveaux à occupations corrélées' },
    { v: 0.5, label: 'φ = 0,5 : niveaux à occupations indépendantes' }
  ];

  // § 4.4.3.2 — damage limitation (dr·ν ≤ ratio·h)
  var DRIFT = {
    brittle: { ratio: 0.005,  label: 'éléments non structuraux fragiles fixés à la structure' },
    ductile: { ratio: 0.0075, label: 'éléments non structuraux ductiles' },
    none:    { ratio: 0.010,  label: 'éléments non structuraux sans interaction' }
  };

  // § 5.4.3.2.1(3) / § 5.5.3.2.1(3) — normalised axial force νd = NEd / (Ac·fcd)
  var NU_D = { DCM: 0.65, DCH: 0.55 };
  var GAMMA_C = 1.5;

  var EC8 = {
    IMPORTANCE: IMPORTANCE, GROUND: GROUND, SPECTRUM: SPECTRUM, BETA: BETA,
    SYSTEMS: SYSTEMS, CT: CT, PSI2: PSI2, PHI: PHI, DRIFT: DRIFT, NU_D: NU_D, GAMMA_C: GAMMA_C,
    G: 9.81
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = EC8;
  else root.SISMO_DATA_EC8 = EC8;
})(typeof globalThis !== 'undefined' ? globalThis : this);
