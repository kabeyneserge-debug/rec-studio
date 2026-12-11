// =============================================================================
// COACH REC — moteur de calcul DÉTERMINISTE (aucune IA dans les chiffres).
// Entrées : les réponses aux questions du Coach. Sortie : une fiche complète
// (réglages caméra, température, puissance en %, distance, hauteur, angle de
// chaque lampe, placement face à la fenêtre ou au soleil, vérifications).
//
// Physique utilisée :
//  • Exposition (posemètre incident) : lux = C × N² / (t × ISO), C = 330
//  • Lampe : lux(d) = lux_1m × 2^(−perte du modificateur) / d²  (carré inverse)
//  • Fenêtre : lux(d) = lux_1m × d^(−1,5)  (grande source : baisse plus lente)
//  • Rapports de contraste : fill = key ÷ 2^stops
// =============================================================================
import { CAMERAS, LENSES } from './data.js';
import { lampById, modById, cctFactor, C_INCIDENT, OUTDOOR, WINDOWS_C, WINDOW_FALLOFF, SKIN, KB } from './coach-data.js';

export const ISO_STEPS = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800];
export const F_STOPS = [1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
const STYLE = {
  doux: { name: 'Naturel et doux', fill: 1, back: 0.5, angle: 35, N1: 2.8, ratio: '2:1' },
  pro: { name: 'Pro (YouTube, interview)', fill: 1.5, back: 0.7, angle: 40, N1: 2.8, ratio: '3:1' },
  cine: { name: 'Cinéma', fill: 2, back: 1, angle: 50, N1: 2, ratio: '4:1' },
  drama: { name: 'Très dramatique', fill: 3, back: 1.4, angle: 70, N1: 2, ratio: '8:1' },
};
export const STYLES = STYLE;
const ROLE = { key: 'Lumière principale (key)', fill: 'Lumière d\'appoint (fill)', back: 'Contre-jour (backlight)' };

export function defaultAnswers(camId) {
  return { place: 'int', weather: 'nuageux', sunPos: 'derriere', nd: 'oui', window: 'bright', house: 'off', ambiance: 'neutre', keySrc: 'lampe', room: 'm', people: 1, pose: 'assis', shot: 'medium', style: 'doux', key: 'sl60iibi', mod: 'sb90', fill: 'refl', fillMod: 'sb60', back: 'none', cam: camId || 'sony-a6700', profile: 'std', fps: 25, hz: 50, skin: 'claire', customLux: 25000, customRefl: 'oui', level: 1 };
}

// ------------------------------------------------------------------ outils
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const fr = (x, d = 1) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const m = (x) => `${fr(r1(x), 1)} m`;
const lx = (x) => `${Math.round(x / (x > 2000 ? 100 : 10)) * (x > 2000 ? 100 : 10)}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' lx';
const fN = (n) => `f/${String(n).replace('.', ',')}`;
const snapIsoUp = (s) => ISO_STEPS.find((v) => v >= s * 0.97) || ISO_STEPS[ISO_STEPS.length - 1];
const snapIsoDown = (s) => [...ISO_STEPS].reverse().find((v) => v <= s * 1.03) || ISO_STEPS[0];
const snapFUp = (n) => F_STOPS.find((v) => v >= n * 0.97) || 22;
const nums = (s) => (String(s || '').replace(/(\d)\s(\d{3})/g, '$1$2').match(/\d{2,6}/g) || []).map(Number);
const stopsTxt = (s) => { const a = Math.abs(s); const t = a < 0.2 ? '0' : a < 0.45 ? '⅓' : a < 0.6 ? '½' : a < 0.85 ? '⅔' : fr(Math.round(a * 3) / 3, 1); return t + (a >= 0.85 && Math.round(a * 3) / 3 >= 2 ? ' stops' : ' stop'); };
const ND = { 1: 'ND2', 2: 'ND4', 3: 'ND8', 4: 'ND16', 5: 'ND32', 6: 'ND64', 7: 'ND128', 8: 'ND256', 9: 'ND512', 10: 'ND1000' };

export function cameraFacts(A) {
  const phone = A.cam === 'phone';
  const cam = phone ? null : CAMERAS.find((c) => c.id === A.cam) || CAMERAS[0];
  if (phone) return { phone, cam: null, name: 'Smartphone', base: 100, logBase: null, logHigh: null, logOk: false, maxClean: 1600, ff: false };
  const ff = /FF/.test(cam.sensor);
  const base = nums(cam.iso)[0] || 100;
  const logOk = (cam.profiles || []).some((p) => /Log/.test(p));
  const ln = nums(cam.logIso);
  return { phone, cam, name: `${cam.brand} ${cam.name}`, base, logOk, logBase: ln[0] || (logOk ? 800 : null), logHigh: ln[1] && ln[1] > (ln[0] || 0) ? ln[1] : null, maxClean: ff ? 6400 : 3200, ff, logName: (cam.profiles || []).find((p) => /Log3/.test(p)) || (cam.profiles || []).find((p) => /Log/.test(p)) || null };
}

function shutterFor(A, hasMains) {
  const f = +A.fps; let t, txt, note = null;
  if (A.hz === 60) {
    if (f === 50 || f === 25) { t = f === 50 ? 1 / 100 : 1 / 50; if (hasMains) note = `Au réseau 60 Hz, ${f} i/s avec des lampes de maison risque de scintiller : préférez ${f === 50 ? '60' : '30'} i/s.`; }
    else if (f >= 60) t = 1 / 120; else t = 1 / 60;
    if (f === 24) note = 'En 24 i/s sur un réseau 60 Hz, on règle 1/60 s (au lieu de 1/50) pour éviter le scintillement.';
  } else {
    if (f === 50) t = 1 / 100; else if (f >= 60) t = 1 / 120; else if (f === 30) t = 1 / 60; else t = 1 / 50;
    if ((f === 30 || f >= 60) && hasMains) note = `En Europe/Afrique (50 Hz), ${f} i/s avec des lampes de maison fait des bandes : passez en ${f === 30 ? '25' : '50'} i/s, ou éteignez ces lampes.`;
  }
  txt = `1/${Math.round(1 / t)} s`;
  return { t, txt, note };
}
export const needLux = (N, t, S, k = 1) => (C_INCIDENT * N * N) / (t * S) * k;

/** Lux reçus à d mètres d'une lampe (100 %) */
export function lampLux(lamp, modId, d, k, A) {
  const mod = modById(modId);
  let refl = lamp.refl, bare = lamp.bare;
  if (lamp.custom) { const v = +A.customLux || 0; if (A.customRefl === 'oui') { refl = v; bare = v / 10.3; } else { bare = v; refl = null; } }
  const useRefl = mod.useRefl && refl;
  const base = useRefl ? refl : bare;
  const loss = useRefl ? 0 : mod.loss;
  const ck = lamp.cct[0] < lamp.cct[1] ? cctFactor(k) : 1;
  return (base * Math.pow(2, -loss) * ck) / (d * d);
}
const clampK = (lamp, k) => Math.max(lamp.cct[0], Math.min(lamp.cct[1], k));
const modsFor = (lamp) => lamp.kind === 'cob' ? ['sb90', 'sb60', 'octa', 'lantern', 'strip', 'umb', 'bounce', 'refl', 'none'] : ['builtin', 'bounce'];
export { modsFor };

// =============================================================================
export function coachPlan(A0) {
  const A = { ...defaultAnswers(), ...A0 };
  const lvl = +A.level || 1;
  const P = { A, lvl, warn: [], steps: [], fixes: [], lights: [], natural: [], camRows: [], learn: new Set(), checks: [], scene: { items: [] } };
  const F = cameraFacts(A);
  const st = STYLE[A.style] || STYLE.doux;
  const out = A.place === 'ext';
  const W = out ? null : WINDOWS_C.find((w) => w.id === A.window) || WINDOWS_C[0];
  const O = out ? OUTDOOR.find((o) => o.id === A.weather) || OUTDOOR[0] : null;
  const night = out && (O.id === 'nuit' || O.id === 'bleue');
  const log = A.profile === 'log' && F.logOk;
  const kLog = log ? 2 : 1; // Log : +1 stop (exposer à droite)
  const n = +A.people || 1;
  const eye = A.pose === 'debout' ? 1.6 : 1.2;
  const lens = !F.phone ? LENSES.find((l) => l.id === A.lens && l.mount === F.cam.mount) : null;
  const lensMax = F.phone ? 1.8 : lens ? lens.fstop : 1.8;
  const hasMains = (!out && A.house === 'on') || night;
  const S = shutterFor(A, hasMains);
  if (S.note) P.warn.push(S.note);
  const roomMax = out ? 4 : { s: 1.6, m: 2.6, l: 4 }[A.room] || 2.6;

  // ----- ouverture voulue
  let N0 = n >= 3 ? 5.6 : n === 2 ? 4 : st.N1;
  if (A.shot === 'wide') N0 = Math.max(N0, 2.8);
  if (night) N0 = Math.min(N0, 2.8);
  let N = F.phone ? 1.8 : snapFUp(Math.max(N0, lensMax));
  if (!F.phone && lensMax > N0 + 0.05) P.warn.push(`Votre objectif ouvre au maximum à ${fN(lensMax)} : le Coach calcule avec ${fN(N)} (fond un peu moins flou que prévu).`);
  // ----- ISO de départ
  const isoFloor = log ? F.logBase : F.base;
  let Sx;
  if (F.phone) Sx = 100;
  else if (log) Sx = night && F.logHigh ? F.logHigh : F.logBase;
  else if (out && !night) Sx = F.base;
  else if (night) Sx = F.ff ? 3200 : 1600;
  else Sx = Math.max(F.base, 400);
  Sx = snapIsoUp(Sx);
  const isoMax = log ? Math.max(F.maxClean, Sx) : F.maxClean;
  let E = needLux(N, S.t, Sx, kLog); // lux nécessaires au visage
  const ambient = { K: 5600 };

  // ----- choix de la température (K)
  let K = 5600;
  if (out) K = O.k;
  else if (W && W.k) K = W.k;
  else K = A.ambiance === 'chaude' ? 3200 : 5600;

  const keyLamp = A.key !== 'none' ? lampById(A.key) : null;
  const fillLamp = A.fill !== 'none' && A.fill !== 'refl' && A.fill !== 'noir' ? lampById(A.fill) : null;
  const backLamp = A.back !== 'none' ? lampById(A.back) : null;
  if (keyLamp && !modsFor(keyLamp).includes(A.mod)) A.mod = modsFor(keyLamp)[0];
  if (fillLamp && !modsFor(fillLamp).includes(A.fillMod)) A.fillMod = modsFor(fillLamp)[0];
  if (keyLamp && keyLamp.custom && !(+A.customLux > 0)) P.warn.push('Saisissez les lux à 1 m de votre lampe (sur la boîte ou la fiche) pour obtenir la puissance exacte.');

  // lampes « jour seulement » (5 600 K) : la caméra suit la lampe
  const dayOnly = (l) => l && l.cct[0] === l.cct[1];
  if (keyLamp && dayOnly(keyLamp) && K !== keyLamp.cct[0] && !(out && !night)) {
    P.warn.push(`${keyLamp.name} n'existe qu'en ${fr(keyLamp.cct[0])} K : le Coach règle la caméra à ${fr(keyLamp.cct[0])} K${K < 5000 ? ' (pour une ambiance chaude, ajoutez une gélatine CTO orange devant la lampe)' : ''}.`);
    K = keyLamp.cct[0]; P.learn.add('gels');
  }

  // ---------------------------------------------------------------- géométrie
  const side = 'gauche';
  const camDist = { close: 1.1, medium: 1.6, wide: 3.0 }[A.shot] || 1.6;
  let keyAngle = n >= 3 ? 15 : n === 2 ? 30 : st.angle;
  const items = P.scene.items; // pour le schéma vu de dessus (x à droite, z vers la caméra)
  items.push({ t: 'cam', x: 0, z: camDist, label: 'Caméra' });
  for (let i = 0; i < n; i++) items.push({ t: 'person', x: (i - (n - 1) / 2) * 0.7, z: 0, label: n > 1 ? `P${i + 1}` : 'Vous' });
  const pos = (ang, d, sgn) => ({ x: r2(Math.sin((ang * Math.PI) / 180) * d * sgn), z: r2(Math.cos((ang * Math.PI) / 180) * d) });

  // =====================================================================
  //  STRATÉGIE LUMIÈRE
  // =====================================================================
  let strategy = 'lampes'; let natLux = 0; let windowDist = null;
  const windowLux = (d) => (W ? W.lux1 * Math.pow(Math.max(0.5, d), -WINDOW_FALLOFF) : 0);

  // --- placer une lampe : renvoie distance et puissance pour atteindre `target` lux
  const fitLamp = (lamp, modId, target, dPref, dMin, dMax, k) => {
    let d = Math.min(dMax, Math.max(dMin, dPref));
    let L = lampLux(lamp, modId, d, k, A); let pct = (target / L) * 100;
    if (pct > 100 && d > dMin) { d = Math.max(dMin, d * Math.sqrt(100 / pct) * 0.97); L = lampLux(lamp, modId, d, k, A); pct = (target / L) * 100; }
    if (pct < 8 && d < dMax) { d = Math.min(dMax, d * Math.sqrt(15 / pct)); L = lampLux(lamp, modId, d, k, A); pct = (target / L) * 100; }
    return { d, pct, L };
  };
  const softD = (lamp, modId) => { const md = modById(modId); if (lamp.kind !== 'cob' || md.id === 'builtin') return 1.0; if (md.size < 0.3) return 2.0; return Math.min(2.0, Math.max(0.9, md.size * 1.4)); };
  const keyGeom = (lamp, modId) => {
    let dPref = softD(lamp, modId);
    if (n === 2) dPref = Math.max(dPref, 1.8); if (n >= 3) dPref = Math.max(dPref, 2.4);
    if (A.shot === 'wide') dPref = Math.max(dPref, 1.6);
    const dMin = Math.max(0.6, modById(modId).size * 0.7, A.shot === 'wide' ? 1.4 : 0);
    return { dPref: Math.min(dPref, roomMax), dMin: Math.min(dMin, roomMax), dMax: roomMax };
  };

  // --- ajuste ISO / ouverture pour que la key tienne dans 8–100 %
  const solveKey = (lamp, modId, target0, kK) => {
    const g = keyGeom(lamp, modId);
    let target = target0; let f = fitLamp(lamp, modId, target, g.dPref, g.dMin, g.dMax, kK); const notes = [];
    let guard = 0;
    while (f.pct > 100 && guard++ < 30) {
      const nextS = ISO_STEPS.find((v) => v > Sx);
      if (!F.phone && nextS && nextS <= isoMax) { Sx = nextS; }
      else if (!F.phone && N > lensMax + 0.01) { N = F_STOPS[Math.max(0, F_STOPS.indexOf(N) - 1)]; if (N < lensMax) N = lensMax; }
      else break;
      target = needLux(N, S.t, Sx, kLog) * (target0 / E); f = fitLamp(lamp, modId, target, g.dPref, g.dMin, g.dMax, kK);
    }
    guard = 0;
    while (f.pct < 8 && guard++ < 30) {
      const prevS = [...ISO_STEPS].reverse().find((v) => v < Sx);
      if (!F.phone && prevS && prevS >= isoFloor) Sx = prevS;
      else if (!F.phone && N < 8) N = F_STOPS[F_STOPS.indexOf(N) + 1];
      else break;
      target = needLux(N, S.t, Sx, kLog) * (target0 / E); f = fitLamp(lamp, modId, target, g.dPref, g.dMin, g.dMax, kK);
    }
    const ratio = target0 / E; E = needLux(N, S.t, Sx, kLog); target = E * ratio;
    f = fitLamp(lamp, modId, target, g.dPref, g.dMin, g.dMax, kK);
    return { ...f, target, notes };
  };

  const addLamp = (role, lamp, modId, target, d, pct, ang, sgn, hOff, k, extra = {}) => {
    const md = modById(modId);
    const L = { role, roleName: ROLE[role], lamp, name: lamp.name, mod: md, modName: md.name, target, d, pct: Math.max(1, Math.round(pct)), over: pct > 100.5, under: pct < 5, k: clampK(lamp, k), kWanted: k, ang, side: sgn < 0 ? 'gauche' : 'droite', h: r1(Math.min(out ? 3 : 2.5, eye + hOff)), hOff, est: !!lamp.est || lamp.generic, ...extra };
    L.tilt = Math.round((Math.atan2(Math.max(0, hOff), d) * 180) / Math.PI);
    P.lights.push(L);
    const p = role === 'back' ? pos(180 - 25, d, sgn) : pos(ang, d, sgn);
    items.push({ t: 'lamp', role, x: p.x, z: role === 'back' ? -Math.abs(p.z) : p.z, label: role === 'key' ? 'Key' : role === 'fill' ? 'Fill' : 'Back', pct: L.pct });
    return L;
  };

  // ---------------------------------------------------------------- INTÉRIEUR
  if (!out) {
    const winUsable = W && W.id !== 'none';
    if (winUsable && W.voile) P.warn.push('Le soleil entre directement : tendez un voilage blanc (ou un drap fin) devant la fenêtre. Sans lui, la lumière est trop dure et change à chaque nuage.');
    if (A.house === 'on' && (winUsable || A.ambiance !== 'chaude')) P.steps.push({ t: 'Éteignez le plafonnier et les lampes de la maison', d: 'Leur lumière orange (≈ 2 700 K) se mélangerait aux autres et ferait un visage de deux couleurs. Gardez-les seulement si elles sont dans le décor, au loin.', icon: 'light' });
    else if (A.ambiance === 'chaude' && A.house === 'on') P.steps.push({ t: 'Gardez une lampe de la maison dans le décor', d: 'Une lampe de chevet visible au fond donne une ambiance chaude. Baissez-la ou changez l\'ampoule si elle est trop forte (elle ne doit pas être blanche à l\'écran).', icon: 'light' });
    const useWindowKey = winUsable && (!keyLamp || A.keySrc === 'fenetre');
    if (useWindowKey) {
      // ---- la FENÊTRE est la lumière principale
      strategy = 'fenetre';
      let dW = 1.0; natLux = windowLux(dW);
      // ISO nécessaire avec la fenêtre
      const isoNeed = (C_INCIDENT * N * N * kLog) / (S.t * natLux);
      if (!F.phone && isoNeed < isoFloor * 0.9) {
        // trop de lumière : on s'éloigne de la fenêtre plutôt que de fermer le diaphragme
        const Eb = needLux(N, S.t, isoFloor, kLog);
        dW = Math.min(2.0, Math.pow(W.lux1 / Eb, 1 / WINDOW_FALLOFF)); natLux = windowLux(dW);
        Sx = isoFloor;
        if (natLux > Eb * 1.25) { const Nn = snapFUp(N * Math.sqrt(natLux / Eb)); P.warn.push(`Même à 2 m de la fenêtre, il y a beaucoup de lumière : fermez à ${fN(Nn)} (ou tirez un peu le voilage).`); N = Math.min(Nn, 8); }
      } else if (isoNeed > isoMax) {
        dW = 0.7; natLux = windowLux(dW);
        let s2 = (C_INCIDENT * N * N * kLog) / (S.t * natLux);
        if (s2 > isoMax && !F.phone && N > lensMax) { N = snapFUp(lensMax); s2 = (C_INCIDENT * N * N * kLog) / (S.t * natLux); }
        Sx = F.phone ? 100 : snapIsoUp(Math.min(isoMax, s2));
        if (s2 > isoMax * 1.1) P.warn.push(`La fenêtre ne donne pas assez de lumière (≈ ${lx(natLux)} sur le visage) : l'image sera bruitée. Ajoutez une lampe, ou filmez quand il fait plus clair.`);
      } else Sx = F.phone ? 100 : snapIsoUp(isoNeed);
      E = needLux(N, S.t, Sx, kLog); windowDist = dW;
      const wAng = A.style === 'drama' ? 90 : A.style === 'cine' ? 60 : 45;
      P.natural.push({ t: 'La fenêtre éclaire le visage', d: `Placez ${n > 1 ? 'les personnes' : 'la personne'} à ${m(dW)} de la fenêtre. La fenêtre est sur le côté ${side}, un peu devant (${wAng}° de la caméra). Le visage se tourne légèrement vers elle.` });
      items.push({ t: 'window', x: -r2(Math.sin((wAng * Math.PI) / 180) * (dW + 0.4)), z: r2(Math.cos((wAng * Math.PI) / 180) * (dW + 0.4)), ang: wAng, label: 'Fenêtre' });
      P.learn.add('fenetre');
      // fill : lampe, réflecteur ou négatif
      const Efill = natLux / Math.pow(2, st.fill);
      if (fillLamp || (keyLamp && A.fill === 'none')) {
        const fl = fillLamp || keyLamp; const fm = fillLamp ? A.fillMod : A.mod;
        const g = keyGeom(fl, fm); const f = fitLamp(fl, fm, Efill, Math.max(1.2, g.dPref), g.dMin, g.dMax, K);
        addLamp('fill', fl, fm, Efill, f.d, f.pct, 40, +1, 0.15, K, { why: `De l'autre côté de la fenêtre, ${stopsTxt(st.fill)} plus bas (${st.ratio}) : elle éclaircit le côté sombre sans l'effacer.` });
      } else if (A.fill === 'refl' || A.style === 'doux' || A.style === 'pro') {
        P.natural.push({ t: 'Réflecteur blanc côté ombre', d: `À ${m(A.style === 'doux' ? 0.5 : 0.7)} du visage, du côté opposé à la fenêtre, à hauteur de poitrine, incliné vers le visage. Un drap ou un carton blanc marche aussi.` });
        items.push({ t: 'refl', x: r2(A.style === 'doux' ? 0.5 : 0.7), z: 0.15, label: 'Réfl.' }); P.learn.add('reflecteur');
      }
      if (A.style === 'drama') { P.natural.push({ t: 'Tissu noir côté ombre (négatif)', d: 'À 50 cm du visage, côté opposé à la fenêtre : il creuse l\'ombre.' }); items.push({ t: 'neg', x: 0.5, z: 0.1, label: 'Noir' }); P.learn.add('negatif'); }
    } else if (keyLamp) {
      // ---- une LAMPE est la key (la fenêtre, s'il y en a une, devient une fill naturelle)
      strategy = winUsable ? 'lampe+fenetre' : 'lampes';
      if (winUsable) {
        // On éloigne la personne de la fenêtre tant que la lampe ne peut pas la dominer
        let dW = n > 1 ? 2.2 : 2.0; const dWmax = { s: 2.2, m: 3, l: 4 }[A.room] || 3;
        const gk = keyGeom(keyLamp, A.mod); const cap = lampLux(keyLamp, A.mod, gk.dPref, K, A) * 0.8;
        while (windowLux(dW) * Math.pow(2, st.fill) > cap && dW < dWmax - 0.01) dW = Math.min(dWmax, dW + 0.25);
        let curtain = windowLux(dW) * Math.pow(2, st.fill) > cap;
        natLux = windowLux(dW) * (curtain ? 0.5 : 1); windowDist = dW;
        if (curtain) P.natural.push({ t: 'Tirez le rideau à moitié', d: 'La fenêtre est plus forte que votre lampe : fermez le rideau à moitié (ou tendez un voilage). La lampe doit rester la lumière la plus forte.' });
        const minKey = natLux * Math.pow(2, st.fill); // la key doit dépasser la fenêtre du rapport voulu
        if (minKey > E) { // trop de lumière du jour : on baisse l'ISO (sinon on ferme)
          const s = (C_INCIDENT * N * N * kLog) / (S.t * minKey);
          if (F.phone || s >= isoFloor) { Sx = F.phone ? 100 : snapIsoDown(s); }
          else { Sx = isoFloor; N = Math.min(8, snapFUp(Math.sqrt((minKey * S.t * Sx) / (C_INCIDENT * kLog)))); }
          E = needLux(N, S.t, Sx, kLog);
        }
        P.natural.push({ t: 'La fenêtre sert de lumière d\'appoint', d: `Placez ${n > 1 ? 'les personnes' : 'la personne'} à environ ${m(dW)} de la fenêtre, la fenêtre du côté opposé à la lampe principale. Elle éclaire le côté ombre (≈ ${lx(natLux)} estimés).` });
        items.push({ t: 'window', x: r2(dW * 0.8), z: 0.6, ang: -50, label: 'Fenêtre' });
        P.learn.add('melange');
      }
      const k1 = solveKey(keyLamp, A.mod, E, K);
      E = needLux(N, S.t, Sx, kLog);
      addLamp('key', keyLamp, A.mod, k1.target, k1.d, k1.pct, keyAngle, -1, n >= 3 ? 0.8 : modById(A.mod).size >= 0.9 ? 0.5 : 0.4, K, { why: `À ${keyAngle}° de la caméra et au-dessus des yeux : l'ombre du nez descend vers la bouche, le visage a du relief.` });
      // fill
      const Efill = E / Math.pow(2, st.fill);
      const natFill = winUsable ? natLux : 0;
      if (fillLamp) {
        const need = Math.max(0, Efill - natFill);
        if (need < Efill * 0.15) P.natural.push({ t: 'Pas besoin de fill', d: `La fenêtre fait déjà le travail de la fill. Gardez ${fillLamp.name} éteinte, ou utilisez-la en contre-jour.` });
        else { const g = keyGeom(fillLamp, A.fillMod); const f = fitLamp(fillLamp, A.fillMod, need, Math.max(1.2, g.dPref), g.dMin, g.dMax, K); addLamp('fill', fillLamp, A.fillMod, need, f.d, f.pct, 40, +1, 0.15, K, { why: `De l'autre côté, ${stopsTxt(st.fill)} sous la key (rapport ${st.ratio}) : elle adoucit les ombres sans les effacer.${natFill ? ' La fenêtre en apporte déjà une partie : la puissance en tient compte.' : ''}` }); }
      } else if (A.fill === 'refl' && st.fill <= 2 && !winUsable) {
        P.natural.push({ t: 'Réflecteur blanc côté ombre', d: `À ${m(st.fill <= 1 ? 0.5 : 0.8)} du visage, de l'autre côté de la key, incliné pour renvoyer sa lumière. Un drap ou un carton blanc fonctionne.` });
        items.push({ t: 'refl', x: r2(st.fill <= 1 ? 0.5 : 0.8), z: 0.2, label: 'Réfl.' }); P.learn.add('reflecteur');
      } else if (A.style === 'drama' || A.fill === 'noir') { P.natural.push({ t: 'Tissu noir côté ombre (négatif)', d: 'À 50 cm du visage, de l\'autre côté de la key : il creuse l\'ombre pour un effet dramatique.' }); items.push({ t: 'neg', x: 0.5, z: 0.1, label: 'Noir' }); P.learn.add('negatif'); }
      else if (A.fill === 'none' && st.fill <= 1.5 && !winUsable) P.warn.push('Sans fill ni réflecteur, le côté ombre sera très sombre. Un drap blanc tendu de l\'autre côté, à 60 cm, suffit.');
    } else {
      // ---- ni fenêtre ni lampe
      strategy = 'rien';
      P.warn.push('Pas de fenêtre et pas de lampe vidéo : l\'image sera sombre, orange et bruitée. Le plus simple : filmez de jour face à une fenêtre, ou achetez une lampe COB de 60 W avec une softbox de 60–90 cm (par exemple Godox SL60IIBi).');
      Sx = F.phone ? 100 : snapIsoUp(Math.min(isoMax, (C_INCIDENT * N * N * kLog) / (S.t * 50)));
      E = needLux(N, S.t, Sx, kLog); K = 3200;
    }
  } else {
    // ---------------------------------------------------------------- EXTÉRIEUR
    let face = O.face; let sunTxt = null;
    if (O.id === 'soleil') {
      if (A.sunPos === 'face') { face = O.lux; P.warn.push('Soleil dans le visage : les yeux plissent et les ombres sont dures. Tournez-vous pour avoir le soleil dans le dos ou sur le côté arrière.'); }
      else if (A.sunPos === 'cote') { face = O.lux; P.warn.push('Soleil sur le côté : une moitié du visage est très claire, l\'autre très sombre. Un réflecteur blanc côté ombre est indispensable.'); }
      else { face = 10000; sunTxt = 'Le soleil est dans le dos : il dessine un contour doré sur les cheveux. Le visage est éclairé par le ciel (≈ 10 000 lx).'; }
    } else if (O.id === 'golden') {
      if (A.sunPos === 'derriere') { face = 500; sunTxt = 'Soleil bas derrière vous : contour doré magnifique. Le visage est plus sombre : ' + (keyLamp ? 'votre lampe le rattrape.' : 'un réflecteur le rattrape.'); }
      else sunTxt = 'Le soleil bas éclaire le visage d\'une lumière dorée. S\'il éblouit, tournez-vous de 45°.';
    }
    if (sunTxt) P.natural.push({ t: 'Placement par rapport au soleil', d: sunTxt });
    if (['soleil', 'golden'].includes(O.id)) { items.push({ t: 'sun', x: A.sunPos === 'cote' ? -2.2 : 0, z: A.sunPos === 'face' ? 2.2 : A.sunPos === 'cote' ? 0 : -2.2, label: 'Soleil' }); P.learn.add(A.sunPos === 'derriere' ? 'contrejour' : 'soleil'); }
    natLux = face;
    if (!night) {
      if (face > E * 1.25) {
        const stops = Math.log2(face / E);
        if (A.nd === 'oui') {
          const s = Math.min(10, Math.max(1, Math.round(stops)));
          P.camExtra = { k: 'Filtre ND', v: `≈ ${s} stops (${ND[s]})`, why: `Sans filtre, l'image serait ${stopsTxt(stops)} trop claire. Le ND agit comme des lunettes de soleil.` };
          P.learn.add('nd');
        } else {
          const Nn = snapFUp(N * Math.sqrt(face / E));
          if (Nn <= 16) { P.warn.push(`Sans filtre ND, le Coach ferme l'objectif à ${fN(Nn)} : le fond sera net (moins de flou). Un ND variable permettrait de rester à ${fN(N)}.`); N = Nn; }
          else { N = 16; P.warn.push('Sans filtre ND, même à f/16 l\'image est trop claire : il faudrait une vitesse plus rapide (mouvements saccadés). Un ND est vraiment conseillé.'); }
          P.learn.add('nd');
        }
      } else if (face < E * 0.8) {
        let s = (C_INCIDENT * N * N * kLog) / (S.t * face);
        if (!F.phone && s > isoMax && N > lensMax) { N = snapFUp(lensMax); s = (C_INCIDENT * N * N * kLog) / (S.t * face); }
        Sx = F.phone ? 100 : snapIsoUp(Math.min(isoMax, s));
        if (s > isoMax * 1.1) P.warn.push('Il manque de la lumière pour une image propre : ajoutez une lampe sur batterie ou un réflecteur.');
      }
      E = needLux(N, S.t, Sx, kLog);
      // Fill : réflecteur ou lampe (souvent trop faible face au soleil)
      const Efill = Math.max(face, E) / Math.pow(2, st.fill);
      if (keyLamp && face <= 2000) {
        // golden / gris : la lampe devient la key, ½ stop au-dessus du ciel ; on expose pour elle
        const want = face * Math.pow(2, 0.5);
        if (!F.phone) { Sx = Math.max(isoFloor, Math.min(isoMax, snapIsoDown((C_INCIDENT * N * N * kLog) / (S.t * want)))); }
        E = needLux(N, S.t, Sx, kLog);
        const k1 = solveKey(keyLamp, A.mod, E, K);
        addLamp('key', keyLamp, A.mod, k1.target, k1.d, k1.pct, keyAngle, -1, 0.4, K, { why: 'Le jour baisse : la lampe donne au visage un peu plus de lumière que le ciel, pour qu\'il ressorte.' });
      } else if (keyLamp) {
        const f = fitLamp(keyLamp, 'refl', Efill, 1.0, 0.6, 2, K);
        if (f.pct <= 100) addLamp('fill', keyLamp, 'refl', Efill, f.d, f.pct, 30, +1, 0.2, K, { why: `Face au ${O.name.toLowerCase()}, la lampe nue avec son réflecteur sert de fill (une softbox lui ferait perdre trop de lumière).` });
        else P.natural.push({ t: 'Votre lampe est trop faible face au soleil', d: `Il faudrait ≈ ${lx(Efill)} au visage : ${keyLamp.name} n'y arrive pas, même tout près. Utilisez un réflecteur blanc ou argent, c'est plus efficace dehors.` });
      }
      const hasFillLamp = P.lights.some((l) => l.role === 'fill' || l.role === 'key');
      if (!hasFillLamp || O.id === 'soleil') {
        const sunny = O.id === 'soleil' || O.id === 'golden';
        if (sunny || A.fill === 'refl') { P.natural.push({ t: `Réflecteur ${O.id === 'soleil' && A.sunPos === 'derriere' ? 'argent ou blanc' : 'blanc'}`, d: `Tenu à ${m(0.8)}–${m(1)} devant ${n > 1 ? 'les personnes' : 'la personne'}, sous le niveau du visage, incliné pour renvoyer ${sunny ? 'le soleil' : 'la lumière du ciel'} vers le visage.` }); items.push({ t: 'refl', x: 0.4, z: 0.9, label: 'Réfl.' }); P.learn.add('reflecteur'); }
      }
    } else {
      // NUIT / HEURE BLEUE : une lampe sur le visage est indispensable
      if (!keyLamp) {
        P.warn.push(`${O.name} : sans lampe, le visage sera noir ou très bruité. Une petite lampe sur batterie (par ex. Godox ML60IIBi, ou un bâton LED) suffit.`);
        let s = (C_INCIDENT * N * N * kLog) / (S.t * face); Sx = F.phone ? 100 : snapIsoUp(Math.min(isoMax, s)); E = needLux(N, S.t, Sx, kLog);
      } else {
        const k1 = solveKey(keyLamp, A.mod, E, K);
        E = needLux(N, S.t, Sx, kLog);
        addLamp('key', keyLamp, A.mod, k1.target, k1.d, k1.pct, keyAngle, -1, 0.35, K, { why: 'La lampe éclaire le visage ; l\'ISO est choisi pour que la ville reste visible derrière.' });
        const gap = Math.log2(E / face);
        P.natural.push({ t: 'L\'ambiance de la ville', d: `Le fond (≈ ${lx(face)}) sera environ ${stopsTxt(gap)} plus sombre que le visage : ${gap > 4 ? 'il sera presque noir. Rapprochez-vous des vitrines ou montez l\'ISO.' : 'on voit encore les lumières, c\'est l\'effet cinéma.'}` });
        P.learn.add('nuit');
      }
    }
    if (O.k) K = keyLamp && dayOnly(keyLamp) && night ? keyLamp.cct[0] : O.k;
  }

  // ---------------------------------------------------------------- CONTRE-JOUR
  if (backLamp) {
    const Eb = E * st.back;
    const f = fitLamp(backLamp, backLamp.kind === 'cob' ? (A.backMod || 'sb60') : 'builtin', Eb, 1.1, 0.7, Math.min(roomMax, 2), K);
    addLamp('back', backLamp, backLamp.kind === 'cob' ? (A.backMod || 'sb60') : 'builtin', Eb, f.d, f.pct, 155, +1, 0.6, K, { why: `Derrière et au-dessus de la tête, hors du cadre : un contour lumineux sépare ${n > 1 ? 'les personnes' : 'la personne'} du fond. Cheveux clairs : baissez de moitié ; cheveux foncés : montez d'un tiers.` });
    P.learn.add('contrejourlampe');
  }

  // ---------------------------------------------------------------- CAMÉRA
  E = needLux(N, S.t, Sx, kLog);
  const rows = P.camRows; const skin = SKIN[A.skin] || SKIN.claire;
  if (F.phone) {
    rows.push({ k: 'Application', v: 'Appareil photo en mode Vidéo « Pro » / manuel, ou l\'application gratuite Blackmagic Camera si votre téléphone la prend en charge', why: 'L\'appli de base règle tout en automatique : la luminosité et les couleurs bougent pendant la prise.' });
    rows.push({ k: 'Cadence', v: `${A.fps} i/s`, why: '25 i/s en Europe et en Afrique (lampes à 50 Hz).' });
    rows.push({ k: 'Vitesse', v: S.txt, why: 'Mouvement naturel, sans scintillement.' });
    rows.push({ k: 'Balance des blancs', v: `${fr(K)} K`, why: 'Même valeur que la lumière principale. Sinon : verrouillez la balance.' });
    rows.push({ k: 'Exposition', v: 'Appui long sur le visage → AE/AF verrouillé', why: 'Le téléphone arrête de changer la luminosité.' });
    rows.push({ k: 'Lumière visée', v: `≈ ${lx(E)} sur le visage`, why: 'Calcul pour un objectif f/1.8 à ISO 100 (typique des téléphones récents) : en dessous, le téléphone monte l\'ISO et l\'image devient granuleuse.' });
  } else {
    const fpsMode = A.fps;
    rows.push({ k: 'Cadence', v: `${fpsMode} i/s`, why: fpsMode === 24 ? 'Le rythme du cinéma.' : fpsMode === 50 ? 'Pour pouvoir ralentir au montage.' : 'Standard vidéo (Europe / Afrique).' });
    rows.push({ k: 'Vitesse', v: S.txt, why: '2 fois la cadence : mouvement naturel, sans scintillement.' });
    rows.push({ k: 'Ouverture', v: fN(N), why: n > 1 ? 'Assez fermée pour que toutes les personnes soient nettes.' : N <= 2 ? 'Grande ouverture : fond très flou, effet cinéma.' : 'Fond flou et visage bien net.' });
    rows.push({ k: 'ISO', v: `${Sx}`, why: log ? `ISO de base du ${F.logName || 'Log'} sur ce boîtier : l'image est la plus propre.` : Sx <= 400 ? 'Bas : image propre, sans bruit.' : Sx <= 1600 ? 'Moyen : encore propre sur ce boîtier.' : 'Élevé : un peu de grain, c\'est le prix de la nuit.' });
    if (P.camExtra) rows.push(P.camExtra);
    rows.push({ k: 'Balance des blancs', v: `${fr(K)} K (manuelle)`, why: 'Même température que les lumières : les blancs restent blancs. Jamais en automatique.' });
    rows.push({ k: 'Profil d\'image', v: log ? `${F.logName || 'Log'} (+1 stop)` : (F.cam.profiles || []).includes('S-Cinetone') ? 'S-Cinetone' : 'Standard', why: log ? 'Le Log garde plus de détails ; le Coach a prévu 2 fois plus de lumière pour exposer « à droite ».' : 'Belles couleurs tout de suite, sans étalonnage.' });
    rows.push({ k: 'Zébras', v: log ? 'Zébra à 94 % (rien d\'important ne doit en avoir)' : `Zébra à ${skin.zebra} : quelques rayures sur la joue la plus éclairée`, why: log ? 'En Log, on vérifie surtout que rien ne brûle.' : `Repère pour une peau ${skin.name.toLowerCase()}.` });
  }
  if (lvl >= 3) rows.push({ k: 'Lumière au visage (posemètre)', v: `≈ ${lx(E)}`, why: `Calcul : ${C_INCIDENT} × N² / (t × ISO)${log ? ' × 2 (Log)' : ''}. Mesurez dôme vers la caméra.` });
  P.meta = { N, t: S.t, shutter: S.txt, iso: Sx, E, K, log, strategy, natLux, windowDist, cam: F, style: st, lensMax };
  P.K = K;

  // ---------------------------------------------------------------- ÉTAPES
  const stepLamp = (L) => {
    const where = L.role === 'back' ? `derrière ${n > 1 ? 'les personnes' : 'la personne'}, côté ${L.side}, à ${m(L.d)} de la tête` : `à ${m(L.d)} du visage, ${L.ang}° à ${L.side} de la caméra`;
    const hauteur = L.role === 'back' ? `centre à ${m(L.h)} du sol (au-dessus de la tête), dirigée vers la nuque et les épaules` : `centre à ${m(L.h)} du sol (${Math.round(L.hOff * 100)} cm au-dessus des yeux)${L.tilt > 4 ? `, inclinée de ${L.tilt}° vers le bas` : ''}`;
    const p = L.over ? '100 % (et ce n\'est pas assez)' : `${L.pct} %`;
    return { t: `${L.roleName} — ${L.name}${L.mod.id !== 'builtin' ? ' + ' + L.mod.name.toLowerCase() : ''}`, d: `Placez-la ${where}, ${hauteur}. Réglez la puissance à ${p} et la température à ${fr(L.k)} K.${L.k !== L.kWanted ? ` (Votre lampe ne descend pas à ${fr(L.kWanted)} K.)` : ''}`, icon: 'light', lamp: L };
  };
  if (!out && (A.room !== 's')) P.steps.push({ t: 'Éloignez la personne du mur', d: `Au moins ${m(1.5)} entre ${n > 1 ? 'les personnes' : 'la personne'} et le mur du fond${A.room === 'l' ? ' (2 à 3 m si possible)' : ''} : le fond sera plus doux et moins éclairé par vos lampes.`, icon: 'person' });
  P.natural.forEach((x) => P.steps.push({ ...x, icon: out ? 'sun' : 'home' }));
  P.lights.filter((l) => l.role === 'key').forEach((l) => P.steps.push(stepLamp(l)));
  P.lights.filter((l) => l.role !== 'key').forEach((l) => P.steps.push(stepLamp(l)));
  P.steps.push({ t: 'Réglez la caméra', d: P.camRows.filter((r) => !/posemètre|Application|Lumière visée/.test(r.k)).map((r) => `${r.k} : ${r.v}`).join(' · '), icon: 'camera' });
  P.steps.push({ t: 'Vérifiez à l\'écran', d: log ? 'Rien d\'important ne doit avoir de zébras à 94 %. L\'image paraît grise : c\'est normal en Log.' : `Zébras à ${skin.zebra} : quelques rayures seulement sur le haut de la joue la plus éclairée. Les yeux doivent briller (petit reflet de la lampe ou de la fenêtre).`, icon: 'eye' });

  // ---------------------------------------------------------------- DÉPANNAGE
  const key = P.lights.find((l) => l.role === 'key');
  if (key && !key.over) {
    const up = Math.min(100, Math.round(key.pct * 1.26)), dn = Math.max(1, Math.round(key.pct / 1.26));
    P.fixes.push({ q: 'Le visage est trop sombre (pas de zébras)', a: up < 100 ? `Montez la key de ${key.pct} % à ${up} % (+⅓ stop), ou rapprochez-la à ${m(key.d * 0.89)}.` : `Rapprochez la key à ${m(key.d * 0.89)}, ou passez l'ISO à ${ISO_STEPS[ISO_STEPS.indexOf(Sx) + 1] || Sx}.` });
    P.fixes.push({ q: 'Le visage est trop clair (zébras partout)', a: `Baissez la key de ${key.pct} % à ${dn} % (−⅓ stop), ou reculez-la à ${m(key.d * 1.12)}.` });
  } else if (strategy === 'fenetre') {
    P.fixes.push({ q: 'Le visage est trop sombre', a: `Rapprochez-vous de la fenêtre de 20 cm, ou passez l'ISO à ${ISO_STEPS[ISO_STEPS.indexOf(Sx) + 1] || Sx}.` });
    P.fixes.push({ q: 'Le visage est trop clair', a: `Reculez de 30 cm, tirez un peu le voilage, ou baissez l'ISO à ${ISO_STEPS[Math.max(0, ISO_STEPS.indexOf(Sx) - 1)]}.` });
  }
  if (key && key.over) P.warn.push(`${key.name} manque de puissance pour cette situation (il faudrait ≈ ${Math.round(key.pct)} %, soit ${stopsTxt(Math.log2(key.pct / 100))} de plus). Solutions : softbox plus petite ou réflecteur, ISO plus haut, ou une lampe plus puissante (≈ 150–200 W).`);
  P.fixes.push({ q: 'Le visage est orange ou bleu', a: `Vérifiez que la caméra est à ${fr(K)} K en manuel et que toutes les lampes sont à la même valeur. Éteignez les lampes de la maison.` });
  if (!out) P.fixes.push({ q: 'Des bandes défilent dans l\'image', a: `Une lampe de la maison scintille : gardez ${S.txt}${A.hz === 60 ? ' (multiple de 1/60)' : ' (1/50 ou 1/100 en Europe/Afrique)'} ou éteignez-la.` });
  P.fixes.push({ q: 'Reflet de la lampe dans les lunettes', a: 'Montez la key de 20 cm et décalez-la de 10° vers le côté. Ou inclinez un peu les branches des lunettes.' });

  // ---------------------------------------------------------------- APPRENDRE
  ['triangle', 'kelvin'].forEach((x) => P.learn.add(x));
  if (P.lights.length) { P.learn.add('carre'); P.learn.add('douceur'); }
  if (P.lights.length >= 2) P.learn.add('ratios');
  if (lvl >= 2) P.learn.add('zebras');
  if (log) { P.learn.add('log'); P.learn.add('ettr'); }
  if (n >= 2) P.learn.add('deuxpersonnes');
  if (A.style === 'cine' || A.style === 'drama') P.learn.add('short');
  if (hasMains) P.learn.add('scintillement');
  P.learnList = [...P.learn].map((id) => KB.find((k) => k.id === id)).filter(Boolean).sort((a, b) => a.lvl - b.lvl);

  // ---------------------------------------------------------------- RÉSUMÉ
  const keyTxt = key ? `${key.name} à ${key.over ? '100' : key.pct} %, ${m(key.d)}, ${fr(key.k)} K` : strategy === 'fenetre' ? `la fenêtre à ${m(windowDist)}` : out ? (O ? O.name.toLowerCase() : '') : 'pas de lumière';
  P.summary = F.phone ? `Téléphone en manuel · ${S.txt} · ${fr(K)} K · lumière principale : ${keyTxt}.` : `${fN(N)} · ${S.txt} · ISO ${Sx} · ${fr(K)} K · lumière principale : ${keyTxt}.`;
  return P;
}

/** Texte brut de la fiche (copier / IA) */
export function planText(P) {
  const L = [];
  L.push(`FICHE COACH REC — ${P.summary}`);
  L.push('Caméra : ' + P.camRows.map((r) => `${r.k} = ${r.v}`).join(' ; '));
  P.lights.forEach((l) => L.push(`${l.roleName} : ${l.name} + ${l.modName} · ${l.over ? '100 % (insuffisant)' : l.pct + ' %'} · ${l.k} K · ${fr(r1(l.d))} m du visage · ${l.ang}° ${l.side} · centre à ${fr(l.h)} m du sol · ≈ ${Math.round(l.target)} lx visés`));
  P.natural.forEach((x) => L.push(`${x.t} : ${x.d}`));
  P.warn.forEach((w) => L.push(`Attention : ${w}`));
  P.steps.forEach((s, i) => L.push(`${i + 1}. ${s.t} — ${s.d}`));
  return L.join('\n');
}

// =============================================================================
// Compréhension d'une phrase libre (sans IA) : remplit les réponses du Coach.
// =============================================================================
export function parseSituation(text, A, LAMPS) {
  const s = ' ' + String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ';
  const got = [];
  const set = (k, v, label) => { A[k] = v; got.push(label); (A.__set = A.__set || []).push(k); };
  if (/dehors|exterieur|plage|\brue\b|parc|jardin|foret|terrasse|balcon/.test(s)) set('place', 'ext', 'dehors');
  else if (/interieur|salon|chambre|bureau|maison|studio|piece|cuisine|appartement|salle/.test(s)) set('place', 'int', 'à l\'intérieur');
  if (A.place === 'ext') {
    if (/nuit/.test(s)) set('weather', 'nuit', 'de nuit');
    else if (/heure bleue|crepuscule/.test(s)) set('weather', 'bleue', 'heure bleue');
    else if (/coucher|golden|lever du soleil|soleil bas/.test(s)) set('weather', 'golden', 'golden hour');
    else if (/pluie|tres gris|sombre/.test(s)) set('weather', 'sombre', 'temps très gris');
    else if (/ombre/.test(s)) set('weather', 'ombre', 'à l\'ombre');
    else if (/nuag|couvert|gris/.test(s)) set('weather', 'nuageux', 'nuageux');
    else if (/soleil/.test(s)) set('weather', 'soleil', 'plein soleil');
    if (/soleil (dans|en) (le |mon )?dos|dos au soleil|soleil derriere/.test(s)) set('sunPos', 'derriere', 'soleil dans le dos');
    else if (/soleil (de|sur le) cote/.test(s)) set('sunPos', 'cote', 'soleil de côté');
    else if (/face au soleil|soleil (dans|en) (le |la )?(visage|face)/.test(s)) set('sunPos', 'face', 'soleil de face');
    if (/sans (filtre )?nd|pas de (filtre )?nd/.test(s)) set('nd', 'non', 'pas de filtre ND');
  } else {
    if (/volet|rideaux? ferme|pas de fenetre|sans fenetre|(le )?soir|nuit/.test(s)) set('window', 'none', 'sans lumière du jour');
    else if (/fenetre/.test(s)) {
      if (/soleil (qui )?(entre|tape|direct)/.test(s)) set('window', 'sun', 'soleil qui entre par la fenêtre');
      else if (/gris|nuag|couvert/.test(s)) set('window', 'grey', 'fenêtre, ciel gris');
      else set('window', 'bright', 'fenêtre lumineuse');
    }
    if (/plafonnier|lampes? de la maison|ampoule|lustre/.test(s)) set('house', 'on', 'lampes de la maison');
    if (/petite piece|petit bureau|chambre/.test(s)) set('room', 's', 'petite pièce');
    else if (/grand(e)? (salle|piece|studio)|hangar|loft/.test(s)) set('room', 'l', 'grande pièce');
  }
  const pm = s.match(/\b(1|2|3|4|un|une|deux|trois|quatre)\s+(personnes?|invites?|intervenants?)/);
  if (pm) { const v = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 }[pm[1]] || +pm[1]; set('people', Math.min(3, v), `${v} personne${v > 1 ? 's' : ''}`); }
  else if (/interview|a deux|duo/.test(s)) set('people', 2, '2 personnes');
  else if (/seul|moi-meme|face camera|vlog/.test(s)) set('people', 1, '1 personne');
  if (/debout/.test(s)) set('pose', 'debout', 'debout');
  if (/cinema|cinematographique|\bfilm\b|look film/.test(s)) set('style', 'cine', 'style cinéma');
  else if (/dramatique|sombre et|mysterieu|polar/.test(s)) set('style', 'drama', 'style dramatique');
  else if (/podcast|youtube|interview|formation|tuto/.test(s)) set('style', 'pro', 'style pro');
  else if (/doux|naturel/.test(s)) set('style', 'doux', 'style doux');
  if (/\b(s-?log\d?|c-?log\d?|n-?log|f-?log\d?|d-?log|log ?3|en log|profil log)\b/.test(s)) set('profile', 'log', 'profil Log');
  if (/telephone|smartphone|iphone|samsung|pixel/.test(s)) set('cam', 'phone', 'smartphone');
  else {
    const cn = (x) => x.toLowerCase().replace(/^eos /, '').replace(/[^a-z0-9]+/g, '');
    const flat = s.replace(/[^a-z0-9]+/g, '');
    const hit = [...CAMERAS].sort((a, b) => cn(b.name).length - cn(a.name).length).find((c) => { const k = cn(c.name.split(' (')[0]); return k.length > 2 && flat.includes(k); });
    if (hit) set('cam', hit.id, `${hit.brand} ${hit.name}`);
  }
  const lampHits = [];
  const toks = s.match(/\b[a-z]{1,3}\d{2,3}[a-z]*\b/g) || [];
  const modelOf = (l) => l.name.toLowerCase().replace(/godox |litemons |amaran |\(.*\)/g, '').trim().split(' ')[0];
  for (const tk of toks) {
    const c = LAMPS.filter((l) => !l.generic && !l.custom && modelOf(l).startsWith(tk));
    if (!c.length) continue;
    const pick = c.find((l) => modelOf(l) === tk) || c.sort((a, b) => (b.cct[1] - b.cct[0]) - (a.cct[1] - a.cct[0]))[0];
    if (!lampHits.includes(pick)) lampHits.push(pick);
  }
  if (/amaran/.test(s)) { const am = s.match(/\b(100|200)\s?(d|x)\b/); if (am) { const l = LAMPS.find((x) => x.id === `am${am[1]}${am[2]}s`); if (l && !lampHits.includes(l)) lampHits.push(l); } }
  if (lampHits.length) { const k0 = lampHits.find((l) => l.kind === 'cob') || lampHits[0]; set('key', k0.id, k0.name); const b = lampHits.find((l) => l !== k0 && (l.kind === 'tube' || l.kind === 'stick')); if (b) set('back', b.id, `${b.name} en contre-jour`); const f2 = lampHits.find((l) => l !== k0 && l !== b); if (f2) set('fill', f2.id, `${f2.name} en appoint`); }
  else if (/sans lampe|pas de lampe|aucune lampe/.test(s)) set('key', 'none', 'aucune lampe');
  if (/octa/.test(s)) set('mod', 'octa', 'grande octa');
  else if (/lanterne/.test(s)) set('mod', 'lantern', 'lanterne');
  else if (/parapluie/.test(s)) set('mod', 'umb', 'parapluie');
  else if (/softbox|parabolique|boite a lumiere/.test(s)) set('mod', /(softbox|parabolique)\s*(de\s*)?(60|70)/.test(s) ? 'sb60' : 'sb90', 'softbox');
  if (/reflecteur/.test(s) && A.fill === 'none') set('fill', 'refl', 'réflecteur');
  if (/\b24 ?(i\/s|ips|fps|p)\b/.test(s)) set('fps', 24, '24 i/s'); else if (/\b50 ?(i\/s|ips|fps|p)\b/.test(s)) set('fps', 50, '50 i/s');
  if (/peau (noire|foncee|ebene)/.test(s)) set('skin', 'foncee', 'peau foncée'); else if (/peau mate/.test(s)) set('skin', 'mate', 'peau mate');
  return got;
}

/** Recherche dans les fiches de connaissances (hors ligne) */
export function searchKB(q, max = 4) {
  const words = String(q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9/]+/).filter((w) => w.length > 2 && !['les', 'des', 'une', 'pour', 'que', 'est', 'comment', 'quoi', 'avec', 'dans', 'mon', 'mes', 'faut', 'quel', 'quelle', 'pourquoi'].includes(w));
  const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return KB.map((k) => { const hay = norm(k.t + ' ' + k.tags + ' ' + k.kid); const ht = norm(k.t + ' ' + k.tags); let sc = 0; words.forEach((w) => { if (ht.includes(w)) sc += 3; else if (hay.includes(w)) sc += 1; else if (w.length > 4 && hay.includes(w.slice(0, -1))) sc += 1; }); return { k, sc }; }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, max).map((x) => x.k);
}
