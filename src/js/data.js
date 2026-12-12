/*
 * SismoApp — RPA 99 / Version 2003 reference data.
 * Pure data, no DOM. Loaded as a classic script (works from file://)
 * and also usable from Node (module.exports) for the unit tests.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------
  // Seismic zones (RPA 99/2003, Article 3.1 + Annexe I)
  // Wilaya-level zone; wilayas with communes in several zones
  // carry a commune table. "Les Autres Communes" = default zone.
  // ---------------------------------------------------------------
  var WILAYA_ZONE = {
    // Zone 0 — sismicité négligeable
    'Adrar': '0', 'Bechar': '0', 'Tamanrasset': '0', 'Ouargla': '0', 'Illizi': '0',
    'Tindouf': '0', 'El Oued': '0', 'Ghardaia': '0', 'Timimoun': '0',
    'Bordj Badji Mokhtar': '0', 'Beni Abbes': '0', 'In Salah': '0', 'In Guezzam': '0',
    'Touggourt': '0', 'Djanet': '0', 'El Mghair': '0', 'El Meniaa': '0',
    // Zone I — sismicité faible
    // (Ouled Djellal was part of Biskra, zone I — V2.0 had it in zone 0)
    'Laghouat': 'I', 'Oum El Bouaghi': 'I', 'Batna': 'I', 'Biskra': 'I', 'Tebessa': 'I',
    'Tlemcen': 'I', 'Tiaret': 'I', 'Djelfa': 'I', 'Saida': 'I', 'Sidi Bel Abbes': 'I',
    'El Bayadh': 'I', 'Khenchela': 'I', 'Souk Ahras': 'I', 'Naama': 'I', 'Ouled Djellal': 'I',
    // Zone IIa — sismicité moyenne
    'Bejaia': 'IIa', 'Bouira': 'IIa', 'Jijel': 'IIa', 'Setif': 'IIa', 'Skikda': 'IIa',
    'Annaba': 'IIa', 'Guelma': 'IIa', 'Constantine': 'IIa', 'Oran': 'IIa',
    'Bordj Bou Arreridj': 'IIa', 'El Tarf': 'IIa', 'Tissemsilt': 'IIa', 'Mila': 'IIa',
    'Ain Temouchent': 'IIa',
    // Zone III — sismicité élevée
    'Alger': 'III', 'Tipaza': 'III'
  };

  // Wilayas split by commune: { commune: zone }, plus "Les Autres Communes".
  var COMMUNE_ZONE = {
    'Chlef': {
      'El Karimia': 'IIb', 'Harchoune': 'IIb', 'Sendjas': 'IIb', 'Oued Sly': 'IIb',
      'Boukadir': 'IIb', 'Ouled Ben Abd El Kader Hadjadj': 'IIa', 'Les Autres Communes': 'III'
    },
    'Blida': {
      'Ain Romana': 'IIb', 'Bouguara': 'IIb', 'Djebabra': 'IIb', 'Hammam Melouane': 'IIb',
      'Larbaa': 'IIb', 'Meftah': 'IIb', 'Ouled Selama': 'IIb', 'Souhane': 'IIb',
      'Les Autres Communes': 'III'
    },
    'Tizi Ouzou': {
      'Mizrana': 'IIb', 'Les Autres Communes': 'IIa'
    },
    'Medea': {
      'Ain Boucif': 'I', 'Ain Ouksir': 'I', 'Bou Aiche': 'I', 'Boughzoul': 'I',
      'Chahbounia': 'I', 'Cheniguel': 'I', 'El Aounet': 'I', 'Meftaha': 'I',
      'Ouled Maref': 'I', 'Sareg': 'I', 'Sidi Damed': 'I',
      'El Hamdania': 'IIb', 'Medea': 'IIb', 'Tamezguida': 'IIb',
      'Les Autres Communes': 'IIa'
    },
    'Mostaganem': {
      'Achaacha': 'III', 'Khadra': 'III', 'Nekmaria': 'III', 'Ouled Boughalem': 'III',
      'Ouled Maalah': 'IIb', 'Sidi Lakhdar': 'IIb', 'Tasghait': 'IIb',
      'Les Autres Communes': 'IIa'
    },
    'Msila': {
      'Ain Kadra': 'IIa', 'Belaiba': 'IIa', 'Beni Ilmane': 'IIa', 'Barhoum': 'IIa',
      'Dahahna': 'IIa', 'Hammam Dalaa': 'IIa', 'Maadid': 'IIa', 'Magra': 'IIa',
      'Msila': 'IIa', "M'tarfa": 'IIa', 'Ouled Addi': 'IIa', 'Ouled Derradj': 'IIa',
      'Ouled Mansour': 'IIa', 'Ounougha': 'IIa', 'Tarmount': 'IIa',
      'Les Autres Communes': 'I'
    },
    'Mascara': {
      'Ain Fares': 'I', 'Ain Fekran': 'I', 'Ain Ferrah': 'I', 'Aouf': 'I', 'Benain': 'I',
      'Bouhanifia': 'I', 'Gharous': 'I', 'Ghris': 'I', 'Guerdjou': 'I', 'Hachem': 'I',
      "M'hamid": 'I', 'Mokhda': 'I', 'Nesmot': 'I', 'Oued El Abtal': 'I', 'Oued Taria': 'I',
      'Les Autres Communes': 'IIa'
    },
    'Boumerdes': {
      'Afir': 'IIb', 'Benchoud': 'IIb', 'Taourga': 'IIb', 'Baghlia': 'IIb',
      'Oued Aissa': 'IIb', 'Naciria': 'IIb', 'Bordj Menail': 'IIb', 'Isser': 'IIb',
      'Beni Amrane': 'IIb', 'Souk El Had': 'IIb', 'Bouzegza Keddara': 'IIb',
      'El Kharrouba': 'IIb', 'Larbatache': 'IIb', 'Khemis El Khechna': 'IIb',
      'Ouled Moussa': 'IIb', 'Hammadi': 'IIb',
      'Timezrit': 'IIa', 'Ammal': 'IIa', 'Chaabet El Ameur': 'IIa',
      'Les Autres Communes': 'III'
    },
    'Ain Defla': {
      'Tacheta': 'III', 'Zougagha': 'III', 'El Abadia': 'III', 'Ain Bouyahia': 'III',
      'El Attaf': 'III',
      'El Amra': 'IIb', 'Mekhatria': 'IIb', 'Arib': 'IIb', 'Rouina': 'IIb', 'Ain Defla': 'IIb',
      'Bourached': 'IIb', 'Zeddine': 'IIb', 'Tiberkanine': 'IIb', 'Sen Allah': 'IIb',
      'Miliana': 'IIb', 'Ain Torki': 'IIb', 'Hammam Righa': 'IIb', 'Ain Benian': 'IIb',
      'Hoceinia': 'IIb', 'Boumedfaa': 'IIb',
      'Les Autres Communes': 'IIa'
    },
    'Relizane': {
      'Mediouna': 'III', "Sidi M'hamed Ben Ali": 'III', 'Mazouna': 'III', 'El Guettar': 'III',
      'Merdja Sidi Abed': 'IIb', 'Oued Rhiou': 'IIb', 'Ouarizane': 'IIb', 'Djidiouia': 'IIb',
      'Hamri': 'IIb', 'Beni Zentis': 'IIb',
      'Les Autres Communes': 'IIa'
    }
  };

  // Official order of the 58 wilayas (code 01..58).
  var WILAYAS = [
    'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Bejaia', 'Biskra', 'Bechar',
    'Blida', 'Bouira', 'Tamanrasset', 'Tebessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger',
    'Djelfa', 'Jijel', 'Setif', 'Saida', 'Skikda', 'Sidi Bel Abbes', 'Annaba', 'Guelma',
    'Constantine', 'Medea', 'Mostaganem', 'Msila', 'Mascara', 'Ouargla', 'Oran', 'El Bayadh',
    'Illizi', 'Bordj Bou Arreridj', 'Boumerdes', 'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued',
    'Khenchela', 'Souk Ahras', 'Tipaza', 'Mila', 'Ain Defla', 'Naama', 'Ain Temouchent',
    'Ghardaia', 'Relizane', 'Timimoun', 'Bordj Badji Mokhtar', 'Ouled Djellal', 'Beni Abbes',
    'In Salah', 'In Guezzam', 'Touggourt', 'Djanet', 'El Mghair', 'El Meniaa'
  ];

  var ZONE_INFO = {
    '0':   { label: 'Sismicité négligeable', color: '#009c4f', text: '#ffffff' },
    'I':   { label: 'Sismicité faible',      color: '#fdf905', text: '#000000' },
    'IIa': { label: 'Sismicité moyenne',     color: '#f65752', text: '#ffffff' },
    'IIb': { label: 'Sismicité moyenne',     color: '#f9852a', text: '#000000' },
    'III': { label: 'Sismicité élevée',      color: '#ed1e22', text: '#ffffff' }
  };

  // ---------------------------------------------------------------
  // Groupes d'usage (Article 3.2) and coefficient A (Tableau 4.1)
  // ---------------------------------------------------------------
  var USAGE_GROUPS = [
    { id: '1A', label: "Ouvrages d'importance vitale" },
    { id: '1B', label: 'Ouvrages de grande importance' },
    { id: '2',  label: "Ouvrages courants ou d'importance moyenne" },
    { id: '3',  label: 'Ouvrages de faible importance' }
  ];

  var COEFF_A = {
    'I':   { '1A': 0.15, '1B': 0.12, '2': 0.10, '3': 0.07 },
    'IIa': { '1A': 0.25, '1B': 0.20, '2': 0.15, '3': 0.10 },
    'IIb': { '1A': 0.30, '1B': 0.25, '2': 0.20, '3': 0.14 },
    'III': { '1A': 0.40, '1B': 0.30, '2': 0.25, '3': 0.18 }
  };

  // ---------------------------------------------------------------
  // Coefficient de comportement R (Tableau 4.3)
  // ---------------------------------------------------------------
  var R_SYSTEMS = [
    { group: 'Béton armé', items: [
      { cat: '1a',  R: 5,   label: 'Portiques autostables sans remplissages en maçonnerie rigide' },
      { cat: '1b',  R: 3.5, label: 'Portiques autostables avec remplissages en maçonnerie rigide' },
      { cat: '2',   R: 3.5, label: 'Voiles porteurs', walls: true },
      { cat: '3',   R: 3.5, label: 'Noyau' },
      { cat: '4a',  R: 5,   label: 'Mixte portiques/voiles avec interaction', walls: true },
      { cat: '4b',  R: 4,   label: 'Portiques contreventés par des voiles', walls: true },
      { cat: '5',   R: 2,   label: 'Console verticale à masses réparties' },
      { cat: '6',   R: 2,   label: 'Pendule inverse' }
    ]},
    { group: 'Acier', items: [
      { cat: '7',   R: 6,   label: 'Portiques autostables ductiles' },
      { cat: '8',   R: 4,   label: 'Portiques autostables ordinaires' },
      { cat: '9a',  R: 4,   label: 'Ossature contreventée par palées triangulées en X' },
      { cat: '9b',  R: 3,   label: 'Ossature contreventée par palées triangulées en V' },
      { cat: '10a', R: 5,   label: 'Mixte portiques/palées triangulées en X' },
      { cat: '10b', R: 4,   label: 'Mixte portiques/palées triangulées en V' },
      { cat: '11',  R: 2,   label: 'Portiques en console verticale' }
    ]},
    { group: 'Maçonnerie', items: [
      { cat: '12',  R: 2.5, label: 'Maçonnerie porteuse chaînée' }
    ]},
    { group: 'Autres systèmes', items: [
      { cat: '13',  R: 2,   label: 'Ossature métallique contreventée par diaphragme' },
      { cat: '14',  R: 3,   label: 'Ossature métallique contreventée par noyau en béton armé' },
      { cat: '15',  R: 3.5, label: 'Ossature métallique contreventée par voiles en béton armé' },
      { cat: '16',  R: 4,   label: 'Ossature métallique avec contreventement mixte : noyau en béton armé et palées ou portiques métalliques en façade' },
      { cat: '17',  R: 2,   label: 'Systèmes comportant des transparences (étages souples)' }
    ]}
  ];

  // ---------------------------------------------------------------
  // Coefficient de pondération β (Tableau 4.5)
  // ---------------------------------------------------------------
  var BETA_TYPES = [
    { beta: 0.20, label: "Bâtiments d'habitation, bureaux ou assimilés" },
    { beta: 0.30, label: "Salles d'exposition, de sport, lieux de culte, salles de réunions avec places debout" },
    { beta: 0.40, label: 'Salles de classes, restaurants, dortoirs, salles de réunions avec places assises' },
    { beta: 0.50, label: 'Entrepôts, hangars' },
    { beta: 1.00, label: 'Archives, bibliothèques, réservoirs et ouvrages assimilés' },
    { beta: 0.60, label: 'Autres locaux non visés ci-dessus' }
  ];

  // ---------------------------------------------------------------
  // Facteur de qualité Q — pénalités Pq (Tableau 4.4)
  // shared: criterion applies to both directions with one checkbox.
  // ---------------------------------------------------------------
  var Q_CRITERIA = [
    { id: 1, pq: 0.05, label: 'Conditions minimales sur les files de contreventement' },
    { id: 2, pq: 0.05, label: 'Redondance en plan' },
    { id: 3, pq: 0.05, label: 'Régularité en plan' },
    { id: 4, pq: 0.05, label: 'Régularité en élévation' },
    { id: 5, pq: 0.05, label: 'Contrôle de la qualité des matériaux', shared: true },
    { id: 6, pq: 0.10, label: "Contrôle de la qualité de l'exécution", shared: true }
  ];

  // ---------------------------------------------------------------
  // Pourcentage d'amortissement critique ξ (Tableau 4.2), en %
  // ---------------------------------------------------------------
  var XI_TABLE = {
    portique: { ba: { leger: 6, dense: 7 }, acier: { leger: 4, dense: 5 } },
    voile: 10
  };

  // ---------------------------------------------------------------
  // Coefficient CT (Tableau 4.6). minWithD: case 3 and 4 may also use
  // T = 0.09 hN / √D and the smaller value is retained (Art. 4.2.4).
  // ---------------------------------------------------------------
  var CT_SYSTEMS = [
    { ct: 0.075, minWithD: false, label: 'Portiques autostables en béton armé sans remplissage en maçonnerie' },
    { ct: 0.085, minWithD: false, label: 'Portiques autostables en acier sans remplissage en maçonnerie' },
    { ct: 0.050, minWithD: true,  label: 'Portiques autostables en béton armé ou en acier avec remplissage en maçonnerie' },
    { ct: 0.050, minWithD: true,  label: 'Contreventement assuré partiellement ou totalement par des voiles en béton armé, des palées triangulées et des murs en maçonnerie' }
  ];

  // ---------------------------------------------------------------
  // Sites — périodes caractéristiques (Tableau 4.7)
  // ---------------------------------------------------------------
  var SITES = [
    { id: 'S1', label: 'S1 : Site rocheux',     T1: 0.15, T2: 0.30 },
    { id: 'S2', label: 'S2 : Site ferme',       T1: 0.15, T2: 0.40 },
    { id: 'S3', label: 'S3 : Site meuble',      T1: 0.15, T2: 0.50 },
    { id: 'S4', label: 'S4 : Site très meuble', T1: 0.15, T2: 0.70 }
  ];

  var DATA = {
    WILAYAS: WILAYAS,
    WILAYA_ZONE: WILAYA_ZONE,
    COMMUNE_ZONE: COMMUNE_ZONE,
    ZONE_INFO: ZONE_INFO,
    USAGE_GROUPS: USAGE_GROUPS,
    COEFF_A: COEFF_A,
    R_SYSTEMS: R_SYSTEMS,
    BETA_TYPES: BETA_TYPES,
    Q_CRITERIA: Q_CRITERIA,
    XI_TABLE: XI_TABLE,
    CT_SYSTEMS: CT_SYSTEMS,
    SITES: SITES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  } else {
    root.SISMO_DATA = DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
