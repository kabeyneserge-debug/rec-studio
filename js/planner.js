// ============================================================================
// MOTEUR DE CONFIGURATION — règles optiques, d'exposition, d'éclairage et audio
// Entièrement déterministe et vérifiable : l'IA (facultative) ne sert qu'à
// comprendre la description libre et à reformuler les explications.
// ============================================================================
import { CAMERAS, LENSES, SENSORS, ENVIRONMENTS } from './data.js';
import { effectiveSensor, hfov, dof, fmt, fmtM, lensWarning, blurDisk } from './optics.js';

export const VIDEO_TYPES = [
  { id: 'podcast', name: 'Podcast filmé', frameH: 0.8, dist: [1.0, 2.6], eq: [24, 50], spreadAdd: 0, pose: 'chair', desc: 'Cadrage poitrine, personnes assises' },
  { id: 'interview', name: 'Interview', frameH: 0.75, dist: [1.4, 3.0], eq: [35, 85], spreadAdd: 0, pose: 'chair', desc: 'Cadrage poitrine, regard hors caméra' },
  { id: 'youtube', name: 'Vidéo YouTube face caméra', frameH: 0.95, dist: [1.0, 2.2], eq: [20, 40], spreadAdd: 0.1, pose: 'chair', desc: 'Plan taille, décor visible' },
  { id: 'formation', name: 'Vidéo de formation', frameH: 1.2, dist: [1.5, 3.2], eq: [24, 50], spreadAdd: 0.2, pose: 'standing', desc: 'Debout, gestes visibles' },
  { id: 'produit', name: 'Présentation de produit', frameH: 0.45, dist: [0.5, 1.4], eq: [35, 100], spreadAdd: 0.15, pose: 'chair', desc: 'Produit et mains sur une table', product: true },
  { id: 'pub', name: 'Vidéo publicitaire', frameH: 1.35, dist: [1.5, 4.0], eq: [24, 85], spreadAdd: 0.2, pose: 'standing', desc: 'Plan américain soigné' },
  { id: 'portrait', name: 'Portrait cinématographique', frameH: 0.7, dist: [1.5, 3.2], eq: [50, 105], spreadAdd: 0, pose: 'chair', desc: 'Visage, fond très flou' },
  { id: 'vlog', name: 'Vlog', frameH: 0.75, dist: [0.45, 0.75], eq: [14, 24], spreadAdd: 0.1, pose: 'standing', desc: 'Caméra tenue à bout de bras', handheld: true },
  { id: 'exterieur', name: 'Tournage en extérieur', frameH: 1.0, dist: [1.5, 6.0], eq: [24, 70], spreadAdd: 0.2, pose: 'standing', desc: 'Plan taille en extérieur' },
];
export const ARRANGEMENTS = [
  { id: 'side', name: 'Côte à côte, face caméra' },
  { id: 'facing', name: 'Face à face (de trois quarts)' },
  { id: 'arc', name: 'En arc autour d\'une table' },
  { id: 'long', name: 'Derrière une table longue' },
];
export const RENDERS = [
  { id: 'naturel', name: 'Naturel, prêt à publier' },
  { id: 'cinema', name: 'Cinématographique (fond flou, contraste)' },
  { id: 'log', name: 'Étalonnage poussé (Log)' },
];
export const PUBLICATIONS = [
  { id: 'yt4k', name: 'YouTube 16:9 en 4K' },
  { id: 'yt1080', name: 'YouTube 16:9 en 1080p' },
  { id: 'vertical', name: 'Shorts / Reels / TikTok (9:16)' },
  { id: 'both', name: '16:9 + recadrage vertical 9:16' },
];
export const WINDOWS = [
  { id: 'none', name: 'Pas de fenêtre' }, { id: 'left', name: 'Sur le côté gauche' }, { id: 'right', name: 'Sur le côté droit' },
  { id: 'behind-camera', name: 'Derrière la caméra' }, { id: 'behind-people', name: 'Derrière les personnes' },
];
const STOPS = [1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11];
const EYE = { standing: 1.6, chair: 1.2, sofa: 1.12, pouf: 1.05, stool: 1.42 };

const WALL2WIN = { W: 'left', E: 'right', S: 'behind-camera', N: 'behind-people' };
/** Dimensions d'un studio prédéfini (profondeur = axe caméra → fond) */
export function roomFromEnv(id) {
  const e = ENVIRONMENTS.find((x) => x.id === id) || ENVIRONMENTS[0];
  return { preset: e.id, depth: e.W, width: e.L, height: e.H || 2.6, window: e.window ? WALL2WIN[e.window.wall] : 'none' };
}
/** Types de tournage proposés en un clic */
export const SHOOTS = [
  { id: 'podcast-1', name: 'Podcast', people: 1, type: 'podcast', arrangement: 'side', pose: 'chair', icon: 'mic' },
  { id: 'podcast-2', name: 'Podcast', people: 2, type: 'podcast', arrangement: 'side', pose: 'chair', icon: 'mic' },
  { id: 'podcast-3', name: 'Podcast', people: 3, type: 'podcast', arrangement: 'arc', pose: 'chair', icon: 'mic' },
  { id: 'youtube-1', name: 'Vidéo YouTube', people: 1, type: 'youtube', arrangement: 'side', pose: 'chair', icon: 'play' },
  { id: 'youtube-2', name: 'Vidéo YouTube', people: 2, type: 'youtube', arrangement: 'side', pose: 'sofa', icon: 'play' },
  { id: 'youtube-3', name: 'Vidéo YouTube', people: 3, type: 'youtube', arrangement: 'side', pose: 'standing', icon: 'play' },
  { id: 'podcast-face', name: 'Podcast face à face', people: 2, type: 'podcast', arrangement: 'facing', pose: 'chair', icon: 'mic', table: true },
  { id: 'podcast-long', name: 'Podcast table longue', people: 4, type: 'podcast', arrangement: 'long', pose: 'chair', icon: 'mic' },
  { id: 'podcast-round', name: 'Table ronde', people: 4, type: 'podcast', arrangement: 'arc', pose: 'chair', icon: 'mic' },
  { id: 'interview-2', name: 'Interview face à face', people: 2, type: 'interview', arrangement: 'facing', pose: 'chair', icon: 'person' },
  { id: 'formation-1', name: 'Formation debout', people: 1, type: 'formation', arrangement: 'side', pose: 'standing', icon: 'learn' },
  { id: 'produit-1', name: 'Présentation produit', people: 1, type: 'produit', arrangement: 'side', pose: 'chair', icon: 'cube' },
  { id: 'portrait-1', name: 'Portrait cinéma', people: 1, type: 'portrait', arrangement: 'side', pose: 'chair', icon: 'camera' },
  { id: 'vlog-int', name: 'Vlog intérieur', people: 1, type: 'vlog', arrangement: 'side', pose: 'standing', icon: 'home', place: 'indoor' },
  { id: 'vlog-ext', name: 'Vlog extérieur', people: 1, type: 'vlog', arrangement: 'side', pose: 'standing', icon: 'sun', place: 'outdoor' },
  { id: 'vlog-duo', name: 'Vlog à deux', people: 2, type: 'vlog', arrangement: 'side', pose: 'standing', icon: 'sun', place: 'outdoor' },
];
/** Météo (extérieur). ev = luminosité de la scène à ISO 100, approximation de la règle « f/16 au soleil » */
export const WEATHERS = [
  { id: 'soleil', name: 'Plein soleil', icon: 'sun', ev: 15, k: 5600, tips: ['Mettez-vous dos au soleil ou à l\'ombre légère : pas de grimace, pas d\'ombres dures sous les yeux.', 'Filtre ND indispensable pour garder 1/50 s et un fond flou.'] },
  { id: 'golden', name: 'Golden hour', icon: 'sun', ev: 12, k: 5600, tips: ['Lumière dorée et douce : gardez la balance à 5 600 K pour conserver la chaleur.', 'Le soleil bas de côté donne du relief ; face à vous, il éblouit.'] },
  { id: 'nuageux', name: 'Nuageux', icon: 'layers', ev: 12, k: 6500, tips: ['Le ciel couvert est un immense diffuseur : lumière douce et flatteuse.', 'Balance vers 6 500 K pour éviter une image trop bleue.'] },
  { id: 'ombre', name: 'À l\'ombre', icon: 'layers', ev: 12, k: 7000, tips: ['L\'ombre est éclairée par le ciel bleu : réchauffez la balance (≈ 7 000 K).', 'Évitez d\'avoir un fond en plein soleil : il serait brûlé.'] },
  { id: 'pluie', name: 'Pluie', icon: 'wave', ev: 11, k: 6500, tips: ['Protégez la caméra (housse de pluie ou sac congélation), essuyez l\'objectif avec un pare-soleil.', 'Filmez les gouttes en 50 i/s pour un ralenti au montage.'] },
  { id: 'neige', name: 'Neige', icon: 'spark', ev: 16, k: 5600, tips: ['La neige trompe la cellule : surexposez de +0,7 à +1 IL, vérifiez avec les zébras.', 'Le froid vide les batteries : gardez-en une au chaud dans une poche.'] },
  { id: 'nuit', name: 'Nuit en ville', icon: 'eye', ev: 5, k: 4000, tips: ['Ouvrez au maximum et montez l\'ISO ; une petite LED sur la caméra éclaire le visage.', 'Placez-vous près des vitrines et des lampadaires : ce sont vos projecteurs.'] },
  { id: 'vent', name: 'Vent fort', icon: 'wave', ev: 15, k: 5600, tips: ['Bonnette « poils » obligatoire sur chaque micro, micro-cravate sous le vêtement.', 'Tournez le dos au vent pour protéger le micro.'] },
];
export function defaultInput() {
  return {
    description: '', type: 'podcast', people: 1, arrangement: 'side', pose: 'chair',
    room: roomFromEnv('studio-podcast'),
    camId: null, lenses: [], lensMode: 'mine',
    lights: { softbox: 2, panel: 0, led: 0, ring: 0, reflector: 0 },
    mics: { wireless: 2, lav: 0, shotgun: 0, dynamic: 0, condenser: 0, usb: 0, recorderInputs: 0, recorder32: false },
    render: 'naturel', publication: 'yt4k', weather: 'soleil', cams: 1, known: [],
  };
}

// ---------------------------------------------------------------------------
// Compréhension d'une description libre (analyse locale par mots-clés)
// ---------------------------------------------------------------------------
const NUM = { un: 1, une: 1, seul: 1, seule: 1, solo: 1, deux: 2, duo: 2, trois: 3, trio: 3 };
export function parseDescription(text, input) {
  const t = ' ' + text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ';
  const patch = {}, found = [];
  const has = (re) => re.test(t);
  // type
  const types = [['interview', /interview|entretien/], ['podcast', /podcast/], ['produit', /produit|unboxing|packshot/], ['formation', /formation|tuto|cours|webinaire/], ['pub', /pub|publicit|spot/], ['portrait', /portrait|cinematographique/], ['vlog', /vlog/], ['exterieur', /exterieur|dehors|jardin|rue|parc/], ['youtube', /youtube|face camera|chaine/]];
  for (const [id, re] of types) if (has(re)) { patch.type = id; found.push('type'); break; }
  // météo et lieu extérieur
  const wx = [['nuit', /\bnuit|\bsoir\b|de nuit/], ['golden', /coucher de soleil|lever de soleil|golden|heure doree/], ['pluie', /pluie|pleut|pluvieux/], ['neige', /neige|neigeux|montagne enneig/], ['vent', /vent|venteux/], ['nuageux', /nuage|couvert|gris/], ['ombre', /a l'ombre|sous les arbres/], ['soleil', /soleil|ensoleill|beau temps/]];
  for (const [id, re] of wx) if (has(re)) { patch.weather = id; found.push('weather'); break; }
  if (patch.type === 'vlog' || patch.type === 'exterieur') { if (has(/rue|ville|city|centre/)) { patch.room = roomFromEnv('street'); found.push('room'); } else if (has(/parc|jardin|foret|nature|dehors|exterieur|plage/)) { patch.room = roomFromEnv('outdoor'); found.push('room'); } }
  // nombre de personnes
  let m = t.match(/(\d)\s*(personnes|intervenants|invites|participants|voix)/) || t.match(/\b(un|une|deux|trois|seul|seule|solo|duo|trio)\b\s*(personnes?|intervenants?|invites?|participants?)?/);
  if (m) { const v = /\d/.test(m[1]) ? +m[1] : NUM[m[1]]; if (v && (m[2] || ['seul', 'seule', 'solo', 'duo', 'trio', 'deux', 'trois', 'quatre'].includes(m[1]))) { patch.people = Math.max(1, Math.min(4, v)); found.push('people'); } }
  if (/\ba deux\b|\bmoi et (un|une)\b|avec (un|une) invite/.test(t) && !patch.people) { patch.people = 2; found.push('people'); }
  if (/\ba trois\b/.test(t) && !patch.people) { patch.people = 3; found.push('people'); }
  // disposition et posture
  if (has(/face a face|en face|se regardent/)) { patch.arrangement = 'facing'; found.push('arrangement'); if (!patch.people) { patch.people = 2; found.push('people'); } }
  else if (has(/table longue|grande table|longue table|derriere une table/)) { patch.arrangement = 'long'; found.push('arrangement'); if (!patch.people) { patch.people = 3; found.push('people'); } }
  else if (has(/autour d.une table|table ronde/)) { patch.arrangement = 'arc'; found.push('arrangement'); if (!patch.people) { patch.people = 3; found.push('people'); } }
  else if (has(/cote a cote/)) { patch.arrangement = 'side'; found.push('arrangement'); }
  if (has(/debout/)) { patch.pose = 'standing'; found.push('pose'); }
  else if (has(/canape/)) { patch.pose = 'sofa'; found.push('pose'); }
  else if (has(/tabouret|mange.debout/)) { patch.pose = 'stool'; found.push('pose'); }
  else if (has(/assis|chaise|bureau/)) { patch.pose = 'chair'; found.push('pose'); }
  // pièce
  const rooms = [['studio-podcast', /studio (de )?podcast/], ['studio-youtube', /studio (de )?youtube/], ['loft', /loft/], ['big-room', /grande chambre/], ['small-room', /petite chambre|petite piece|chambre/], ['living', /salon|sejour/], ['office', /bureau/], ['empty', /fond blanc|cyclo/], ['studio', /studio/], ['kitchen', /cuisine/], ['outdoor', /exterieur|dehors|jardin/]];
  if (!patch.room) for (const [id, re] of rooms) if (has(re)) { patch.room = roomFromEnv(id); found.push('room'); break; }
  m = t.match(/(\d+[.,]?\d*)\s*(?:m|metres?)?\s*(?:x|sur|par)\s*(\d+[.,]?\d*)\s*(?:m|metres?)/);
  if (m) { const a = parseFloat(m[1].replace(',', '.')), b = parseFloat(m[2].replace(',', '.')); if (a > 1 && b > 1 && a < 30 && b < 30) { patch.room = { ...(patch.room || input.room), depth: Math.max(a, b), width: Math.min(a, b) }; found.push('room'); } }
  m = t.match(/(\d+)\s*m(?:2|²| carres)/); if (m && !t.match(/x|sur|par/)) { const a = +m[1]; const side = Math.sqrt(a); patch.room = { ...(patch.room || input.room), depth: Math.round(side * 1.2 * 10) / 10, width: Math.round((a / (side * 1.2)) * 10) / 10 }; found.push('room'); }
  if (has(/fenetre (a|sur la) gauche/)) { patch.room = { ...(patch.room || input.room), window: 'left' }; }
  if (has(/fenetre (a|sur la) droite/)) { patch.room = { ...(patch.room || input.room), window: 'right' }; }
  if (has(/fenetre derriere (moi|nous|les personnes)|dos a la fenetre/)) { patch.room = { ...(patch.room || input.room), window: 'behind-people' }; }
  if (has(/sans fenetre|pas de fenetre/)) { patch.room = { ...(patch.room || input.room), window: 'none' }; }
  // caméra
  const camKeys = CAMERAS.map((c) => [c.id, c.name.toLowerCase().replace(/eos |\s|-/g, '')]);
  const tc = t.replace(/eos |\s|-/g, '');
  const camHit = camKeys.sort((a, b) => b[1].length - a[1].length).find(([, k]) => tc.includes(k.replace('markii', 'mkii')) || tc.includes(k));
  if (camHit) { patch.camId = camHit[0]; found.push('camera'); }
  // objectifs mentionnés (focales)
  const focs = [...t.matchAll(/(\d{2,3})\s*(?:-\s*(\d{2,3}))?\s*mm/g)].map((x) => [+x[1], x[2] ? +x[2] : +x[1]]);
  if (focs.length) { patch._focals = focs; found.push('lenses'); }
  // lumières
  const cnt = (re, def = 1) => { const mm = t.match(re); if (!mm) return 0; const n = mm[1]; return /\d/.test(n || '') ? +n : NUM[n] || def; };
  const lights = { softbox: 0, panel: 0, led: 0, ring: 0, reflector: 0 };
  let lf = false;
  const sb = cnt(/(\d|un|une|deux|trois)?\s*soft\s?box/); if (sb) { lights.softbox = sb; lf = true; }
  const pr = cnt(/(\d|un|une|deux|trois)?\s*projecteurs?( led)?/); if (pr) { lights.led = pr; lf = true; }
  const pn = cnt(/(\d|un|une|deux|trois)?\s*panneaux?( led)?/); if (pn) { lights.panel = pn; lf = true; }
  if (has(/ring ?light|anneau lumineux/)) { lights.ring = 1; lf = true; }
  if (has(/reflecteur/)) { lights.reflector = 1; lf = true; }
  if (has(/pas de (lumiere|projecteur|softbox)|aucune lumiere|lumiere naturelle seulement/)) { Object.keys(lights).forEach((k) => (lights[k] = 0)); lf = true; }
  if (lf) { patch.lights = lights; found.push('lights'); }
  // micros
  const mics = { wireless: 0, lav: 0, shotgun: 0, dynamic: 0, condenser: 0, usb: 0, recorderInputs: 0, recorder32: false }; let mf = false;
  if (has(/dji mic|rode wireless|sans.fil|wireless|hollyland|emetteurs?/)) { const n = cnt(/(\d|un|deux|trois)\s*emetteurs?/, 2); mics.wireless = n || 2; mf = true; }
  if (has(/cravate|lavalier/) && !has(/sans.fil/)) { mics.lav = Math.max(1, cnt(/(\d|un|deux|trois)\s*micros?.cravate/)); mf = true; }
  if (has(/micro canon|shotgun|videomic|ntg|perche/)) { mics.shotgun = 1; mf = true; }
  if (has(/sm7b|sm58|dynamique|procaster/)) { mics.dynamic = Math.max(1, cnt(/(\d|un|deux|trois)\s*micros? dynamiques?/)); mf = true; }
  if (has(/condensateur|nt1|at2020/)) { mics.condenser = Math.max(1, cnt(/(\d|un|deux|trois)\s*micros? (a|à) condensateur/)); mf = true; }
  if (has(/usb/)) { mics.usb = 1; mf = true; }
  if (has(/zoom h\d|tascam|enregistreur|recorder/)) { const ri = t.match(/(\d)\s*entrees/); mics.recorderInputs = ri ? (+ri[1] >= 6 ? 6 : +ri[1] >= 4 ? 4 : 2) : 4; mf = true; }
  if (has(/32.bits/)) mics.recorder32 = true;
  if (mf) { patch.mics = mics; found.push('mics'); }
  // rendu et publication
  if (has(/\blog\b|s-?log|c-?log|etalonn/)) { patch.render = 'log'; found.push('render'); }
  else if (has(/cinema|fond flou|bokeh/)) { patch.render = 'cinema'; found.push('render'); }
  else if (has(/naturel|simple|sans retouche/)) { patch.render = 'naturel'; found.push('render'); }
  if (has(/shorts|reels|tiktok|vertical|9.16/)) { patch.publication = has(/youtube/) ? 'both' : 'vertical'; found.push('publication'); }
  else if (has(/4k/)) { patch.publication = 'yt4k'; found.push('publication'); }
  else if (has(/1080|full hd/)) { patch.publication = 'yt1080'; found.push('publication'); }
  return { patch, found: [...new Set(found)] };
}

// ---------------------------------------------------------------------------
// Utilitaires caméra
// ---------------------------------------------------------------------------
export function supportsFps(mode, fps) {
  const s = mode.fps.replace(/,/g, '.');
  const nums = [...s.matchAll(/(\d+(?:\.\d+)?)/g)].map((x) => +x[1]);
  const target = fps === 25 ? [25] : fps === 50 ? [50] : [fps];
  if (/→/.test(s)) { const lo = nums[0], hi = nums[nums.length - 1]; return target.some((v) => v >= lo - 2 && v <= hi + 0.5); }
  if (/jusqu/.test(s)) { const hi = Math.max(...nums); return target.some((v) => v <= hi + 0.5); }
  return nums.some((n) => target.some((v) => Math.abs(n - v) < 0.6));
}
function lensMaxAperture(lens, f) {
  // ouverture maximale à la focale f (zooms à ouverture variable : interpolation sur l'intitulé du fabricant)
  const m = lens.name.match(/f\/(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)/);
  if (!m || lens.fmin === lens.fmax) return lens.fstop;
  const a = +m[1], b = +m[2]; const k = (f - lens.fmin) / (lens.fmax - lens.fmin);
  return Math.round((a + (b - a) * Math.max(0, Math.min(1, k))) * 10) / 10;
}
const variableAperture = (lens) => /f\/\d+(?:\.\d+)?-\d/.test(lens.name);

// ---------------------------------------------------------------------------
// PLAN
// ---------------------------------------------------------------------------
export function buildPlan(inp, level = 'Débutant') {
  const H = [], Q = [], W = [];
  const known = new Set(inp.known || []);
  const assume = (field, txt) => { if (!known.has(field)) H.push(txt); };
  const cam = CAMERAS.find((c) => c.id === inp.camId) || CAMERAS[0];
  const vt = VIDEO_TYPES.find((v) => v.id === inp.type) || VIDEO_TYPES[0];
  const n = Math.max(1, Math.min(4, inp.people | 0 || 1));
  const nc = Math.max(1, Math.min(4, inp.cams | 0 || 1));
  const arrangement = n === 1 ? 'solo' : n === 2 && inp.arrangement === 'arc' ? 'side' : inp.arrangement;
  const pose = inp.pose || vt.pose;
  const envDef0 = ENVIRONMENTS.find((e) => e.id === inp.room.preset) || ENVIRONMENTS[0];
  const outdoor = !!envDef0.outdoor || vt.id === 'exterieur';
  const weather = WEATHERS.find((w) => w.id === inp.weather) || WEATHERS[0];
  const depth = outdoor ? 14 : Math.max(2, +inp.room.depth || 4);
  const width = outdoor ? 14 : Math.max(2, +inp.room.width || 3.5);
  const height = outdoor ? 0 : Math.max(2.1, +inp.room.height || 2.6);
  const win = outdoor ? 'none' : inp.room.window || 'none';
  const pub = inp.publication;
  const vertical = pub === 'vertical' && n === 1 ? 'camera' : 'none';

  const askQ = !!(inp.description || '').trim();
  if (askQ && !known.has('type')) Q.push({ id: 'type', text: 'Quel type de vidéo voulez-vous tourner ?', options: VIDEO_TYPES.slice(0, 5).map((v) => ({ label: v.name, patch: { type: v.id } })) });
  if (askQ && !known.has('people')) Q.push({ id: 'people', text: 'Combien de personnes seront à l\'image ?', options: [1, 2, 3, 4].map((k) => ({ label: `${k} personne${k > 1 ? 's' : ''}`, patch: { people: k } })) });
  if (askQ && !known.has('room') && !outdoor) Q.push({ id: 'room', text: `Quelle est la taille de la pièce ? (hypothèse actuelle : ${fmt(depth, 1)} × ${fmt(width, 1)} m)`, options: ['small-room', 'office', 'studio-podcast', 'loft'].map((id) => { const r = roomFromEnv(id); return { label: `${ENVIRONMENTS.find((e) => e.id === id).name} (${fmt(r.width, 1)} × ${fmt(r.depth, 1)} m)`, patch: { room: r } }; }) });
  assume('camera', `Caméra : ${cam.brand} ${cam.name} (votre caméra active). Changez-la si besoin.`);
  assume('room', `Pièce de ${fmt(depth, 1)} m de profondeur × ${fmt(width, 1)} m de largeur, caméra placée dans l'axe de la plus grande dimension.`);
  if (!outdoor) assume('room', `Fenêtre : ${WINDOWS.find((w) => w.id === win).name.toLowerCase()}.`);
  H.push('Cadence de 25 images/s : standard européen (secteur 50 Hz), elle évite le scintillement des éclairages.');
  if (!known.has('lights')) H.push(`Lumières non précisées : hypothèse de ${Object.entries(inp.lights).filter(([, v]) => v).map(([k, v]) => `${v} ${k === 'softbox' ? 'softbox' : k === 'panel' ? 'panneau(x) LED' : k === 'led' ? 'projecteur(s) LED' : k === 'ring' ? 'ring light' : 'réflecteur(s)'}`).join(', ') || 'aucune source'}.`);
  if (!known.has('mics')) H.push(`Micros non précisés : hypothèse de ${inp.mics.wireless ? `un système sans fil à ${inp.mics.wireless} émetteur(s)` : 'aucun micro externe'}.`);

  // ---------------------------------------------------------------- géométrie du groupe
  const spacing = pose === 'sofa' ? 0.7 : 0.8;
  let groupW = 0, spread = 0.2;
  if (n > 1 && arrangement === 'side') { groupW = (n - 1) * spacing; spread = 0.25; }
  if (n > 1 && arrangement === 'facing') { groupW = (n - 1) * (spacing + 0.45); spread = 0.45; }
  const arcStep = n >= 4 ? 0.62 : 0.55, arcR = n >= 4 ? 1.2 : 1.1;
  if (n > 1 && arrangement === 'arc') { groupW = 2 * arcR * Math.sin(arcStep * (n - 1) / 2); spread = 0.45; }
  if (n > 1 && arrangement === 'long') { groupW = (n - 1) * 0.85; spread = 0.25; }
  const faceTurn = nc > 1 ? 1.3 : 1.0; // face à face : plus tournés l'un vers l'autre quand des caméras filment de côté
  spread += vt.spreadAdd;
  const frameH = vt.frameH + (n > 1 ? 0.05 : 0);
  const frameWNeeded = Math.max(frameH * 16 / 9, groupW + (arrangement === 'arc' ? 1.3 : arrangement === 'facing' ? 1.1 : arrangement === 'long' ? 1.05 : 0.95));
  // orientation verticale native (caméra tournée) pour une personne en 9:16
  const reqWidth = vertical === 'camera' ? Math.max(frameH * 9 / 16, groupW + 0.6) : frameWNeeded;
  if (vertical === 'camera') H.push('Publication verticale : caméra tournée à 90° sur une rotule ou un support vertical, pour utiliser toute la définition du capteur.');

  // distances disponibles
  const backGap = outdoor ? 3 : Math.min(1.5, Math.max(0.7, depth * 0.22));
  const zS = outdoor ? -1 : -depth / 2 + backGap + (arrangement === 'arc' ? 0.2 : 0);
  const Dmax = outdoor ? 10 : depth - backGap - 0.55;
  const Dmin = vt.handheld ? 0.4 : vt.product ? 0.35 : n === 1 ? 0.9 : 1.3;
  const Dideal = Math.min(Dmax, Math.max(Dmin, (vt.dist[0] + vt.dist[1]) / 2 + (n - 1) * 0.35));
  if (!outdoor && groupW + 1.2 > width) W.push(`La largeur de la pièce (${fmtM(width)}) est juste pour ${n} personnes côte à côte : resserrez les sièges ou tournez l'installation.`);
  if (!outdoor && Dmax < Dmin) W.push(`La profondeur disponible (${fmtM(Math.max(0, Dmax))}) est inférieure au recul minimal conseillé (${fmtM(Dmin)}). Le cadrage sera serré ou déformé.`);

  // ---------------------------------------------------------------- mode vidéo
  const fps = vt.id === 'pub' || inp.slowmo ? 50 : inp.render === 'cinema' && !outdoor && cam.video.some((m) => supportsFps(m, 24) && /4K/.test(m.res)) ? 24 : 25;
  const want4k = pub !== 'yt1080' || inp.render === 'log';
  const modes = cam.video.filter((m) => supportsFps(m, fps));
  let mode = modes.find((m) => /4K|8K/.test(m.res) && m.crop === 1 && (!/8K/.test(m.res) || false)) || modes.find((m) => /4K/.test(m.res)) || modes[0] || cam.video[0];
  if (!want4k) mode = modes.find((m) => /4K/.test(m.res) && m.crop === 1) || mode;
  const modeCrop = mode.crop || 1;

  // ---------------------------------------------------------------- objectifs
  const compat = [], incompatible = [];
  const pool = inp.lensMode === 'advise' || !inp.lenses.length ? LENSES.filter((l) => l.mount === cam.mount) : inp.lenses.map((id) => LENSES.find((l) => l.id === id)).filter(Boolean);
  if (inp.lensMode !== 'advise' && !inp.lenses.length) H.push(`Aucun objectif renseigné : je choisis dans le catalogue ${cam.mount} (suggestion d'achat).`);
  for (const l of pool) { if (l.fisheye) { if (inp.lensMode !== 'advise' && inp.lenses.length) incompatible.push({ lens: l, why: 'Fisheye : image très déformée, réservé aux effets.' }); continue; } if (l.mount !== cam.mount) incompatible.push({ lens: l, why: `Monture ${l.mount} : incompatible avec la ${cam.name} (${cam.mount}).` }); else compat.push(l); }
  const lensResults = compat.map((l) => evalLens(l));
  function evalLens(l, opt = {}) {
    const eff = effectiveSensor(cam, modeCrop, l);
    const sw = vertical === 'camera' ? eff.w * 9 / 16 : eff.w;
    const notes = [];
    let D = Dideal, f = (sw * D) / reqWidth, status = 'ok';
    if (f < l.fmin) {
      f = l.fmin; D = (f * reqWidth) / sw;
      if (D > Dmax + 0.01) { status = 'tight'; notes.push(`Même au fond de la pièce (${fmtM(Dmax)}), le ${l.fmin} mm ne cadre que ${fmtM((sw * Dmax) / f)} de large : il en faut ${fmtM(reqWidth)}.`); D = Dmax; }
      else notes.push(`Il faut reculer à ${fmtM(D)} pour cadrer toute la scène.`);
    } else if (f > l.fmax) {
      f = l.fmax; D = (f * reqWidth) / sw;
      if (D < Dmin) { D = Dmin; status = 'wide'; notes.push(`Champ plus large que nécessaire, même à ${fmtM(Dmin)} : recadrez au montage (possible en 4K pour une diffusion 1080p).`); }
      else notes.push(`On se rapproche à ${fmtM(D)} avec le ${l.fmax} mm.`);
    }
    f = Math.round(f);
    const eq = f * eff.crop;
    const Nmax = lensMaxAperture(l, f);
    // ouverture : assez de netteté pour tous les visages
    const coc = 0.03 / eff.crop;
    const need = inp.render === 'cinema' ? (n === 1 ? 0.14 : spread * 1.15) : vt.product ? Math.max(spread * 1.4, 0.25) : Math.max(spread * 1.5, n > 1 ? 0.45 : 0.3);
    let N = STOPS.find((s) => s >= Nmax - 0.05 && dof(f, s, D, coc).total >= need) || 8;
    if (vt.product) N = Math.max(N, 4);
    if (vt.handheld) N = Math.max(N, Math.min(4, Math.max(2.8, Nmax)));
    if (n > 1 && inp.render !== 'cinema') N = Math.max(N, Nmax > 2.8 ? Nmax : 2.8);
    if (outdoor && inp.weather === 'nuit') N = Math.min(N, Math.max(Nmax, 2.8)); // de nuit : ouvrir au maximum
    const z = dof(f, N, D, coc);
    let score = status === 'tight' ? -100 : status === 'wide' ? 30 : 100;
    const [e0, e1] = vt.eq;
    if (eq < e0) score -= (e0 - eq) * (n === 1 ? 2.2 : 1.2); if (eq > e1) score -= (eq - e1) * 0.8;
    if (n === 1 && eq < 22 && D < 1 && !vt.handheld) { score -= 25; notes.push('Visage proche d\'une courte focale : risque de déformation (nez agrandi).'); }
    if (Nmax <= N) score += 10; if (inp.render === 'cinema' && Nmax <= 2) score += 12;
    if (l.fmin !== l.fmax) score += 3;
    if (Nmax <= 2 && !vt.product) score += 5;
    if (vt.handheld && (l.ois || cam.ibis)) score += 10;
    const w = lensWarning(cam, l); if (w) { score -= 12; notes.push(w); }
    if (!l.af) { if (vt.handheld || inp.type === 'formation') { score -= 60; notes.push('Mise au point manuelle : difficile quand on bouge, préférez un objectif autofocus.'); } else { score -= 8; notes.push('Mise au point manuelle : faites le point une fois sur les yeux, puis ne touchez plus la bague.'); } }
    if (!opt.noPrice && (inp.lensMode === 'advise' || !inp.lenses.length)) score -= l.price / 300;
    return { lens: l, f, eq, D, N, Nmax, status, notes, score, z, eff, sw, hf: hfov(sw, f) };
  }
  lensResults.sort((a, b) => b.score - a.score);
  const best = lensResults.find((r) => r.status !== 'tight') || lensResults[0];
  if (!best) W.push('Aucun objectif compatible n\'est disponible pour cette caméra.');
  const L = best;
  const advisor = adviseLenses({ cam, vt, n, inp, outdoor, backGap, depth, Dmax, evalLens, L });
  const bokeh = L ? bokehCoach({ L, backGap, outdoor, depth, Dmax, n, advisor, inp }) : null;
  // pourquoi pas les autres focales de référence
  const why = [];
  if (L) {
    const sw = L.sw;
    for (const fr of [16, 24, 35, 50, 85]) {
      const d = (fr * reqWidth) / sw, e = fr * L.eff.crop;
      let verdict, ok = true;
      if (d > Dmax + 0.01) { ok = false; verdict = `il faudrait ${fmtM(d)} de recul, la pièce n'en offre que ${fmtM(Dmax)}`; }
      else if (d < Dmin) { ok = false; verdict = `il faudrait se placer à ${fmtM(d)} : trop près${n === 1 && !vt.handheld ? ', le visage serait déformé' : ''}`; }
      else verdict = `possible à ${fmtM(d)} (équivalent ${fmt(e, 0)} mm${e < vt.eq[0] ? ', perspective un peu large' : e > vt.eq[1] ? ', perspective serrée' : ', perspective adaptée'})`;
      why.push({ f: fr, eq: e, d, ok, verdict });
    }
  }

  // ---------------------------------------------------------------- positions
  const eye = EYE[pose] || 1.2;
  const people = [];
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2; let x = 0, z = zS, ry = 0;
    if (arrangement === 'side') { x = k * spacing; ry = -k * 0.18; }
    if (arrangement === 'facing') { x = k * (spacing + 0.45); ry = -Math.sign(k) * faceTurn; }
    if (arrangement === 'arc') { const a = k * arcStep; x = Math.sin(a) * arcR; z = zS + (arcR - Math.cos(a) * arcR); ry = -a * 0.9; }
    if (arrangement === 'long') { x = k * 0.85; ry = -k * 0.12; }
    people.push({ x: r2(x), z: r2(z), ry: r2(ry), pose });
  }
  const D = L ? L.D : Dideal;
  const camH = vt.product ? 1.35 : vertical === 'camera' ? eye : eye - (n > 1 ? 0.02 : 0);
  // la vue 3D reste en 16:9 ; en vertical natif, la rotation de la caméra est indiquée dans la fiche
  const camera = { handheld: !!vt.handheld, x: 0, z: r2(zS + D), h: r2(vt.handheld ? 1.62 : camH), focal: L ? L.f : 24, N: L ? L.N : 2.8, sensorW: L ? L.eff.w : 23.5, target: vt.product ? 'chest' : 'head' };
  const decor = [];
  const envDef = ENVIRONMENTS.find((e) => e.id === inp.room.preset) || ENVIRONMENTS[0];
  if (!outdoor) {
    const sx = width / envDef.L, sz = depth / envDef.W;
    for (const [t, x, z, ry] of envDef.furniture || []) {
      const X = x * sx, Z = z * sz;
      const inCentre = Math.abs(X) < groupW / 2 + 1.25 && Z > zS - 0.8 && Z < zS + D + 0.6;
      if (!inCentre && Math.abs(X) < width / 2 - 0.2 && Math.abs(Z) < depth / 2 - 0.2) decor.push([t, r2(X), r2(Z), ry || 0]);
    }
  }
  if (pose === 'chair' && arrangement === 'arc') decor.push([n >= 4 ? 'bigroundtable' : 'roundtable', 0, r2(zS + (n >= 4 ? 0.75 : 0.65))]);
  else if (pose === 'chair' && arrangement === 'long') decor.push(['longtable', 0, r2(zS + 0.5), 0, n]);
  else if (pose === 'chair' && arrangement === 'facing' && inp.type === 'podcast') decor.push(['podtable', 0, r2(zS + 0.08)]);
  else if (inp.type === 'podcast' && pose === 'chair') decor.push(['table', 0, r2(zS + 0.55)]);
  if (vt.product) decor.push(['desk', 0, r2(zS + 0.55)]);
  if (!outdoor && !decor.some((d) => d[0] === 'lamp') && zS - 0.3 > -depth / 2 + 0.3) decor.push(['lamp', r2(-Math.min(width / 2 - 0.5, groupW / 2 + 1.1)), r2(zS - 0.35)]);
  const ambiance = planAmbiance({ envDef, inp, outdoor, decor, n, backGap });

  // ---------------------------------------------------------------- lumières
  let lightsOut = planLights({ n, arrangement, people, eye, zS, width, depth, outdoor, win, inp, backGap, camera, W });
  if (vt.handheld && outdoor) {
    // Vlog dehors : pas de pieds de lumière. De nuit, une petite LED sur la caméra.
    if (inp.weather === 'nuit') {
      const led = { type: 'led', role: 'key', x: r2(camera.x + 0.12), z: r2(camera.z - 0.05), h: r2(camera.h + 0.08), int: 0.35, k: 4000, diff: 0.6, target: -1 };
      lightsOut = { layout: [], list: [{ ...led, az: 0, dist: camera.z - zS, roleName: 'Lumière d\'appoint', typeName: 'Petite LED sur la caméra', pct: 35, why: 'De nuit, une petite LED (avec diffuseur) éclaire doucement le visage. Réglez-la à la couleur des lampadaires (≈ 4 000 K).' }], why: ['De nuit, la ville éclaire le fond ; la LED éclaire seulement votre visage.'], materials: ['Petite LED sur griffe (avec diffuseur)'] };
    } else lightsOut = { layout: [], list: [], why: ['Dehors, le soleil et le ciel sont votre lumière : placez-vous bien par rapport à eux (voir la météo).'], materials: [] };
  }
  // ---------------------------------------------------------------- audio
  const audio = planAudio({ n, cam, inp, H, W, vt, outdoor });
  // ---------------------------------------------------------------- réglages caméra
  const settings = planCamera({ cam, mode, fps, L, inp, n, vt, lightsOut, outdoor, vertical, pub, H, W, win });

  // ---------------------------------------------------------------- vérifications de cohérence
  if (win === 'behind-people') W.push('Fenêtre derrière les personnes : contre-jour. Fermez les rideaux ou tournez l\'installation pour avoir la fenêtre sur le côté.');
  if (pub === 'both' && L) { const cropW = (L.sw * D) / L.f * 81 / 256; if (groupW + 0.6 > cropW) W.push(`Le recadrage vertical 9:16 (${fmtM(cropW)} de large à la distance des personnes) ne contiendra pas tout le groupe : prévoyez un recadrage par intervenant.`); }
  if (pub === 'vertical' && n > 1) W.push('Vertical à plusieurs : filmez en 16:9 en 4K et recadrez un intervenant à la fois, ou prévoyez une caméra par personne.');

  const cameras = planCameras({ nc, n, arrangement, people, camera, L, cam, vt, eye, zS, width, depth, outdoor, inp, obstacles: [...lightsOut.layout.map((l) => ({ x: l.x, z: l.z, r: 0.75 })), ...decor.filter((d) => !/table|rug/.test(d[0])).map((d) => ({ x: d[1], z: d[2], r: 0.55 }))] });
  const layout = {
    cameras,
    env: outdoor ? (envDef0.outdoor ? envDef0.id : 'outdoor') : (inp.room.preset || 'office'), weather: outdoor ? weather.id : null,
    room: outdoor ? {} : { L: width, W: depth, H: height, window: envDef.window && WALL2WIN[envDef.window.wall] === win && Math.abs(depth - envDef.W) < 0.01 && Math.abs(width - envDef.L) < 0.01 ? envDef.window : winToWall(win, depth, zS), window2: win !== 'none' && envDef.window2 && Math.abs(depth - envDef.W) < 0.01 ? envDef.window2 : null, door: envDef.door && Math.abs(width - envDef.L) < 0.01 ? envDef.door : { wall: 'S', pos: r2(width / 2 - 0.7) } },
    people, camera, decor, lights: lightsOut.layout, mics: audio.layout, natural: win !== 'none' || outdoor, ambient: ambiance.params,
  };
  const distances = [
    ['Caméra → personnes', fmtM(D)], ['Personnes → mur du fond', outdoor ? '—' : fmtM(backGap)],
    ...(n > 1 ? [['Écart entre les personnes', fmtM(arrangement === 'facing' ? spacing + 0.45 : spacing)]] : []),
    ['Hauteur de l\'objectif', `${fmtM(camera.h)} (à hauteur des yeux)`],
    ...lightsOut.list.map((l) => [`${l.roleName} → visage`, `${fmtM(l.dist)}, à ${fmtM(l.h)} de haut`]),
    ...audio.distances,
  ];
  const materials = [
    `${cam.brand} ${cam.name} + batteries ${cam.battery} chargées (au moins 2)`, L ? `${L.lens.name}${inp.lensMode === 'advise' || !inp.lenses.length ? ' (suggestion d\'achat)' : ''}` : 'Objectif à définir', `Cartes mémoire : ${cam.media}`,
    vt.handheld ? 'Poignée ou petite perche à selfie' : 'Trépied vidéo (rotule fluide)', ...lightsOut.materials, ...audio.materials, 'Casque fermé', 'Rallonges, multiprise, ruban adhésif (gaffer)', ...(outdoor ? ['Filtre ND variable', 'Bonnette anti-vent'] : []),
  ];
  const checklist = [
    'Batteries chargées, cartes formatées dans la caméra', `Mode ${mode.res.split(' ')[0]} ${fps}p, vitesse ${settings.shutterTxt}`, `Profil : ${settings.profileName}`,
    `Balance des blancs fixée à ${settings.kelvin} K`, 'Exposition vérifiée (zébras ou histogramme) sur les visages', `Mise au point testée sur ${n > 1 ? 'chaque visage' : 'le visage'}`,
    ...audio.check.map((c) => c), 'Téléphones en mode avion, appareils bruyants coupés', '10 secondes de silence de la pièce enregistrées', 'Clap de synchronisation au début de chaque prise', 'Arrière-plan rangé, aucun câble ni reflet visible', 'Lunettes : pas de reflet des lumières',
  ];
  const expo = outdoor ? exposure({ cam, weather, N: L ? L.N : 2.8, fps, isLog: settings.isLog }) : null;
  if (expo) { settings.rows.push(...expo.rows); expo.warn && W.push(expo.warn); }
  else if (!vt.handheld || !outdoor) settings.rows.push({ k: 'Filtre ND', v: 'Pas nécessaire', s: win !== 'none' ? 'En intérieur, pas besoin. Seulement si le soleil entre fort par la fenêtre.' : 'En intérieur, la lumière est maîtrisée : pas besoin de filtre ND.', a: 'Le filtre ND sert à garder 1/50 s et une grande ouverture quand il y a trop de lumière (dehors). En intérieur, on dose plutôt l\'intensité des projecteurs.' });
  if (outdoor) { const kr = settings.rows.find((r) => r.k === 'Balance des blancs'); if (kr) { kr.v = `${weather.k} K (manuelle)`; kr.s = `Adaptée à la météo « ${weather.name.toLowerCase()} ».`; } settings.kelvin = weather.k; }
  const multicam = nc > 1 ? multicamGuide({ cameras, settings, cam, fps, n, arrangement }) : null;
  const plan = { advisor, bokeh, multicam, nc, weather: outdoor ? weather : null, expo, input: inp, cam, vt, n, arrangement, pose, mode, fps, lens: L, lensResults, incompatible, why, reqWidth, groupW, spread, D, Dmin, Dmax, settings, light: lightsOut, audio, layout, distances, materials, checklist, hypotheses: [...new Set(H)], questions: Q, warnings: W, depth, width, outdoor, vertical, ambiance, envDef };
  plan.actions = actionPlan(plan);
  return plan;
}
const r2 = (v) => Math.round(v * 100) / 100;
/** Objectifs du catalogue correspondant aux focales citées (ex. « 24-70 mm ») pour une monture */
export function lensesFromFocals(focals, mount) {
  const out = [];
  for (const [a, b] of focals) {
    const exact = LENSES.filter((l) => l.mount === mount && l.fmin === a && l.fmax === b);
    const near = exact.length ? exact : LENSES.filter((l) => l.mount === mount && l.fmin <= a && l.fmax >= b && (l.fmax - l.fmin) <= (b - a) + 30);
    if (near.length) out.push(near.sort((x, y) => x.price - y.price)[0].id);
  }
  return [...new Set(out)];
}
function winToWall(win, depth, zS) {
  if (win === 'left') return { wall: 'W', pos: r2(Math.max(-depth / 2 + 0.8, Math.min(depth / 2 - 0.8, zS + 0.8))) };
  if (win === 'right') return { wall: 'E', pos: r2(Math.max(-depth / 2 + 0.8, Math.min(depth / 2 - 0.8, zS + 0.8))) };
  if (win === 'behind-camera') return { wall: 'S', pos: -0.4 };
  if (win === 'behind-people') return { wall: 'N', pos: 0.3 };
  return null;
}

// ---------------------------------------------------------------------------
// Lumières
// ---------------------------------------------------------------------------
const TYPE_NAME = { softbox: 'Softbox', panel: 'Panneau LED', led: 'Projecteur LED', ring: 'Ring light', reflector: 'Réflecteur' };
const ROLE_NAME = { key: 'Key light', fill: 'Fill light', back: 'Backlight', rim: 'Rim light' };
function planLights({ n, arrangement, people, eye, zS, width, depth, outdoor, win, inp, backGap, camera, W }) {
  const inv = inp.lights;
  const units = [];
  for (const t of ['softbox', 'panel', 'led']) for (let i = 0; i < (inv[t] | 0); i++) units.push(t);
  const ring = (inv.ring | 0) > 0, refl = (inv.reflector | 0) > 0;
  const cine = inp.render === 'cinema';
  const out = [], why = [];
  const cx = people.reduce((a, p) => a + p.x, 0) / people.length, cz = people.reduce((a, p) => a + p.z, 0) / people.length;
  const margin = 0.35, bx = outdoor ? 6 : width / 2 - margin, bz = outdoor ? 6 : depth / 2 - margin;
  const camDist = camera.z - cz;
  let az0Store = 0;
  const place = (type, role, az, dist, dh, int, target = -1, why1 = '') => {
    az0Store = az;
    const from = target >= 0 ? people[target] : { x: cx, z: cz };
    // une source proche de l'axe ne doit pas se trouver entre la caméra et les personnes
    if (Math.abs(az) < 25 && type !== 'ring' && dist < camDist + 0.3) { dist = camDist + 0.35; az = az === 0 ? 10 : az; }
    let x = from.x + Math.sin(az * Math.PI / 180) * dist, z = from.z + Math.cos(az * Math.PI / 180) * dist;
    const x0 = x, z0 = z;
    x = Math.max(-bx, Math.min(bx, x)); z = Math.max(-bz, Math.min(bz, z));
    const moved = Math.hypot(x - x0, z - z0) > 0.15;
    const d = Math.hypot(x - from.x, z - from.z);
    const az0 = az0Store; const L = { az0, type, role, x: r2(x), z: r2(z), h: r2(Math.min(outdoor ? 3 : (inp.room.height || 2.6) - 0.15, eye + dh)), int: r2(int), k: 5600, diff: type === 'softbox' ? 0.8 : 0.6, target, az, dist: d, moved, why: why1 };
    out.push(L); return L;
  };
  let key = null;
  if (ring && !units.length && n === 1) {
    key = place('ring', 'key', 0, Math.max(0.6, camera.z - zS - 0.05), camera.h - eye + 0.02, 0.8, -1, 'Ring light autour de l\'objectif : lumière frontale, sans ombre, reflet circulaire dans les yeux.');
  } else if (units.length) {
    const u = units.shift();
    if (n === 1) key = place(u, 'key', cine ? -60 : -40, cine ? 1.1 : 1.3, 0.45, 0.75, -1, `Key à ${cine ? 60 : 40}° du visage et 45 cm au-dessus des yeux : elle modèle le visage${cine ? ' avec plus de contraste' : ''}.`);
    else if (arrangement === 'facing' && units.length >= 1) {
      key = place(u, 'key', 70, 1.5, 0.5, 0.7, 0, 'Éclairage croisé : la key de la personne 1 est placée du côté de la personne 2, pour éclairer le visage tourné vers elle.');
      const u2 = units.shift(); place(u2, 'key', -70, 1.5, 0.5, 0.7, n - 1, 'Deuxième key, symétrique, pour la personne d\'en face.');
    } else key = place(u, 'key', n === 3 ? 0 : -35, n === 3 ? 2.2 : 1.9, n === 3 ? 0.85 : 0.6, 0.8, -1, n === 3 ? 'Source frontale haute et large, au-dessus de la caméra : elle éclaire les trois visages de façon homogène.' : 'Une seule grande source assez loin éclaire les deux visages de manière égale (la distance réduit l\'écart de lumière entre eux).');
  } else if (win !== 'none' || outdoor) {
    why.push(outdoor ? 'En extérieur, le soleil ou le ciel sert de lumière principale : placez les personnes dos au soleil direct ou à l\'ombre légère.' : 'Sans projecteur, la fenêtre devient la key light : les personnes doivent l\'avoir sur le côté ou devant elles.');
  } else W.push('Aucune source de lumière et pas de fenêtre : l\'image sera sombre et bruitée. Une softbox est le premier achat à prévoir.');
  // fill
  if (key && key.role === 'key' && !(arrangement === 'facing' && n === 2)) {
    const opp = key.az0 === 0 ? 55 : -key.az0;
    if (units.length) { const u = units.shift(); place(u, 'fill', opp, 1.5, 0.15, cine ? 0.2 : 0.4, -1, `Fill de l'autre côté, à ${cine ? 20 : 40} % : elle adoucit les ombres sans les supprimer${cine ? ' (rapport de contraste élevé, plus cinéma)' : ''}.`); }
    else if (refl) place('reflector', 'fill', opp, 0.9, -0.1, 1, -1, 'Réflecteur côté ombre : il renvoie la lumière de la key sans source supplémentaire.');
    else if (ring && key.type !== 'ring') place('ring', 'fill', 0, Math.max(0.6, camera.z - zS - 0.05), camera.h - eye + 0.02, 0.25, -1, 'Ring light au faible niveau autour de l\'objectif comme fill frontale.');
    if (n === 3 && units.length) { const u = units.shift(); place(u, 'fill', -55, 1.6, 0.15, 0.35, -1, 'Deuxième fill pour équilibrer le côté gauche du groupe.'); }
  }
  // backlight
  if (units.length) {
    if (backGap >= 0.75 || outdoor) { const u = units.shift(); place(u === 'softbox' ? 'panel' : u, 'back', 180, Math.max(0.4, Math.min(1.0, backGap - 0.4)), 0.75, 0.5, -1, 'Backlight derrière et au-dessus des personnes : elle détache les têtes du fond.'); }
    else why.push('Pas assez de place derrière les personnes pour une backlight : utilisez cette source pour éclairer le fond (lampe d\'ambiance).');
  }
  out.forEach((l) => { if (l.moved) W.push(`${ROLE_NAME[l.role]} : la position idéale sort de la pièce, la source a été rapprochée (${fmtM(l.dist)}).`); });
  const list = out.map((l) => ({ ...l, roleName: ROLE_NAME[l.role], typeName: TYPE_NAME[l.type], pct: Math.round(l.int * 100) }));
  const materials = [];
  const used = {}; out.forEach((l) => (used[l.type] = (used[l.type] || 0) + 1));
  Object.entries(used).forEach(([t, c]) => materials.push(`${c} × ${TYPE_NAME[t]}${t !== 'reflector' && t !== 'ring' ? ' + pied d\'éclairage' : ''}`));
  const unused = units.length; if (unused) why.push(`${unused} source(s) non utilisée(s) : gardez-les pour éclairer le décor.`);
  if (win !== 'none' && !outdoor && out.length) why.push('Fenêtre présente : réglez vos LED en 5 600 K (lumière du jour) pour éviter les mélanges de couleurs.');
  return { layout: out.map(({ type, role, x, z, h, int, k, diff, target }) => ({ type, role, x, z, h, int, k, diff, target })), list, why, materials };
}

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------
function planAudio({ n, cam, inp, H, W, vt, outdoor }) {
  const m = inp.mics, a = cam.audio;
  const xlrCam = !!a.xlr, xlrMics = (m.dynamic | 0) + (m.condenser | 0);
  const steps = [], layout = [], materials = [], check = [], distances = [], conn = [];
  let solution = '';
  const ok = (cond, txt, bad) => conn.push({ ok: !!cond, txt: cond ? txt : bad });
  ok(a.mic, `Entrée micro 3,5 mm présente sur la ${cam.name}.`, `La ${cam.name} n'a pas d'entrée micro : enregistrez le son séparément.`);
  ok(a.hp, 'Prise casque présente : contrôle du son pendant la prise.', `Pas de prise casque sur la ${cam.name} : écoutez sur le récepteur ou l'enregistreur.`);
  if (xlrMics) ok(xlrCam || m.recorderInputs >= 2, xlrCam ? `Entrées XLR disponibles (${typeof a.xlr === 'string' ? a.xlr : 'oui'}).` : 'Micros XLR branchés sur l\'enregistreur.', 'Micros XLR sans entrée XLR : il faut un enregistreur, une interface audio ou un adaptateur XLR pour la griffe.');
  if (m.usb) conn.push({ ok: false, txt: 'Micro USB : il se branche sur un ordinateur, pas sur la caméra. Enregistrez sur l\'ordinateur et synchronisez au montage.' });
  const recIn = m.recorderInputs | 0;
  const lavs = (m.lav | 0);
  const mk = (type, i, place) => { layout.push({ type, person: i }); steps.push(place); };
  if ((m.wireless | 0) >= n && n <= 2 && a.mic) {
    solution = n === 1 ? 'Système sans fil : un émetteur avec micro-cravate, récepteur sur la caméra.' : 'Système sans fil à deux émetteurs : un par personne, un seul récepteur sur la caméra.';
    for (let i = 0; i < n; i++) mk('wireless', i, `Personne ${i + 1} : émetteur clipsé au col ou micro-cravate sur le sternum, 15–20 cm sous le menton.`);
    steps.push(`Récepteur dans la griffe, câble jack 3,5 mm TRS vers l'entrée MIC de la ${cam.name}.`);
    if (n === 2) { steps.push('Si votre système le propose, activez le mode « stéréo séparé » : personne 1 sur le canal gauche, personne 2 sur le canal droit. Chaque voix se règle alors séparément au montage.'); H.push('Système sans fil : on suppose un mode stéréo séparé disponible (vérifiez la notice de votre modèle).'); }
    materials.push(`Système sans fil (${n} émetteur${n > 1 ? 's' : ''} + récepteur)`);
    distances.push(['Micro → bouche', '15 à 20 cm']);
  } else if (xlrCam && xlrMics >= n && n <= 2) {
    solution = 'Micros XLR branchés directement sur les entrées XLR de la caméra : une voix par canal, pas de synchronisation à faire.';
    if (typeof a.xlr === 'string' && /poignée/.test(a.xlr)) H.push(`Entrées XLR : on suppose la poignée XLR montée sur la ${cam.name} (${a.xlr}).`);
    for (let i = 0; i < n; i++) mk('dynamic', i, `Personne ${i + 1} : micro sur bras, entrée XLR ${i + 1} de la caméra (canal ${i + 1}).`);
    materials.push(`${n} câble(s) XLR`, 'Bras articulés');
  } else if (recIn >= n && (xlrMics + lavs + (m.wireless | 0) + (m.shotgun | 0)) >= n) {
    solution = `Enregistreur ${recIn} entrées : une piste par personne, son synchronisé au montage.`;
    let i = 0;
    for (let k = 0; k < xlrMics && i < n; k++, i++) mk('dynamic', i, `Personne ${i + 1} : micro ${m.dynamic > k ? 'dynamique' : 'à condensateur'} sur bras articulé, ${m.dynamic > k ? '5 à 10 cm' : '15 à 25 cm'} de la bouche, légèrement de côté.`);
    for (let k = 0; k < lavs && i < n; k++, i++) mk('lav', i, `Personne ${i + 1} : micro-cravate filaire sur le sternum, branché sur l'enregistreur (adaptateur jack → XLR si besoin).`);
    for (let k = 0; k < (m.wireless | 0) && i < n; k++, i++) mk('wireless', i, `Personne ${i + 1} : émetteur sans fil, récepteur branché sur l'enregistreur.`);
    if (i < n && m.shotgun) { mk('shotgun-boom', 0, 'Micro canon sur perche au-dessus du groupe pour les intervenants restants.'); i = n; }
    layout.push({ type: 'recorder' });
    steps.push('Gardez aussi le son de la caméra (micro interne ou micro de griffe) comme piste témoin pour la synchronisation.');
    materials.push(`Enregistreur ${recIn} entrées`, ...(xlrMics ? [`${Math.min(n, xlrMics)} câble(s) XLR`, 'Bras articulés ou pieds de micro'] : []));
    distances.push(['Micro dynamique → bouche', '5 à 10 cm']);
    if (!inp.mics.recorder32) steps.push('Activez la piste de sécurité à −12 dB si votre enregistreur la propose.');
  } else if ((m.wireless | 0) >= 1 && (m.wireless | 0) < n && a.mic) {
    solution = `Solution partielle : ${m.wireless} émetteur(s) pour ${n} personnes.`;
    for (let i = 0; i < Math.min(n, m.wireless | 0); i++) mk('wireless', i, `Personne ${i + 1} : émetteur sans fil.`);
    if (m.shotgun) { mk('shotgun-boom', 0, 'Micro canon sur perche orienté vers la personne non équipée.'); }
    W.push(`Audio : ${n} personnes pour ${m.wireless} émetteur(s). Ajoutez un émetteur (si votre système en accepte davantage) ou un enregistreur ${n >= 3 ? '4' : '2'} entrées avec un micro par personne.`);
    materials.push('Système sans fil');
  } else if (m.shotgun) {
    solution = n === 1 ? 'Micro canon sur perche, au-dessus et devant la bouche, hors cadre.' : 'Micro canon sur perche au-dessus du groupe (compromis).';
    mk('shotgun-boom', 0, `Perche : micro 30 à 60 cm au-dessus et en avant de la bouche${n > 1 ? ' de la personne qui parle, orienté vers elle' : ''}, juste hors cadre.`);
    if (n > 1) W.push('Un seul micro canon pour plusieurs personnes : les voix seront inégales. Un micro par personne est préférable.');
    materials.push('Perche + support, câble adapté (jack ou XLR)');
    distances.push(['Micro canon → bouche', '30 à 60 cm']);
  } else if (lavs >= n && a.mic && n === 1) {
    solution = 'Micro-cravate filaire branché sur la caméra.'; mk('lav', 0, 'Micro-cravate sur le sternum, câble passé sous le vêtement jusqu\'à la caméra (longueur suffisante).'); materials.push('Micro-cravate filaire + rallonge jack');
  } else if (m.usb && n === 1) {
    solution = 'Micro USB sur ordinateur (son séparé).'; mk('usb', 0, 'Micro USB sur bras, 10 à 20 cm de la bouche, enregistré sur l\'ordinateur.');
  } else {
    solution = 'Aucun micro adapté renseigné : le micro intégré de la caméra est trop loin pour un son propre.';
    const rec = n === 1 ? 'un système sans fil à un émetteur ou un micro canon' : n === 2 ? 'un système sans fil à deux émetteurs' : 'un enregistreur 4 entrées et trois micros (cravates ou dynamiques)';
    W.push(`Audio : je recommande ${rec}.`); H.push('Micros : rien de renseigné, je propose un équipement adapté au nombre de personnes.');
    layout.push({ type: 'shotgun-cam' });
    if (!(m.wireless | 0) && !m.shotgun && !lavs) materials.push(`À prévoir : ${rec}`);
  }
  if (outdoor) { steps.push(['pluie', 'neige', 'vent'].includes(inp.weather) || inp.weather === 'soleil' ? 'Extérieur : bonnette « poils » sur chaque micro, câble et émetteur sous le vêtement.' : 'Extérieur : bonnette « poils » sur le micro, même par temps calme.'); materials.push('Bonnette anti-vent (« poils »)'); }
  if (n > 2 && a.mic && !recIn && !xlrCam) conn.push({ ok: false, txt: 'L\'entrée jack de la caméra est stéréo : 2 canaux au maximum. Pour 3 voix séparées, il faut un enregistreur multipiste.' });
  const levels = ['Niveau d\'enregistrement de la caméra en manuel (pas en automatique).', 'Faites parler chaque personne à voix normale puis forte : pics entre −12 et −6 dBFS.', 'Le gain se règle à un seul endroit de la chaîne (récepteur ou enregistreur), la caméra assez bas.', inp.mics.recorder32 ? 'Enregistreur 32 bits flottants : la saturation est récupérable, mais gardez des niveaux raisonnables.' : 'Gardez 6 dB de marge : au-delà de 0 dBFS, la saturation est définitive.', 'Écoutez au casque pendant toute la prise (frottements, souffle, parasites).'];
  check.push('Test de niveau de chaque micro au casque', ...(layout.some((l) => l.type === 'wireless') ? ['Émetteurs et récepteur chargés et appairés'] : []));
  return { solution, steps, layout, materials, check, distances, conn, levels };
}

// ---------------------------------------------------------------------------
// Réglages caméra (uniquement ce que le modèle sait faire)
// ---------------------------------------------------------------------------
function planCamera({ cam, mode, fps, L, inp, n, vt, lightsOut, outdoor, vertical, pub, H, W, win }) {
  const rows = [];
  const p = cam.profiles.join(' ');
  const ten = /10 bits/.test(cam.bit);
  const cinema = cam.family === 'cinema';
  const shutterTxt = cinema ? `${fps === 50 ? '1/100 s' : '1/50 s'} (angle 180°)` : fps === 50 ? '1/100 s' : '1/50 s';
  // résolution
  const modeTxt = `${mode.res} · ${fps}p`;
  rows.push({ k: 'Résolution', v: mode.res, s: pub === 'yt1080' ? 'La 4K laisse de la marge pour recadrer, puis on exporte en 1080p.' : 'Définition adaptée à la diffusion choisie.', a: `Mode « ${mode.res} — ${mode.fps} ». ${mode.crop > 1 ? `Recadrage du capteur de ${fmt(mode.crop, 2)}× dans ce mode : il est pris en compte dans le calcul de la focale.` : 'Aucun recadrage supplémentaire du capteur dans ce mode.'} ${mode.note || ''}` });
  if (mode.crop > 1) W.push(`Le mode ${mode.res} ${fps}p de la ${cam.name} recadre le capteur (${fmt(mode.crop, 2)}×) : le champ est plus serré.`);
  rows.push({ k: 'Fréquence d\'images', v: `${fps} i/s`, s: fps === 50 ? 'Permet un ralenti ×2 au montage.' : 'Standard européen, mouvement naturel.', a: fps === 50 ? 'Exportée en 25p, chaque image est conservée : ralenti fluide de 50 %. Demande plus de lumière (vitesse plus rapide).' : 'Sous un éclairage alimenté en 50 Hz, 25 i/s avec 1/50 s évite le scintillement. Pour le marché nord-américain, utiliser 30 i/s et 1/60 s.' });
  rows.push({ k: 'Vitesse d\'obturation', v: shutterTxt, s: 'Le double de la cadence : le flou de mouvement paraît naturel.', a: 'Règle des 180°. Une vitesse plus rapide rend le mouvement saccadé ; plus lente, il devient flou et augmente le risque de scintillement.' });
  if (L) rows.push({ k: 'Ouverture', v: `f/${fmt(L.N, 1)}`, s: `Assez de netteté pour ${n > 1 ? 'tous les visages' : 'le visage'}${L.N <= 2.8 && n === 1 ? ' avec un fond doux' : ''}.`, a: `Netteté de ${fmtM(L.z.near)} à ${fmtM(L.z.far)} (${fmtM(L.z.total)}) pour une mise au point à ${fmtM(L.D)}. Ouverture maximale de l'objectif à ${L.f} mm : f/${fmt(L.Nmax, 1)}${variableAperture(L.lens) ? ' (ouverture variable selon la focale)' : ''}. Fermer d'un diaphragme double la zone nette mais divise la lumière par deux.` });
  // profil
  let profileName, profileWhy, iso;
  const has = (re) => cam.profiles.some((x) => re.test(x));
  if (inp.render === 'log') {
    if (has(/Log3/) && ten) { profileName = cam.profiles.find((x) => /Log3/.test(x)); profileWhy = 'Profil logarithmique en 10 bits : grande dynamique, à étalonner au montage.'; }
    else if (has(/Log/)) { profileName = cam.profiles.find((x) => /Log/.test(x)); profileWhy = 'Profil Log disponible mais en 8 bits : exposez avec soin, l\'étalonnage aura moins de marge.'; W.push(`La ${cam.name} enregistre le Log en 8 bits : risque de bruit et de cassures de dégradés à l'étalonnage.`); }
    else { profileName = /Neutre/.test(p) ? 'Neutre' : 'Style d\'image Neutre (contraste et netteté réduits)'; profileWhy = `La ${cam.name} ne propose pas de profil Log : on s'en rapproche avec un profil neutre.`; W.push(`Pas de profil Log sur la ${cam.name} : rendu « Log » remplacé par un profil neutre.`); }
  } else if (inp.render === 'cinema') {
    profileName = has(/S-Cinetone/) ? 'S-Cinetone' : has(/Log3/) && ten && inp.level !== 'Débutant' ? cam.profiles.find((x) => /Log3/.test(x)) + ' + LUT' : cam.brand === 'Canon' ? 'Style d\'image Standard ou Neutre (contraste −1)' : 'Standard';
    profileWhy = has(/S-Cinetone/) ? 'Rendu cinéma prêt à publier, carnations douces, sans étalonnage.' : 'Rendu prêt à publier ; le côté cinéma vient surtout de la lumière et du fond flou.';
  } else {
    profileName = has(/S-Cinetone/) ? 'S-Cinetone' : cam.brand === 'Canon' && cam.family !== 'cinema' ? 'Style d\'image Standard' : cam.family === 'cinema' && cam.brand === 'Canon' ? 'BT.709' : 'Standard';
    profileWhy = 'Image prête à publier, sans étalonnage.';
  }
  const isLog = /Log/.test(profileName) && !/Neutre/.test(profileName);
  iso = isLog ? (cam.logIso ? cam.logIso : 'ISO minimal imposé par le profil Log (le boîtier bloque les valeurs inférieures) — gardez cette valeur') : `Le plus bas possible : réglez-le en dernier, jusqu'à une bonne exposition (plage vidéo du boîtier : ${cam.iso}).`;
  rows.push({ k: 'ISO', v: isLog ? (cam.logIso ? cam.logIso.split(' (')[0].split(' ;')[0] : 'Minimum du profil Log') : `${(cam.iso.match(/\d[\d\s]*/) || ['100'])[0].trim()} pour commencer · 800 max conseillé`, s: isLog ? 'En Log, on garde l\'ISO de base du profil et on ajuste la lumière ou l\'ouverture.' : 'Partez de l\'ISO le plus bas. Si l\'image est sombre, montez d\'abord les lumières, puis l\'ISO.', a: iso + (isLog ? ' Une surexposition légère (selon les recommandations du fabricant) réduit le bruit dans les ombres.' : ' Plus l\'ISO est élevé, plus le bruit est visible. Ajoutez de la lumière plutôt que d\'ISO.') });
  const kelvin = 5600;
  rows.push({ k: 'Balance des blancs', v: `${kelvin} K (manuelle)`, s: 'Identique aux lumières : les couleurs restent stables.', a: `${win !== 'none' || outdoor ? 'Lumière du jour et LED réglées en 5 600 K. ' : ''}Évitez l'automatique : elle peut varier pendant la prise. Pour plus de précision, faites une balance personnalisée sur une carte grise.` });
  rows.push({ k: 'Autofocus', v: n > 1 ? 'AF continu, détection des visages, zone large' : vt.product ? 'AF zone ou mise au point manuelle sur le produit' : 'AF continu + détection de l\'œil', s: n > 1 ? 'La caméra suit le visage de la personne qui parle.' : 'La mise au point reste sur les yeux.', a: `${cam.af}. ${n > 1 ? `Avec f/${fmt(L ? L.N : 2.8, 1)}, tous les visages sont dans la zone nette : une mise au point fixe (manuelle) est aussi possible et évite tout « pompage ».` : 'Réduisez la sensibilité de suivi pour éviter les changements de mise au point vers le fond.'}` });
  rows.push({ k: 'Profil colorimétrique', v: profileName, s: profileWhy, a: `Profils disponibles sur ce boîtier : ${cam.profiles.join(', ')}.` });
  const codec = cam.codecs.find((c) => /HS|H\.265|XF-AVC/.test(c) && ten) || cam.codecs[0];
  rows.push({ k: 'Format d\'enregistrement', v: `${codec}${ten && (isLog || inp.render !== 'naturel') ? ', 10 bits 4:2:2' : ''}`, s: 'Bon compromis qualité / poids des fichiers.', a: `Codecs du boîtier : ${cam.codecs.join(', ')}. Profondeur : ${cam.bit}. ${/H\.265|HS/.test(codec) ? 'Le H.265 est plus compact mais demande un ordinateur récent pour monter fluidement.' : ''}` });
  rows.push({ k: 'Stabilisation', v: vt.handheld ? (cam.ibis ? 'Capteur activée' : L && L.lens.ois ? 'Objectif activée' : 'Électronique ou gimbal') : 'Désactivée (trépied)', s: vt.handheld ? 'Indispensable caméra en main.' : 'Sur trépied, la stabilisation peut créer de petits glissements.', a: `Stabilisation capteur : ${cam.ibis ? 'oui' : 'non'}. Objectif stabilisé : ${L && L.lens.ois ? 'oui' : 'non'}. ${!cam.ibis && vt.handheld ? 'La stabilisation électronique recadre l\'image.' : ''}` });
  if (vertical === 'camera') rows.push({ k: 'Orientation', v: 'Caméra tournée à 90°', s: 'Image verticale sans perte de définition.', a: 'Le fichier sera enregistré « couché » : faites-le pivoter au montage (ou utilisez la métadonnée d\'orientation si votre boîtier et votre logiciel la gèrent).' });
  return { rows, profileName, shutterTxt, kelvin, modeTxt, isLog, codec };
}

// ---------------------------------------------------------------------------
// Instructions de réglage par marque (intitulés indicatifs)
// ---------------------------------------------------------------------------
export function deviceInstructions(plan) {
  const c = plan.cam, s = plan.settings, newSony = c.brand === 'Sony' && /Exposition \/ Couleur/.test(c.menus.join(' '));
  const st = [];
  if (c.brand === 'Sony') {
    st.push(['Passer en vidéo et en manuel', 'Sélecteur de mode ou bouton Photo/Vidéo/S&Q sur Vidéo, puis exposition manuelle (M).']);
    st.push(['Format et cadence', newSony ? `MENU › Prise de vue › Qualité/Format d'image : format « ${s.codec.split(' (')[0]} », puis « Réglages vidéo » : ${plan.fps}p, ${/10 bits/.test(c.bit) && s.isLog ? '4:2:2 10 bits' : 'échantillonnage par défaut'}.` : `MENU › Réglages caméra 2 : « Format fichier » ${s.codec.split(' (')[0]}, puis « Réglage d'enregistrement » ${plan.fps}p.`]);
    st.push(['Vitesse, ouverture, ISO', `Molettes : ${s.shutterTxt}, f/${plan.lens ? fmt(plan.lens.N, 1) : '—'}. ISO via la touche Fn.`]);
    st.push(['Profil', /S-Cinetone/.test(s.profileName) ? 'MENU › Exposition/Couleur › Profil d\'image : choisissez le profil nommé S-Cinetone (souvent PP11).' : /Log/.test(s.profileName) ? (c.family === 'cinema' ? 'Mode de prise de vue Log (Flexible ISO ou Cine EI) dans le menu Prise de vue.' : 'MENU › Profil d\'image : profil S-Log3 avec S-Gamut3.Cine (souvent PP8 ; vérifiez le nom affiché).') : 'Profil d\'image désactivé (rendu Standard).']);
    st.push(['Balance des blancs', `MENU › Balance des blancs › Température de couleur : ${s.kelvin} K.`]);
    st.push(['Autofocus', 'MENU › Mise au point : mode AF-C, zone large, reconnaissance du sujet « Humain » et œil activés.']);
    st.push(['Son', 'MENU › Enregistrement audio : niveau manuel, puis réglez le niveau pendant un essai de voix.']);
    st.push(['Contrôles', 'Activez les zébras (niveau 95–100 % en standard, valeur conseillée pour le Log) et la grille des tiers.']);
  } else {
    const cin = c.family === 'cinema';
    st.push(['Passer en vidéo et en manuel', cin ? 'Commutateur en mode vidéo (menus Cinema EOS).' : 'Commutateur Photo/Vidéo sur Vidéo, mode « M » (exposition manuelle vidéo).']);
    st.push(['Format et cadence', cin ? `Menu Enregistrement/Support : format ${s.codec.split(' (')[0]}, cadence ${plan.fps}p.` : `Menu rouge (Prise de vue) › « Qualité vidéo » : ${plan.mode.res.split(' ')[0]} ${plan.fps}p.`]);
    st.push(['Vitesse, ouverture, ISO', `${s.shutterTxt}, f/${plan.lens ? fmt(plan.lens.N, 1) : '—'} via les molettes ; ISO via la touche ISO ou le menu rapide Q.`]);
    st.push(['Profil', /Log/.test(s.profileName) ? (cin ? 'Menu Configuration caméra › Custom Picture : Canon Log 3.' : 'Menu rouge › « Réglages Canon Log » : Activé (C.LOG3).') : `Menu rouge › « Style d'image » : ${/Neutre/.test(s.profileName) ? 'Neutre' : 'Standard'}.`]);
    st.push(['Balance des blancs', `Menu rouge › Balance des blancs : température de couleur ${s.kelvin} K.`]);
    st.push(['Autofocus', 'Menu violet (AF) : « AF Servo vidéo » activé, détection du sujet « Personnes », détection des yeux.']);
    st.push(['Son', 'Menu « Enregistrement son » : Manuel, puis réglez le niveau pendant un essai de voix.']);
    st.push(['Contrôles', 'Activez l\'histogramme ou les zébras, la grille et le niveau électronique.']);
  }
  return st;
}

// ---------------------------------------------------------------------------
// Ambiance du décor (lumières pratiques, rubans LED, séparation du fond)
// ---------------------------------------------------------------------------
function planAmbiance({ envDef, inp, outdoor, decor, n, backGap }) {
  const items = [];
  const cine = inp.render === 'cinema';
  const hasStrip = (envDef.fixtures || []).some((f) => f[0] === 'ledstrip');
  const hasNeon = (envDef.fixtures || []).some((f) => f[0] === 'neon');
  const stripColor = cine ? '#2fb8c9' : inp.type === 'youtube' ? '#8a6cff' : '#ff9a5c';
  if (outdoor) {
    const w = WEATHERS.find((x) => x.id === inp.weather) || WEATHERS[0];
    items.push({ icon: w.icon, t: `Météo : ${w.name}`, d: w.tips[0] });
    if (w.tips[1]) items.push({ icon: 'spark', t: 'Astuce', d: w.tips[1] });
    items.push({ icon: 'layers', t: 'Fond naturel', d: 'Un arrière-plan un peu plus sombre que le visage garde l\'attention sur vous.' });
    return { items, params: {} };
  }
  items.push({ icon: 'layers', t: 'Fond moins lumineux que les visages', d: `Le décor doit être 1 à 2 diaphragmes plus sombre que les personnes. ${backGap >= 1 ? 'Votre recul derrière les personnes le permet.' : 'Éloignez les personnes du mur si possible (au moins 1 m).'}` });
  if (hasStrip) items.push({ icon: 'light', t: 'Ruban LED du décor', d: `Couleur ${cine ? 'bleu-sarcelle (contraste avec les peaux chaudes)' : inp.type === 'youtube' ? 'violet doux, ambiance « chaîne YouTube »' : 'orangé chaud, ambiance cosy'}, à 20–30 % : il dessine le fond sans éclairer les visages.` });
  else items.push({ icon: 'light', t: 'Ajouter une touche de couleur', d: 'Un petit ruban LED ou une lampe RGB derrière une étagère, à faible intensité, donne de la profondeur au décor.' });
  if (decor.some((d) => d[0] === 'lamp')) items.push({ icon: 'sun', t: 'Lampe d\'ambiance', d: 'Lampe chaude (2 700 K) allumée dans le fond, au plus bas : elle crée un point lumineux agréable dans le flou. Elle reste trop faible pour modifier la couleur des visages.' });
  if (hasNeon) items.push({ icon: 'spark', t: 'Enseigne néon', d: 'Gardez-la dans le champ mais floue : avec une grande ouverture, elle devient une tache de couleur derrière les personnes.' });
  items.push({ icon: 'eye', t: 'Pas de source nue face à l\'objectif', d: 'Une lampe très lumineuse visible dans le cadre crée des reflets parasites (flare) et trompe l\'exposition automatique.' });
  if (n > 1) items.push({ icon: 'grid', t: 'Décor équilibré', d: 'Répartissez les éléments du décor de part et d\'autre du groupe pour éviter un côté vide.' });
  return { items, params: { stripColor, stripInt: cine ? 0.45 : 0.3, lampInt: 0.9 } };
}

// ---------------------------------------------------------------------------
// Plan d'action pas à pas (ce que l'utilisateur doit faire, dans l'ordre)
// ---------------------------------------------------------------------------
function actionPlan(P) {
  const L = P.lens, s = P.settings, A = [];
  const ppl = P.n > 1 ? `${P.n} personnes ${P.arrangement === 'facing' ? 'face à face, tournées de trois quarts' : P.arrangement === 'arc' ? 'en arc autour de la table' : 'côte à côte'}` : 'la personne';
  A.push({ icon: 'person', t: P.layout.camera.handheld ? 'Placez-vous' : 'Installez les personnes', d: P.weather ? `${P.weather.tips[0]}` : `Placez ${ppl} ${P.outdoor ? 'à l\'ombre légère' : `à environ ${fmtM(P.layout.people[0].z + P.depth / 2)} du mur du fond`}.${P.n > 1 ? ` Laissez ${fmtM(P.arrangement === 'facing' ? 1.25 : 0.8)} entre les sièges.` : ''}`, focus: 'people' });
  if (P.layout.camera.handheld) A.push({ icon: 'camera', t: 'Tenez la caméra', d: `À bout de bras (ou sur une perche selfie / petit trépied-poignée), à environ ${fmtM(P.D)} du visage, objectif un peu au-dessus des yeux.${L ? ` ${L.lens.name} à ${L.f} mm.` : ''} Écran retourné vers vous.`, focus: 'camera' });
  else A.push({ icon: 'camera', t: 'Posez la caméra', d: `Sur un trépied, à ${fmtM(P.D)} des personnes, objectif à hauteur des yeux (${fmtM(P.layout.camera.h)}).${L ? ` ${L.lens.name} réglé sur ${L.f} mm.` : ''}`, focus: 'camera' });
  A.push({ icon: 'image', t: 'Réglez la caméra', d: `${P.mode.res.split(' ')[0]} ${P.fps}p · ${s.shutterTxt} · f/${L ? fmt(L.N, 1) : '2,8'} · balance ${s.kelvin} K · profil ${s.profileName}.${P.expo ? ` ${P.expo.rows[0].k} : ${P.expo.rows[0].v}.` : ' ISO en dernier, le plus bas possible.'}`, focus: 'camera' });
  P.light.list.forEach((l, i) => A.push({ icon: 'light', t: `Placez la ${l.roleName.toLowerCase()}`, d: `${l.typeName} ${Math.abs(Math.round(l.az)) < 3 ? 'dans l\'axe' : `à ${Math.abs(Math.round(l.az))}° ${l.az < 0 ? 'à gauche' : 'à droite'}${Math.abs(l.az) > 120 ? ', derrière les personnes' : ''}`}, à ${fmtM(l.dist)}, hauteur ${fmtM(l.h)}, ${l.pct} % · ${l.k} K.`, focus: P.layout.lights[i] ? `light${i}` : 'camera' }));
  if (P.ambiance.items.length) A.push({ icon: 'spark', t: 'Créez l\'ambiance du décor', d: P.ambiance.items.slice(0, 2).map((x) => x.t).join(' · ') + '.', focus: 'decor' });
  A.push({ icon: 'mic', t: 'Installez le son', d: P.audio.solution + ' Pics de voix entre −12 et −6 dBFS, écoute au casque.', focus: 'mics' });
  A.push({ icon: 'check', t: 'Vérifiez et tournez', d: 'Faites un essai de 10 secondes, relisez-le (netteté, exposition, son), puis lancez l\'enregistrement avec un clap.' });
  return A;
}

// ---------------------------------------------------------------------------
// Exposition en extérieur : filtre ND ou ISO à prévoir selon la météo
// ---------------------------------------------------------------------------
const ND_NAMES = ['', 'ND2', 'ND4', 'ND8', 'ND16', 'ND32', 'ND64', 'ND128', 'ND256', 'ND512', 'ND1000'];
function exposure({ cam, weather, N, fps, isLog }) {
  const t = fps === 50 ? 1 / 100 : 1 / 50;
  const baseIso = isLog && cam.logIso ? parseInt(cam.logIso.replace(/\s/g, ''), 10) || 800 : parseInt(cam.iso.replace(/\s/g, ''), 10) || 100;
  const evCam = Math.log2((N * N) / t) - Math.log2(baseIso / 100);
  const diff = weather.ev + (weather.id === 'neige' ? -0.8 : 0) - evCam;
  const rows = []; let warn = null;
  if (diff > 0.5) {
    const st = Math.min(10, Math.ceil(diff - 0.3));
    rows.push({ k: 'Filtre ND', v: `≈ ${st} stops (${ND_NAMES[st] || 'ND ' + st})`, s: `Sans filtre, l'image serait trop claire à f/${fmt(N, 1)} et ${fps === 50 ? '1/100' : '1/50'} s. Un ND variable règle ça.`, a: `Calcul : luminosité de la scène ≈ EV ${weather.ev} (${weather.name.toLowerCase()}), réglage caméra = EV ${fmt(evCam, 1)} à ISO ${baseIso}. Écart ≈ ${fmt(diff, 1)} stops. Valeur indicative : ajustez le ND en regardant les zébras.` });
  } else if (diff < -0.5) {
    const iso = Math.round(baseIso * Math.pow(2, -diff) / 100) * 100;
    const maxIso = /12 ?800/.test(cam.iso) || /409/.test(cam.iso) ? 12800 : 6400;
    rows.push({ k: 'ISO nécessaire', v: `≈ ${iso.toLocaleString('fr-FR')}`, s: 'Il fait sombre : il faut monter l\'ISO (plus de bruit) ou ajouter une lumière.', a: `Scène ≈ EV ${weather.ev} ; à f/${fmt(N, 1)} et ${fps === 50 ? '1/100' : '1/50'} s il faut environ ${fmt(-diff, 1)} stops de plus que l'ISO de base (${baseIso}). Valeur indicative.` });
    if (iso > maxIso) warn = `De nuit, il faudrait ≈ ISO ${iso.toLocaleString('fr-FR')} : trop de bruit. Ajoutez une petite LED sur la caméra, ouvrez davantage, ou rapprochez-vous des sources lumineuses.`;
  } else rows.push({ k: 'Filtre ND', v: 'Pas nécessaire', s: 'La lumière correspond à vos réglages.', a: `Scène ≈ EV ${weather.ev}, réglage ≈ EV ${fmt(evCam, 1)}.` });
  return { rows, warn, diff };
}

// ---------------------------------------------------------------------------
// MULTI-CAMÉRAS : caméra A = plan large (calculée plus haut), caméras B, C, D =
// plans serrés croisés sur chaque personne, puis plan de côté.
// Chaque position est testée : dans la pièce, hors du champ de la caméra A,
// loin des personnes et des autres caméras.
// ---------------------------------------------------------------------------
const LETTERS = ['A', 'B', 'C', 'D'];
function suggestLens(cam, L, fWanted) {
  if (L && L.lens.fmin <= fWanted && L.lens.fmax >= fWanted) return { name: L.lens.name, f: Math.round(fWanted), same: true };
  const pool = LENSES.filter((l) => l.mount === cam.mount && l.af && !l.fisheye && l.fmin <= fWanted * 1.15 && l.fmax >= fWanted * 0.85 && !(cam.sensor === 'APS-C' && false));
  const ok = pool.filter((l) => !(l.format === 'APS-C' && /FF/.test(cam.sensor || '')));
  const best = (ok.length ? ok : pool).sort((a, b) => a.price - b.price)[0];
  if (!best) return { name: null, f: Math.round(fWanted), same: false };
  return { name: best.name, f: Math.round(Math.min(best.fmax, Math.max(best.fmin, fWanted))), same: false };
}
function planCameras({ nc, n, arrangement, people, camera, L, cam, vt, eye, zS, width, depth, outdoor, inp, obstacles = [] }) {
  const A = { ...camera, id: 'A', aim: -1, role: n === 1 ? 'Plan principal' : 'Plan large', framing: n === 1 ? 'Plan poitrine, face caméra' : 'Tout le monde dans l\'image', lensName: L ? L.lens.name : null, color: '#2ec4b6' };
  const out = [A];
  if (nc < 2 || camera.handheld) return out;
  const crop = L ? L.eff.crop : 1.5, sw = camera.sensorW || 23.5, sh = sw * 9 / 16;
  const hA = Math.atan(sw / (2 * camera.focal)); // demi-champ horizontal de A
  const inFrameA = (x, z) => { const dz = A.z - z; if (dz <= 0.2) return false; return Math.abs(x - A.x) / dz < Math.tan(hA) + 0.05; };
  const halfW = outdoor ? 6 : width / 2 - 0.35, zMin = outdoor ? -6 : -depth / 2 + 0.35, zMax = outdoor ? 6 : depth / 2 - 0.35;
  const free = (x, z, list) => people.every((p) => Math.hypot(p.x - x, p.z - z) > 0.65) && list.every((c) => Math.hypot(c.x - x, c.z - z) > 0.6) && obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > o.r);
  // plans serrés : focale équivalente ≈ 65 mm (plan rapproché poitrine)
  const tight = suggestLens(cam, L, Math.max(L ? L.lens.fmin : 0, 65 / crop));
  const frameTight = 0.62;
  const order = n === 1 ? [0] : arrangement === 'arc' || arrangement === 'long' ? [...people.keys()].sort((a, b) => Math.abs(people[a].x) - Math.abs(people[b].x)) : [...people.keys()];
  const jobs = [];
  if (n === 1) { jobs.push({ kind: 'tight', p: 0, side: 1 }); jobs.push({ kind: 'side', p: 0, side: -1 }); jobs.push({ kind: 'top', p: 0 }); }
  else { order.forEach((i) => jobs.push({ kind: 'tight', p: i })); jobs.push({ kind: 'side', p: -1, side: 1 }); jobs.push({ kind: 'side', p: -1, side: -1 }); }
  for (const job of jobs) {
    if (out.length >= nc) break;
    const id = LETTERS[out.length];
    if (job.kind === 'tight') {
      const P = people[job.p];
      const ry = P.ry || 0;
      const D0 = Math.max(1.0, Math.min(3, (tight.f * frameTight) / sh));
      const Dfar = Math.max(D0, Math.min(4.5, Math.hypot(A.x - P.x, A.z - P.z) * 0.95));
      const s = n === 1 ? job.side : arrangement === 'facing' ? Math.sign(ry) || 1 : (P.x < -0.01 ? 1 : P.x > 0.01 ? -1 : (out.length % 2 ? 1 : -1));
      let best = null;
      // 1er essai : hors du plan large ; on recule (avec une focale plus longue) si besoin. 2e essai : on accepte d'être au bord du plan large.
      const blocked = (x, z) => people.some((q, qi) => { if (qi === job.p) return false; const vx = P.x - x, vz = P.z - z, L2 = vx * vx + vz * vz; const t = ((q.x - x) * vx + (q.z - z) * vz) / L2; if (t <= 0.05 || t >= 0.95) return false; return Math.hypot(x + vx * t - q.x, z + vz * t - q.z) < 0.42; });
      const blockedL = (x, z) => obstacles.some((o) => { const vx = P.x - x, vz = P.z - z, L2 = vx * vx + vz * vz; const t = ((o.x - x) * vx + (o.z - z) * vz) / L2; if (t <= 0 || t >= 1) return false; return Math.hypot(x + vx * t - o.x, z + vz * t - o.z) < (o.r > 0.6 ? 0.6 : 0.35); });
      for (const pass of [0, 1, 2]) {
        const strict = pass === 0;
        for (const D of pass < 2 ? [D0, D0 * 1.3, D0 * 1.6, Dfar] : [D0]) {
          for (let deg = n === 1 ? 25 : arrangement === 'facing' ? 22 : 18; deg <= 70; deg += 4) {
            const a = ry + s * deg * Math.PI / 180;
            const x = P.x + Math.sin(a) * D, z = P.z + Math.cos(a) * D;
            if (Math.abs(x) > halfW || z < zMin || z > zMax) continue;
            if (strict && n > 1 && inFrameA(x, z)) continue;
            if (!free(x, z, out)) continue;
            if (blockedL(x, z)) continue;
            if (pass < 2 && blocked(x, z)) continue;
            best = { x, z, deg, D, edge: !strict && n > 1 && inFrameA(x, z) }; break;
          }
          if (best) break;
        }
        if (best) break;
      }
      if (!best) continue;
      const fWanted = Math.min(200 / crop, (best.D * sh) / frameTight);
      const lens = Math.abs(fWanted - tight.f) < 3 ? tight : suggestLens(cam, L, fWanted);
      const who = n === 1 ? 'la personne' : `Personne ${job.p + 1}`;
      out.push({ id, x: r2(best.x), z: r2(best.z), h: r2(eye), focal: lens.f, N: camera.N, sensorW: sw, aim: job.p, role: n === 1 ? 'Plan serré de 3/4' : `Plan serré · ${who}`, framing: 'Du haut de la poitrine au-dessus de la tête', lensName: lens.name, lensSame: lens.same, angle: best.deg, dist: best.D, edge: best.edge, color: ['#ff9a76', '#a78bfa', '#79b6ff'][out.length - 1] });
    } else if (job.kind === 'top') {
      const P = people[0]; let best = null;
      for (let deg = 20; deg <= 50; deg += 5) { const a = -deg * Math.PI / 180, D = 1.7; const x = P.x + Math.sin(a) * D, z = P.z + Math.cos(a) * D; if (Math.abs(x) > halfW || z > zMax || !free(x, z, out)) continue; best = { x, z, deg, D }; break; }
      if (!best) continue;
      out.push({ id, x: r2(best.x), z: r2(best.z), h: r2(eye + 0.55), focal: camera.focal, N: camera.N, sensorW: sw, aim: 0, role: 'Plan en plongée', framing: 'Un peu au-dessus, pour montrer les mains et la table', lensName: L ? L.lens.name : null, lensSame: true, angle: best.deg, dist: best.D, color: ['#ff9a76', '#a78bfa', '#79b6ff'][out.length - 1] });
    } else {
      // plan de côté (large) : vue latérale de tout le groupe
      const cx = people.reduce((s, p) => s + p.x, 0) / n, cz = people.reduce((s, p) => s + p.z, 0) / n;
      const side = job.side; let best = null;
      const Dside = Math.max(1.6, Math.min(4, (camera.focal * (n === 1 ? 1.2 : 1.5)) / sh));
      for (let deg = 50; deg <= 85; deg += 5) {
        const a = side * deg * Math.PI / 180;
        const x = cx + Math.sin(a) * Dside, z = cz + Math.cos(a) * Dside;
        if (Math.abs(x) > halfW || z < zMin || z > zMax) continue;
        if (inFrameA(x, z) || !free(x, z, out)) continue;
        best = { x, z, deg }; break;
      }
      if (!best) continue;
      out.push({ id, x: r2(best.x), z: r2(best.z), h: r2(eye + (job.kind === 'top' ? 0.35 : 0.1)), focal: camera.focal, N: camera.N, sensorW: sw, aim: -1, role: n === 1 ? 'Plan de profil' : 'Plan de côté', framing: n === 1 ? 'Profil, pour varier le rythme' : 'Le groupe vu de côté, avec la table', lensName: L ? L.lens.name : null, lensSame: true, angle: best.deg, dist: Dside, color: ['#ff9a76', '#a78bfa', '#79b6ff'][out.length - 1] });
    }
  }
  return out;
}
function multicamGuide({ cameras, settings, cam, fps, n, arrangement }) {
  const get = (k) => (settings.rows.find((r) => r.k === k) || {}).v;
  const same = [
    ['Images par seconde', get('Fréquence d\'images') || `${fps} i/s`],
    ['Vitesse d\'obturation', settings.shutterTxt],
    ['Balance des blancs', `${settings.kelvin} K (jamais en auto)`],
    ['Profil d\'image', settings.profileName],
    ['Définition', get('Résolution') || '4K'],
  ];
  const cards = cameras.map((c) => {
    const tips = [];
    if (c.id === 'A') tips.push(n === 1 ? 'Ne bouge pas : c\'est le plan que l\'on voit le plus.' : 'Ne bouge pas : il montre tout le monde. C\'est ta « sécurité » au montage.');
    else if (c.aim >= 0) { tips.push('Cadre du haut de la poitrine jusqu\'un peu au-dessus de la tête.'); tips.push('Laisse un peu d\'espace du côté où la personne regarde.'); if (n > 1) tips.push('La personne regarde son voisin, pas l\'objectif : c\'est normal.'); }
    else tips.push('Plan d\'ambiance : il donne du rythme quand on alterne au montage.');
    if (c.edge) tips.push('Elle peut apparaître au bord du plan large : décale-la un peu si tu la vois.');
    if (c.id !== 'A' && c.lensName && !c.lensSame) tips.push(`Objectif conseillé : ${c.lensName} réglé vers ${c.focal} mm.`);
    return { ...c, tips };
  });
  const rules = [
    { icon: 'eye', t: 'Toutes du même côté', d: n > 1 ? 'Imagine une ligne entre les personnes. Toutes les caméras restent du même côté de cette ligne : sinon, au montage, on dirait que les gens se tournent le dos.' : 'Garde toutes les caméras devant la personne, du même côté.' },
    { icon: 'layers', t: 'Les mêmes réglages partout', d: 'Même cadence, même vitesse, même balance des blancs en Kelvin, même profil. Sinon les images ne se ressemblent pas quand on passe de l\'une à l\'autre.' },
    { icon: 'clap', t: 'Un clap au début', d: 'Lance l\'enregistrement sur toutes les caméras, puis tape une fois dans tes mains devant elles. Au montage, ce bruit sert à tout caler en un instant.' },
    { icon: 'warn', t: 'Surveille la durée', d: 'Certaines caméras s\'arrêtent seules (durée maximale d\'un clip ou chaleur). Jette un œil à chaque caméra pendant les pauses et relance si besoin.' },
    { icon: 'mic', t: 'Un seul son principal', d: 'Les micros vont dans une seule caméra (souvent A) ou un enregistreur. Les autres caméras gardent leur petit micro : il sert juste au calage.' },
  ];
  return { cards, same, rules };
}

// ---------------------------------------------------------------------------
// CONSEILLER D'OBJECTIF : on évalue TOUS les objectifs de la monture (pas
// seulement ceux que l'on possède), avec le même calcul (cadrage, distance,
// netteté), puis on propose : le meilleur choix, le petit budget, le roi du flou.
// ---------------------------------------------------------------------------
const FOCAL_WHY = {
  vlog: 'Grand-angle : à bout de bras, on vous voit en entier avec le décor autour.',
  podcast: 'Focale « naturelle » : les visages ne sont pas déformés et on voit la table.',
  interview: 'Focale moyenne à longue : visage flatteur et fond plus flou.',
  youtube: 'Un peu grand-angle : on voit la personne et son décor, comme si on était dans la pièce.',
  formation: 'Focale naturelle : on voit les gestes sans déformer.',
  produit: 'Focale moyenne à longue : le produit est fidèle, sans déformation.',
  pub: 'Selon le plan : 24–35 mm pour l\'ambiance, 50–85 mm pour les détails.',
  portrait: 'Focale longue : le visage est flatteur et l\'arrière-plan devient très flou.',
  exterieur: 'Focale polyvalente : on montre la personne et le lieu.',
};
export function blurPct(f, N, D, B, sw) { return (blurDisk(f, N, D, B) / sw) * 100; }
export function blurLabel(p) { return p >= 2 ? 'Très fort' : p >= 1 ? 'Fort' : p >= 0.4 ? 'Moyen' : 'Léger'; }
function adviseLenses({ cam, vt, n, inp, outdoor, backGap, depth, Dmax, evalLens, L }) {
  const all = LENSES.filter((l) => l.mount === cam.mount && !l.fisheye).map((l) => evalLens(l, { noPrice: true }));
  const ok = all.filter((r) => r.status !== 'tight' && (r.lens.af || !vt.handheld));
  const crop = L ? L.eff.crop : (cam.sensor === 'FF' ? 1 : 1.5);
  const guide = { eq: vt.eq, real: [Math.round(vt.eq[0] / crop), Math.round(vt.eq[1] / crop)], why: FOCAL_WHY[vt.id] || '', crop };
  if (!ok.length) return { guide, picks: [] };
  const B = (r) => r.D + (outdoor ? 4 : backGap);
  ok.forEach((r) => { r.blur = blurPct(r.f, r.N, r.D, B(r), r.sw); r.blurOpen = blurPct(r.f, r.Nmax, r.D, B(r), r.sw); });
  const best = ok.slice().sort((a, b) => b.score - a.score)[0];
  const picks = [{ tag: 'best', title: 'Le meilleur choix', r: best, why: `${best.eq.toFixed(0)} mm équivalent, en plein dans la bonne zone. ${best.lens.af ? 'Autofocus fiable.' : 'Mise au point manuelle.'}` }];
  const budget = ok.filter((r) => r !== best && r.lens.af && r.score >= best.score - 25 && r.lens.price < best.lens.price * 0.7).sort((a, b) => a.lens.price - b.lens.price)[0];
  if (budget) picks.push({ tag: 'budget', title: 'Petit budget', r: budget, why: `Presque aussi bien pour environ ${Math.round(best.lens.price - budget.lens.price)} € de moins.` });
  const bok = ok.filter((r) => r.score >= best.score - 45 && r.lens.af && r.eq >= vt.eq[0] * 0.85 && r.eq <= vt.eq[1] * 1.3).sort((a, b) => b.blurOpen - a.blurOpen)[0];
  if (bok && bok !== best && bok.blurOpen > best.blurOpen * 1.2) picks.push({ tag: 'bokeh', title: 'Le roi du flou', r: bok, why: `Ouvre jusqu'à f/${fmt(bok.Nmax, 1)} : l'arrière-plan devient ${blurLabel(bok.blurOpen).toLowerCase()} (${fmt(bok.blurOpen, 1)} % de l'image).` });
  const zoom = ok.filter((r) => r.lens.fmin !== r.lens.fmax && !picks.some((p) => p.r === r) && r.score >= best.score - 30).sort((a, b) => b.score - a.score)[0];
  if (zoom && best.lens.fmin === best.lens.fmax) picks.push({ tag: 'zoom', title: 'Le polyvalent (zoom)', r: zoom, why: 'Un seul objectif pour plusieurs cadrages : pratique pour débuter.' });
  const owned = L && !picks.some((p) => p.r.lens.id === L.lens.id) ? L : null;
  return { guide, picks, owned, count: all.length };
}
function bokehCoach({ L, backGap, outdoor, depth, Dmax, n, advisor, inp }) {
  const B0 = outdoor ? 4 : backGap;
  const now = blurPct(L.f, L.N, L.D, L.D + B0, L.sw);
  const tips = [];
  if (L.N > L.Nmax + 0.05) {
    const p = blurPct(L.f, L.Nmax, L.D, L.D + B0, L.sw);
    tips.push({ t: `Ouvrez à f/${fmt(L.Nmax, 1)}`, d: n > 1 ? 'Attention : à plusieurs, une des personnes peut devenir floue. Gardez tout le monde à la même distance.' : 'Le fond devient plus flou, le visage reste net.', p });
  }
  if (!outdoor && depth - (backGap + 1) - L.D > 0.4) tips.push({ t: 'Éloignez les personnes du mur d\'1 m', d: 'Plus le fond est loin derrière, plus il est flou. C\'est l\'astuce gratuite n°1.', p: blurPct(L.f, L.N, L.D, L.D + B0 + 1, L.sw) });
  const f2 = Math.round(L.f * 1.5), D2 = L.D * 1.5;
  if (D2 <= Dmax && L.lens.fmax >= f2) tips.push({ t: `Zoomez à ${f2} mm et reculez à ${fmtM(D2)}`, d: 'Même cadrage, mais le fond paraît plus proche et beaucoup plus flou.', p: blurPct(f2, L.N, D2, D2 + B0, L.sw) });
  const bok = advisor && advisor.picks.find((p) => p.tag === 'bokeh');
  if (bok && bok.r.lens.id !== L.lens.id) tips.push({ t: `Avec le ${bok.r.lens.name}`, d: `À ${bok.r.f} mm, f/${fmt(bok.r.Nmax, 1)}.`, p: bok.r.blurOpen });
  tips.push({ t: 'Laissez le fond plus sombre que les visages', d: 'Un fond sombre avec des petites lumières (lampes, LED) donne de jolies « bulles » de bokeh.', p: null });
  return { now, label: blurLabel(now), tips: tips.filter((x) => x.p == null || x.p > now * 1.08), B: B0 };
}
