/*
 * SismoApp — RPA 2024 (DTR B C 2-48) reference data.
 * Zoning transcribed from Annexe A (Tables A.1–A.9); "*" = all other communes
 * of the wilaya ("Toutes les communes autres que celles figurant ...").
 */
(function (root) {
  'use strict';

  var ZONING = {
    "Adrar": "0",
    "Chlef": { "*": "VI", "Beni Bouattab": "V", "Taougrite": "V", "El Marsa": "V", "Dahra": "V", "Ouled Ben Abdelkader": "V", "Moussadek": "V", "Talassa": "V", "El Hadjadj": "V", "Sidi Abderrahmane": "V" },
    "Laghouat": { "*": "II", "Hassi Delaa": "I" },
    "Oum El Bouaghi": { "Sigus": "IV", "El Amiria": "IV", "Ouled Gacem": "IV", "Ain M’lila": "IV", "Bir Chouhada": "IV", "Souk Naamane": "IV", "Ouled Hamla": "IV", "Ksar Sbahi": "IV", "Aïn Babouche": "IV", "Aïn Diss": "IV", "*": "III", "Oued Nini": "II", "Dhalaa": "II", "El Djazia": "II", "Meskiana": "II", "El Belala": "II" },
    "Batna": { "*": "III", "Abdelkader Azil": "II", "M’Doukel": "II", "Bitam": "II", "Arris": "II", "Inoughissen": "II", "Ichemoul": "II", "Foum Toub": "II", "Ouled Fadel": "II" },
    "Bejaia": { "*": "VI", "Toudja": "V", "Adekar": "V", "Taourirt Ighil": "V", "El Kseur": "V", "Fenaia Ilmaten": "V", "Thinabdher": "V", "Tifra": "V", "Akfadou": "V", "Chemini": "V", "Tibane": "V", "Souk Oufella": "V", "Ouzellaguen": "V", "Boudjellil": "V", "Ighil Ali": "V", "Beni Ksila": "V" },
    "Biskra": { "M’Ziraa": "III", "Zeribet El Oued": "III", "Khenguet Sidi Nadji": "III", "Aïn Zaatout": "III", "Branis": "III", "Chetma": "III", "Djemorah": "III", "El Kantara": "III", "El Outaya": "III", "M’Chouneche": "III", "*": "II" },
    "Bechar": "I",
    "Blida": "VI",
    "Bouira": { "*": "V", "Taguedit": "IV", "Mezdour": "IV", "Hadjera Zergua": "IV", "Dirah": "IV", "Mamora": "IV", "Ridane": "IV", "Bordj Oukhris": "IV", "El Hakimia": "IV" },
    "Tamanrasset": "0",
    "Tebessa": { "Bir El Ater": "III", "Ferkane": "III", "Negrine": "III", "Stah Guentis": "III", "Tlidjene": "III", "El Meridj": "III", "Ouenza": "III", "El Aouinet": "III", "Boukhadra": "III", "*": "II" },
    "Tlemcen": { "*": "IV", "Tlemcen": "III", "Mansourah": "III", "Aïn Fezza": "III", "Aïn Ghoraba": "III", "Terny Beni Hediel": "III", "Sabra": "III", "Bouhlou": "III", "Beni Mester": "III", "Ain Nahala": "III", "Sidi Abdelli": "III", "Hennaya": "III", "Chetouane": "III", "Amieur": "III", "Sidi Medjahed": "III", "Beni Bahdel": "III", "Azails": "III", "Beni Boussaid": "III", "Beni Snous": "III", "Aïn Tallout": "II", "Beni Semiel": "II", "Oued Lakhdar": "II", "Sebdou": "II", "Sidi Djillali": "II", "El Bouihi": "II", "El Gor": "II", "El Aricha": "II", "Ouled Mimoun": "II" },
    "Tiaret": { "Sebt": "III", "Tidda": "III", "Sidi Ali Mellal": "III", "Rahouia": "III", "Meghila": "III", "Aïn Zarit": "II", "Aïn Bouchekif": "II", "Aïn El Hadid": "II", "Bougara": "II", "Dahmouni": "II", "Frenda": "II", "Hamadia": "II", "Mahdia": "II", "Mechraa Safa": "II", "Medroussa": "II", "Mellakou": "II", "Sebaïne": "II", "Sidi Bakhti": "II", "Tagdemt": "II", "Takhemaret": "II", "Tiaret": "II", "Rechaiga": "II", "Si Abdelghani": "II", "Nadorah": "II", "Sidi Hosni": "II", "Djillali Ben Amar": "II", "Oued Lilli": "II", "Guertoufa": "II", "*": "I" },
    "Tizi Ouzou": { "Illilten": "V", "Iloula Oumalou": "V", "Iferhounene": "V", "Imsouhal": "V", "Bouzguen": "V", "Beni Ziki": "V", "Idjer": "V", "Abi Youcef": "V", "Akbil": "V", "Yatafene": "V", "Iboudraren": "V", "Ouacif": "V", "Aït Boumahdi": "V", "Boghni": "V", "Bounouh": "V", "Frikat": "V", "Draâ El Mizan": "V", "Tizi Ghenif": "V", "Mkira": "V", "Ait Yahia": "V", "Ifigha": "V", "Souamaâ": "V", "Tadmaït": "V", "Aïn El ammam": "V", "Beni Yenni": "V", "Aït Toudert": "V", "Agouni Gueghrane": "V", "Ouadhia": "V", "Aït Bouadou": "V", "Tizi N’Tleta": "V", "Assi Youcef": "V", "Ait Yahia Moussa": "V", "Ain Zaouia": "V", "Mechtras": "V", "*": "IV" },
    "Alger": "VI",
    "Djelfa": { "Birin": "III", "Ain Feka": "III", "*": "II", "Guettara": "I", "Oum Laadham": "I", "Sed Rahal": "I" },
    "Jijel": { "Erraguene": "VI", "El Aouana": "VI", "Ziama Mansouriah": "VI", "Selma Ben Ziada": "VI", "Jijel": "VI", "Kaous": "VI", "*": "V", "Djemaa Beni Habibi": "IV", "El Ancer": "IV", "El Milia": "IV", "Kheïri Oued Adjoul": "IV", "Sidi Abdelaziz": "IV" },
    "Setif": { "Babor": "VI", "Oued El Bared": "VI", "Tizi N’Bechar": "VI", "Tala Ifacene": "VI", "Aït Tizi": "VI", "Aït Nawal M’zada": "VI", "Bousselam": "VI", "Beni Mouhli": "VI", "Beni Chebana": "VI", "Beni Ouartilane": "VI", "Bouandas": "VI", "Aïn Sebt": "V", "Beni Aziz": "V", "Serdj El Ghoul": "V", "Aïn Abessa": "V", "Aïn El Kebira": "V", "Amoucha": "V", "Aïn Roua": "V", "El Ouricia": "V", "Beni Fouda": "V", "Maaouia": "V", "Ouled Addouane": "V", "Dehamcha": "V", "Djemila": "V", "Maoklane": "V", "Aïn Legradj": "V", "Guenzet": "V", "Harbil": "V", "Hammam Guergour": "V", "Bougaa": "V", "Draa Kebila": "V", "*": "IV" },
    "Saida": { "Saïda": "II", "Aïn Soltane": "II", "Doui Thabet": "II", "Ouled Brahim": "II", "Ouled Khaled": "II", "Youb": "II", "Hounet": "II", "Sidi Boubekeur": "II", "Sidi Amar": "II", "*": "I" },
    "Skikda": { "Ain Bouziane": "V", "Beni Oulbane": "V", "El Ghedir": "V", "El Harrouch": "V", "Emdjez Edchich": "V", "Es Sebt": "V", "Ouled Hbaba": "V", "Oum Toub": "V", "Salah Bouchaour": "V", "Sidi Mezghiche": "V", "Zerdaza": "V", "Aïn Charchar": "V", "Bekkouche Lakhdar": "V", "Azzaba": "V", "Ramdane Djamel": "V", "*": "IV" },
    "Sidi Bel Abbes": { "Aïn Adden": "IV", "Aïn El Berd": "IV", "Aïn Thrid": "IV", "Boudjebaa El Bordj": "IV", "Makedra": "IV", "Sehala Thaoura": "IV", "Sfisef": "IV", "Sidi Daho De Zairs": "IV", "Sidi Hamadouche": "IV", "Tessala": "IV", "Sidi Bel Abbès": "III", "Aïn Kada": "III", "Hassi Zahana": "III", "Lamtar": "III", "M’Cid": "III", "Mostefa Ben Brahim": "III", "Sidi Ali Boussidi": "III", "Sidi Brahim": "III", "Sidi Khaled": "III", "Sidi Lahcene": "III", "Sidi Yacoub": "III", "Tilmouni": "III", "Zerouala": "III", "Aïn Tindamine": "II", "Benachiba Chelia": "II", "Chettouane Belaila": "II", "El Haçaiba": "II", "Merine": "II", "Mezaourou": "II", "Moulay Slissen": "II", "Sidi Ali Benyoub": "II", "Teghalimet": "II", "Telagh": "II", "Tabia": "II", "Belarbi": "II", "Boukhanafis": "II", "Oued Sefioun": "II", "Amarnas": "II", "Hassi Dahou": "II", "Ténira": "II", "Ben Badis": "II", "Badredine El Mokrani": "II", "*": "I" },
    "Annaba": "IV",
    "Guelma": "V",
    "Constantine": "V",
    "Medea": { "*": "V", "Ouled Hellal": "IV", "Ouled Antar": "IV", "Boghar": "IV", "Moudjbar": "IV", "Seghouane": "IV", "Aïn Ouksir": "IV", "Chelalat El Adhoura": "IV", "Tafraout": "IV", "Sidi Ziane": "IV", "Rebaia": "IV", "Kef Lakhdar": "IV", "Tlatet Eddouair": "IV", "Cheniguel": "IV", "Aziz": "III", "Derrag": "III", "Oum El Djalil": "III", "Ksar El Boukhari": "III", "Saneg": "III", "Mefatha": "III", "Aïn Boucif": "III", "Sidi Damed": "III", "El Aouinet": "III", "Ouled Maaref": "III", "Chahbounia": "II", "Bouaiche": "II", "Boughezoul": "II" },
    "Mostaganem": { "Bouguirat": "VI", "Oued El Kheir": "VI", "Ouled Maaleh": "VI", "Safsaf": "VI", "Sidi Ali": "VI", "Souaflia": "VI", "Sour": "VI", "*": "V" },
    "Msila": { "*": "IV", "Aïn Khadra": "III", "Benzouh": "III", "Berhoum": "III", "Chellal": "III", "Dehahna": "III", "Magra": "III", "Ouled Addi Guebala": "III", "Ouled Derradj": "III", "Ouled Madhi": "III", "Souamaa": "III", "Belaiba": "III", "Khoubana": "III", "M’Cif": "III", "Maarif": "III", "Ouled Sidi Brahim": "III", "Sidi Ameur": "III", "Bou Saâda": "II", "El Houamed": "II", "Tamsa": "II", "Slim": "II", "Bir Fodda": "II", "Sidi M’hamed": "II", "Aïn Fares": "II", "Mohamed Boudiaf": "II", "Aïn El Melh": "II", "Ouled Slimane": "II", "Zerzour": "II", "Ben Srour": "II", "Djebel Messaad": "II", "El Hamel": "II", "Medjedel": "II", "Ouled Atia": "II", "Oultem": "II", "Aïn Errich": "II" },
    "Mascara": { "*": "VI", "Sidi Kada": "V", "Sidi Boussaid": "V", "Sidi Abdeldjebar": "V", "Bouhanifia": "V", "El Gaada": "V", "Zahana": "V", "Chorfa": "V", "Froha": "V", "Matemor": "V", "Tizi": "V", "Oued El Abtal": "IV", "Hachem": "IV", "Zelmata": "IV", "Guerdjoum": "IV", "Ain Fekan": "IV", "Ghriss": "IV", "Aïn Fras": "IV", "Makdha": "IV", "Nesmoth": "IV", "Ain Ferah": "III", "Gharrous": "III", "Aouf": "III", "Beniane": "III", "Oued Taria": "III" },
    "Ouargla": "0",
    "Oran": { "*": "VI", "Tafraoui": "V" },
    "El Bayadh": { "*": "II", "Bougtob": "I", "Cheguig": "I", "El Kheiter": "I", "Rogassa": "I" },
    "Illizi": "0",
    "Bordj Bou Arreridj": { "Tafreg": "V", "Djaafra": "V", "Tassamert": "V", "Ouled Sidi Brahim": "V", "El Main": "V", "*": "IV" },
    "Boumerdes": { "*": "VI", "Chaabet El Ameur": "V", "Leghata": "V", "Timezrit": "V", "Isser": "V", "Bordj Menaiel": "V", "Djenet": "V", "Naciria": "V", "Ouled Aissa": "V", "Sidi Daoud": "IV", "Ben Choud": "IV", "Dellys": "IV", "Afir": "IV", "Baghlia": "IV", "Taourga": "IV" },
    "El Tarf": { "Asfour": "V", "Chihani": "V", "Hammam Beni Salah": "V", "Drean": "V", "*": "IV" },
    "Tindouf": "0",
    "Tissemsilt": { "Boucaïd": "IV", "Larbaâ": "IV", "Lazharia": "IV", "Melaab": "IV", "*": "III", "Khemisti": "II", "Laayoune": "II", "Tissemsilt": "II", "Ammari": "II", "Maacem": "II" },
    "El Oued": { "Guemar": "II", "Sidi Aoun": "II", "Magrane": "II", "Hassi Khelifa": "II", "Beni Guecha": "II", "Hamraia": "II", "El Oued": "I", "Kouinine": "I", "Ourmes": "I", "Taghzout": "I", "Bayadha": "I", "Hassani Abdelkrim": "I", "Debila": "I", "Reguiba": "I", "Trifaoui": "I", "Taleb Larbi": "I", "Nekhla": "I", "Mih Ouensa": "I", "El Ogla": "I", "Robbah": "I", "Oued Allenda": "I", "*": "0" },
    "Khenchela": { "*": "III", "M’Sara": "II", "Aïn Touila": "II", "Baghaï": "II", "Bouhmama": "II", "Chélia": "II", "El Hamma": "II", "El Mahmal": "II", "Ensigha": "II", "Kais": "II", "Khenchela": "II", "M’Toussa": "II", "Ouled Rechache": "II", "Tamza": "II", "Taouzient": "II", "Yabous": "II", "Remila": "II" },
    "Souk Ahras": { "Hanancha": "V", "Mechroha": "V", "*": "IV", "Bir Bouhouche": "III", "Oum El Adhaim": "III", "Oued Kebrit": "III", "Safel El Ouiden": "III", "Terraguelt": "III" },
    "Tipaza": "VI",
    "Mila": { "*": "V", "Tadjenanet": "IV", "Ouled Khellouf": "IV", "M’Chira": "IV" },
    "Ain Defla": { "*": "VI", "Djelida": "V", "El Maine": "V", "Zeddine": "V", "Bourached": "V", "Oued Djemaa": "V", "Aïn Lachiakh": "V", "Djemaa Ouled Cheikh": "V", "Birbouche": "V", "Oued Chorfa": "V", "Bordj Emir Khaled": "V", "Aïn Soltane": "V", "Bir Ouled Khelifa": "V", "Tarik Ibn Ziad": "IV", "El Hassania": "IV", "Bathia": "IV", "Belaas": "IV" },
    "Naama": { "*": "II", "El Biod": "I", "Kasdir": "I", "Makman Ben Ammar": "I" },
    "Ain Temouchent": { "*": "V", "Aghlal": "IV", "Aoubellil": "IV", "Hassasna": "IV", "Oued Berkeche": "IV" },
    "Ghardaia": "I",
    "Relizane": { "*": "VI", "Ouled Yaich": "V", "Zemmora": "V", "Sidi M’Hamed Benaouda": "V", "Dar Ben Abdellah": "V", "Souk El Had": "V", "Ammi Moussa": "V", "Aïn Tarek": "IV", "El Hassi": "IV", "Had Echkalla": "IV", "Mendes": "IV", "Oued Essalem": "IV", "Ramka": "IV", "Sidi Lazreg": "IV" },
    "Timimoun": "0",
    "Bordj Badji Mokhtar": "0",
    "Ouled Djellal": "II",
    "Beni Abbes": "0",
    "In Salah": "0",
    "In Guezzam": "0",
    "Touggourt": "I",
    "Djanet": "0",
    "El Mghair": "I",
    "El Meniaa": "0"
  };

  // Tableau 3.2 — coefficient d'accélération de zone (rocher, Tr = 475 ans)
  var ZONE_A = { 'I': 0.07, 'II': 0.10, 'III': 0.15, 'IV': 0.20, 'V': 0.25, 'VI': 0.30 };

  // Colours of Figure 3.1 (carte de zonage 2024)
  var ZONE_INFO = {
    '0':   { label: 'Sismicité très faible',      color: '#eef1f4', text: '#000000' },
    'I':   { label: 'Sismicité faible',           color: '#c3d1b7', text: '#000000' },
    'II':  { label: 'Sismicité faible à moyenne', color: '#d7f00f', text: '#000000' },
    'III': { label: 'Sismicité moyenne',          color: '#f2c418', text: '#000000' },
    'IV':  { label: 'Sismicité moyenne à élevée', color: '#f78b1f', text: '#000000' },
    'V':   { label: 'Sismicité élevée',           color: '#d7191c', text: '#ffffff' },
    'VI':  { label: 'Sismicité élevée',           color: '#7b1c1c', text: '#ffffff' }
  };

  // § 3.4 — groupes d'importance, Tableau 3.10 — coefficient d'importance I
  var USAGE_GROUPS = [
    { id: '1A', I: 1.40, label: "Bâtiments d'importance vitale" },
    { id: '1B', I: 1.20, label: 'Bâtiments de grande importance' },
    { id: '2',  I: 1.00, label: "Bâtiments d'importance moyenne" },
    { id: '3',  I: 0.80, label: 'Bâtiments de faible importance' }
  ];

  // Tableaux 3.3 (type 1 : zones IV, V, VI) et 3.4 (type 2 : zones I, II, III)
  var SITES = [
    { id: 'S1', label: 'S1 : Site rocheux' },
    { id: 'S2', label: 'S2 : Site ferme' },
    { id: 'S3', label: 'S3 : Site meuble' },
    { id: 'S4', label: 'S4 : Site très meuble' },
    { id: 'SS', label: 'SS : Investigations / étude spécifique' }
  ];
  var SPECTRUM = {
    1: { S1: { S: 1.00, T1: 0.10, T2: 0.40, T3: 2.0 },
         S2: { S: 1.20, T1: 0.10, T2: 0.50, T3: 2.0 },
         S3: { S: 1.30, T1: 0.15, T2: 0.60, T3: 2.0 },
         S4: { S: 1.35, T1: 0.15, T2: 0.70, T3: 2.0 } },
    2: { S1: { S: 1.00, T1: 0.05, T2: 0.25, T3: 1.2 },
         S2: { S: 1.30, T1: 0.05, T2: 0.30, T3: 1.2 },
         S3: { S: 1.55, T1: 0.10, T2: 0.40, T3: 1.2 },
         S4: { S: 1.80, T1: 0.10, T2: 0.50, T3: 1.2 } }
  };
  // Tableaux 3.7 / 3.8 — spectre vertical (Av/A, T1, T2, T3, α)
  var SPECTRUM_V = {
    1: { AvA: 0.90, alpha: 0.6, T1: 0.05, T3: 1.0, T2: { S1: 0.20, S2: 0.30, S3: 0.40, S4: 0.50 } },
    2: { AvA: 0.55, alpha: 0.8, T1: 0.05, T3: 1.0, T2: { S1: 0.15, S2: 0.20, S3: 0.25, S4: 0.30 } }
  };

  // Tableau 3.17 — coefficient de comportement R ; w = catégorie de pondération (a, b, c)
  var R_SYSTEMS = [
    { group: 'Béton armé', drift: 'ba', items: [
      { cat: '1',   R: 5.5, w: 'a', label: 'Système à ossature' },
      { cat: '2',   R: 5.5, w: 'a', label: 'Système à contreventement mixte, équivalent à une ossature' },
      { cat: '3',   R: 3.5, w: 'a', label: 'Ossature ou mixte équivalent à ossature avec remplissage en maçonnerie rigide' },
      { cat: '4',   R: 4.5, w: 'b', label: 'Système à contreventement mixte, équivalent à des voiles', redundancy: true },
      { cat: '5',   R: 4.5, w: 'b', label: 'Système de contreventement constitué par des voiles', redundancy: true },
      { cat: '6',   R: 3,   w: 'b', label: 'Système à ossature à noyau ou à effet noyau' },
      { cat: '7',   R: 3,   w: 'b', label: 'Système fonctionnant en console verticale à masses réparties prédominantes' },
      { cat: '8',   R: 2,   w: 'c', label: 'Système en pendule inversé' },
      { cat: '9',   R: 1.5, w: 'c', label: 'Système de voiles de grandes dimensions en béton peu armé' }
    ]},
    { group: 'Acier', drift: 'acier', items: [
      { cat: '10',  R: 6.5, w: 'a', label: 'Ossatures en portiques sans remplissage ou avec remplissage isolé' },
      { cat: '11',  R: 3,   w: 'a', label: 'Ossature en portiques avec remplissages maçonnerie rigide' },
      { cat: '12a', R: 4,   w: 'b', label: 'Ossature avec palées de contreventement à barres centrées en X' },
      { cat: '12b', R: 2.5, w: 'b', label: 'Ossature avec palées de contreventement à barres centrées en V' },
      { cat: '13a', R: 4.5, w: 'b', label: 'Ossature en portiques avec palées à barres centrées en X' },
      { cat: '13b', R: 3.5, w: 'b', label: 'Ossature en portiques avec palées à barres centrées en V' },
      { cat: '14',  R: 2,   w: 'b', label: 'Système en pendule inversé' }
    ]},
    { group: 'Profilés formés à froid (PAF)', drift: 'paf', items: [
      { cat: '15',  R: 2,   w: 'b', label: 'Système de contreventement en panneaux en PAF' },
      { cat: '16',  R: 1.5, w: 'c', label: 'Système de contreventement en PAF, en diagonales tendues' }
    ]},
    { group: 'Maçonnerie', drift: 'maconnerie', items: [
      { cat: '17',  R: 2.5, w: 'b', label: 'Structures en maçonnerie porteuse chaînée' }
    ]},
    { group: 'Bois', drift: 'bois', items: [
      { cat: '18',  R: 1.5, w: 'c', label: 'Consoles ; poutres à joints cantilevers' },
      { cat: '19',  R: 1.5, w: 'c', label: 'Poutres, arcs à deux ou trois articulations, treillis assemblés par connecteurs à dents' },
      { cat: '20',  R: 2,   w: 'b', label: 'Voiles en ossature et diaphragmes collés (clous, boulons), treillis brochés et boulonnés, ossatures avec remplissage non porteur' },
      { cat: '21',  R: 2.5, w: 'b', label: 'Portique hyperstatique avec assemblages boulonnés et brochés, treillis avec assemblages cloués' }
    ]},
    { group: 'Autres structures', drift: 'acier', items: [
      { cat: '22',  R: 2,   w: 'b', label: 'Ossature métallique avec contreventement par diaphragme' },
      { cat: '23',  R: 2.5, w: 'b', label: 'Ossature métallique avec contreventement par noyau ou à effet noyau en béton armé' },
      { cat: '24',  R: 3.5, w: 'b', label: 'Ossature métallique avec contreventement par voiles en béton armé' },
      { cat: '25',  R: 2.5, w: 'b', label: 'Ossature métallique, contreventement mixte : noyau en béton armé et palées métalliques en périphérie' },
      { cat: '26',  R: 3.5, w: 'b', label: 'Ossature métallique, contreventement mixte : noyau en béton armé et portiques métalliques en périphérie' }
    ]}
  ];

  // Tableau 3.18 — pondérations Pq du facteur de qualité QF, par catégorie
  var QF_CRITERIA = {
    a: [
      { id: 'plan', pq: 0.05, label: 'Régularité en plan (§ 3.7.1 a)' },
      { id: 'elev', pq: 0.20, label: 'Régularité en élévation (§ 3.7.1 b)' },
      { id: 'niv',  pq: 0.20, label: 'Conditions minimales sur le nombre de niveaux (≥ 2 niveaux)' },
      { id: 'trav', pq: 0.10, label: 'Conditions minimales sur les travées (≥ 3 travées à chaque niveau)' }
    ],
    b: [
      { id: 'plan', pq: 0.05, label: 'Régularité en plan (§ 3.7.1 a)' },
      { id: 'elev', pq: 0.20, label: 'Régularité en élévation (§ 3.7.1 b)' },
      { id: 'red',  pq: 0.05, label: 'Redondance en plan (≥ 2 files de voiles par direction — systèmes 4 et 5)', onlyRedundancy: true }
    ],
    c: []
  };

  // Tableau 4.3 — coefficient CT
  var CT_SYSTEMS = [
    { ct: 0.075, label: 'Ossatures spatiales en béton armé sans remplissage en maçonnerie' },
    { ct: 0.085, label: 'Portiques spatiaux en acier sans remplissage en maçonnerie' },
    { ct: 0.050, label: 'Ossature en portiques en béton armé ou en acier avec remplissage en maçonnerie' },
    { ct: 0.050, label: 'Autres types de structures' }
  ];

  // Tableau 5.2 — déplacements inter-étages limites (× hk), νA = 0.5
  var DRIFT = {
    acier:      { ratio: 0.0100, label: 'Bâtiments en acier' },
    ba:         { ratio: 0.0075, label: 'Bâtiments en béton armé' },
    paf:        { ratio: 0.0050, label: 'Bâtiments en PAF' },
    bois:       { ratio: 0.0075, label: 'Bâtiments en bois' },
    maconnerie: { ratio: 0.0050, label: 'Bâtiments en maçonnerie chaînée' }
  };
  var NU_A = 0.5;

  // Tableau 4.1 — limites de la méthode statique équivalente (bâtiment irrégulier)
  // [niveaux, hauteur m] ; null = pas de limitation
  var STATIC_LIMITS = {
    'I':   { '1A': null, '1B': null, '2': null, '3': null },
    'II':  { '1A': null, '1B': null, '2': null, '3': null },
    'III': { '1A': [3, 11], '1B': [5, 17], '2': [7, 23], '3': null },
    'IV':  { '1A': [3, 11], '1B': [5, 17], '2': [7, 23], '3': null },
    'V':   { '1A': [2, 8], '1B': [3, 11], '2': [5, 17], '3': [5, 17] },
    'VI':  { '1A': [2, 8], '1B': [3, 11], '2': [5, 17], '3': [5, 17] }
  };

  var DATA24 = {
    ZONING: ZONING, ZONE_A: ZONE_A, ZONE_INFO: ZONE_INFO, USAGE_GROUPS: USAGE_GROUPS,
    SITES: SITES, SPECTRUM: SPECTRUM, SPECTRUM_V: SPECTRUM_V, R_SYSTEMS: R_SYSTEMS,
    QF_CRITERIA: QF_CRITERIA, CT_SYSTEMS: CT_SYSTEMS, DRIFT: DRIFT, NU_A: NU_A,
    STATIC_LIMITS: STATIC_LIMITS, NU_LIMIT: 0.35
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA24;
  else root.SISMO_DATA_2024 = DATA24;
})(typeof globalThis !== 'undefined' ? globalThis : this);
