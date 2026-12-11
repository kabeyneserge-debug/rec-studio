// ============================================================================
// REC STUDIO — Données techniques (séparées de l'interface)
// Chaque catalogue est un tableau d'objets : ajouter un modèle = ajouter une
// entrée, sans toucher au reste de l'application. Les champs marqués dans
// `verify` doivent être confirmés sur la documentation officielle du fabricant
// (les mises à jour firmware peuvent modifier codecs, profils et cadences).
// ============================================================================

export const SENSORS = {
  'FF':    { label: 'Plein format 24×36', w: 35.9, h: 24.0, crop: 1.0 },
  'APS-C Sony': { label: 'APS-C (Sony)', w: 23.5, h: 15.6, crop: 1.5 },
  'APS-C Canon': { label: 'APS-C (Canon)', w: 22.3, h: 14.9, crop: 1.6 },
  'S35 C70': { label: 'Super 35 (DGO)', w: 26.2, h: 13.8, crop: 1.37 },
};

const SONY_MENU_NEW = ['Prise de vue (paramètres image, fichier, enregistrement)', 'Exposition / Couleur (ISO, mesure, balance des blancs, profils d\'image)', 'Mise au point (AF, suivi, reconnaissance de sujet)', 'Lecture', 'Réseau', 'Configuration (cartes, batterie, affichage)', 'Mon Menu'];
const SONY_MENU_OLD = ['Réglages caméra 1 (qualité, mode d\'entraînement, AF)', 'Réglages caméra 2 (vidéo, audio, profils d\'image, zébras)', 'Réseau', 'Lecture', 'Réglages (carte, alimentation, système)', 'Mon Menu'];
const CANON_MENU = ['Prise de vue — rouge (qualité, exposition, vidéo, Canon Log)', 'AF — violet (mode AF, détection de sujet)', 'Lecture — bleu', 'Réseau — vert-bleu', 'Configuration — jaune (carte, langue, affichage)', 'Fonctions personnalisées — orange', 'My Menu — vert'];
const CINEMA_MENU = ['Menu Cinema EOS (mode vidéo) : Configuration caméra, Configuration audio, Configuration système, Moniteur, Enregistrement/Support', 'Écran d\'accueil tactile pour ISO/Gain, vitesse/angle, ND, balance des blancs'];

const SONY_CONTROLS = [
  { k: 'mode', name: 'Sélecteur de mode / bouton Photo-Vidéo', desc: 'Choisit entre photo, vidéo et ralenti/accéléré (S&Q). En vidéo, utilisez le mode M ou un mode Exposition manuelle pour fixer vitesse, ouverture et ISO.' },
  { k: 'rec', name: 'Bouton REC (MOVIE)', desc: 'Démarre et arrête l\'enregistrement. Un cadre rouge s\'affiche à l\'écran pendant l\'enregistrement.' },
  { k: 'dialF', name: 'Molette(s) de commande', desc: 'Selon le modèle : molette avant, arrière et/ou molette sur la croix directionnelle. On y attribue en général ouverture et vitesse.' },
  { k: 'fn', name: 'Bouton Fn', desc: 'Ouvre le menu rapide : ISO, balance des blancs, mode AF, profil d\'image, format de fichier.' },
  { k: 'c', name: 'Touches personnalisables (C1, C2…)', desc: 'Attribuez-y les zébras, la loupe de mise au point ou la reconnaissance du visage.' },
  { k: 'menu', name: 'Bouton MENU', desc: 'Accès complet aux réglages. Voir la structure des menus ci-dessous.' },
  { k: 'audio', name: 'Prises audio', desc: 'Entrée micro jack 3,5 mm, et prise casque selon le modèle (voir la section Connexions).' },
];
const CANON_CONTROLS = [
  { k: 'mode', name: 'Molette de mode / commutateur Photo-Vidéo', desc: 'Selon le modèle, une molette de mode ou un commutateur photo/vidéo. En vidéo, choisissez « M » (exposition manuelle vidéo) pour contrôler vitesse, ouverture et ISO.' },
  { k: 'rec', name: 'Touche d\'enregistrement vidéo', desc: 'Point rouge : démarre et arrête la vidéo.' },
  { k: 'dialF', name: 'Molettes principale et secondaire', desc: 'Molette principale près du déclencheur, molette arrière ou bague de contrôle de l\'objectif RF selon le modèle.' },
  { k: 'fn', name: 'Touche Q (Contrôle rapide)', desc: 'Menu rapide : qualité vidéo, AF, balance des blancs, style d\'image.' },
  { k: 'c', name: 'Touches personnalisables (M-Fn, AF-ON…)', desc: 'Attribuez-y l\'ISO, la loupe ou le changement de mode AF.' },
  { k: 'menu', name: 'Touche MENU', desc: 'Menus par onglets colorés (voir ci-dessous).' },
  { k: 'audio', name: 'Prises audio', desc: 'Entrée micro 3,5 mm et prise casque selon le modèle.' },
];

// ---------------------------------------------------------------------------
// CAMÉRAS
// ---------------------------------------------------------------------------
export const CAMERAS = [
  {
    id: 'sony-zve10', brand: 'Sony', name: 'ZV-E10', year: 2021, mount: 'Sony E', sensor: 'APS-C Sony', mp: 24.2,
    family: 'vlog', ibis: false, iso: '100 – 32 000 (vidéo)', shutter: '1/4000 – 30 s (mécanique)',
    af: 'AF hybride à détection de phase, suivi en temps réel, AF œil (humain, animal en photo)',
    wb: 'Auto, préréglages, température manuelle (2 500 – 9 900 K), balance personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25p', crop: 1.0, note: 'Lecture du capteur complet (suréchantillonné)' },
      { res: '4K UHD 3840×2160', fps: '29.97p', crop: 1.23, note: 'Recadrage supplémentaire d\'environ 1,23×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'Neutre', 'HLG', 'S-Log2', 'S-Log3', 'Cine1–4'],
    bit: '8 bits 4:2:0', codecs: ['XAVC S (H.264) — MP4'], raw: false,
    audio: { mic: true, hp: false, xlr: false, shoe: 'Griffe Multi Interface (audio numérique avec micros compatibles)', note: 'Pas de prise casque : contrôle des niveaux à l\'écran uniquement.' },
    limits: ['Pas de stabilisation capteur (stabilisation électronique « Active » avec recadrage)', 'Pas de prise casque', 'Effet rolling shutter visible en mouvements rapides', 'Enregistrement 8 bits seulement : marge d\'étalonnage limitée en S-Log'],
    menus: SONY_MENU_OLD, controls: SONY_CONTROLS, battery: 'NP-FW50', media: '1 × SD (UHS-I)',
    verify: ['Limite de durée d\'enregistrement et surchauffe selon firmware'],
  },
  {
    id: 'sony-zve10ii', brand: 'Sony', name: 'ZV-E10 II', year: 2024, mount: 'Sony E', sensor: 'APS-C Sony', mp: 26,
    family: 'vlog', ibis: false, iso: '100 – 32 000 (vidéo)', shutter: '1/4000 – 30 s',
    af: 'AF hybride, reconnaissance de sujet (humain, animal, oiseau…), suivi en temps réel',
    wb: 'Auto, préréglages, température manuelle, balance personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25 / 29.97p', crop: 1.0, note: 'Suréchantillonné depuis 5,6K' },
      { res: '4K UHD 3840×2160', fps: '50 / 59.94p', crop: 1.1, note: 'Léger recadrage ≈ 1,1×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'S-Cinetone', 'HLG', 'S-Log3', 'Looks créatifs'],
    bit: '10 bits 4:2:2 (ou 8 bits 4:2:0)', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe Multi Interface (audio numérique)', note: 'Prise casque présente : monitoring possible.' },
    limits: ['Pas de stabilisation capteur', 'Pas de viseur', 'Recadrage en 4K 50/60p'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: '1 × SD (UHS-II)',
    verify: ['Présence de l\'All-Intra (XAVC S-I) selon firmware', 'Import de LUT utilisateur'],
  },
  {
    id: 'sony-a6400', brand: 'Sony', name: 'A6400', year: 2019, mount: 'Sony E', sensor: 'APS-C Sony', mp: 24.2,
    family: 'hybride', ibis: false, iso: '100 – 32 000 (vidéo)', shutter: '1/4000 – 30 s',
    af: 'AF hybride 425 points, suivi en temps réel, AF œil',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25p', crop: 1.0, note: 'Lecture complète suréchantillonnée' },
      { res: '4K UHD 3840×2160', fps: '29.97p', crop: 1.2, note: 'Recadrage ≈ 1,2×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'Neutre', 'HLG', 'S-Log2', 'S-Log3', 'Cine1–4'],
    bit: '8 bits 4:2:0', codecs: ['XAVC S (H.264)'], raw: false,
    audio: { mic: true, hp: false, xlr: false, shoe: 'Griffe Multi Interface', note: 'Pas de prise casque.' },
    limits: ['Pas de stabilisation capteur', 'Pas de prise casque', '8 bits seulement', 'Écran orientable vers le haut (gêne avec un micro sur la griffe)'],
    menus: SONY_MENU_OLD, controls: SONY_CONTROLS, battery: 'NP-FW50', media: '1 × SD (UHS-I)',
    verify: ['Limite de durée d\'enregistrement selon région/firmware'],
  },
  {
    id: 'sony-a6700', brand: 'Sony', name: 'A6700', year: 2023, mount: 'Sony E', sensor: 'APS-C Sony', mp: 26,
    family: 'hybride', ibis: true, iso: '100 – 32 000 (vidéo)', shutter: '1/4000 – 30 s',
    af: 'AF hybride 759 points, reconnaissance de sujet par IA',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25 / 29.97 / 50 / 59.94p', crop: 1.0, note: 'Suréchantillonné depuis 6K' },
      { res: '4K UHD 3840×2160', fps: '100 / 119.88p', crop: 1.58, note: 'Recadrage ≈ 1,58×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 200/240p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'S-Cinetone', 'HLG', 'S-Log3', 'Looks créatifs', 'LUT utilisateur'],
    bit: '10 bits 4:2:2 (ou 8 bits 4:2:0)', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)', 'XAVC S-I (All-Intra)'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe Multi Interface (audio numérique, ex. adaptateur XLR Sony)', note: 'Entrée micro + casque.' },
    limits: ['Recadrage important en 4K 120p', 'Batterie : prévoir des NP-FZ100 de rechange pour les longs tournages'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: '1 × SD (UHS-II)',
    verify: [],
  },
  {
    id: 'sony-a7iii', logIso: '800 minimum en S-Log (valeur imposée par le boîtier)', brand: 'Sony', name: 'A7 III', year: 2018, mount: 'Sony E', sensor: 'FF', mp: 24.2,
    family: 'hybride', ibis: true, iso: '100 – 51 200 (étendu 50 – 204 800 en photo)', shutter: '1/8000 – 30 s',
    af: 'AF hybride 693 points, AF œil',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25p', crop: 1.0, note: 'Pleine largeur suréchantillonnée 6K' },
      { res: '4K UHD 3840×2160', fps: '29.97p', crop: 1.2, note: 'Recadrage ≈ 1,2×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'Neutre', 'HLG', 'S-Log2', 'S-Log3', 'Cine1–4'],
    bit: '8 bits 4:2:0', codecs: ['XAVC S (H.264)'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe Multi Interface', note: 'Entrée micro + casque.' },
    limits: ['8 bits : S-Log à exposer avec soin', 'Écran simplement inclinable (pas orientable vers l\'avant)'],
    menus: SONY_MENU_OLD, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: '2 × SD (dont 1 UHS-II)',
    verify: [],
  },
  {
    id: 'sony-a7iv', brand: 'Sony', name: 'A7 IV', year: 2021, mount: 'Sony E', sensor: 'FF', mp: 33,
    family: 'hybride', ibis: true, iso: '100 – 51 200 (vidéo)', shutter: '1/8000 – 30 s',
    af: 'AF hybride 759 points, suivi en temps réel, AF œil (humain, animal, oiseau)',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25 / 29.97p', crop: 1.0, note: 'Pleine largeur suréchantillonnée 7K' },
      { res: '4K UHD 3840×2160', fps: '50 / 59.94p', crop: 1.5, note: 'Mode Super 35 (≈ 1,5×)' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'S-Cinetone', 'HLG', 'S-Log3', 'Looks créatifs', 'LUT utilisateur'],
    bit: '10 bits 4:2:2 (ou 8 bits 4:2:0)', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)', 'XAVC S-I (All-Intra)'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe Multi Interface (audio numérique)', note: 'Entrée micro + casque.' },
    limits: ['4K 60p uniquement en mode Super 35', 'Rolling shutter marqué en pleine largeur'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: 'CFexpress Type A / SD + SD',
    verify: [],
  },
  {
    id: 'sony-a7siii', logIso: '640 minimum en S-Log3 (ISO de base basse)', brand: 'Sony', name: 'A7S III', year: 2020, mount: 'Sony E', sensor: 'FF', mp: 12.1,
    family: 'cinema', ibis: true, iso: '80 – 102 400 (étendu 40 – 409 600)', shutter: '1/8000 – 30 s',
    af: 'AF hybride 759 points, AF œil en vidéo',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Pleine largeur, lecture complète' },
      { res: '4K UHD 3840×2160', fps: '100 / 119.88p', crop: 1.1, note: 'Léger recadrage ≈ 1,1×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 200/240p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Standard', 'S-Cinetone', 'HLG', 'S-Log3'],
    bit: '10 bits 4:2:2', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)', 'XAVC S-I (All-Intra)', 'RAW 16 bits via HDMI vers enregistreur externe'], raw: 'externe',
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe Multi Interface (ex. XLR-K3M)', note: 'Entrée micro + casque.' },
    limits: ['12 Mpx : peu adapté à la photo très recadrée', 'RAW uniquement via enregistreur externe'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: '2 × CFexpress A / SD', hdmi: 'HDMI pleine taille',
    verify: ['Liste exacte des profils après mises à jour firmware'],
  },
  {
    id: 'sony-fx30', logIso: 'ISO de base 800 ou 2 500 en S-Log3 (mode Cine EI)', brand: 'Sony', name: 'FX30', year: 2022, mount: 'Sony E', sensor: 'APS-C Sony', mp: 26,
    family: 'cinema', ibis: true, iso: '100 – 32 000 ; ISO de base 800 / 2 500 en S-Log3 (Cine EI)', shutter: 'Vitesse ou angle d\'obturation',
    af: 'AF hybride, suivi et AF œil',
    wb: 'Auto, préréglages, température manuelle',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Suréchantillonné depuis 6K' },
      { res: '4K UHD 3840×2160', fps: '100 / 119.88p', crop: 1.6, note: 'Recadrage ≈ 1,6×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 200/240p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['S-Cinetone', 'S-Log3', 'HLG', 'Cine EI', 'LUT utilisateur'],
    bit: '10 bits 4:2:2', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)', 'XAVC S-I (All-Intra)', 'RAW 16 bits via HDMI (enregistreur externe)'], raw: 'externe',
    audio: { mic: true, hp: true, xlr: 'poignée XLR (fournie avec la version ILME-FX30, absente du boîtier FX30B)', shoe: 'Griffe Multi Interface', note: 'Deux entrées XLR avec la poignée.' },
    limits: ['Pas de viseur', 'Pas d\'obturateur mécanique (photo limitée)', 'Recadrage en 4K 120p'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: 'CFexpress A / SD + SD',
    verify: [],
  },
  {
    id: 'sony-fx3', logIso: 'ISO de base 800 ou 12 800 en Cine EI ; 640 minimum en mode Flexible ISO', brand: 'Sony', name: 'FX3', year: 2021, mount: 'Sony E', sensor: 'FF', mp: 12.1,
    family: 'cinema', ibis: true, iso: '80 – 102 400 ; ISO de base 800 / 12 800 en S-Log3 (Cine EI)', shutter: 'Vitesse ou angle d\'obturation',
    af: 'AF hybride, AF œil en vidéo',
    wb: 'Auto, préréglages, température manuelle',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Pleine largeur' },
      { res: '4K UHD 3840×2160', fps: '100 / 119.88p', crop: 1.1, note: 'Léger recadrage ≈ 1,1×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 200/240p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['S-Cinetone', 'S-Log3', 'HLG', 'Cine EI', 'LUT utilisateur'],
    bit: '10 bits 4:2:2', codecs: ['XAVC HS (H.265)', 'XAVC S (H.264)', 'XAVC S-I (All-Intra)', 'RAW 16 bits via HDMI (externe)'], raw: 'externe',
    audio: { mic: true, hp: true, xlr: 'poignée XLR fournie (2 entrées XLR/TRS)', shoe: 'Griffe Multi Interface', note: 'Ventilateur intégré pour les longues prises.' },
    limits: ['Pas de viseur', '12 Mpx', 'Pas d\'obturateur mécanique'],
    menus: SONY_MENU_NEW, controls: SONY_CONTROLS, battery: 'NP-FZ100', media: '2 × CFexpress A / SD', hdmi: 'HDMI pleine taille',
    verify: [],
  },
  // ---------------------------------------------------------------- CANON
  {
    id: 'canon-r50', brand: 'Canon', name: 'EOS R50', year: 2023, mount: 'Canon RF', sensor: 'APS-C Canon', mp: 24.2,
    family: 'vlog', ibis: false, iso: '100 – 25 600 (vidéo 4K, selon mode)', shutter: '1/4000 – 30 s',
    af: 'Dual Pixel CMOS AF II, détection œil/visage/corps',
    wb: 'Auto (ambiance/blanc), préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25 / 29.97p', crop: 1.0, note: 'Suréchantillonné depuis 6K' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti (sans son)' },
    ],
    profiles: ['Styles d\'image (Standard, Neutre, Fidèle…)', 'HDR PQ (10 bits)'],
    bit: '8 bits 4:2:0 (10 bits en HDR PQ)', codecs: ['MP4 H.264', 'MP4 H.265 (HDR PQ)'], raw: false,
    audio: { mic: true, hp: false, xlr: false, shoe: 'Griffe multifonction (audio numérique avec micros compatibles)', note: 'Pas de prise casque.' },
    limits: ['Pas de Canon Log', 'Pas de stabilisation capteur (stabilisation numérique avec recadrage)', 'Pas de prise casque'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E17', media: '1 × SD (UHS-I)',
    verify: ['Plage ISO vidéo exacte par résolution'],
  },
  {
    id: 'canon-r10', brand: 'Canon', name: 'EOS R10', year: 2022, mount: 'Canon RF', sensor: 'APS-C Canon', mp: 24.2,
    family: 'hybride', ibis: false, iso: '100 – 25 600 (vidéo 4K, selon mode)', shutter: '1/4000 méca. – 1/16000 élec.',
    af: 'Dual Pixel CMOS AF II, détection sujet',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 / 25 / 29.97p', crop: 1.0, note: 'Suréchantillonné depuis 6K (mode « Fine »)' },
      { res: '4K UHD 3840×2160', fps: '50 / 59.94p', crop: 1.56, note: 'Recadrage supplémentaire ≈ 1,56×' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Styles d\'image', 'HDR PQ (10 bits)'],
    bit: '8 bits 4:2:0 (10 bits 4:2:2 en HDR PQ)', codecs: ['MP4 H.264', 'MP4 H.265 (HDR PQ)'], raw: false,
    audio: { mic: true, hp: false, xlr: false, shoe: 'Griffe multifonction', note: 'Pas de prise casque.' },
    limits: ['Pas de Canon Log', 'Pas de stabilisation capteur', 'Pas de prise casque'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E17', media: '1 × SD (UHS-II)',
    verify: ['Valeur exacte du recadrage en 4K 60p'],
  },
  {
    id: 'canon-r7', logIso: '800 en C-Log3 (les valeurs inférieures sont des ISO étendues « L »)', brand: 'Canon', name: 'EOS R7', year: 2022, mount: 'Canon RF', sensor: 'APS-C Canon', mp: 32.5,
    family: 'hybride', ibis: true, iso: '100 – 25 600 (vidéo)', shutter: '1/8000 – 30 s',
    af: 'Dual Pixel CMOS AF II, détection sujet',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Pleine largeur ; mode 4K « Fine » suréchantillonné jusqu\'à 30p' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 100/120p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Styles d\'image', 'C-Log3', 'HDR PQ'],
    bit: '10 bits 4:2:2 (C-Log3 / HDR PQ) ou 8 bits 4:2:0', codecs: ['MP4 H.264', 'MP4 H.265'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe multifonction (ex. adaptateur XLR Canon)', note: 'Entrée micro + casque.' },
    limits: ['Rolling shutter marqué en 4K Fine'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E6NH', media: '2 × SD (UHS-II)',
    verify: [],
  },
  {
    id: 'canon-r8', logIso: '800 en C-Log3 (les valeurs inférieures sont des ISO étendues « L »)', brand: 'Canon', name: 'EOS R8', year: 2023, mount: 'Canon RF', sensor: 'FF', mp: 24.2,
    family: 'hybride', ibis: false, iso: '100 – 25 600 (vidéo, selon mode)', shutter: '1/4000 (1er rideau électronique) – 1/16000 élec.',
    af: 'Dual Pixel CMOS AF II, détection sujet',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Suréchantillonné depuis 6K' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 150/180p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Styles d\'image', 'C-Log3', 'HDR PQ'],
    bit: '10 bits 4:2:2 (C-Log3 / HDR PQ) ou 8 bits', codecs: ['MP4 H.264', 'MP4 H.265'], raw: false,
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe multifonction', note: 'Entrée micro + casque.' },
    limits: ['Pas de stabilisation capteur', 'Batterie LP-E17 de faible capacité', 'Un seul emplacement SD'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E17', media: '1 × SD (UHS-II)',
    verify: [],
  },
  {
    id: 'canon-r6ii', logIso: '800 en C-Log3 (les valeurs inférieures sont des ISO étendues « L »)', brand: 'Canon', name: 'EOS R6 Mark II', year: 2022, mount: 'Canon RF', sensor: 'FF', mp: 24.2,
    family: 'hybride', ibis: true, iso: '100 – 25 600 (vidéo, selon mode)', shutter: '1/8000 – 30 s',
    af: 'Dual Pixel CMOS AF II, détection sujet',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '4K UHD 3840×2160', fps: '23.98 → 59.94p', crop: 1.0, note: 'Suréchantillonné depuis 6K' },
      { res: 'Full HD 1920×1080', fps: 'jusqu\'à 150/180p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Styles d\'image', 'C-Log3', 'HDR PQ'],
    bit: '10 bits 4:2:2', codecs: ['MP4 H.264', 'MP4 H.265', 'ProRes RAW via HDMI (enregistreur Atomos)'], raw: 'externe',
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe multifonction', note: 'Entrée micro + casque.' },
    limits: ['RAW uniquement en externe'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E6NH', media: '2 × SD (UHS-II)',
    verify: [],
  },
  {
    id: 'canon-r5', logIso: '800 en C-Log3 (les valeurs inférieures sont des ISO étendues « L »)', brand: 'Canon', name: 'EOS R5', year: 2020, mount: 'Canon RF', sensor: 'FF', mp: 45,
    family: 'hybride', ibis: true, iso: '100 – 51 200 (photo)', shutter: '1/8000 – 30 s',
    af: 'Dual Pixel CMOS AF II, détection œil/visage/corps/animaux',
    wb: 'Auto, préréglages, température manuelle, personnalisée',
    video: [
      { res: '8K DCI 8192×4320', fps: 'jusqu\'à 29.97p', crop: 1.0, note: 'RAW interne 12 bits ou H.265' },
      { res: '4K DCI/UHD', fps: 'jusqu\'à 119.88p', crop: 1.0, note: 'Ralenti' },
    ],
    profiles: ['Styles d\'image', 'C-Log', 'C-Log3 (firmware)', 'HDR PQ'],
    bit: '10 bits 4:2:2 (H.265) ; RAW 12 bits', codecs: ['Canon RAW (CRM)', 'MP4 H.265', 'MP4 H.264'], raw: 'interne',
    audio: { mic: true, hp: true, xlr: false, shoe: 'Griffe multifonction', note: 'Entrée micro + casque.' },
    limits: ['Limites de durée liées à la chauffe en 8K et 4K HQ', 'Nécessite des cartes CFexpress B rapides'],
    menus: CANON_MENU, controls: CANON_CONTROLS, battery: 'LP-E6NH', media: 'CFexpress B + SD',
    verify: ['Durées d\'enregistrement après mises à jour firmware'],
  },
  {
    id: 'canon-r5c', logIso: 'ISO de base 800 en C-Log2 / C-Log3', brand: 'Canon', name: 'EOS R5 C', year: 2022, mount: 'Canon RF', sensor: 'FF', mp: 45,
    family: 'cinema', ibis: false, iso: 'Gain/ISO via menu Cinema EOS', shutter: 'Vitesse ou angle d\'obturation',
    af: 'Dual Pixel CMOS AF',
    wb: 'Auto, préréglages, température manuelle',
    video: [
      { res: '8K DCI 8192×4320', fps: 'jusqu\'à 29.97p (59.94p sur alimentation externe)', crop: 1.0, note: 'Cinema RAW Light' },
      { res: '4K DCI/UHD', fps: 'jusqu\'à 119.88p', crop: 1.0, note: '' },
    ],
    profiles: ['BT.709', 'C-Log2', 'C-Log3', 'HDR PQ/HLG', 'LUT'],
    bit: 'RAW 12 bits ; XF-AVC 10 bits 4:2:2', codecs: ['Cinema RAW Light', 'XF-AVC', 'MP4 H.265/H.264'], raw: 'interne',
    audio: { mic: true, hp: true, xlr: 'via poignée/adaptateur (non intégré au boîtier)', shoe: 'Griffe multifonction', note: 'Ventilateur intégré, timecode.' },
    limits: ['Pas de stabilisation capteur', '8K 60p uniquement sur alimentation externe', 'Deux systèmes : photo (menus EOS) / vidéo (menus Cinema EOS)'],
    menus: CINEMA_MENU, controls: CANON_CONTROLS, battery: 'LP-E6NH', media: 'CFexpress B + SD',
    verify: ['Conditions d\'alimentation pour 8K 60p'],
  },
  {
    id: 'canon-c70', logIso: 'ISO de base 800 en C-Log2 / C-Log3', brand: 'Canon', name: 'EOS C70', year: 2020, mount: 'Canon RF', sensor: 'S35 C70', mp: 9.6,
    family: 'cinema', ibis: false, iso: 'ISO/Gain, double gain de sortie (DGO)', shutter: 'Vitesse ou angle d\'obturation',
    af: 'Dual Pixel CMOS AF',
    wb: 'Auto, préréglages, température manuelle',
    video: [
      { res: '4K DCI/UHD', fps: 'jusqu\'à 119.88p', crop: 1.0, note: 'Capteur Super 35 DGO' },
      { res: '2K/Full HD', fps: 'jusqu\'à 180p (mode recadré)', crop: 1.0, note: '' },
    ],
    profiles: ['BT.709', 'C-Log2', 'C-Log3', 'PQ/HLG', 'LUT'],
    bit: 'XF-AVC 10 bits 4:2:2 ; Cinema RAW Light (firmware)', codecs: ['XF-AVC', 'MP4 H.265/H.264', 'Cinema RAW Light'], raw: 'interne',
    audio: { mic: true, hp: true, xlr: '2 entrées mini-XLR intégrées', shoe: 'Griffe', note: 'Filtres ND intégrés (2, 4, 6 ; 8 et 10 en mode étendu).' },
    limits: ['Pas de stabilisation capteur', 'Pas de viseur', 'Objectifs RF-S : couverture du capteur S35 à vérifier'],
    menus: CINEMA_MENU, controls: CANON_CONTROLS, battery: 'BP-A30 / BP-A60', media: '2 × SD (UHS-II)',
    verify: ['Compatibilité RF-S et vignettage', 'Cadences exactes en 2K recadré'],
  },
];

export const BRANDS = [
  { name: 'Sony', status: 'ready' },
  { name: 'Canon', status: 'ready' },
  { name: 'Nikon', status: 'soon', models: ['Z30', 'Z50 II', 'Zf', 'Z6 III', 'ZR'] },
  { name: 'Panasonic Lumix', status: 'soon', models: ['G9 II', 'GH6', 'GH7', 'S5 II', 'S5 IIX'] },
  { name: 'Fujifilm', status: 'soon', models: ['X-S20', 'X-T5', 'X-H2S', 'X-M5'] },
  { name: 'Blackmagic Design', status: 'soon', models: ['Pocket 4K', 'Pocket 6K G2', 'Cinema Camera 6K'] },
];

// ---------------------------------------------------------------------------
// OBJECTIFS — focale réelle en mm, format = cercle image couvert
// price = prix neuf indicatif constaté (€), variable selon les revendeurs
// ---------------------------------------------------------------------------
const L = (id, name, mount, format, fmin, fmax, fstop, ois, af, price, uses, extra = {}) =>
  ({ id, name, mount, format, fmin, fmax, fstop, ois, af, price, uses, macro: false, ...extra });

export const LENSES = [
  // Sony E — APS-C
  L('s-e1018', 'Sony E 10-18 mm f/4 OSS', 'Sony E', 'APS-C', 10, 18, 4, true, true, 650, ['vlog', 'grand-angle', 'petite-piece', 'immobilier']),
  L('s-pz1020', 'Sony E PZ 10-20 mm f/4 G', 'Sony E', 'APS-C', 10, 20, 4, false, true, 700, ['vlog', 'grand-angle', 'petite-piece']),
  L('s-e11', 'Sony E 11 mm f/1.8', 'Sony E', 'APS-C', 11, 11, 1.8, false, true, 500, ['vlog', 'petite-piece', 'grand-angle']),
  L('samy-12', 'Samyang 12 mm f/2 NCS CS (MF)', 'Sony E', 'APS-C', 12, 12, 2, false, false, 300, ['grand-angle', 'nuit']),
  L('s-e15', 'Sony E 15 mm f/1.4 G', 'Sony E', 'APS-C', 15, 15, 1.4, false, true, 700, ['vlog', 'petite-piece', 'youtube']),
  L('sig-16e', 'Sigma 16 mm f/1.4 DC DN Contemporary', 'Sony E', 'APS-C', 16, 16, 1.4, false, true, 400, ['podcast', 'youtube', 'petite-piece']),
  L('sig-1850e', 'Sigma 18-50 mm f/2.8 DC DN Contemporary', 'Sony E', 'APS-C', 18, 50, 2.8, false, true, 550, ['polyvalent', 'youtube', 'interview', 'produit']),
  L('s-e1655', 'Sony E 16-55 mm f/2.8 G', 'Sony E', 'APS-C', 16, 55, 2.8, false, true, 1300, ['polyvalent', 'youtube', 'interview']),
  L('s-e18135', 'Sony E 18-135 mm f/3.5-5.6 OSS', 'Sony E', 'APS-C', 18, 135, 3.5, true, true, 550, ['polyvalent', 'exterieur']),
  L('s-e55210', 'Sony E 55-210 mm f/4.5-6.3 OSS', 'Sony E', 'APS-C', 55, 210, 4.5, true, true, 350, ['tele', 'exterieur']),
  L('sig-30e', 'Sigma 30 mm f/1.4 DC DN Contemporary', 'Sony E', 'APS-C', 30, 30, 1.4, false, true, 330, ['interview', 'portrait', 'podcast']),
  L('sig-56e', 'Sigma 56 mm f/1.4 DC DN Contemporary', 'Sony E', 'APS-C', 56, 56, 1.4, false, true, 430, ['portrait', 'gros-plan', 'interview']),
  // Sony FE — plein format
  L('s-fe1224', 'Sony FE 12-24 mm f/4 G', 'Sony E', 'FF', 12, 24, 4, false, true, 1500, ['grand-angle', 'immobilier']),
  L('s-fe1635pz', 'Sony FE PZ 16-35 mm f/4 G', 'Sony E', 'FF', 16, 35, 4, false, true, 1300, ['vlog', 'grand-angle', 'youtube']),
  L('s-fe20', 'Sony FE 20 mm f/1.8 G', 'Sony E', 'FF', 20, 20, 1.8, false, true, 900, ['vlog', 'grand-angle', 'petite-piece']),
  L('s-fe24', 'Sony FE 24 mm f/2.8 G', 'Sony E', 'FF', 24, 24, 2.8, false, true, 600, ['vlog', 'youtube']),
  L('s-fe28', 'Sony FE 28 mm f/2', 'Sony E', 'FF', 28, 28, 2, false, true, 450, ['youtube', 'podcast']),
  L('s-fe35', 'Sony FE 35 mm f/1.8', 'Sony E', 'FF', 35, 35, 1.8, false, true, 650, ['podcast', 'youtube', 'interview']),
  L('s-fe50', 'Sony FE 50 mm f/1.8', 'Sony E', 'FF', 50, 50, 1.8, false, true, 250, ['portrait', 'interview', 'produit']),
  L('s-fe85', 'Sony FE 85 mm f/1.8', 'Sony E', 'FF', 85, 85, 1.8, false, true, 600, ['portrait', 'gros-plan', 'interview']),
  L('s-fe90m', 'Sony FE 90 mm f/2.8 Macro G OSS', 'Sony E', 'FF', 90, 90, 2.8, true, true, 1000, ['macro', 'produit', 'gros-plan'], { macro: true }),
  L('s-fe135', 'Sony FE 135 mm f/1.8 GM', 'Sony E', 'FF', 135, 135, 1.8, false, true, 2000, ['portrait', 'tele', 'gros-plan']),
  L('s-fe2470', 'Sony FE 24-70 mm f/2.8 GM II', 'Sony E', 'FF', 24, 70, 2.8, false, true, 2200, ['polyvalent', 'pub', 'interview']),
  L('s-fe2860', 'Sony FE 28-60 mm f/4-5.6', 'Sony E', 'FF', 28, 60, 4, false, true, 450, ['polyvalent']),
  L('s-fe70200', 'Sony FE 70-200 mm f/4 Macro G OSS II', 'Sony E', 'FF', 70, 200, 4, true, true, 1600, ['tele', 'exterieur', 'portrait'], { macro: true }),
  // Canon RF-S — APS-C
  L('c-rfs1018', 'Canon RF-S 10-18 mm f/4.5-6.3 IS STM', 'Canon RF', 'APS-C', 10, 18, 4.5, true, true, 330, ['vlog', 'grand-angle', 'petite-piece']),
  L('c-rfs1845', 'Canon RF-S 18-45 mm f/4.5-6.3 IS STM', 'Canon RF', 'APS-C', 18, 45, 4.5, true, true, 300, ['polyvalent', 'youtube']),
  L('c-rfs18150', 'Canon RF-S 18-150 mm f/3.5-6.3 IS STM', 'Canon RF', 'APS-C', 18, 150, 3.5, true, true, 500, ['polyvalent', 'exterieur']),
  L('c-rfs55210', 'Canon RF-S 55-210 mm f/5-7.1 IS STM', 'Canon RF', 'APS-C', 55, 210, 5, true, true, 400, ['tele', 'exterieur']),
  L('sig-16rf', 'Sigma 16 mm f/1.4 DC DN Contemporary (RF)', 'Canon RF', 'APS-C', 16, 16, 1.4, false, true, 450, ['podcast', 'youtube', 'petite-piece']),
  L('sig-1850rf', 'Sigma 18-50 mm f/2.8 DC DN Contemporary (RF)', 'Canon RF', 'APS-C', 18, 50, 2.8, false, true, 600, ['polyvalent', 'youtube', 'interview', 'produit']),
  L('sig-30rf', 'Sigma 30 mm f/1.4 DC DN Contemporary (RF)', 'Canon RF', 'APS-C', 30, 30, 1.4, false, true, 380, ['interview', 'portrait', 'podcast']),
  L('sig-56rf', 'Sigma 56 mm f/1.4 DC DN Contemporary (RF)', 'Canon RF', 'APS-C', 56, 56, 1.4, false, true, 480, ['portrait', 'gros-plan']),
  // Canon RF — plein format
  L('c-rf1020', 'Canon RF 10-20 mm f/4L IS STM', 'Canon RF', 'FF', 10, 20, 4, true, true, 2600, ['grand-angle', 'immobilier']),
  L('c-rf1535', 'Canon RF 15-35 mm f/2.8L IS USM', 'Canon RF', 'FF', 15, 35, 2.8, true, true, 2300, ['grand-angle', 'vlog', 'pub']),
  L('c-rf16', 'Canon RF 16 mm f/2.8 STM', 'Canon RF', 'FF', 16, 16, 2.8, false, true, 320, ['vlog', 'grand-angle', 'petite-piece']),
  L('c-rf24', 'Canon RF 24 mm f/1.8 Macro IS STM', 'Canon RF', 'FF', 24, 24, 1.8, true, true, 600, ['vlog', 'youtube', 'podcast']),
  L('c-rf28', 'Canon RF 28 mm f/2.8 STM', 'Canon RF', 'FF', 28, 28, 2.8, false, true, 330, ['youtube', 'vlog']),
  L('c-rf35', 'Canon RF 35 mm f/1.8 Macro IS STM', 'Canon RF', 'FF', 35, 35, 1.8, true, true, 550, ['podcast', 'youtube', 'interview', 'produit']),
  L('c-rf50', 'Canon RF 50 mm f/1.8 STM', 'Canon RF', 'FF', 50, 50, 1.8, false, true, 230, ['portrait', 'interview']),
  L('c-rf85', 'Canon RF 85 mm f/2 Macro IS STM', 'Canon RF', 'FF', 85, 85, 2, true, true, 650, ['portrait', 'gros-plan', 'interview']),
  L('c-rf100m', 'Canon RF 100 mm f/2.8L Macro IS USM', 'Canon RF', 'FF', 100, 100, 2.8, true, true, 1400, ['macro', 'produit', 'gros-plan'], { macro: true }),
  L('c-rf135', 'Canon RF 135 mm f/1.8L IS USM', 'Canon RF', 'FF', 135, 135, 1.8, true, true, 2300, ['portrait', 'tele']),
  L('c-rf2870', 'Canon RF 28-70 mm f/2.8 IS STM', 'Canon RF', 'FF', 28, 70, 2.8, true, true, 1200, ['polyvalent', 'interview', 'youtube']),
  L('c-rf24105', 'Canon RF 24-105 mm f/4L IS USM', 'Canon RF', 'FF', 24, 105, 4, true, true, 1300, ['polyvalent', 'pub', 'exterieur']),
  L('c-rf70200', 'Canon RF 70-200 mm f/4L IS USM', 'Canon RF', 'FF', 70, 200, 4, true, true, 1800, ['tele', 'exterieur', 'portrait']),
  L('c-rf100400', 'Canon RF 100-400 mm f/5.6-8 IS USM', 'Canon RF', 'FF', 100, 400, 5.6, true, true, 700, ['tele', 'exterieur']),

  // ===================================================================
  // Marques asiatiques abordables (vérifiées sur les catalogues des fabricants
  // et revendeurs ; prix neufs indicatifs). af:false = mise au point manuelle.
  // ===================================================================
  // 7Artisans — Sony E
  L('7a-75fe', '7Artisans 7.5 mm f/2.8 II Fisheye (MF)', 'Sony E', 'APS-C', 7.5, 7.5, 2.8, false, false, 140, ['grand-angle', 'vlog'], { brand: '7Artisans', fisheye: true }),
  L('7a-10fe', '7Artisans 10 mm f/2.8 II Fisheye (MF)', 'Sony E', 'FF', 10, 10, 2.8, false, false, 200, ['grand-angle'], { brand: '7Artisans', fisheye: true }),
  L('7a-12e', '7Artisans 12 mm f/2.8 II (MF)', 'Sony E', 'APS-C', 12, 12, 2.8, false, false, 160, ['grand-angle', 'vlog', 'petite-piece'], { brand: '7Artisans' }),
  L('7a-14e', '7Artisans 14 mm f/2.8 (MF)', 'Sony E', 'FF', 14, 14, 2.8, false, false, 260, ['grand-angle'], { brand: '7Artisans' }),
  L('7a-25e', '7Artisans 25 mm f/1.8 (MF)', 'Sony E', 'APS-C', 25, 25, 1.8, false, false, 70, ['youtube', 'podcast'], { brand: '7Artisans' }),
  L('7a-35e', '7Artisans 35 mm f/1.4 II (MF)', 'Sony E', 'APS-C', 35, 35, 1.4, false, false, 120, ['portrait', 'interview'], { brand: '7Artisans' }),
  L('7a-3595e', '7Artisans 35 mm f/0.95 (MF)', 'Sony E', 'APS-C', 35, 35, 0.95, false, false, 200, ['portrait'], { brand: '7Artisans' }),
  L('7a-50e', '7Artisans 50 mm f/1.8 (MF)', 'Sony E', 'APS-C', 50, 50, 1.8, false, false, 80, ['portrait', 'gros-plan'], { brand: '7Artisans' }),
  L('7a-60m', '7Artisans 60 mm f/2.8 II Macro (MF)', 'Sony E', 'APS-C', 60, 60, 2.8, false, false, 160, ['macro', 'produit'], { brand: '7Artisans', macro: true }),
  L('7a-75fe14', '7Artisans 75 mm f/1.4 (MF)', 'Sony E', 'FF', 75, 75, 1.4, false, false, 350, ['portrait'], { brand: '7Artisans' }),
  L('7a-af10', '7Artisans AF 10 mm f/2.8', 'Sony E', 'APS-C', 10, 10, 2.8, false, true, 230, ['vlog', 'grand-angle', 'petite-piece'], { brand: '7Artisans' }),
  L('7a-af18', '7Artisans AF 18 mm f/2 Lite', 'Sony E', 'APS-C', 18, 18, 2, false, true, 170, ['vlog', 'youtube'], { brand: '7Artisans' }),
  L('7a-af25', '7Artisans AF 25 mm f/1.8 Lite', 'Sony E', 'APS-C', 25, 25, 1.8, false, true, 160, ['youtube', 'podcast'], { brand: '7Artisans' }),
  L('7a-af27', '7Artisans AF 27 mm f/2.8 II', 'Sony E', 'APS-C', 27, 27, 2.8, false, true, 130, ['youtube', 'vlog'], { brand: '7Artisans' }),
  L('7a-af35', '7Artisans AF 35 mm f/1.8 Lite', 'Sony E', 'APS-C', 35, 35, 1.8, false, true, 170, ['interview', 'podcast'], { brand: '7Artisans' }),
  L('7a-af50a', '7Artisans AF 50 mm f/1.8 Lite', 'Sony E', 'APS-C', 50, 50, 1.8, false, true, 170, ['portrait', 'interview'], { brand: '7Artisans' }),
  L('7a-af24ff', '7Artisans AF 24 mm f/1.8', 'Sony E', 'FF', 24, 24, 1.8, false, true, 320, ['vlog', 'youtube', 'podcast'], { brand: '7Artisans' }),
  L('7a-af40ff', '7Artisans AF 40 mm f/2.5', 'Sony E', 'FF', 40, 40, 2.5, false, true, 200, ['youtube', 'interview'], { brand: '7Artisans' }),
  L('7a-af50ff', '7Artisans AF 50 mm f/1.8', 'Sony E', 'FF', 50, 50, 1.8, false, true, 230, ['portrait', 'interview'], { brand: '7Artisans' }),
  L('7a-af85ff', '7Artisans AF 85 mm f/1.8', 'Sony E', 'FF', 85, 85, 1.8, false, true, 300, ['portrait', 'gros-plan'], { brand: '7Artisans' }),
  // 7Artisans — Canon RF (mise au point manuelle)
  L('7a-12rf', '7Artisans 12 mm f/2.8 II RF (MF)', 'Canon RF', 'APS-C', 12, 12, 2.8, false, false, 160, ['grand-angle', 'vlog', 'petite-piece'], { brand: '7Artisans' }),
  // TTArtisan — Sony E autofocus
  L('tt-af14', 'TTArtisan AF 14 mm f/3.5', 'Sony E', 'FF', 14, 14, 3.5, false, true, 230, ['grand-angle', 'vlog'], { brand: 'TTArtisan' }),
  L('tt-af17', 'TTArtisan AF 17 mm f/1.8 Air', 'Sony E', 'APS-C', 17, 17, 1.8, false, true, 180, ['vlog', 'youtube', 'petite-piece'], { brand: 'TTArtisan' }),
  L('tt-af23', 'TTArtisan AF 23 mm f/1.8', 'Sony E', 'APS-C', 23, 23, 1.8, false, true, 170, ['youtube', 'podcast'], { brand: 'TTArtisan' }),
  L('tt-af27', 'TTArtisan AF 27 mm f/2.8', 'Sony E', 'APS-C', 27, 27, 2.8, false, true, 160, ['youtube', 'vlog'], { brand: 'TTArtisan' }),
  L('tt-af35', 'TTArtisan AF 35 mm f/1.8 II', 'Sony E', 'APS-C', 35, 35, 1.8, false, true, 200, ['interview', 'podcast'], { brand: 'TTArtisan' }),
  L('tt-af56', 'TTArtisan AF 56 mm f/1.8', 'Sony E', 'APS-C', 56, 56, 1.8, false, true, 150, ['portrait', 'gros-plan'], { brand: 'TTArtisan' }),
  L('tt-af40', 'TTArtisan AF 40 mm f/2', 'Sony E', 'FF', 40, 40, 2, false, true, 180, ['youtube', 'interview'], { brand: 'TTArtisan' }),
  L('tt-af50n', 'TTArtisan AF 50 mm f/1.8 Neo', 'Sony E', 'FF', 50, 50, 1.8, false, true, 200, ['portrait', 'interview'], { brand: 'TTArtisan' }),
  L('tt-af75', 'TTArtisan AF 75 mm f/2', 'Sony E', 'FF', 75, 75, 2, false, true, 200, ['portrait', 'gros-plan'], { brand: 'TTArtisan' }),
  L('tt-af85n', 'TTArtisan AF 85 mm f/1.8 Neo', 'Sony E', 'FF', 85, 85, 1.8, false, true, 260, ['portrait', 'gros-plan'], { brand: 'TTArtisan' }),
  // TTArtisan — Sony E manuels
  L('tt-10e', 'TTArtisan 10 mm f/2 (MF)', 'Sony E', 'APS-C', 10, 10, 2, false, false, 250, ['grand-angle', 'vlog'], { brand: 'TTArtisan' }),
  L('tt-14e', 'TTArtisan 14 mm f/2.8 (MF)', 'Sony E', 'FF', 14, 14, 2.8, false, false, 200, ['grand-angle'], { brand: 'TTArtisan' }),
  L('tt-17e', 'TTArtisan 17 mm f/1.4 (MF)', 'Sony E', 'APS-C', 17, 17, 1.4, false, false, 100, ['youtube', 'petite-piece'], { brand: 'TTArtisan' }),
  L('tt-23e', 'TTArtisan 23 mm f/1.4 (MF)', 'Sony E', 'APS-C', 23, 23, 1.4, false, false, 100, ['youtube', 'podcast'], { brand: 'TTArtisan' }),
  L('tt-25e', 'TTArtisan 25 mm f/2 (MF)', 'Sony E', 'APS-C', 25, 25, 2, false, false, 70, ['youtube'], { brand: 'TTArtisan' }),
  L('tt-35e', 'TTArtisan 35 mm f/1.4 (MF)', 'Sony E', 'APS-C', 35, 35, 1.4, false, false, 80, ['portrait', 'interview'], { brand: 'TTArtisan' }),
  L('tt-40m', 'TTArtisan 40 mm f/2.8 Macro (MF)', 'Sony E', 'APS-C', 40, 40, 2.8, false, false, 130, ['macro', 'produit'], { brand: 'TTArtisan', macro: true }),
  L('tt-50f2', 'TTArtisan 50 mm f/2 (MF)', 'Sony E', 'FF', 50, 50, 2, false, false, 90, ['portrait', 'interview'], { brand: 'TTArtisan' }),
  L('tt-50f12', 'TTArtisan 50 mm f/1.2 (MF)', 'Sony E', 'APS-C', 50, 50, 1.2, false, false, 100, ['portrait'], { brand: 'TTArtisan' }),
  L('tt-100m', 'TTArtisan 100 mm f/2.8 Macro 2× (MF)', 'Sony E', 'FF', 100, 100, 2.8, false, false, 200, ['macro', 'produit'], { brand: 'TTArtisan', macro: true }),
  // TTArtisan — Canon RF (mise au point manuelle)
  L('tt-10rf', 'TTArtisan 10 mm f/2 RF (MF)', 'Canon RF', 'APS-C', 10, 10, 2, false, false, 250, ['grand-angle', 'vlog'], { brand: 'TTArtisan' }),
  L('tt-14rf', 'TTArtisan 14 mm f/2.8 RF (MF)', 'Canon RF', 'FF', 14, 14, 2.8, false, false, 200, ['grand-angle'], { brand: 'TTArtisan' }),
  L('tt-17rf', 'TTArtisan 17 mm f/1.4 RF (MF)', 'Canon RF', 'APS-C', 17, 17, 1.4, false, false, 100, ['youtube', 'petite-piece'], { brand: 'TTArtisan' }),
  L('tt-23rf', 'TTArtisan 23 mm f/1.4 RF (MF)', 'Canon RF', 'APS-C', 23, 23, 1.4, false, false, 100, ['youtube', 'podcast'], { brand: 'TTArtisan' }),
  L('tt-25rf', 'TTArtisan 25 mm f/2 RF (MF)', 'Canon RF', 'APS-C', 25, 25, 2, false, false, 70, ['youtube'], { brand: 'TTArtisan' }),
  L('tt-35rf', 'TTArtisan 35 mm f/1.4 RF (MF)', 'Canon RF', 'APS-C', 35, 35, 1.4, false, false, 80, ['portrait', 'interview'], { brand: 'TTArtisan' }),
  L('tt-50rf', 'TTArtisan 50 mm f/1.2 RF (MF)', 'Canon RF', 'APS-C', 50, 50, 1.2, false, false, 100, ['portrait'], { brand: 'TTArtisan' }),
  L('tt-50f2rf', 'TTArtisan 50 mm f/2 RF (MF)', 'Canon RF', 'FF', 50, 50, 2, false, false, 90, ['portrait', 'interview'], { brand: 'TTArtisan' }),
  // Meike — Canon RF
  L('mk-10rf', 'Meike 10 mm f/2 RF (MF)', 'Canon RF', 'APS-C', 10, 10, 2, false, false, 200, ['grand-angle', 'vlog'], { brand: 'Meike' }),
  // Viltrox — Sony E autofocus
  L('vx-9', 'Viltrox AF 9 mm f/2.8 Air', 'Sony E', 'APS-C', 9, 9, 2.8, false, true, 280, ['vlog', 'grand-angle', 'petite-piece'], { brand: 'Viltrox' }),
  L('vx-13', 'Viltrox AF 13 mm f/1.4', 'Sony E', 'APS-C', 13, 13, 1.4, false, true, 420, ['vlog', 'grand-angle', 'petite-piece'], { brand: 'Viltrox' }),
  L('vx-15', 'Viltrox AF 15 mm f/1.7 Air', 'Sony E', 'APS-C', 15, 15, 1.7, false, true, 240, ['vlog', 'youtube'], { brand: 'Viltrox' }),
  L('vx-25', 'Viltrox AF 25 mm f/1.7 Air', 'Sony E', 'APS-C', 25, 25, 1.7, false, true, 280, ['youtube', 'podcast'], { brand: 'Viltrox' }),
  L('vx-27p', 'Viltrox AF 27 mm f/1.2 Pro', 'Sony E', 'APS-C', 27, 27, 1.2, false, true, 750, ['youtube', 'podcast', 'interview'], { brand: 'Viltrox' }),
  L('vx-35a', 'Viltrox AF 35 mm f/1.7 Air', 'Sony E', 'APS-C', 35, 35, 1.7, false, true, 180, ['interview', 'podcast'], { brand: 'Viltrox' }),
  L('vx-56', 'Viltrox AF 56 mm f/1.4', 'Sony E', 'APS-C', 56, 56, 1.4, false, true, 260, ['portrait', 'gros-plan'], { brand: 'Viltrox' }),
  L('vx-56p', 'Viltrox AF 56 mm f/1.2 Pro', 'Sony E', 'APS-C', 56, 56, 1.2, false, true, 560, ['portrait', 'gros-plan'], { brand: 'Viltrox' }),
  L('vx-75p', 'Viltrox AF 75 mm f/1.2 Pro', 'Sony E', 'APS-C', 75, 75, 1.2, false, true, 560, ['portrait', 'gros-plan'], { brand: 'Viltrox' }),
  L('vx-14ff', 'Viltrox AF 14 mm f/4 Air', 'Sony E', 'FF', 14, 14, 4, false, true, 280, ['vlog', 'grand-angle'], { brand: 'Viltrox' }),
  L('vx-16ff', 'Viltrox AF 16 mm f/1.8', 'Sony E', 'FF', 16, 16, 1.8, false, true, 560, ['vlog', 'grand-angle'], { brand: 'Viltrox' }),
  L('vx-20ff', 'Viltrox AF 20 mm f/2.8 Air', 'Sony E', 'FF', 20, 20, 2.8, false, true, 180, ['vlog', 'youtube'], { brand: 'Viltrox' }),
  L('vx-26ff', 'Viltrox AF 26 mm f/2.8 EVO', 'Sony E', 'FF', 26, 26, 2.8, false, true, 200, ['vlog', 'youtube'], { brand: 'Viltrox' }),
  L('vx-28ff', 'Viltrox AF 28 mm f/4.5', 'Sony E', 'FF', 28, 28, 4.5, false, true, 100, ['vlog', 'youtube'], { brand: 'Viltrox' }),
  L('vx-35e', 'Viltrox AF 35 mm f/1.8 EVO', 'Sony E', 'FF', 35, 35, 1.8, false, true, 300, ['podcast', 'interview', 'youtube'], { brand: 'Viltrox' }),
  L('vx-35p', 'Viltrox AF 35 mm f/1.4 Pro', 'Sony E', 'FF', 35, 35, 1.4, false, true, 550, ['podcast', 'interview'], { brand: 'Viltrox' }),
  L('vx-40ff', 'Viltrox AF 40 mm f/2.5 Air', 'Sony E', 'FF', 40, 40, 2.5, false, true, 180, ['youtube', 'interview'], { brand: 'Viltrox' }),
  L('vx-50p', 'Viltrox AF 50 mm f/1.4 Pro', 'Sony E', 'FF', 50, 50, 1.4, false, true, 520, ['portrait', 'interview'], { brand: 'Viltrox' }),
  L('vx-55e', 'Viltrox AF 55 mm f/1.8 EVO', 'Sony E', 'FF', 55, 55, 1.8, false, true, 300, ['portrait', 'interview'], { brand: 'Viltrox' }),
  L('vx-85e', 'Viltrox AF 85 mm f/2 EVO', 'Sony E', 'FF', 85, 85, 2, false, true, 280, ['portrait', 'gros-plan'], { brand: 'Viltrox' }),
  L('vx-85p', 'Viltrox AF 85 mm f/1.4 Pro', 'Sony E', 'FF', 85, 85, 1.4, false, true, 560, ['portrait', 'gros-plan'], { brand: 'Viltrox' }),
  L('vx-135', 'Viltrox AF 135 mm f/1.8 LAB', 'Sony E', 'FF', 135, 135, 1.8, false, true, 850, ['portrait', 'tele'], { brand: 'Viltrox' }),
  // Sirui Sniper — Sony E autofocus f/1.2
  L('sr-16', 'Sirui Sniper AF 16 mm f/1.2', 'Sony E', 'APS-C', 16, 16, 1.2, false, true, 300, ['vlog', 'youtube', 'petite-piece'], { brand: 'Sirui' }),
  L('sr-23', 'Sirui Sniper AF 23 mm f/1.2', 'Sony E', 'APS-C', 23, 23, 1.2, false, true, 280, ['youtube', 'podcast', 'vlog'], { brand: 'Sirui' }),
  L('sr-33', 'Sirui Sniper AF 33 mm f/1.2', 'Sony E', 'APS-C', 33, 33, 1.2, false, true, 280, ['interview', 'podcast'], { brand: 'Sirui' }),
  L('sr-56', 'Sirui Sniper AF 56 mm f/1.2', 'Sony E', 'APS-C', 56, 56, 1.2, false, true, 280, ['portrait', 'gros-plan'], { brand: 'Sirui' }),
  L('sr-75', 'Sirui Sniper AF 75 mm f/1.2', 'Sony E', 'APS-C', 75, 75, 1.2, false, true, 330, ['portrait', 'gros-plan'], { brand: 'Sirui' }),
];
// Marque de chaque objectif (champ explicite pour les marques asiatiques, sinon premier mot du nom)
LENSES.forEach((l) => { if (!l.brand) l.brand = l.name.split(' ')[0]; });
export const LENS_BRANDS = [...new Set(LENSES.map((l) => l.brand))];

export const APERTURES = [
  { f: 1.2, light: 'Énorme', dof: 'Extrêmement réduite', use: 'Portrait très doux, faible lumière. Mise au point délicate : quelques centimètres de netteté à courte distance.' },
  { f: 1.4, light: 'Très grande', dof: 'Très réduite', use: 'Arrière-plan très flou, intérieur sombre. Idéal pour un face caméra cinématographique si le sujet reste immobile.' },
  { f: 1.8, light: 'Grande', dof: 'Réduite', use: 'Bon compromis pour podcast et interview : visage net, fond doux.' },
  { f: 2, light: 'Grande', dof: 'Réduite', use: 'Comme f/1.8, un peu plus tolérant aux mouvements du sujet.' },
  { f: 2.8, light: 'Bonne', dof: 'Modérée', use: 'Ouverture des zooms « pro ». Deux personnes à des distances proches restent nettes plus facilement.' },
  { f: 4, light: 'Moyenne', dof: 'Assez étendue', use: 'Zooms polyvalents, plans larges en intérieur bien éclairé, présentation produit.' },
  { f: 5.6, light: 'Faible', dof: 'Étendue', use: 'Extérieur, groupes, produit entièrement net.' },
  { f: 8, light: 'Très faible', dof: 'Très étendue', use: 'Paysage, extérieur ensoleillé, tout est net. En intérieur, exige beaucoup de lumière.' },
];

// ---------------------------------------------------------------------------
// USAGES — recommandations en focale ÉQUIVALENT PLEIN FORMAT
// (converties ensuite en focale réelle selon le capteur et le mode vidéo)
// ---------------------------------------------------------------------------
export const USAGES = [
  { id: 'podcast-solo', name: 'Podcast face caméra', eq: [24, 35], alt: [16, 50], f: [1.8, 2.8], dist: [0.9, 1.5], tags: ['podcast', 'youtube'], env: 'small-room', pose: 'chair',
    pros: ['Cadrage poitrine naturel', 'Fond légèrement flou qui isole le sujet'], cons: ['Une focale trop courte déforme le visage si la caméra est trop proche', 'f/1.4 peut rendre les oreilles floues'] },
  { id: 'podcast-duo', name: 'Podcast à deux personnes', eq: [24, 35], alt: [50, 85], f: [2.8, 4], dist: [1.5, 2.5], tags: ['podcast', 'polyvalent'], env: 'living', pose: 'chair',
    pros: ['Plan large commun au 24–35 mm', 'Plans serrés individuels au 50–85 mm si deuxième caméra'], cons: ['Fermer à f/2.8–f/4 pour garder les deux visages nets', 'Besoin de recul'] },
  { id: 'interview', name: 'Interview', eq: [50, 85], alt: [35, 105], f: [1.8, 2.8], dist: [1.5, 2.5], tags: ['interview', 'portrait'], env: 'office', pose: 'chair',
    pros: ['Perspective flatteuse', 'Fond très séparé du sujet'], cons: ['Demande du recul', 'Moins de contexte du lieu'] },
  { id: 'youtube', name: 'Vidéo YouTube', eq: [24, 35], alt: [16, 50], f: [1.8, 2.8], dist: [1, 1.8], tags: ['youtube', 'vlog'], env: 'small-room', pose: 'chair',
    pros: ['Montre le décor tout en restant centré sur la personne', 'Facile à cadrer'], cons: ['Le décor doit être soigné', 'Attention aux distorsions au bord du cadre'] },
  { id: 'petite-chambre', name: 'Vidéo dans une petite chambre', eq: [16, 24], alt: [24, 28], f: [1.4, 2.8], dist: [0.7, 1.2], tags: ['petite-piece', 'grand-angle', 'vlog'], env: 'small-room', pose: 'sofa',
    pros: ['Permet de cadrer avec très peu de recul'], cons: ['Déformation si le visage est trop près', 'Le désordre de la pièce est visible'] },
  { id: 'grand-salon', name: 'Vidéo dans un grand salon', eq: [35, 50], alt: [24, 85], f: [1.8, 2.8], dist: [2, 3.5], tags: ['interview', 'polyvalent'], env: 'living', pose: 'sofa',
    pros: ['Le recul permet des focales plus longues et un fond plus flou'], cons: ['Les sources de lumière doivent couvrir une plus grande zone'] },
  { id: 'portrait-cine', name: 'Portrait cinématographique', eq: [50, 85], alt: [35, 135], f: [1.4, 2], dist: [1.5, 3], tags: ['portrait'], env: 'studio', pose: 'standing',
    pros: ['Compression des plans, bokeh prononcé'], cons: ['Mise au point exigeante', 'Besoin d\'espace'] },
  { id: 'plan-large', name: 'Plan large', eq: [16, 28], alt: [12, 35], f: [2.8, 5.6], dist: [3, 6], tags: ['grand-angle', 'polyvalent'], env: 'living', pose: 'standing',
    pros: ['Pose le décor et le contexte'], cons: ['Moins d\'émotion sur le visage'] },
  { id: 'gros-plan', name: 'Gros plan du visage', eq: [85, 135], alt: [50, 100], f: [2, 4], dist: [1, 2], tags: ['gros-plan', 'portrait'], env: 'studio', pose: 'chair',
    pros: ['Émotion, intimité, aucune déformation'], cons: ['Le moindre mouvement sort de la zone de netteté'] },
  { id: 'produit', name: 'Présentation de produit', eq: [50, 100], alt: [35, 105], f: [4, 8], dist: [0.3, 1], tags: ['produit', 'macro'], env: 'office', pose: 'chair',
    pros: ['Produit entièrement net en fermant', 'Macro pour les détails'], cons: ['Fermer le diaphragme demande beaucoup de lumière'] },
  { id: 'pub', name: 'Vidéo publicitaire', eq: [24, 85], alt: [16, 135], f: [1.8, 4], dist: [1, 4], tags: ['pub', 'polyvalent'], env: 'studio', pose: 'standing',
    pros: ['Un zoom 24–70 équivalent couvre la plupart des plans'], cons: ['Budget et lumière importants pour un rendu haut de gamme'] },
  { id: 'mouvement', name: 'Vidéo en mouvement', eq: [16, 35], alt: [24, 50], f: [2.8, 4], dist: [1, 3], tags: ['grand-angle', 'vlog'], env: 'living', pose: 'walking',
    pros: ['Courte focale = tremblements moins visibles'], cons: ['Stabilisation (capteur, gimbal) fortement recommandée'] },
  { id: 'vlog', name: 'Vlog', eq: [16, 24], alt: [12, 28], f: [1.8, 4], dist: [0.4, 0.7], tags: ['vlog', 'grand-angle'], env: 'outdoor', pose: 'walking',
    pros: ['Visage + décor à bout de bras'], cons: ['Le recadrage de la stabilisation numérique resserre le champ'] },
  { id: 'formation', name: 'Vidéo de formation', eq: [28, 50], alt: [24, 85], f: [2.8, 4], dist: [1.2, 2.5], tags: ['youtube', 'polyvalent', 'interview'], env: 'office', pose: 'standing',
    pros: ['Cadrage stable, lisible, sujet et support visibles'], cons: ['Fermer un peu pour garder tableau ou écran net'] },
  { id: 'exterieur', name: 'Tournage en extérieur', eq: [24, 70], alt: [16, 200], f: [2.8, 8], dist: [1, 10], tags: ['exterieur', 'polyvalent', 'tele'], env: 'outdoor', pose: 'standing',
    pros: ['Lumière abondante', 'Zoom pour s\'adapter vite'], cons: ['Filtre ND nécessaire pour garder 1/50 s à grande ouverture', 'Vent : bonnette obligatoire'] },
];

// ---------------------------------------------------------------------------
// MICROPHONES (catégories pédagogiques — pas de modèles inventés)
// ---------------------------------------------------------------------------
export const MICS = [
  { id: 'lav', name: 'Micro-cravate filaire', icon: 'lav', conn: 'Jack 3,5 mm TRS (caméra) ou TRRS (smartphone)', place: 'Sur le sternum, 15–20 cm sous le menton', pros: ['Voix proche et constante', 'Discret', 'Peu coûteux'], cons: ['Bruits de frottement', 'Câble qui limite les déplacements'], ex: 'Rode Lavalier GO, Sennheiser ME 2' },
  { id: 'wireless', name: 'Système sans fil', icon: 'wireless', conn: 'Récepteur sur la griffe → câble jack 3,5 mm TRS vers l\'entrée MIC (ou USB-C / griffe numérique selon modèle)', place: 'Émetteur clipsé sur le vêtement ou à la ceinture avec micro-cravate', pros: ['Liberté de mouvement', 'Installation rapide', 'Enregistrement de secours interne sur certains modèles'], cons: ['Batteries à surveiller', 'Interférences possibles'], ex: 'DJI Mic 2, Rode Wireless PRO, Sennheiser Profile Wireless' },
  { id: 'usb', name: 'Micro USB', icon: 'usb', conn: 'USB vers ordinateur (pas vers la caméra en général)', place: '10–20 cm de la bouche, sur bras articulé', pros: ['Branchement direct sur ordinateur', 'Idéal podcast audio/visio'], cons: ['Rarement connectable à une caméra', 'Visible à l\'image'], ex: 'Rode NT-USB+, Shure MV7+ (USB + XLR)' },
  { id: 'xlr', name: 'Micro XLR', icon: 'xlr', conn: 'Câble XLR vers interface audio, enregistreur, ou adaptateur XLR de la caméra', place: 'Selon le type (dynamique proche, condensateur un peu plus loin)', pros: ['Qualité et robustesse professionnelles', 'Alimentation fantôme 48 V possible'], cons: ['Nécessite une interface, un enregistreur ou une caméra avec entrées XLR'], ex: 'Shure SM7B, Rode Procaster' },
  { id: 'shotgun', name: 'Micro canon', icon: 'shotgun', conn: 'Jack 3,5 mm (modèles caméra) ou XLR (modèles pro)', place: 'Sur perche, 30–60 cm au-dessus de la tête, orienté vers la bouche, juste hors cadre', pros: ['Très directif, aucun micro visible sur le sujet'], cons: ['Sur la caméra il est souvent trop loin', 'Réverbération des pièces vides'], ex: 'Rode VideoMic NTG, Sennheiser MKE 600, Deity V-Mic D3 Pro' },
  { id: 'dynamic', name: 'Micro dynamique', icon: 'dynamic', conn: 'XLR (parfois USB en plus)', place: '5–15 cm de la bouche', pros: ['Peu sensible aux bruits de la pièce', 'Parfait en pièce non traitée'], cons: ['Doit être très proche : visible à l\'image', 'Nécessite beaucoup de gain'], ex: 'Shure SM58, Shure SM7B' },
  { id: 'condenser', name: 'Micro à condensateur', icon: 'condenser', conn: 'XLR avec alimentation fantôme 48 V (ou USB)', place: '15–30 cm de la bouche', pros: ['Détail, brillance, sensibilité'], cons: ['Capte aussi la pièce et les bruits'], ex: 'Rode NT1, Audio-Technica AT2020' },
  { id: 'recorder', short: 'Enregistreur à part', name: 'Enregistreur audio', icon: 'recorder', conn: 'Entrées XLR/jack, enregistrement sur carte SD, sortie casque', place: 'Près du sujet ou au porte-perche', pros: ['Préamplis meilleurs que la caméra', '32 bits flottants sur certains modèles : plus de saturation définitive'], cons: ['Synchronisation au montage nécessaire'], ex: 'Zoom H6essential, Tascam DR-40X, Zoom F3' },
];

// ---------------------------------------------------------------------------
// LUMIÈRES GODOX ET SOFTBOX (caractéristiques relevées sur les fiches revendeurs
// et le catalogue Godox ; null = non vérifié, non affiché)
// ---------------------------------------------------------------------------
export const LIGHT_GEAR = [
  { id: 'sl60iibi', brand: 'Godox', name: 'Godox SL60IIBi', kind: 'Projecteur COB', cct: '2800–6500 K', mount: 'Bowens', battery: false, silent: null, role: ['key', 'fill'], kid: 'Le projecteur pour débuter : petit, bon marché, on y met une softbox.', notes: ['Fonctionne sur secteur uniquement.', 'Application Godox Light et télécommande.', 'IRC 96 : couleurs de peau fidèles.'] },
  { id: 'sl150iiibi', brand: 'Godox', name: 'Godox SL150III Bi', kind: 'Projecteur COB', cct: '2800–6500 K', mount: 'Bowens', battery: false, silent: null, role: ['key'], kid: 'Beaucoup plus puissant : parfait derrière une grande softbox, ou pour plusieurs personnes.', notes: ['Environ 150 W.', 'Version « Bi » : température réglable.'] },
  { id: 'sl200iiibi', brand: 'Godox', name: 'Godox SL200III Bi', kind: 'Projecteur COB', cct: '2800–6500 K', mount: 'Bowens', battery: false, silent: null, role: ['key'], kid: 'Encore plus de lumière, pour les grands plateaux.', notes: ['Rotule en U qui tourne pour les grosses softbox.'] },
  { id: 'sl300iiibi', brand: 'Godox', name: 'Godox SL300III Bi', kind: 'Projecteur COB', cct: '2800–6500 K', mount: 'Bowens', battery: false, silent: null, role: ['key'], kid: 'Le plus puissant de la série : grands studios, talk-shows.', notes: ['Refroidissement par ventilateur : éloignez-le des micros.'] },
  { id: 'la150bi', brand: 'Godox', name: 'Godox Litemons LA150Bi', kind: 'Projecteur COB', cct: '2800–6500 K', mount: 'Bowens', battery: null, silent: null, role: ['key', 'fill'], kid: 'Compact et puissant, se règle depuis le téléphone.', notes: ['Contrôle Bluetooth par application.'] },
  { id: 'ml60iibi', brand: 'Godox', name: 'Godox ML60IIBi', kind: 'Projecteur COB compact', cct: '2800–6500 K', mount: 'Godox (adaptateur Bowens en option)', battery: true, silent: null, role: ['fill', 'back'], kid: 'Tout petit et peut marcher sur batterie : idéal en déplacement.', notes: ['Secteur ou batterie.'] },
  { id: 'ul60bi', brand: 'Godox', name: 'Godox UL60Bi', kind: 'Projecteur COB silencieux', cct: '2800–6500 K', mount: 'Bowens', battery: true, silent: true, role: ['key', 'fill'], kid: 'Aucun ventilateur : zéro bruit. Le meilleur ami des podcasts !', notes: ['Sans ventilateur, même à 100 %.', 'Peut fonctionner sur batterie V-mount.'] },
  { id: 'tl60', brand: 'Godox', name: 'Godox TL60', kind: 'Tube LED RGB', cct: '2700–6500 K + couleurs', mount: 'Tube', battery: true, silent: true, role: ['back', 'amb'], kid: 'Un tube de couleur pour décorer le fond ou dessiner les contours.', notes: ['Batterie intégrée.', 'Toutes les couleurs (RGB) et effets.'] },
  { id: 'lc500r', brand: 'Godox', name: 'Godox LC500R', kind: 'Bâton LED RGB', cct: '2500–8500 K + couleurs', mount: 'Bâton', battery: null, silent: null, role: ['back', 'amb'], kid: 'Un bâton lumineux de couleur, se tient à la main ou se pose dans le décor.', notes: ['Mode RGB pour les ambiances.'] },
];
export const MODIFIERS = [
  { id: 'qr-p90', brand: 'Godox', name: 'Godox QR-P90 (parabolique 90 cm)', shape: 'Parabolique', size: '90 cm', mount: 'Bowens', role: 'key', kid: 'Une grande « parapluie » qui adoucit la lumière. S\'ouvre en une seconde.', notes: ['Ouverture rapide.', 'Nid d\'abeille (grille) pour éviter que la lumière déborde.'] },
  { id: 'qr-p70t', brand: 'Godox', name: 'Godox QR-P70T (parabolique 70 cm)', shape: 'Parabolique', size: '70 cm', mount: 'Bowens', role: 'key', kid: 'Plus petite : parfaite dans une petite pièce.', notes: [] },
  { id: 'octa140', brand: 'Godox', name: 'Godox Octa 140 cm', shape: 'Octogonale', size: '140 cm', mount: 'Bowens', role: 'key', kid: 'Très grande : la lumière la plus douce, pour deux personnes ou plus.', notes: ['Livrée avec une grille.'] },
  { id: 'cs65t', brand: 'Godox', name: 'Godox CS-65T (lanterne 65 cm)', shape: 'Lanterne', size: '65 cm', mount: 'Bowens', role: 'fill', kid: 'Une boule qui éclaire tout autour : douce lumière d\'ambiance au-dessus d\'une table.', notes: ['Une jupe en option limite la lumière d\'un côté.'] },
  { id: 'strip35160', brand: 'Godox', name: 'Godox Strip 35 × 160 cm', shape: 'Strip (rectangle long)', size: '35 × 160 cm', mount: 'Bowens', role: 'back', kid: 'Une bande lumineuse longue : elle dessine un trait de lumière sur les épaules et les cheveux.', notes: [] },
  { id: 'ulbox90120', brand: 'Godox', name: 'Godox softbox 90 × 120 cm (type parapluie)', shape: 'Rectangulaire', size: '90 × 120 cm', mount: 'Bowens', role: 'key', kid: 'Grande et rectangulaire : très douce et facile à monter.', notes: [] },
];
/** Exemple de matériel conseillé pour un rôle de lumière */
export function gearForRole(role, n = 1) {
  if (role === 'key') return n > 2 ? 'Godox SL150III Bi + Octa 140 cm' : 'Godox SL60IIBi + softbox parabolique 90 cm';
  if (role === 'fill') return 'Godox SL60IIBi + lanterne 65 cm (ou réflecteur)';
  if (role === 'back' || role === 'rim') return 'Godox TL60 (tube) ou strip 35 × 160 cm';
  return null;
}

// ---------------------------------------------------------------------------
// MICROS SANS FIL (systèmes émetteur + récepteur). Données vérifiées sur les
// fiches fabricants / revendeurs. rec = enregistrement interne dans l'émetteur.
// price = prix neuf indicatif du kit indiqué (€), null si non vérifié.
// ---------------------------------------------------------------------------
export const WIRELESS_MICS = [
  { id: 'dji-mic-mini', brand: 'DJI', name: 'DJI Mic Mini', year: 2024, txMax: 2, range: 400, rec: false, lavIn: false, hp: false, nc: true, out: 'Jack 3,5 mm TRS + USB-C', kit: '1 émetteur + 1 récepteur', price: 89, kid: 'Tout petit (10 g), très simple, batterie longue. Pas d\'enregistrement de secours.', notes: ['Le câble caméra fourni allume et éteint le récepteur avec la caméra.', 'Réduction de bruit réglable dans l\'application.'] },
  { id: 'dji-mic-2', brand: 'DJI', name: 'DJI Mic 2', year: 2024, txMax: 2, range: 250, rec: '32 bits flottants (8 Go, ≈ 14 h en 24 bits)', lavIn: true, hp: true, nc: true, out: 'Jack 3,5 mm TRS + USB-C / Lightning', kit: '2 émetteurs + 1 récepteur + boîtier', price: null, kid: 'Très complet : il enregistre aussi dans le micro, au cas où.', notes: ['Prise casque sur le récepteur.', 'Entrée 3,5 mm sur l\'émetteur pour un micro-cravate.'] },
  { id: 'dji-mic-3', brand: 'DJI', name: 'DJI Mic 3', year: 2025, txMax: 4, range: 400, rec: '32 bits flottants double fichier (32 Go)', lavIn: false, hp: null, nc: true, out: 'Jack 3,5 mm + USB-C / Lightning', kit: '2 émetteurs + 1 récepteur + boîtier', price: null, kid: 'Jusqu\'à 4 micros en même temps, et il garde une copie du son dans chaque micro.', notes: ['Pas d\'entrée pour micro-cravate sur l\'émetteur.', 'Timecode intégré pour synchroniser au montage.'] },
  { id: 'rode-wgo3', brand: 'RØDE', name: 'RØDE Wireless GO (3e gén.)', year: 2024, txMax: 2, range: 260, rec: '32 bits flottants (32 Go, > 40 h)', lavIn: true, hp: true, nc: false, out: 'Jack 3,5 mm + USB-C', kit: '2 émetteurs + 1 récepteur', price: 300, kid: 'Le grand classique : solide, il enregistre une copie dans chaque micro.', notes: ['GainAssist : règle le niveau tout seul.', 'Canal de sécurité (copie plus faible) contre la saturation.'] },
  { id: 'rode-wpro', brand: 'RØDE', name: 'RØDE Wireless PRO', year: 2023, txMax: 2, range: 260, rec: '32 bits flottants (32 Go)', lavIn: true, hp: null, nc: false, out: 'Jack 3,5 mm TRRS + USB-C', kit: '2 émetteurs + 1 récepteur + boîtier', price: null, kid: 'La version « pro » de RØDE, avec timecode.', notes: ['Timecode pour la synchronisation.', 'Micros-cravates fournis selon le kit.'] },
  { id: 'rode-wme', brand: 'RØDE', name: 'RØDE Wireless ME', year: 2023, txMax: 1, range: 100, rec: false, lavIn: true, hp: null, nc: false, out: 'Jack 3,5 mm + USB-C', kit: '1 émetteur + 1 récepteur', price: null, kid: 'Très simple. Le récepteur a aussi un micro : parfait pour une interview à deux.', notes: ['Le récepteur contient un micro (la voix de la personne derrière la caméra).', 'GainAssist automatique.'] },
  { id: 'hl-m2s', brand: 'Hollyland', name: 'Hollyland LARK M2S', year: 2025, txMax: 2, range: 300, rec: false, lavIn: false, hp: null, nc: true, out: 'Jack 3,5 mm TRS (récepteur caméra) ou USB-C', kit: '2 émetteurs + récepteur caméra', price: 89, kid: 'Micro minuscule (7 g), presque invisible, petit prix.', notes: ['Réduction de bruit sur un bouton.', 'Choisissez la version « Camera » ou « Combo » pour l\'appareil photo.'] },
  { id: 'hl-max2', brand: 'Hollyland', name: 'Hollyland LARK MAX 2', year: 2025, txMax: 2, range: 340, rec: '32 bits flottants', lavIn: null, hp: null, nc: true, out: 'Jack 3,5 mm + USB-C (32 bits flottants)', kit: '2 émetteurs + récepteur caméra', price: 249, kid: 'Très complet, et on peut écouter sans fil avec un casque.', notes: ['Timecode intégré.', 'Réduction de bruit par IA réglable.'] },
  { id: 'senn-profile', brand: 'Sennheiser', name: 'Sennheiser Profile Wireless', year: 2024, txMax: 2, range: 245, rec: 'Oui (16 Go, ≈ 30 h)', lavIn: true, hp: true, nc: false, out: 'Jack 3,5 mm + USB-C / Lightning', kit: '2 émetteurs + récepteur + barre de charge', price: 299, kid: 'Si le signal faiblit, le micro enregistre tout seul une copie.', notes: ['Mode « Backup » : enregistrement automatique si la liaison faiblit.', 'Canal de sécurité contre la saturation.'] },
  { id: 'sara-b2p', brand: 'Saramonic', name: 'Saramonic Blink500 B2+', year: 2024, txMax: 2, range: 150, rec: false, lavIn: false, hp: true, nc: true, out: 'Jack 3,5 mm (câbles TRS et TRRS) + USB-C / Lightning', kit: '2 émetteurs + 1 récepteur + boîtier', price: 129, kid: 'Petit prix, fait le travail pour débuter.', notes: ['Utilisez le câble TRS (2 anneaux) pour la caméra, le TRRS (3 anneaux) pour un téléphone.'] },
  { id: 'shure-movemic', brand: 'Shure', name: 'Shure MoveMic Two (kit récepteur)', year: 2024, txMax: 2, range: 30, rec: false, lavIn: false, hp: true, nc: true, out: 'Jack 3,5 mm TRS + USB-C', kit: '2 micros + récepteur + boîtier', price: 449, kid: 'Résiste aux éclaboussures. Portée courte : restez près de la caméra.', notes: ['Liaison Bluetooth LE : portée ≈ 30 m.', 'Micros résistants à la pluie (IPX4).'] },
  { id: 'godox-ml2', brand: 'Godox', name: 'Godox MoveLink II', year: 2024, txMax: 2, range: 100, rec: false, lavIn: true, hp: false, nc: true, out: 'Jack 3,5 mm (câbles TRS et TRRS)', kit: 'M1 : 1 émetteur · M2 : 2 émetteurs', price: 139, kid: 'Prix doux, simple à brancher.', notes: ['Version M1 (1 personne) ou M2 (2 personnes).'] },
  { id: 'deity-theos', brand: 'Deity', name: 'Deity Theos (UHF numérique)', year: 2024, txMax: 2, range: 90, rec: '24 bits ou 32 bits flottants', lavIn: true, hp: null, nc: false, out: 'Jack 3,5 mm (récepteur caméra 2 canaux)', kit: '2 émetteurs + récepteur caméra', price: null, kid: 'Pour les pros : il utilise d\'autres ondes (UHF), moins encombrées que le Wi-Fi.', notes: ['Bande UHF au lieu du 2,4 GHz, antennes amovibles.', 'Réglage à distance par application.'] },
];

// ---------------------------------------------------------------------------
// MICROS XLR (prise ronde à 3 broches). power = alimentation nécessaire.
// ---------------------------------------------------------------------------
export const XLR_MICS = [
  { id: 'sm7b', brand: 'Shure', name: 'Shure SM7B', kind: 'Dynamique', power: 'Aucune', p48: false, usb: false, hungry: true, use: 'Podcast, voix-off', place: '3 à 8 cm de la bouche', kid: 'Le micro des podcasts célèbres. Il aime qu\'on parle tout près, mais il a besoin de beaucoup de « volume » (gain).' },
  { id: 'sm7db', brand: 'Shure', name: 'Shure SM7dB', kind: 'Dynamique + préampli intégré', power: '48 V (pour son préampli)', p48: true, usb: false, hungry: false, use: 'Podcast, voix-off', place: '3 à 8 cm de la bouche', kid: 'Comme le SM7B, avec un petit amplificateur caché dedans : il faut allumer le 48 V.' },
  { id: 'sm58', brand: 'Shure', name: 'Shure SM58', kind: 'Dynamique', power: 'Aucune', p48: false, usb: false, hungry: true, use: 'Interview micro à la main, chant', place: '5 à 10 cm de la bouche', kid: 'Le micro « boule » indestructible.' },
  { id: 'mv7p', brand: 'Shure', name: 'Shure MV7+', kind: 'Dynamique', power: 'Aucune (XLR) / USB-C', p48: false, usb: true, hungry: true, use: 'Podcast, streaming', place: '5 à 10 cm', kid: 'Deux prises : XLR ou USB-C pour l\'ordinateur.' },
  { id: 'podmic', brand: 'RØDE', name: 'RØDE PodMic', kind: 'Dynamique', power: 'Aucune', p48: false, usb: false, hungry: true, use: 'Podcast', place: '5 à 10 cm', kid: 'Petit prix, fait pour les podcasts.' },
  { id: 'podmic-usb', brand: 'RØDE', name: 'RØDE PodMic USB', kind: 'Dynamique', power: 'Aucune (XLR) / USB-C', p48: false, usb: true, hungry: true, use: 'Podcast, streaming', place: '5 à 10 cm', kid: 'Le PodMic avec une prise USB-C en plus.' },
  { id: 'procaster', brand: 'RØDE', name: 'RØDE Procaster', kind: 'Dynamique', power: 'Aucune', p48: false, usb: false, hungry: true, use: 'Podcast, radio', place: '5 à 10 cm', kid: 'Micro de radio, ignore bien les bruits de la pièce.' },
  { id: 're20', brand: 'Electro-Voice', name: 'Electro-Voice RE20', kind: 'Dynamique', power: 'Aucune', p48: false, usb: false, hungry: true, use: 'Radio, voix-off', place: '5 à 15 cm', kid: 'Micro de studio radio, voix chaude.' },
  { id: 'nt1-5', brand: 'RØDE', name: 'RØDE NT1 (5e gén.)', kind: 'Condensateur', power: '48 V (XLR) / USB-C', p48: true, usb: true, hungry: false, use: 'Voix-off en pièce calme', place: '15 à 25 cm, avec filtre anti-pop', kid: 'Très précis et très silencieux. Il entend aussi la pièce : à utiliser dans un endroit calme.' },
  { id: 'at2020', brand: 'Audio-Technica', name: 'Audio-Technica AT2020', kind: 'Condensateur', power: '48 V', p48: true, usb: false, hungry: false, use: 'Voix, home studio', place: '15 à 25 cm', kid: 'Condensateur abordable pour débuter.' },
  { id: 'mke600', brand: 'Sennheiser', name: 'Sennheiser MKE 600', kind: 'Canon (shotgun)', power: '48 V ou 1 pile AA', p48: true, aa: true, usb: false, hungry: false, use: 'Perche, tournage', place: 'Sur perche, 30 à 60 cm au-dessus de la tête', kid: 'Micro « fusil » : il écoute droit devant. Avec une pile, il marche même branché en jack sur la caméra.' },
  { id: 'mkh416', brand: 'Sennheiser', name: 'Sennheiser MKH 416', kind: 'Canon (shotgun)', power: '48 V', p48: true, usb: false, hungry: false, use: 'Cinéma, voix-off', place: 'Sur perche, 30 à 60 cm', kid: 'Le micro canon des films et de la télé.' },
  { id: 'ntg5', brand: 'RØDE', name: 'RØDE NTG5', kind: 'Canon (shotgun)', power: '48 V', p48: true, usb: false, hungry: false, use: 'Perche, documentaire', place: 'Sur perche, 30 à 60 cm', kid: 'Micro canon léger, idéal sur perche.' },
  { id: 'ntg3', brand: 'RØDE', name: 'RØDE NTG3', kind: 'Canon (shotgun)', power: '48 V', p48: true, usb: false, hungry: false, use: 'Tournage en extérieur', place: 'Sur perche, 30 à 60 cm', kid: 'Robuste, supporte l\'humidité.' },
  { id: 'at875r', brand: 'Audio-Technica', name: 'Audio-Technica AT875R', kind: 'Canon court', power: 'Alimentation fantôme (11–52 V)', p48: true, usb: false, hungry: false, use: 'Caméra, perche', place: 'Sur perche ou caméra', kid: 'Petit micro canon pas cher.' },
];
/** Comment relier un micro XLR à un appareil photo */
export const XLR_ROUTES = [
  { id: 'cam', short: 'Prises XLR de la caméra', name: 'Entrées XLR de la caméra', when: (cam) => !!cam.audio.xlr, how: (cam) => `Votre ${cam.name} : ${cam.audio.xlr}. Branchez le câble XLR directement, choisissez « micro » et activez le 48 V seulement si le micro en a besoin.` },
  { id: 'adapt-digital', short: 'Adaptateur sur la griffe', name: 'Adaptateur XLR sur la griffe', when: () => true, how: (cam) => cam.brand === 'Sony' ? 'Adaptateur Sony XLR-K3M : il se clipse dans la griffe Multi Interface et donne 2 entrées XLR avec 48 V, sans câble ni pile. Vérifiez que votre boîtier figure dans la liste de compatibilité Sony.' : 'Adaptateur TASCAM CA-XLR2d-C : il se clipse dans la griffe multifonction Canon et donne 2 entrées XLR avec 48 V. Vérifiez que votre boîtier figure dans la liste de compatibilité.' },
  { id: 'adapt-analog', short: 'Adaptateur à piles', name: 'Adaptateur XLR « analogique »', when: (cam) => cam.audio.mic, how: () => 'TASCAM CA-XLR2d-AN (ou équivalent) : boîtier à piles avec entrées XLR et 48 V, relié à l\'entrée MIC 3,5 mm de la caméra. Marche avec presque toutes les caméras.' },
  { id: 'recorder', name: 'Enregistreur ou console à part', when: () => true, how: () => 'Branchez le micro sur un enregistreur (Zoom, Tascam…) ou une console de podcast comme le RØDECaster. Le son est enregistré à part : on le cale sur l\'image au montage (gardez le son de la caméra comme repère).' },
];

// ---------------------------------------------------------------------------
// ÉCLAIRAGE
// ---------------------------------------------------------------------------
export const LIGHT_TYPES = [
  { id: 'softbox', name: 'Softbox', desc: 'Boîte diffusante devant une source LED : lumière douce, ombres progressives. La source la plus utile pour un visage.', soft: 0.85 },
  { id: 'led', name: 'Projecteur LED', desc: 'Source puissante et réglable (intensité, souvent bicolore 2 700–6 500 K). Dure sans modificateur.', soft: 0.25 },
  { id: 'panel', name: 'Panneau LED', desc: 'Surface plate, compacte, lumière moyennement douce. Pratique en petite pièce.', soft: 0.55 },
  { id: 'ring', name: 'Ring light', desc: 'Anneau autour de l\'objectif : lumière frontale sans ombre, reflet circulaire dans les yeux. Rendu plat.', soft: 0.6 },
  { id: 'reflector', name: 'Réflecteur', desc: 'Renvoie une partie de la lumière existante pour déboucher les ombres. Aucune alimentation.', soft: 0.9 },
  { id: 'diffuser', name: 'Diffuseur', desc: 'Tissu translucide placé devant une source : agrandit la source, adoucit les ombres, réduit l\'intensité.', soft: 1 },
  { id: 'natural', name: 'Lumière naturelle', desc: 'Fenêtre : douce et gratuite, mais change avec l\'heure et la météo (≈ 5 500–6 500 K de jour).', soft: 0.8 },
];

export const LIGHT_SCHEMES = [
  { id: '3pts', name: 'Éclairage trois points', desc: 'Key à 45°, fill opposée et plus faible, backlight derrière le sujet pour le détacher du fond.',
    lights: [{ role: 'key', az: -45, dist: 1.6, h: 2.0, int: 1, k: 5600 }, { role: 'fill', az: 45, dist: 1.8, h: 1.7, int: 0.35, k: 5600 }, { role: 'back', az: 160, dist: 1.6, h: 2.3, int: 0.7, k: 5600 }] },
  { id: '45', name: 'Éclairage à 45°', desc: 'Une seule source à 45° horizontalement et légèrement au-dessus des yeux : modelé naturel du visage.',
    lights: [{ role: 'key', az: -45, dist: 1.5, h: 2.0, int: 1, k: 5600 }] },
  { id: 'front', name: 'Éclairage frontal', desc: 'Source dans l\'axe de la caméra : peu d\'ombres, visage aplati mais flatteur pour la peau.',
    lights: [{ role: 'key', az: 0, dist: 1.4, h: 1.75, int: 0.9, k: 5600 }] },
  { id: 'side', name: 'Éclairage latéral', desc: 'Source à 90° : moitié du visage dans l\'ombre, rendu dramatique.',
    lights: [{ role: 'key', az: -90, dist: 1.3, h: 1.7, int: 1, k: 5600 }] },
  { id: 'rembrandt', name: 'Éclairage Rembrandt', desc: 'Key à environ 45° et en hauteur : un petit triangle de lumière apparaît sous l\'œil côté ombre.',
    lights: [{ role: 'key', az: -50, dist: 1.4, h: 2.3, int: 1.1, k: 4800 }, { role: 'fill', az: 40, dist: 2, h: 1.6, int: 0.12, k: 5600 }] },
  { id: 'rim', name: 'Rim light (contour)', desc: 'Deux sources derrière le sujet, de chaque côté : liseré lumineux sur les contours.',
    lights: [{ role: 'rim', az: 135, dist: 1.4, h: 1.9, int: 0.9, k: 6500 }, { role: 'rim', az: -135, dist: 1.4, h: 1.9, int: 0.9, k: 6500 }, { role: 'fill', az: 0, dist: 2, h: 1.7, int: 0.15, k: 5600 }] },
];

export const LIGHT_ROLES = {
  key: { name: 'Key light', desc: 'Lumière principale : elle sculpte le visage et fixe l\'exposition.' },
  fill: { name: 'Fill light', desc: 'Lumière d\'appoint : elle débouche les ombres créées par la key, sans les supprimer.' },
  back: { name: 'Backlight', desc: 'Contre-jour : derrière et au-dessus du sujet, il détache la tête et les épaules du fond.' },
  rim: { name: 'Rim light', desc: 'Lumière de contour, rasante et arrière : un liseré lumineux souligne la silhouette.' },
};

// ---------------------------------------------------------------------------
// ENVIRONNEMENTS du studio virtuel (dimensions en mètres)
// ---------------------------------------------------------------------------
export const ENVIRONMENTS = [
  { id: 'studio-podcast', name: 'Studio podcast', mood: ['coloré', 'pro'], icon: 'mic', L: 7.0, W: 6.0, H: 3.0, floorTex: 'wood', floor: 0xf0dcc4, wall: 0xeee3d6, back: { tex: 'paint', color: 0x2f5f66 },
    fixtures: [['acoustic', 'N', -2.2], ['acoustic', 'N', 2.2], ['neon', 'N', 0, 'ON AIR', '#ff6f61'], ['ledstrip', 'N', 0, 6.2, '#ff9a5c']],
    furniture: [['shelf', -3.0, -2.7, 0], ['plant', 3.0, -2.6, 0], ['plant', -3.1, 2.3, 0], ['lamp', 2.6, -2.4, 0], ['rug', 0, -1.3, 90]], door: { wall: 'S', pos: 2.6 }, window: { wall: 'E', pos: -0.5 } },
  { id: 'podcast-dark', name: 'Studio podcast sombre', mood: ['sombre', 'pro'], icon: 'mic', L: 8.5, W: 7.0, H: 3.2, floorTex: 'wood', floor: 0x8a6a52, wall: 0x2c3138, back: { tex: 'paint', color: 0x1d2229 },
    fixtures: [['acoustic', 'N', -3.0], ['acoustic', 'N', -1.6], ['acoustic', 'N', 1.6], ['acoustic', 'N', 3.0], ['neon', 'N', 0, 'PODCAST', '#ffb36b'], ['ledstrip', 'N', 0, 8.2, '#8a6cff']],
    furniture: [['shelf', -3.6, -3.2, 0], ['plant', 3.7, -3.1, 0], ['lamp', 3.0, -3.0, 0], ['lamp', -2.8, -3.0, 0], ['plant', -3.8, 2.9, 0], ['rug', 0, -1.4, 90]], door: { wall: 'S', pos: 3.2 }, window: null },
  { id: 'talk-show', name: 'Plateau talk-show', mood: ['sombre', 'pro', 'grand'], icon: 'cube', L: 13, W: 10, H: 4.5, floorTex: 'concrete', floor: 0x3b3f46, wall: 0x2a2f37, back: { tex: 'paint', color: 0x16324a },
    fixtures: [['ledstrip', 'N', -3.5, 5.5, '#45d6c5'], ['ledstrip', 'N', 3.5, 5.5, '#ff7a59'], ['neon', 'N', 0, 'TALK', '#ffd166'], ['shelves', 'N', -5.2], ['shelves', 'N', 5.2]],
    furniture: [['plant', -6, -4.5, 0], ['plant', 6, -4.5, 0], ['sofa', -4.6, -3.4, 0], ['lamp', 4.8, -4.2, 0], ['rug', 0, -2.2, 90]], door: { wall: 'S', pos: 5 }, window: null },
  // ---------------- décors supplémentaires (ambiances variées)
  { id: 'scandi', name: 'Salon scandinave', mood: ['lumineux', 'naturel'], icon: 'home', L: 6.5, W: 5.5, H: 2.8, floorTex: 'wood', floor: 0xe6d3b8, wall: 0xf6f3ee, back: { tex: 'paint', color: 0xefe9e0 },
    fixtures: [['slats', 'N', -1.6, 1.6, 0xd9b48a], ['gallery', 'N', 1.3, 0]], furniture: [['sofa', 1.3, -2.25, 0], ['plant', -2.8, -2.3, 0], ['lamp', 2.7, -2.3, 0], ['rug', 0.6, -1.3, 90], ['pouf', -0.9, -2.2, 0]], door: { wall: 'S', pos: 2.2 }, window: { wall: 'W', pos: -0.8 } },
  { id: 'cafe', name: 'Café cosy', mood: ['sombre', 'naturel'], icon: 'home', L: 7, W: 6, H: 3.1, floorTex: 'wood', floor: 0x7a5236, wall: 0x3b2e28, back: { tex: 'brick', color: 0xb58a72 },
    fixtures: [['shelves', 'N', -2.2], ['shelves', 'N', 2.2], ['neon', 'N', 0, 'CAFÉ', '#ffb36b'], ['ledstrip', 'N', 0, 6.6, '#ff9a4d']], furniture: [['lamp', -3, -2.6, 0], ['lamp', 3, -2.6, 0], ['plant', -3.1, 2.5, 0], ['stool', 2.5, -2.5, 0], ['counter', -2.2, -2.6, 0]], door: { wall: 'S', pos: 2.5 }, window: null },
  { id: 'gaming', name: 'Setup gaming néon', mood: ['sombre', 'coloré'], icon: 'cube', L: 5.5, W: 5, H: 2.7, floorTex: 'wood', floor: 0x3a3d44, wall: 0x22252c, back: { tex: 'paint', color: 0x181a22 },
    fixtures: [['vbars', 'N', 0, 7, '#8a6cff'], ['ring', 'N', 0, '#45d6c5', 0.55], ['neon', 'N', -1.7, 'GG', '#ff4fd8'], ['ledstrip', 'N', 0, 5.2, '#3d7bff']], furniture: [['shelf', 2.3, -2.2, 0], ['plant', -2.4, -2.1, 0], ['desk', 0, -1.9, 0]], door: { wall: 'S', pos: 1.8 }, window: null },
  { id: 'library', name: 'Bibliothèque', mood: ['sombre', 'naturel'], icon: 'home', L: 7, W: 6, H: 3.2, floorTex: 'wood', floor: 0x6b4a32, wall: 0x3a3029, back: { tex: 'wood', color: 0x9c6b46 },
    fixtures: [['shelves', 'N', -2.4], ['shelves', 'N', -1.1], ['shelves', 'N', 1.1], ['shelves', 'N', 2.4]], furniture: [['shelf', -3.0, -2.6, 0], ['shelf', 3.0, -2.6, 0], ['lamp', -1.8, -2.6, 0], ['lamp', 1.8, -2.6, 0], ['sofa', 0, -2.4, 0], ['rug', 0, -1.4, 90]], door: { wall: 'S', pos: 2.4 }, window: null },
  { id: 'minimal-white', name: 'Studio blanc minimal', mood: ['lumineux', 'pro'], icon: 'cube', L: 7, W: 6, H: 3.2, floorTex: 'concrete', floor: 0xece9e4, wall: 0xf7f6f3, back: { tex: 'paint', color: 0xf3f1ec },
    fixtures: [['arch', 'N', 0, 0xe9e2d6, 2.0]], furniture: [['plant', 1.6, -2.6, 0], ['stool', -1.4, -2.5, 0]], door: { wall: 'S', pos: 2.4 }, window: { wall: 'E', pos: -1 } },
  { id: 'terracotta', name: 'Arche terracotta', mood: ['lumineux', 'coloré'], icon: 'home', L: 6.5, W: 5.5, H: 3, floorTex: 'wood', floor: 0xdcc4a6, wall: 0xf1e4d4, back: { tex: 'paint', color: 0xead6c0 },
    fixtures: [['arch', 'N', 0, 0xc8724f, 1.9]], furniture: [['plant', -1.5, -2.3, 0], ['plant', 1.6, -2.3, 0], ['lamp', 2.6, -2.3, 0], ['rug', 0, -1.2, 90]], door: { wall: 'S', pos: 2.2 }, window: { wall: 'W', pos: -0.6 } },
  { id: 'night-city', name: 'Bureau vue sur la ville (nuit)', mood: ['sombre', 'pro'], icon: 'home', L: 7, W: 6, H: 3, floorTex: 'wood', floor: 0x4a3a30, wall: 0x2a2e35, back: { tex: 'paint', color: 0x20242b },
    fixtures: [['city', 'N', 0, 4.4, 'night']], furniture: [['lamp', -2.8, -2.5, 0], ['plant', 2.9, -2.5, 0], ['shelf', 3.0, 1.5, 270]], door: { wall: 'S', pos: 2.4 }, window: null },
  { id: 'day-city', name: 'Bureau vue sur la ville (jour)', mood: ['lumineux', 'pro'], icon: 'home', L: 7, W: 6, H: 3, floorTex: 'wood', floor: 0xcdb497, wall: 0xf2efe9, back: { tex: 'paint', color: 0xeeeae3 },
    fixtures: [['city', 'N', 0, 4.4, 'day']], furniture: [['plant', -2.9, -2.5, 0], ['plant', 2.9, -2.5, 0], ['sofa', -2.3, 1.8, 90]], door: { wall: 'S', pos: 2.4 }, window: null },
  { id: 'green-wall', name: 'Mur végétal', mood: ['naturel', 'lumineux'], icon: 'home', L: 7, W: 6, H: 3, floorTex: 'wood', floor: 0xcfb58f, wall: 0xf1ede6, back: { tex: 'paint', color: 0xe8e4dc },
    fixtures: [['plantwall', 'N', 0, 3.6]], furniture: [['plant', -2.7, -2.6, 0], ['lamp', 2.7, -2.6, 0], ['rug', 0, -1.4, 90]], door: { wall: 'S', pos: 2.4 }, window: { wall: 'E', pos: -1 } },
  { id: 'news', name: 'Plateau journal TV', mood: ['pro', 'sombre', 'grand'], icon: 'cube', L: 11, W: 9, H: 4.2, floorTex: 'concrete', floor: 0x2f343c, wall: 0x232830, back: { tex: 'paint', color: 0x14243a },
    fixtures: [['screen', 'N', 0, '#0d47a1,#26c6da', 3.4], ['ledstrip', 'N', 0, 10.5, '#2f8cff'], ['vbars', 'N', -3.6, 4, '#2f8cff'], ['vbars', 'N', 3.6, 4, '#2f8cff']], furniture: [['plant', -5, -4, 0], ['plant', 5, -4, 0]], door: { wall: 'S', pos: 4 }, window: null },
  { id: 'loft-indus', name: 'Loft industriel sombre', mood: ['sombre', 'naturel'], icon: 'home', L: 9, W: 7, H: 3.8, floorTex: 'concrete', floor: 0x5a5651, wall: 0x3a3632, back: { tex: 'brick', color: 0x8a6a5e },
    fixtures: [['vbars', 'N', 0, 6, '#ffb36b'], ['shelves', 'N', -3.2]], furniture: [['lamp', -3.6, -3, 0], ['lamp', 3.6, -3, 0], ['sofa', 2.8, -2.8, 0], ['plant', -4, 3, 0], ['rug', 0, -1.6, 90]], door: { wall: 'S', pos: 3 }, window: { wall: 'W', pos: 0.5 } },
  { id: 'pastel', name: 'Studio pastel', mood: ['lumineux', 'coloré'], icon: 'cube', L: 6, W: 5.5, H: 2.9, floorTex: 'wood', floor: 0xe8d6c6, wall: 0xfbeef0, back: { tex: 'paint', color: 0xf6c7d1 },
    fixtures: [['arch', 'N', -1.3, 0xbfe3d6, 1.4], ['ring', 'N', 1.5, '#ffd1dc', 0.5]], furniture: [['plant', 2.5, -2.2, 0], ['pouf', -2.3, -2.1, 0], ['rug', 0, -1.2, 90]], door: { wall: 'S', pos: 2.1 }, window: { wall: 'E', pos: -0.6 } },
  { id: 'jazz', name: 'Club velours', mood: ['sombre', 'coloré'], icon: 'mic', L: 7.5, W: 6.5, H: 3.3, floorTex: 'wood', floor: 0x3a2620, wall: 0x2a1a1c, back: { tex: 'paint', color: 0x2a1418 },
    fixtures: [['curtain', 'N', 0, 0x7a1f2b, 7.2], ['neon', 'N', 0, 'LIVE', '#ff5a5f']], furniture: [['lamp', -3.1, -2.8, 0], ['lamp', 3.1, -2.8, 0], ['plant', -3.4, 2.8, 0], ['stool', 2.4, -2.7, 0]], door: { wall: 'S', pos: 2.6 }, window: null },
  { id: 'tech', name: 'Bureau tech', mood: ['pro', 'sombre'], icon: 'cube', L: 7, W: 6, H: 3, floorTex: 'wood', floor: 0x5b4a3e, wall: 0x2c3036, back: { tex: 'paint', color: 0x23272d },
    fixtures: [['slats', 'N', -1.9, 2.4, 0x8a5e3c], ['screen', 'N', 1.6, '#14213d,#1fb5a8', 1.6], ['ledstrip', 'N', 0, 6.6, '#1fb5a8']], furniture: [['shelf', 3.0, -2.5, 0], ['plant', -3.0, -2.5, 0]], door: { wall: 'S', pos: 2.4 }, window: null },
  { id: 'atelier', name: 'Atelier créatif', mood: ['lumineux', 'coloré'], icon: 'home', L: 8, W: 6.5, H: 3.4, floorTex: 'concrete', floor: 0xcfc8bd, wall: 0xf1eee8, back: { tex: 'concrete', color: 0xe5e0d8 },
    fixtures: [['gallery', 'N', -1.6, 1], ['gallery', 'N', 1.8, 2], ['shelves', 'E', -1]], furniture: [['plant', -3.5, -2.8, 0], ['stool', 3.0, -2.7, 0], ['counter', 3.2, 1, 270]], door: { wall: 'S', pos: 2.8 }, window: { wall: 'W', pos: -1 }, window2: { wall: 'W', pos: 1.2 } },
  { id: 'zen', name: 'Espace zen', mood: ['naturel', 'lumineux'], icon: 'home', L: 6.5, W: 5.5, H: 2.9, floorTex: 'wood', floor: 0xd8c09e, wall: 0xf3efe7, back: { tex: 'paint', color: 0xe9e2d4 },
    fixtures: [['slats', 'N', 0, 3.4, 0xd4b48c]], furniture: [['plant', -2.5, -2.3, 0], ['plant', 2.5, -2.3, 0], ['pouf', -1.5, -2.2, 0], ['lamp', 1.6, -2.3, 0], ['rug', 0, -1.2, 90]], door: { wall: 'S', pos: 2.2 }, window: { wall: 'E', pos: -0.8 } },
  { id: 'beauty', name: 'Coin beauté', mood: ['lumineux', 'coloré'], icon: 'home', L: 5.5, W: 5, H: 2.8, floorTex: 'wood', floor: 0xeadbd0, wall: 0xfbf2ef, back: { tex: 'paint', color: 0xf3d9d3 },
    fixtures: [['ring', 'N', 0, '#fff1e6', 0.6], ['gallery', 'N', 0, 3]], furniture: [['plant', -2.2, -2.1, 0], ['stool', 1.9, -2.0, 0], ['shelf', 2.3, -2.1, 0]], door: { wall: 'S', pos: 1.9 }, window: { wall: 'W', pos: -0.5 } },
  { id: 'radio', name: 'Studio radio', mood: ['sombre', 'pro'], icon: 'mic', L: 6.5, W: 5.5, H: 2.9, floorTex: 'wood', floor: 0x3f3a36, wall: 0x262a30, back: { tex: 'paint', color: 0x1e2228 },
    fixtures: [['acoustic', 'N', -1.8, [0x2b2f36, 0x3a404a, 0x1f6f6a]], ['acoustic', 'N', 1.8, [0x2b2f36, 0x3a404a, 0x1f6f6a]], ['neon', 'N', 0, 'ON AIR', '#ff3b30'], ['vbars', 'E', 0, 4, '#ff3b30']], furniture: [['lamp', -2.8, -2.3, 0], ['plant', 2.9, -2.3, 0]], door: { wall: 'S', pos: 2.2 }, window: null },
  { id: 'classroom', name: 'Salle de cours', mood: ['lumineux', 'pro'], icon: 'home', L: 8, W: 7, H: 3, floorTex: 'tile', floor: 0xd9d6cf, wall: 0xf3f2ee, back: { tex: 'paint', color: 0xeeeeea },
    fixtures: [['screen', 'N', 0, '#f7f7f4,#e9eef2', 2.6], ['shelves', 'N', -3]], furniture: [['plant', 3.4, -3.0, 0], ['desk', -2.6, -2.6, 0]], door: { wall: 'S', pos: 3 }, window: { wall: 'E', pos: -1.5 }, window2: { wall: 'E', pos: 1.5 } },
  { id: 'concrete-neon', name: 'Béton & néon', mood: ['sombre', 'coloré'], icon: 'cube', L: 7.5, W: 6.5, H: 3.4, floorTex: 'concrete', floor: 0x55524e, wall: 0x45423f, back: { tex: 'concrete', color: 0x6d6964 },
    fixtures: [['neon', 'N', 0, 'REC', '#ff3b30'], ['vbars', 'N', -2.4, 3, '#ff7a59'], ['vbars', 'N', 2.4, 3, '#45d6c5']], furniture: [['plant', -3.2, -2.8, 0], ['stool', 2.6, -2.8, 0]], door: { wall: 'S', pos: 2.6 }, window: null },
  { id: 'boho', name: 'Salon bohème', mood: ['naturel', 'lumineux'], icon: 'home', L: 7, W: 6, H: 3, floorTex: 'wood', floor: 0xc9a77f, wall: 0xf3e9dc, back: { tex: 'paint', color: 0xeadcc8 },
    fixtures: [['curtain', 'N', -1.8, 0xe8d8c0, 2.4], ['gallery', 'N', 1.6, 2]], furniture: [['plant', -3.0, -2.6, 0], ['plant', 3.0, -2.6, 0], ['pouf', 1.0, -2.4, 0], ['lamp', 2.3, -2.6, 0], ['sofa', -1.4, -2.5, 0], ['rug', 0, -1.4, 90]], door: { wall: 'S', pos: 2.4 }, window: { wall: 'W', pos: 0 } },
  { id: 'gallery-white', name: 'Galerie d\'art', mood: ['lumineux', 'pro', 'grand'], icon: 'cube', L: 10, W: 8, H: 3.8, floorTex: 'concrete', floor: 0xe9e6e0, wall: 0xfafaf8, back: { tex: 'paint', color: 0xf7f6f3 },
    fixtures: [['gallery', 'N', -2.6, 0], ['gallery', 'N', 2.6, 1], ['gallery', 'E', 0, 2], ['gallery', 'W', 0, 3]], furniture: [['bench', 0, -1.5, 0], ['plant', -4.5, -3.6, 0]], door: { wall: 'S', pos: 3.5 }, window: null },
  { id: 'sunset', name: 'Mur coucher de soleil', mood: ['coloré', 'lumineux'], icon: 'sun', L: 6.5, W: 5.5, H: 3, floorTex: 'wood', floor: 0xd2b591, wall: 0xf5e9df, back: { tex: 'paint', color: 0xf4b183 },
    fixtures: [['screen', 'N', 0, '#ff7e5f,#feb47b', 3.2], ['ledstrip', 'N', 0, 6.2, '#ff9a4d']], furniture: [['plant', -2.6, -2.3, 0], ['plant', 2.6, -2.3, 0], ['stool', 1.6, -2.2, 0]], door: { wall: 'S', pos: 2.2 }, window: null },
  { id: 'hangar', name: 'Hangar géant', mood: ['grand', 'sombre', 'pro'], icon: 'cube', L: 20, W: 15, H: 7, floorTex: 'concrete', floor: 0x4a4744, wall: 0x3a3836, back: { tex: 'brick', color: 0x6e5a50 },
    fixtures: [['vbars', 'N', -6, 6, '#ffb36b'], ['vbars', 'N', 6, 6, '#45d6c5'], ['neon', 'N', 0, 'STUDIO', '#ffd166']], furniture: [['sofa', -6, -6.2, 0], ['plant', 8, -6.6, 0], ['plant', -8.5, -6.6, 0], ['lamp', 4, -6.5, 0]], door: { wall: 'S', pos: 7 }, window: { wall: 'W', pos: -2 }, window2: { wall: 'W', pos: 3 } },
  { id: 'studio-youtube', name: 'Studio YouTube', mood: ['lumineux', 'coloré'], icon: 'play', L: 8.0, W: 6.5, H: 3.2, floorTex: 'concrete', floor: 0xf3e9dc, wall: 0xf1e8de, back: { tex: 'paint', color: 0xf0c49e },
    fixtures: [['shelves', 'N', -2.2], ['shelves', 'N', 2.2], ['neon', 'N', 0, 'HELLO', '#45d6c5'], ['ledstrip', 'N', 0, 7.6, '#8a6cff']],
    furniture: [['plant', -3.5, -2.8, 0], ['plant', 3.5, -2.8, 0], ['lamp', -2.9, -2.6, 0], ['frame', 3.98, 0, -90]], door: { wall: 'S', pos: 3 }, window: { wall: 'W', pos: -0.8 } },
  { id: 'loft', name: 'Loft lumineux', mood: ['naturel', 'lumineux'], icon: 'sun', L: 10, W: 7, H: 3.6, floorTex: 'wood', floor: 0xe8d2b8, wall: 0xf3eee6, back: { tex: 'brick' },
    fixtures: [['ledstrip', 'N', 0, 9.5, '#ffb36b']],
    furniture: [['sofa', -3.2, -2.7, 0], ['shelf', 3.8, -3.2, 0], ['plant', -4.6, -3.0, 0], ['plant', 4.6, 2.8, 0], ['lamp', -1.8, -3.0, 0], ['rug', -3.2, -1.6, 90]], door: { wall: 'S', pos: 4 }, window: { wall: 'W', pos: -1.2 }, window2: { wall: 'W', pos: 1.4 } },
  { id: 'tv-set', name: 'Plateau TV', mood: ['pro', 'grand', 'sombre'], icon: 'cube', L: 16, W: 12, H: 6, floorTex: 'concrete', floor: 0xd9d4cc, wall: 0xe8e4de, back: { tex: 'paint', color: 0x1f3550 },
    fixtures: [['ledstrip', 'N', -4, 6, '#45d6c5'], ['ledstrip', 'N', 4, 6, '#ff7a59'], ['neon', 'N', 0, 'LIVE', '#ff5a5f'], ['acoustic', 'N', -5.5], ['acoustic', 'N', 5.5]],
    furniture: [['backdrop', 0, -5.6, 0], ['plant', -7, -5.3, 0], ['plant', 7, -5.3, 0], ['sofa', -5, -4.2, 0], ['lamp', 6, -5, 0], ['rug', 0, -2.5, 90]], door: { wall: 'S', pos: 6 }, window: { wall: 'E', pos: -3 } },
  { id: 'big-studio', name: 'Grand plateau', mood: ['grand', 'naturel'], icon: 'cube', L: 14, W: 10, H: 5, floorTex: 'wood', floor: 0xe9d6be, wall: 0xf1ebe2, back: { tex: 'brick' },
    fixtures: [['ledstrip', 'N', 0, 13, '#ffb36b'], ['neon', 'N', 3.5, 'STUDIO', '#8a6cff'], ['shelves', 'N', -4.5]],
    furniture: [['sofa', -5, -4.2, 0], ['shelf', 6, -4.7, 0], ['plant', -6.6, -4.5, 0], ['plant', 6.6, 4.2, 0], ['lamp', -3, -4.4, 0], ['rug', -5, -2.8, 90], ['table', -5, -3.1, 0]], door: { wall: 'S', pos: 5.5 }, window: { wall: 'W', pos: -2 }, window2: { wall: 'W', pos: 2 } },
  { id: 'street', name: 'Rue en ville', mood: ['exterieur'], icon: 'home', L: 16, W: 16, H: 0, floor: 0x9a9690, wall: 0, outdoor: true, street: true, furniture: [['bench', 2.5, -2.6, 0]], door: null, window: null },
  { id: 'studio', name: 'Studio professionnel', mood: ['pro', 'grand'], icon: 'cube', L: 10.0, W: 8.0, H: 4.0, floorTex: 'concrete', floor: 0xe6e2dc, wall: 0xeeeae4, furniture: [['backdrop', 0, -3.6, 0], ['plant', 4.5, -3.5, 0]], door: { wall: 'S', pos: 4 }, window: { wall: 'E', pos: -2 } },
  { id: 'empty', name: 'Studio blanc (cyclo)', mood: ['lumineux', 'pro'], icon: 'cube', L: 9.0, W: 7.0, H: 3.5, floorTex: 'concrete', floor: 0xf2efea, wall: 0xf7f5f1, furniture: [], door: null, window: null },
  { id: 'living', name: 'Salon cosy', mood: ['lumineux', 'naturel'], icon: 'sofa', L: 7.0, W: 5.2, H: 2.7, floorTex: 'wood', floor: 0xf2e2cf, wall: 0xf1ebe0, back: { tex: 'paint', color: 0xb9cbbf }, fixtures: [['shelves', 'N', 2.2]], furniture: [['sofa', -1.8, -2.1, 0], ['shelf', -3.0, -2.4, 0], ['plant', 3.0, -2.2, 0], ['plant', -3.1, 2.1, 0], ['lamp', 0.4, -2.2, 0]], door: { wall: 'S', pos: 2.4 }, window: { wall: 'W', pos: 0 } },
  { id: 'office', name: 'Bureau', mood: ['naturel'], icon: 'edit', L: 5.0, W: 4.5, H: 2.7, floorTex: 'concrete', floor: 0xf4f1ec, wall: 0xf5f3ef, back: { tex: 'wood', color: 0xf1dcc0 }, furniture: [['shelf', -2.0, -2.0, 0], ['plant', 2.1, -1.9, 0], ['lamp', 1.6, -2.0, 0]], door: { wall: 'E', pos: 1.2 }, window: { wall: 'W', pos: -0.4 } },
  { id: 'small-room', name: 'Petite chambre', mood: ['lumineux'], icon: 'home', L: 3.4, W: 3.2, H: 2.5, floorTex: 'wood', floor: 0xffffff, wall: 0xf6f0e6, furniture: [['bed', -0.9, 0.55, 0], ['shelf', 1.15, -1.42, 0], ['plant', 1.4, 1.3, 0], ['frame', -0.6, -1.58, 0]], door: { wall: 'E', pos: 0.9 }, window: { wall: 'N', pos: -0.2 } },
  { id: 'big-room', name: 'Grande chambre', mood: ['naturel'], icon: 'home', L: 5.0, W: 4.5, H: 2.6, floorTex: 'wood', floor: 0xfff6ea, wall: 0xf3ece1, furniture: [['bed', -1.4, 1.3, 0], ['shelf', 1.8, -2.1, 0], ['plant', -2.2, -1.9, 0], ['lamp', -2.2, 0.2, 0]], door: { wall: 'E', pos: 1.4 }, window: { wall: 'N', pos: -0.6 } },
  { id: 'kitchen', name: 'Cuisine', mood: ['lumineux'], icon: 'home', L: 5.0, W: 4.0, H: 2.6, floorTex: 'tile', floor: 0xffffff, wall: 0xf7f2e9, furniture: [['counter', 0, -1.65, 0], ['counter', -2.15, 0.2, 90], ['plant', 2.1, -1.7, 0]], door: { wall: 'E', pos: 0.8 }, window: { wall: 'N', pos: 1.4 } },
  { id: 'outdoor', name: 'Parc (extérieur)', mood: ['exterieur'], icon: 'sun', L: 16, W: 16, H: 0, floor: 0x7fa55a, wall: 0, outdoor: true, furniture: [['tree', -3, -4, 0], ['tree', 4, -5, 0], ['bench', 0, -2.5, 0], ['tree', -5, 2, 0]], door: null, window: null },
];

export const POSES = [
  { id: 'standing', name: 'Debout' },
  { id: 'chair', name: 'Assis sur une chaise' },
  { id: 'sofa', name: 'Assis sur un canapé' },
  { id: 'pouf', name: 'Assis sur un pouf' },
  { id: 'stool', name: 'Assis sur un tabouret haut' },
  { id: 'bed', name: 'Allongé sur un lit' },
  { id: 'floor', name: 'Allongé au sol' },
  { id: 'walking', name: 'En mouvement' },
];

// ---------------------------------------------------------------------------
// PROFILS D'IMAGE (pédagogie + simulation)
// ---------------------------------------------------------------------------
export const PROFILES = [
  { id: 'standard', name: 'Standard / Style d\'image', track: 'A', brands: ['Sony', 'Canon'], when: 'Publication directe, pas d\'étalonnage.', pros: ['Image prête à l\'emploi', 'Aucune compétence d\'étalonnage requise'], cons: ['Hautes lumières qui saturent vite', 'Peu de marge de correction'] },
  { id: 'cinetone', name: 'S-Cinetone (Sony)', track: 'A', brands: ['Sony'], when: 'Rendu « cinéma » prêt à publier, carnations douces.', pros: ['Belles carnations sans étalonnage', 'Hautes lumières plus douces'], cons: ['Uniquement sur les modèles Sony récents (voir fiches)'] },
  { id: 'flat', name: 'Profil Flat / Neutre', track: 'B', brands: ['Sony', 'Canon'], when: 'Étalonnage léger, appareil sans Log.', pros: ['Un peu plus de latitude', 'Fonctionne en 8 bits'], cons: ['Gain limité comparé à un vrai Log'] },
  { id: 'slog2', name: 'S-Log2', track: 'B', brands: ['Sony'], when: 'Anciens boîtiers Sony (ZV-E10, A6400, A7 III).', pros: ['Plus de dynamique qu\'en Standard'], cons: ['En 8 bits, risque de bruit et de cassures de dégradé', 'ISO minimum relevé'] },
  { id: 'slog3', name: 'S-Log3', track: 'B', brands: ['Sony'], when: 'Étalonnage poussé, idéalement en 10 bits.', pros: ['Dynamique maximale', 'Standard de l\'industrie'], cons: ['ISO minimum élevé', 'Doit être surexposé légèrement et étalonné', 'Bruit si sous-exposé'] },
  { id: 'clog', name: 'C-Log', track: 'B', brands: ['Canon'], when: 'Canon EOS R5 (et boîtiers EOS plus anciens).', pros: ['Plus doux que C-Log3, facile à étalonner'], cons: ['Moins de dynamique que C-Log3'] },
  { id: 'clog3', name: 'C-Log3', track: 'B', brands: ['Canon'], when: 'Canon R7, R8, R6 II, R5 (firmware), R5 C, C70 — en 10 bits.', pros: ['Grande dynamique', 'LUT officielles Canon'], cons: ['Indisponible sur R50 et R10', 'Étalonnage obligatoire'] },
  { id: 'hlg', name: 'HLG / HDR PQ', track: 'C', brands: ['Sony', 'Canon'], when: 'Diffusion HDR (YouTube HDR, écrans compatibles).', pros: ['Image HDR directement'], cons: ['Chaîne de diffusion compatible HDR nécessaire'] },
];

// ---------------------------------------------------------------------------
// EXPORT (recommandations publiques YouTube — vérifier la page d'aide)
// ---------------------------------------------------------------------------
export const EXPORTS = [
  { target: 'YouTube 4K (16:9)', res: '3840×2160', fps: 'Cadence d\'origine', codec: 'H.264 ou H.265', rate: '≈ 35–45 Mb/s (24–30 i/s), ≈ 53–68 Mb/s (48–60 i/s) en SDR', audio: 'AAC-LC 48 kHz, 384 kb/s stéréo' },
  { target: 'YouTube 1080p (16:9)', res: '1920×1080', fps: 'Cadence d\'origine', codec: 'H.264', rate: '≈ 8 Mb/s (24–30 i/s), ≈ 12 Mb/s (48–60 i/s)', audio: 'AAC-LC 48 kHz, 384 kb/s' },
  { target: 'Shorts / Reels / TikTok (9:16)', res: '1080×1920', fps: '25–30 i/s', codec: 'H.264', rate: '≈ 10–16 Mb/s (pratique courante, pas de norme officielle publiée)', audio: 'AAC 48 kHz' },
  { target: 'Archive / master', res: 'Résolution d\'origine', fps: 'Cadence d\'origine', codec: 'ProRes 422 HQ ou DNxHR HQX', rate: 'Très élevé (fichiers lourds)', audio: 'PCM 48 kHz 24 bits' },
];

export const SOFTWARE = [
  { name: 'DaVinci Resolve', by: 'Blackmagic Design', os: 'Windows, macOS, Linux', model: 'Version gratuite très complète ; version Studio payante (licence unique)', strength: 'Étalonnage de référence, montage, audio (Fairlight), effets (Fusion)' },
  { name: 'Premiere Pro', by: 'Adobe', os: 'Windows, macOS', model: 'Abonnement Creative Cloud', strength: 'Montage polyvalent, intégration After Effects / Photoshop, sous-titres automatiques' },
  { name: 'Final Cut Pro', by: 'Apple', os: 'macOS (et iPad)', model: 'Achat unique sur le Mac App Store', strength: 'Très rapide sur Mac Apple Silicon, timeline magnétique' },
];
