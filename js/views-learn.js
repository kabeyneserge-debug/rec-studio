// Cadrage, montage, préparation de tournage, formations
import { CAMERAS, LENSES, ENVIRONMENTS, POSES, USAGES, MICS, LIGHT_SCHEMES, EXPORTS, SOFTWARE } from './data.js';
import { COURSES } from './courses.js';
import { state, save, h, $, $$, esc, icon, cssVar, slider, segmented, selectEl, toggle, toast, currentCamera, currentLens, setCamera, setLens, pushRecent, soon } from './ui.js';
import { mountViewport } from './scene-ui.js';
import { IrisScene, buildAudioKit, THREE } from './engine.js';
import { effectiveSensor, fmt, fmtM, lensWarning, dof } from './optics.js';
import { seqControls } from './views-craft.js';
import { mountMulticamTuto } from './tutos-pro.js';

const SHOTS = [
  { id: 'large', name: 'Plan large', vh: 4.6, aim: 1.2, d: 'Le décor domine : il situe l\'action et le lieu.' },
  { id: 'moyen', name: 'Plan moyen', vh: 2.15, aim: 0.95, d: 'Le personnage en pied : on voit sa posture et sa gestuelle.' },
  { id: 'americain', name: 'Plan américain', vh: 1.35, aim: 1.44, d: 'Coupé à mi-cuisses : idéal pour un dialogue ou une présentation debout.' },
  { id: 'taille', name: 'Plan taille', vh: 0.95, aim: 1.5, d: 'Coupé à la taille : le cadrage classique d\'une présentation.' },
  { id: 'gros', name: 'Gros plan', vh: 0.42, aim: 1.6, d: 'Le visage remplit le cadre : émotion, intimité.' },
  { id: 'tgp', name: 'Très gros plan', vh: 0.2, aim: 1.67, d: 'Un détail : les yeux, une main, un objet.' },
];

// ======================================================================== CADRAGE
export function viewCadrage(root, ctx) {
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 07 · Cadrage et composition</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Cadrer en 3D</h2><p>La vue principale est celle de la caméra. L'incrustation montre le plateau vu de l'extérieur.</p></div></div>
    <div class="split"><div class="lab3d" id="lab"></div><div class="grid" style="gap:12px" id="side"></div></div>
    <div class="sec-h"><div><h2>Tutoriels</h2><p>Touchez « Voir en 3D » pour appliquer chaque notion dans la scène.</p></div></div>
    <div class="grid g3" id="tuts"></div>
    <div class="sec-h"><div><h2>Filmer avec plusieurs caméras</h2><p>Plan large, plans serrés, ligne imaginaire, clap : tout en animation. Pour l'installer chez vous, utilisez l'assistant et choisissez 2, 3 ou 4 caméras.</p></div><a class="btn sm" href="#tournage">${icon('wand')}Ouvrir l'assistant</a></div>
    <div id="mcTuto"></div>
  </div>`;
  { const T = mountMulticamTuto($('#mcTuto', root), null); ctx.onCleanup(() => T.dispose()); }
  const lab = $('#lab', root);
  const V = mountViewport(lab, { env: 'living', pose: 'standing', main: 'camera', ambient: 0.45 });
  ctx.onCleanup(() => V.dispose());
  const S = V.studio, cam = currentCamera(), lens = currentLens();
  const crop0 = effectiveSensor(cam, 1, lens).crop;
  let f = Math.min(lens.fmax, Math.max(lens.fmin, Math.round(50 / crop0)));
  V.setGear(cam, cam.video[0], lens, f); S.setAperture(Math.max(lens.fstop, 2.8));
  S.person.anchor.position.set(0, 0, -0.9);
  const k = S.addLight('softbox', 'key', { int: 1.1 }); S.placeLightPolar(k, -45, 1.6, 2.1);
  const fl = S.addLight('panel', 'fill', { int: 0.4 }); S.placeLightPolar(fl, 50, 1.8, 1.8);
  const txt = h(`<div class="seqtxt" style="top:auto;bottom:110px;display:none"><b></b><p></p></div>`); lab.appendChild(txt);
  const ctl = seqControls(() => S.sequence); ctl.style.display = 'none'; lab.appendChild(ctl);
  const show = (t, d) => { txt.style.display = 'block'; $('b', txt).textContent = t; $('p', txt).textContent = d; };
  const sensorH = () => V.gear.w * 9 / 16;
  function frameShot(s, keepAngle = true) {
    S.sequence = null; ctl.style.display = 'none';
    if (S.person.pose === 'walking') S.person.setPose('standing');
    const d = (s.vh * S.rig.focal) / sensorH();
    S.aimHeight = s.aim;
    const hd = S.person.headWorld();
    const dir = new THREE.Vector3(S.rig.group.position.x - hd.x, 0, S.rig.group.position.z - hd.z).normalize();
    if (!keepAngle || !Number.isFinite(dir.x) || dir.length() < 0.5) dir.set(0, 0, 1);
    S.rig.group.position.set(hd.x + dir.x * d, 0, hd.z + dir.z * d);
    S.rig.setHeight(Math.max(0.4, Math.min(1.62, s.aim))); S.rig.autoAim = true;
    const b = S.bounds();
    if (Math.abs(S.rig.group.position.z) > b.z || Math.abs(S.rig.group.position.x) > b.x) toast('Pas assez de recul dans la pièce : changez de focale ou d\'environnement.');
    S.clampObj(S.rig.group);
    show(s.name, s.d);
  }
  function angle(id) {
    S.sequence = null; ctl.style.display = 'none';
    const hd = S.person.headWorld();
    if (id === 'eye') { S.rig.setHeight(hd.y); S.aimHeight = hd.y - 0.05; show('Hauteur des yeux', 'Caméra à hauteur du regard : rapport d\'égal à égal, neutre.'); }
    if (id === 'plongee') { S.rig.setHeight(Math.min(2.5, hd.y + 0.9)); S.aimHeight = hd.y - 0.2; show('Plongée', 'Caméra au-dessus du sujet, orientée vers le bas : le sujet paraît plus petit, vulnérable.'); }
    if (id === 'contre') { S.rig.setHeight(0.45); S.aimHeight = hd.y - 0.1; show('Contre-plongée', 'Caméra sous le sujet, orientée vers le haut : le sujet paraît imposant, dominant.'); }
    if (id === 'top') { S.placeCamera('top'); S.aimHeight = null; show('Vue zénithale', 'Caméra à la verticale : utile pour les mains, une table, une recette.'); }
  }
  function move(id) {
    S.aimHeight = 1.4; S.rig.autoAim = true; S.person.setPose('standing');
    const hd = () => S.person.headWorld();
    let steps;
    if (id === 'avant') steps = [{ dur: 5, enter: () => show('Travelling avant', 'La caméra avance vers le sujet : on entre dans son intimité, l\'attention se concentre.'), update: (s, e) => { const z = hd().z + 4.2 - e * 3.2; S.rig.group.position.set(hd().x, 0, z); S.rig.setHeight(1.45); S.aimHeight = 1.25 + e * 0.35; } }];
    if (id === 'lateral') steps = [{ dur: 6, enter: () => { S.rig.autoAim = false; S.rig.yaw = 0; S.rig.pitch = -3; S.rig.group.rotation.y = Math.PI; show('Travelling latéral', 'La caméra glisse parallèlement au décor : les plans proches défilent plus vite que le fond (parallaxe).'); },
      update: (s, e) => { S.rig.group.position.set(-1.6 + e * 3.2, 0, hd().z + 2.4); S.rig.setHeight(1.4); }, }];
    if (id === 'pano') steps = [{ dur: 9, enter: () => { S.rig.group.rotation.y = 0; S.person.setPose('walking'); S.rig.group.position.set(hd().x, 0, -0.9 + 3); S.rig.setHeight(1.5); S.aimHeight = 1.35; show('Panoramique de suivi', 'La caméra reste en place et pivote sur son axe pour suivre le sujet qui marche.'); } }];
    if (id === 'crane') steps = [{ dur: 6, enter: () => { S.rig.group.position.set(hd().x, 0, hd().z + 2.6); show('De la plongée à la contre-plongée', 'Mouvement vertical (grue) : la perception du personnage change en continu.'); }, update: (s, e) => { S.rig.setHeight(2.5 - e * 2.1); S.aimHeight = 1.45; } }];
    if (id === 'dolly') { const f0 = S.rig.focal; steps = [{ dur: 6, enter: () => show('Travelling compensé (« dolly zoom »)', 'La caméra recule pendant que la focale s\'allonge : le sujet garde sa taille, le fond se rapproche. Simulation : la focale n\'est plus limitée à votre objectif.'), update: (s, e) => { const d = 1.2 + e * 2.8; const ff = f0 * d / 1.2; S.setFocal(ff); S.rig.group.position.set(hd().x, 0, hd().z + d); S.rig.setHeight(1.6); S.aimHeight = 1.6; }, }, { dur: 0.1, enter: () => {}, update: () => S.setFocal(f0) }]; }
    S.playSequence(steps, () => ctl.sync()); ctl.style.display = 'flex'; ctl.sync();
  }
  const side = $('#side', root);
  const card = (t) => { const c = h(`<div class="card"><h3>${t}</h3></div>`); side.appendChild(c); return c; };
  const c1 = card('Valeurs de plan');
  c1.appendChild(segmented(SHOTS.map((s) => ({ id: s.id, label: s.name })), '', (id) => frameShot(SHOTS.find((s) => s.id === id))));
  if (lens.fmin !== lens.fmax) c1.appendChild(slider({ label: 'Focale', min: lens.fmin, max: lens.fmax, value: f, fmt: (v) => `${v} mm (éq. ${fmt(v * V.gear.crop, 0)})`, onInput: (v) => { f = v; S.setFocal(v); } }));
  const c2 = card('Angles de prise de vue');
  c2.appendChild(segmented([{ id: 'eye', label: 'Hauteur des yeux' }, { id: 'plongee', label: 'Plongée' }, { id: 'contre', label: 'Contre-plongée' }, { id: 'top', label: 'Zénithal' }], '', angle));
  const c3 = card('Mouvements de caméra');
  c3.appendChild(segmented([{ id: 'avant', label: 'Travelling avant' }, { id: 'lateral', label: 'Travelling latéral' }, { id: 'pano', label: 'Panoramique' }, { id: 'crane', label: 'Grue' }, { id: 'dolly', label: 'Dolly zoom' }], '', move));
  c3.appendChild(h('<small>Lecture, pause et retour en arrière : barre de commande en bas de la scène.</small>'));
  const c4 = card('Profondeur de champ');
  const stops = [1.4, 1.8, 2.8, 4, 5.6, 8].filter((n) => n >= lens.fstop - 0.01);
  c4.appendChild(segmented(stops.map((n) => ({ id: String(n), label: `f/${n}` })), String(S.aperture), (v) => S.setAperture(+v)));
  c4.appendChild(h('<small>Passez en vue Orbite pour voir la zone de netteté (volume bleu) se dilater ou se contracter.</small>'));
  const tuts = [
    ['Plan large', 'Montre le lieu. À utiliser en ouverture de séquence.', () => frameShot(SHOTS[0])],
    ['Plan moyen', 'Le personnage en entier, de la tête aux pieds.', () => frameShot(SHOTS[1])],
    ['Plan américain', 'Coupé à mi-cuisses : présence et gestuelle.', () => frameShot(SHOTS[2])],
    ['Gros plan', 'Le visage : l\'émotion passe avant tout.', () => frameShot(SHOTS[4])],
    ['Très gros plan', 'Un détail qui raconte quelque chose.', () => frameShot(SHOTS[5])],
    ['Règle des tiers', 'Yeux sur la ligne haute, air dans la direction du regard. La grille est affichée dans le viseur.', () => { frameShot(SHOTS[3]); S.person.anchor.rotation.y = -0.35; }],
    ['Hauteur de caméra', 'À hauteur des yeux par défaut ; toute autre hauteur est un choix narratif.', () => angle('eye')],
    ['Plongée et contre-plongée', 'Diminuer ou grandir le personnage.', () => angle('contre')],
    ['Profondeur de champ', 'Ouvrir (f/1.8) isole le sujet, fermer (f/8) montre tout le décor net.', () => { frameShot(SHOTS[3]); S.setAperture(Math.max(lens.fstop, 1.8)); S.setView('orbit'); }],
    ['Travelling', 'Déplacer la caméra : avant, arrière, latéral.', () => move('avant')],
    ['Panoramique', 'Pivoter la caméra sur son axe pour suivre ou découvrir.', () => move('pano')],
    ['Mouvements combinés', 'Dolly zoom : l\'effet « Vertigo ».', () => move('dolly')],
  ];
  const tg = $('#tuts', root);
  tuts.forEach(([t, d, fn]) => { const c = h(`<div class="card"><h3>${esc(t)}</h3><p style="font-size:13px">${esc(d)}</p><button class="btn sm">${icon('cube')}Voir en 3D</button></div>`); $('button', c).onclick = () => { fn(); lab.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; tg.appendChild(c); });
  frameShot(SHOTS[3], false);
}

// ======================================================================== MONTAGE
export function viewMontage(root) {
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 08 · Montage et postproduction</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">De la carte mémoire à l'export</h2></div></div>
    <div class="grid g2">
      <div class="card"><h3>1. Organiser ses fichiers</h3><p style="font-size:13px">Une arborescence identique pour chaque projet. Copiez les cartes sur deux disques avant de les formater.</p>
      <pre class="mono" style="background:var(--bg2);border:1px solid var(--line);padding:12px;border-radius:10px;color:var(--tx2);overflow-x:auto;font-size:12px">2026-11_Podcast-ep12/
├── 01_RUSHES/
│   ├── CAM-A_A7IV/
│   ├── CAM-B_ZV-E10/
│   └── AUDIO_Recorder/
├── 02_PROJET/        (fichier Resolve / Premiere / FCP)
├── 03_AUDIO/         (musiques, effets, voix off)
├── 04_GRAPHISMES/    (logos, titres, LUT)
├── 05_EXPORTS/
└── 06_ARCHIVE/</pre></div>
      <div class="card"><h3>2. Monter une vidéo</h3><ol style="color:var(--tx2);font-size:13.5px;padding-left:18px;margin:0">
        <li>Dérushage : marquer les bonnes prises.</li><li>Ours : assembler l'histoire, sans finesse.</li><li>Montage fin : rythme, coupes, plans de coupe (B-roll).</li><li>Son : niveaux de voix, room tone, musique (−18 à −24 dB sous la voix).</li><li>Couleur : correction puis étalonnage.</li><li>Titres, sous-titres, export, vérification sur téléphone.</li></ol></div>
      <div class="card"><h3>3. Synchroniser plusieurs caméras et le son</h3><p style="font-size:13px">Repère commun : un clap (claquement de mains) au début de chaque prise, ou un timecode partagé. Les logiciels synchronisent automatiquement par forme d'onde (« Synchroniser par l'audio » dans Resolve, « Synchroniser » dans Premiere, « Synchroniser les plans » dans Final Cut Pro).</p></div>
      <div class="card"><h3>4. Couleur et LUT</h3><p style="font-size:13px">Appliquez d'abord la LUT technique du fabricant sur les plans Log (ou la gestion des couleurs du logiciel), corrigez exposition et balance, raccordez les caméras entre elles, puis créez le look. <a href="#image">Parcours image →</a></p></div>
    </div>
    <div class="sec-h"><div><h2>Exercice : synchroniser le son</h2><p>Faites glisser la piste de l'enregistreur pour aligner les deux pics du clap. Précision attendue : moins d'une image à 25 i/s (40 ms).</p></div><button class="btn sm" id="newSync">${icon('restart')}Nouvelle prise</button></div>
    <div class="cvwrap" style="touch-action:none"><canvas id="sync" width="1000" height="220"></canvas></div><p id="syncMsg" class="mono" style="margin-top:8px"></p>
    <div class="sec-h"><div><h2>Exporter pour YouTube et les réseaux sociaux</h2></div></div>
    <div class="card tw"><table class="t"><thead><tr><th>Cible</th><th>Résolution</th><th>Cadence</th><th>Codec</th><th>Débit</th><th>Audio</th></tr></thead><tbody>${EXPORTS.map((e) => `<tr><td><b>${esc(e.target)}</b></td><td>${esc(e.res)}</td><td>${esc(e.fps)}</td><td>${esc(e.codec)}</td><td>${esc(e.rate)}</td><td>${esc(e.audio)}</td></tr>`).join('')}</tbody></table><p style="font-size:12px;margin:8px 0 0">Débits indicatifs d'après les recommandations publiées par YouTube : consultez la page d'aide officielle avant export.</p></div>
    <div class="sec-h"><div><h2>Les logiciels</h2></div></div>
    <div class="grid g3">${SOFTWARE.map((s) => `<div class="card"><span class="eyebrow">${esc(s.by)}</span><h3 style="font-size:18px">${esc(s.name)}</h3><dl class="kv" style="margin-top:8px"><dt>Systèmes</dt><dd>${esc(s.os)}</dd><dt>Modèle</dt><dd>${esc(s.model)}</dd><dt>Points forts</dt><dd>${esc(s.strength)}</dd></dl></div>`).join('')}</div>
    <div class="note" style="margin-top:14px">${icon('info')}<div>Tutoriels vidéo pas à pas dans chaque logiciel ${soon()}.</div></div>
  </div>`;
  const cv = $('#sync', root), x = cv.getContext('2d'), W = cv.width, H = cv.height, pps = 220; // pixels par seconde
  let offset, drag = null;
  const env = (t, clap) => { const d = t - clap; const c = d > 0 && d < 0.25 ? Math.exp(-d * 30) : 0; const voice = t > clap + 0.6 ? 0.25 * Math.abs(Math.sin(t * 7)) * (0.5 + 0.5 * Math.sin(t * 1.3)) : 0; return Math.min(1, c + voice); };
  const reset = () => { offset = (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.9); draw(); };
  function lane(y0, hh, clap, sh, col, lab) {
    x.fillStyle = cssVar('--panel2'); x.fillRect(0, y0, W, hh); x.fillStyle = col;
    for (let i = 0; i < W; i++) { const t = (i - sh) / pps; const a = env(t, clap) * (0.6 + 0.4 * Math.sin(i * 1.7)); const n = 0.02 + Math.abs(Math.sin(i * 12.9898)) * 0.02; const v = Math.max(n, a) * (hh / 2 - 6); x.fillRect(i, y0 + hh / 2 - v, 1, v * 2); }
    x.fillStyle = cssVar('--tx'); x.font = '600 12px JetBrains Mono, monospace'; x.fillText(lab, 10, y0 + 18);
  }
  function draw() {
    x.fillStyle = cssVar('--field'); x.fillRect(0, 0, W, H);
    lane(10, 95, 1.6, 0, '#3a9bff', 'CAM A · audio caméra');
    lane(115, 95, 1.6, offset * pps, '#0e9f9a', 'ENREGISTREUR · glissez-moi ↔');
    x.strokeStyle = cssVar('--mut'); x.setLineDash([3, 5]); x.beginPath(); x.moveTo(1.6 * pps, 0); x.lineTo(1.6 * pps, H); x.stroke(); x.setLineDash([]);
    const frames = offset * 25, ok = Math.abs(offset) < 0.04;
    $('#syncMsg', root).innerHTML = ok ? `<span style="color:var(--ok)">✓ Synchronisé : décalage ${fmt(offset * 1000, 0)} ms (${fmt(frames, 1)} image). Les deux pistes peuvent être liées.</span>` : `Décalage : ${fmt(offset * 1000, 0)} ms soit ${fmt(frames, 1)} images à 25 i/s`;
  }
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, o: offset }; });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; const r = cv.getBoundingClientRect(); offset = drag.o + ((e.clientX - drag.x) * (W / r.width)) / pps; draw(); });
  cv.addEventListener('pointerup', () => { drag = null; if (Math.abs(offset) < 0.04) toast('Bravo, son synchronisé à l\'image près.'); });
  $('#newSync', root).onclick = reset;
  reset();
}

// ======================================================================== PRÉPARER MON TOURNAGE
const KITS = [
  { id: 'window', name: 'Lumière de fenêtre', desc: 'Aucun projecteur' }, { id: 'ring', name: 'Ring light', desc: 'Anneau LED autour de l\'objectif' },
  { id: '1sb', name: '1 softbox', desc: 'Key à 45°' }, { id: '2sb', name: '2 softbox', desc: 'Key + fill' }, { id: '3pts', name: 'Kit 3 points', desc: 'Key, fill, backlight' },
];
export function viewTournage(root, ctx) {
  const W = state.wizard || (state.wizard = { type: 'podcast-solo', env: 'small-room', light: '2sb', mic: 'wireless', pose: 'chair', step: 0 });
  const steps = [
    ['Type de vidéo', 'type'], ['Environnement', 'env'], ['Caméra', 'cam'], ['Objectif', 'lens'], ['Éclairage', 'light'], ['Microphone', 'mic'], ['Position du sujet', 'pose'],
  ];
  root.innerHTML = `<div class="page"><span class="eyebrow">Module 09 · Assistant</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Préparer mon tournage</h2><p>Sept choix, puis l'application construit votre configuration personnalisée.</p></div></div>
    <div class="steps-nav" id="wnav"></div><div class="card" id="wbody" style="margin-top:12px"></div><div id="result"></div></div>`;
  const nav = $('#wnav', root), body = $('#wbody', root);
  let V = null;
  ctx.onCleanup(() => V && V.dispose());
  function renderNav() {
    nav.innerHTML = steps.map(([t], i) => `<button class="${i === W.step ? 'on' : ''} ${i < W.step ? 'done' : ''}" data-i="${i}"><i>${i < W.step ? '✓' : i + 1}</i>${t}</button>`).join('') + `<button class="${W.step === 7 ? 'on' : ''}" data-i="7"><i>★</i>Ma configuration</button>`;
    $$('button', nav).forEach((b) => (b.onclick = () => { W.step = +b.dataset.i; save(); render(); }));
  }
  const choice = (items, cur, fn) => { const g = h('<div class="grid g3" style="gap:8px"></div>'); items.forEach((it) => { const b = h(`<button class="lens ${it.id === cur ? 'sel' : ''}" style="text-align:left;cursor:pointer;color:var(--tx)"><div><h4>${esc(it.name)}</h4><small>${esc(it.desc || '')}</small></div></button>`); b.onclick = () => { fn(it.id); W.step = Math.min(7, W.step + 1); save(); render(); }; g.appendChild(b); }); return g; };
  function render() {
    renderNav(); body.innerHTML = ''; $('#result', root).innerHTML = '';
    if (V) { V.dispose(); V = null; }
    const cam = currentCamera(), lens = currentLens();
    if (W.step === 7) { body.style.display = 'none'; return renderResult(); }
    body.style.display = '';
    const [t, k] = steps[W.step];
    body.appendChild(h(`<h3 style="font-size:18px;margin-bottom:12px">${W.step + 1}. ${t}</h3>`));
    if (k === 'type') body.appendChild(choice(USAGES.map((u) => ({ id: u.id, name: u.name, desc: `${u.eq[0]}–${u.eq[1]} mm éq. · ${fmtM(u.dist[0])}–${fmtM(u.dist[1])}` })), W.type, (v) => { W.type = v; const u = USAGES.find((x) => x.id === v); W.env = u.env; W.pose = u.pose === 'walking' ? 'walking' : u.pose; }));
    if (k === 'env') body.appendChild(choice(ENVIRONMENTS.map((e) => ({ id: e.id, name: e.name, desc: e.outdoor ? 'Lumière naturelle' : `${e.L} × ${e.W} m · ${e.H} m sous plafond` })), W.env, (v) => (W.env = v)));
    if (k === 'cam') body.appendChild(choice(CAMERAS.map((c) => ({ id: c.id, name: `${c.brand} ${c.name}`, desc: `${c.sensor.startsWith('APS') ? 'APS-C' : c.sensor === 'FF' ? 'Plein format' : 'Super 35'} · ${c.bit.split(' (')[0]}` })), cam.id, (v) => setCamera(v)));
    if (k === 'lens') body.appendChild(choice(LENSES.filter((l) => l.mount === cam.mount).map((l) => ({ id: l.id, name: l.name, desc: `${l.format === 'FF' ? 'Plein format' : 'APS-C'} · ≈ ${l.price} €${lensWarning(cam, l) ? ' · recadrage' : ''}` })), lens.id, (v) => setLens(v)));
    if (k === 'light') body.appendChild(choice(KITS, W.light, (v) => (W.light = v)));
    if (k === 'mic') body.appendChild(choice(MICS.map((m) => ({ id: m.id, name: m.name, desc: m.conn })), W.mic, (v) => (W.mic = v)));
    if (k === 'pose') body.appendChild(choice(POSES.map((p) => ({ id: p.id, name: p.name })), W.pose, (v) => (W.pose = v)));
    const nb = h(`<div class="row" style="margin-top:14px"><button class="btn ghost" ${W.step === 0 ? 'disabled' : ''}>${icon('back')}Précédent</button><button class="btn pri">${W.step === 6 ? 'Générer ma configuration' : 'Suivant'} ${icon('arrow')}</button></div>`);
    const [pb, nx] = $$('button', nb); pb.onclick = () => { W.step--; save(); render(); }; nx.onclick = () => { W.step++; save(); render(); };
    body.appendChild(nb);
  }
  function renderResult() {
    const cam = currentCamera(), lens = currentLens(), u = USAGES.find((x) => x.id === W.type), env = ENVIRONMENTS.find((e) => e.id === W.env), mic = MICS.find((m) => m.id === W.mic), kit = KITS.find((k) => k.id === W.light);
    const mode = cam.video.find((v) => v.crop === 1) || cam.video[0];
    const eff = effectiveSensor(cam, mode.crop, lens);
    const eqT = (u.eq[0] + u.eq[1]) / 2, fT = eqT / eff.crop;
    const f = Math.round(Math.min(lens.fmax, Math.max(lens.fmin, fT)));
    const N = Math.max(lens.fstop, u.f[0]);
    const room = env.outdoor ? 12 : env.W - 1.3;
    let d = Math.min((u.dist[0] + u.dist[1]) / 2, room);
    const warns = [];
    if (fT < lens.fmin * 0.9) warns.push(`Votre objectif ne descend qu'à ${lens.fmin} mm (éq. ${fmt(lens.fmin * eff.crop, 0)} mm) : le cadre sera plus serré que les ${fmt(eqT, 0)} mm éq. visés. Reculez ou choisissez une focale plus courte.`);
    if (fT > lens.fmax * 1.1) warns.push(`Votre objectif plafonne à ${lens.fmax} mm : pour ${fmt(eqT, 0)} mm éq., rapprochez-vous ou choisissez une focale plus longue.`);
    if (d < u.dist[0]) warns.push(`La pièce ne permet que ${fmtM(d)} de recul (recommandé : ${fmtM(u.dist[0])} minimum).`);
    const lw = lensWarning(cam, lens); if (lw) warns.push(lw);
    const fast = ['mouvement', 'pub'].includes(u.id);
    const fps = fast ? '50p (ralenti possible à 25p)' : '25p', shutter = fast ? '1/100 s' : '1/50 s';
    const level = state.level;
    const has = (re) => cam.profiles.some((p) => re.test(p));
    const ten = /10 bits/.test(cam.bit);
    let profile;
    if (level === 'Débutant') profile = has(/S-Cinetone/) ? 'S-Cinetone' : 'Standard (style d\'image Standard)';
    else if (level === 'Intermédiaire') profile = has(/S-Cinetone/) ? 'S-Cinetone' : has(/Log/) && ten ? cam.profiles.find((p) => /Log3/.test(p)) : 'Neutre, contraste −2, netteté −1';
    else profile = ten && has(/Log3/) ? cam.profiles.find((p) => /Log3/.test(p)) + ' en 10 bits + LUT au montage' : has(/Log/) ? cam.profiles.find((p) => /Log/.test(p)) + ' (8 bits : exposez soigneusement)' : 'Neutre (pas de Log sur ce boîtier)';
    const kelvin = W.light === 'window' || env.outdoor ? '5 600 K (ou balance personnalisée sur une carte grise)' : '5 600 K, identique sur toutes les sources';
    const isoTxt = /Log/.test(profile) ? 'ISO minimal du profil Log (souvent 800 sur Sony ; vérifiez la valeur affichée), puis +1 stop de surexposition' : 'Le plus bas possible : 100 à 800 selon la lumière, réglé en dernier';
    const z = dof(f, N, d, 0.03 / eff.crop);
    // audio
    let audio = [];
    if (mic.id === 'usb') { audio.push('Un micro USB se branche à un ordinateur : enregistrez le son séparément (logiciel d\'enregistrement) et synchronisez-le au montage.'); }
    else if (['xlr', 'dynamic', 'condenser'].includes(mic.id) && !cam.audio.xlr) audio.push('Votre caméra n\'a pas d\'entrée XLR : passez par un enregistreur, une interface audio, ou un adaptateur XLR compatible avec la griffe.');
    else if (cam.audio.mic) audio.push(`Branchez le récepteur ou le micro sur l'entrée MIC 3,5 mm de la ${cam.name}${cam.audio.xlr && ['xlr', 'dynamic', 'condenser', 'shotgun'].includes(mic.id) ? ' (ou sur les entrées XLR)' : ''}.`);
    audio.push('Niveau d\'enregistrement de la caméra assez bas ; gain réglé sur le récepteur ou le préampli pour des pics à −12 / −6 dBFS.');
    audio.push(cam.audio.hp ? 'Casque fermé branché sur la caméra pendant toute la prise.' : 'Pas de prise casque sur ce boîtier : écoutez sur le récepteur ou l\'enregistreur.');
    if (env.outdoor) audio.push('Bonnette anti-vent (« poils ») obligatoire en extérieur.');
    audio.push(`Placement : ${mic.place}.`);
    // lumière
    const lightTxt = { window: 'Placez le sujet face ou à 45° de la fenêtre, jamais dos à elle. Un réflecteur blanc côté ombre.', ring: 'Ring light autour de l\'objectif, à 60–80 cm. Ajoutez une lampe chaude dans le décor pour la profondeur.', '1sb': 'Softbox à 45°, légèrement au-dessus des yeux, à environ 1–1,3 m du visage.', '2sb': 'Key à 45° (1,2 m, 100 %), fill de l\'autre côté (1,3 m, 30–40 %).', '3pts': 'Key 45° 100 %, fill opposée 35 %, backlight derrière le sujet à 2–2,3 m de haut, 60–70 %.' }[W.light];
    const material = [`${cam.brand} ${cam.name} + 2 batteries ${cam.battery} chargées`, `${lens.name}`, `Cartes : ${cam.media}`, 'Trépied vidéo (rotule fluide)', ...(W.light === 'window' ? ['Réflecteur pliable blanc/argent'] : W.light === 'ring' ? ['Ring light + pied'] : W.light === '1sb' ? ['1 softbox LED + pied'] : W.light === '2sb' ? ['2 softbox LED + 2 pieds'] : ['2 softbox LED', '1 panneau ou tube LED (backlight)', '3 pieds d\'éclairage']), `${mic.name} (${mic.ex.split(',')[0]})`, 'Casque fermé', 'Câbles jack 3,5 mm TRS de rechange', ...(env.outdoor ? ['Filtre ND variable', 'Bonnette anti-vent'] : []), 'Rallonge et multiprise', 'Ruban adhésif (gaffer)'];
    const checklist = ['Batteries et cartes vérifiées, cartes formatées dans la caméra', `${mode.res.split(' ')[0]} ${fps}, ${shutter}`, `Profil : ${profile}`, `Balance des blancs : ${kelvin.split(' (')[0]}`, 'Exposition vérifiée avec les zébras / l\'histogramme', `Mise au point : AF-C${u.id === 'produit' ? ' ou manuelle sur le produit' : ' avec détection du visage et de l\'œil'}`, 'Son : test de niveau, écoute au casque, téléphone en mode avion', 'Room tone de 10 s enregistré', 'Arrière-plan rangé, pas de reflet ni de fil visible', 'Clap de synchronisation en début de prise'];
    const res = $('#result', root);
    res.innerHTML = `<div class="split">
      <div><div class="lab3d" id="plan"></div><p style="font-size:12px;margin-top:6px">Schéma 3D généré : faites pivoter, passez en vue caméra, déplacez les éléments.</p></div>
      <div class="grid" style="gap:12px">
        <div class="card"><span class="eyebrow">Configuration personnalisée</span><h3 style="font-size:18px">${esc(u.name)} · ${esc(env.name)}</h3>
          <dl class="kv" style="margin-top:8px"><dt>Caméra</dt><dd>${esc(cam.brand)} ${esc(cam.name)}</dd><dt>Objectif</dt><dd>${esc(lens.name)}</dd><dt>Éclairage</dt><dd>${esc(kit.name)}</dd><dt>Micro</dt><dd>${esc(mic.name)}</dd><dt>Sujet</dt><dd>${esc(POSES.find((p) => p.id === W.pose).name)}</dd></dl>
          <button class="btn sm ghost" style="margin-top:10px" id="redo">${icon('restart')}Modifier mes choix</button></div>
        ${warns.map((w) => `<div class="note warn">${icon('warn')}<div>${esc(w)}</div></div>`).join('')}
        <div class="card"><h3>Placement des équipements</h3><dl class="kv"><dt>Caméra – sujet</dt><dd class="mono">${fmtM(d)}</dd><dt>Hauteur objectif</dt><dd class="mono">à hauteur des yeux</dd><dt>Sujet – fond</dt><dd class="mono">≥ 1 m si possible</dd><dt>Zone nette</dt><dd class="mono">${fmtM(z.near)} → ${fmtM(z.far)}</dd></dl></div>
      </div></div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>${icon('camera')} Réglages caméra</h3><dl class="kv"><dt>Mode</dt><dd>M (exposition manuelle)</dd><dt>Format</dt><dd>${esc(mode.res)} · ${fps}</dd><dt>Vitesse</dt><dd>${shutter} (règle des 180°)</dd><dt>Focale</dt><dd>${f} mm (éq. ${fmt(f * eff.crop, 0)} mm)</dd><dt>Ouverture</dt><dd>f/${N}</dd><dt>ISO</dt><dd>${esc(isoTxt)}</dd><dt>Profil</dt><dd>${esc(profile)}</dd><dt>Balance</dt><dd>${esc(kelvin)}</dd><dt>Codec</dt><dd>${esc(cam.codecs[0])}${ten ? ', 10 bits 4:2:2' : ''}</dd><dt>Stabilisation</dt><dd>${cam.ibis ? 'Capteur : activée si caméra à la main, désactivée sur trépied' : lens.ois ? 'Objectif stabilisé' : 'Aucune optique : trépied ou gimbal'}</dd></dl></div>
      <div class="card"><h3>${icon('mic')} Réglages audio</h3><ul class="dots" style="font-size:13px">${audio.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
      <div class="card"><h3>${icon('light')} Configuration lumière</h3><p style="font-size:13px">${esc(lightTxt)}</p><p style="font-size:13px">Coupez le plafonnier. Toutes les sources à la même température de couleur.</p></div>
      <div class="card"><h3>${icon('list')} Liste du matériel</h3><ul class="dots" style="font-size:13px">${material.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>
      <div class="card" style="grid-column:span 2" id="chk"><h3>${icon('check')} Checklist avant tournage</h3></div>
    </div>`;
    $('#redo', res).onclick = () => { W.step = 0; save(); render(); };
    const ck = $('#chk', res); const key = 'tournage';
    const saved = state.checks[key] || (state.checks[key] = {});
    checklist.forEach((c, i) => { const r = h(`<label class="chk ${saved[i] ? 'done' : ''}"><input type="checkbox" ${saved[i] ? 'checked' : ''}><span>${esc(c)}</span></label>`); $('input', r).onchange = (e) => { saved[i] = e.target.checked; r.classList.toggle('done', e.target.checked); save(); }; ck.appendChild(r); });
    // schéma 3D
    V = mountViewport($('#plan', res), { env: env.id, pose: W.pose, ambient: W.light === 'window' ? 0.25 : 0.3 });
    const S = V.studio;
    V.setGear(cam, mode, lens, f); S.setAperture(N);
    if (!env.outdoor) { S.person.anchor.position.set(0, 0, -env.W / 2 + 1.2); } else S.person.anchor.position.set(0, 0, 0);
    if (env.id === 'living' && ['chair', 'standing', 'walking'].includes(W.pose)) S.person.anchor.position.set(0, 0, 0.2);
    S.placeCamera(W.pose === 'bed' || W.pose === 'floor' ? 'high' : 'front', d);
    if (W.light === 'window') S.setNaturalLight(true, 1.8);
    else if (W.light === 'ring') { const r = S.addLight('ring', 'key', { int: 0.9, diff: 0.6 }); S.placeLightPolar(r, 0, Math.max(0.5, d - 0.1), S.rig.height + 0.02); }
    else if (W.light === '1sb') S.applyScheme(LIGHT_SCHEMES.find((s) => s.id === '45'));
    else if (W.light === '2sb') S.applyScheme({ lights: LIGHT_SCHEMES[0].lights.slice(0, 2) });
    else S.applyScheme(LIGHT_SCHEMES[0]);
    S.clampAll();
    S.setView('top');
    ctx.setTitle('Préparer mon tournage', `${u.name} · ${env.name}`);
  }
  render();
}

// ======================================================================== FORMATIONS
export function viewFormations(root) {
  let lvl = 'Tous';
  root.innerHTML = `<div class="page"><span class="eyebrow">Formations</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Parcours de formation</h2><p>Chaque formation suit sept étapes : explication simple, explication technique, animation 3D, exemple concret, mise en situation, exercice interactif, checklist.</p></div></div>
    <div id="lv"></div><div class="grid g3" id="list" style="margin-top:14px"></div>
    <div class="sec-h"><div><h2>Bientôt</h2></div></div>
    <div class="grid g3">${['Microphones : comparer les directivités', 'Étalonner dans DaVinci Resolve', 'Filmer en extérieur avec un filtre ND', 'Tournage multicaméra', 'Éclairer un fond'].map((t) => `<div class="card" style="opacity:.7"><div class="row" style="justify-content:space-between"><b>${esc(t)}</b>${soon()}</div></div>`).join('')}</div></div>`;
  const list = $('#list', root);
  const render = () => { list.innerHTML = COURSES.filter((c) => lvl === 'Tous' || c.level === lvl).map(courseCardHTML).join(''); };
  $('#lv', root).appendChild(segmented(['Tous', 'Débutant', 'Intermédiaire', 'Avancé'].map((x) => ({ id: x, label: x })), lvl, (v) => { lvl = v; render(); }));
  render();
}
function courseCardHTML(c) {
  const pr = state.progress[c.id]; const pct = Math.round(((pr?.seen?.length || 0) / 7) * 100);
  return `<a class="tile" href="#cours-${c.id}"><span class="ti">${icon('learn')}</span><h3>${esc(c.title)}</h3><p>${esc(c.simple.slice(0, 120))}…</p><div class="row" style="margin-top:auto"><span class="badge tq">${esc(c.level)}</span><span class="badge">${c.minutes} min</span>${pr?.done ? '<span class="badge ok">Terminé</span>' : ''}</div><div class="prog"><i style="width:${pct}%"></i></div></a>`;
}

const SECTIONS = ['Explication simple', 'Explication technique', 'Animation 3D', 'Exemple concret', 'Mise en situation', 'Exercice', 'Checklist'];
export function viewCourse(root, ctx, id) {
  const c = COURSES.find((x) => x.id === id);
  if (!c) { root.innerHTML = '<div class="page">Formation introuvable. <a href="#formations">Retour</a></div>'; return; }
  ctx.setTitle(c.title, `${c.level} · ${c.minutes} min`);
  pushRecent({ href: '#cours-' + c.id, label: c.title, icon: 'learn' });
  const pr = state.progress[c.id] || (state.progress[c.id] = { seen: [], done: false, quiz: {} });
  pr.quiz ||= {};
  let i = 0; let scene = null;
  ctx.onCleanup(() => scene && scene.dispose());
  root.innerHTML = `<div class="page"><a href="#formations" class="btn sm ghost" style="margin-bottom:12px">${icon('back')}Formations</a>
    <div class="row" style="justify-content:space-between;align-items:end;margin-bottom:12px"><div><span class="eyebrow">${esc(c.level)}</span><h2 class="disp" style="font-size:28px">${esc(c.title)}</h2></div><div style="min-width:200px"><small id="pp"></small><div class="prog"><i id="pb"></i></div></div></div>
    <div class="steps-nav" id="snav"></div><div id="sbody" style="margin-top:14px"></div>
    <div class="row" style="margin-top:16px;justify-content:space-between"><button class="btn ghost" id="prev">${icon('back')}Précédent</button><button class="btn pri" id="next">Suivant ${icon('arrow')}</button></div></div>`;
  const nav = $('#snav', root), body = $('#sbody', root);
  function mark() { if (!pr.seen.includes(i)) pr.seen.push(i); pr.done = pr.seen.length === 7; save(); const p = Math.round((pr.seen.length / 7) * 100); $('#pb', root).style.width = p + '%'; $('#pp', root).textContent = `${pr.seen.length}/7 étapes${pr.done ? ' · formation terminée ✓' : ''}`; }
  function render() {
    if (scene) { scene.dispose(); scene = null; }
    nav.innerHTML = SECTIONS.map((s, k) => `<button class="${k === i ? 'on' : ''} ${pr.seen.includes(k) ? 'done' : ''}" data-k="${k}"><i>${pr.seen.includes(k) ? '✓' : k + 1}</i>${s}</button>`).join('');
    $$('button', nav).forEach((b) => (b.onclick = () => { i = +b.dataset.k; render(); }));
    body.innerHTML = '';
    const card = h('<div class="card"></div>'); body.appendChild(card);
    const title = `<h3 style="font-size:18px;margin-bottom:10px">${i + 1}. ${SECTIONS[i]}</h3>`;
    if (i === 0) card.innerHTML = `${title}<p style="font-size:16px;color:var(--tx);max-width:760px">${esc(c.simple)}</p>`;
    if (i === 1) {
      const open = state.level !== 'Débutant';
      card.innerHTML = `${title}${open ? '' : `<div class="note" style="margin-bottom:10px">${icon('info')}<div>Niveau Débutant : cette partie est facultative. Vous pouvez la lire maintenant ou y revenir plus tard.</div></div>`}<details ${open ? 'open' : ''}><summary style="cursor:pointer;color:var(--tqd);margin-bottom:8px">Afficher l'explication technique</summary><p style="font-size:14.5px;max-width:820px">${esc(c.technical)}</p></details>`;
    }
    if (i === 2) { card.innerHTML = title; mountCourseScene(c, card, (s) => (scene = s)); }
    if (i === 3) card.innerHTML = `${title}<div class="note">${icon('camera')}<div style="font-size:14px">${esc(c.example)}</div></div>`;
    if (i === 4) { const [q, a] = c.situation.split(' → '); card.innerHTML = `${title}<p style="font-size:15px;color:var(--tx)">${esc(q)}</p><details><summary style="cursor:pointer;color:var(--tqd)">Voir la solution</summary><p style="margin-top:8px">${esc(a || '')}</p></details>`; }
    if (i === 5) {
      card.innerHTML = title; const qz = h('<div class="quiz"></div>'); card.appendChild(qz);
      c.exercise.forEach((ex, qi) => {
        const blk = h(`<div style="margin-bottom:16px"><b>${qi + 1}. ${esc(ex.q)}</b><div></div><p class="ex" style="font-size:13px;margin-top:4px"></p></div>`);
        const box = $('div', blk);
        ex.options.forEach((o, oi) => { const b = h(`<button class="opt">${esc(o)}</button>`); b.onclick = () => { pr.quiz[qi] = oi; save(); paint(); }; box.appendChild(b); });
        const paint = () => { const a = pr.quiz[qi]; $$('.opt', box).forEach((b, oi) => { b.classList.toggle('ok', a !== undefined && oi === ex.answer); b.classList.toggle('ko', a === oi && oi !== ex.answer); }); $('.ex', blk).textContent = a === undefined ? '' : (a === ex.answer ? '✓ Exact. ' : '✗ Pas tout à fait. ') + ex.explain; };
        paint(); qz.appendChild(blk);
      });
    }
    if (i === 6) {
      card.innerHTML = title; const key = 'c-' + c.id; const sv = state.checks[key] || (state.checks[key] = {});
      c.checklist.forEach((t, k) => { const r = h(`<label class="chk ${sv[k] ? 'done' : ''}"><input type="checkbox" ${sv[k] ? 'checked' : ''}><span>${esc(t)}</span></label>`); $('input', r).onchange = (e) => { sv[k] = e.target.checked; r.classList.toggle('done', e.target.checked); save(); }; card.appendChild(r); });
    }
    $('#prev', root).disabled = i === 0; $('#next', root).innerHTML = i === 6 ? `Terminer ${icon('check')}` : `Suivant ${icon('arrow')}`;
    mark();
  }
  $('#prev', root).onclick = () => { i = Math.max(0, i - 1); render(); };
  $('#next', root).onclick = () => { if (i === 6) { location.hash = '#formations'; toast(pr.done ? 'Formation terminée. Bravo !' : 'Il reste des étapes à consulter.'); return; } i++; render(); };
  render();
}

function mountCourseScene(c, card, set) {
  const cam = currentCamera(), lens = currentLens();
  if (c.scene === 'iris') {
    const wrap = h('<div class="split"><div class="lab3d" style="height:380px"><div class="stage"></div></div><div></div></div>'); card.appendChild(wrap);
    const iris = new IrisScene($('.stage', wrap)); set(iris);
    const side = wrap.children[1];
    const info = h('<div class="card" style="margin-top:10px"></div>');
    const stops = [1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16];
    const upd = (k) => { const N = stops[k]; iris.setStop(N); const rel = Math.pow(1.2 / N, 2); info.innerHTML = `<b class="mono" style="font-size:22px">f/${N}</b><p style="margin:6px 0 0;font-size:13px">Lumière reçue : ${fmt(rel * 100, rel < 0.1 ? 1 : 0)} % de f/1.2 (${fmt(Math.log2(1 / rel), 1)} stops de moins). ${N <= 2 ? 'Arrière-plan très flou.' : N <= 4 ? 'Flou modéré.' : 'Grande profondeur de champ.'}</p><p style="font-size:12.5px;margin:6px 0 0">Pour garder la même exposition en passant de f/2.8 à f/4 : doublez l'ISO, ou doublez la lumière.</p>`; };
    side.append(slider({ label: 'Ouverture du diaphragme', min: 0, max: stops.length - 1, value: 4, fmt: (k) => `f/${stops[k]}`, onInput: upd }), info, h('<small>Faites pivoter l\'objectif : les lamelles se ferment quand le nombre f augmente.</small>'));
    upd(4);
    return;
  }
  const lab = h('<div class="lab3d" style="height:420px"></div>'); card.appendChild(lab);
  const below = h('<div style="margin-top:12px"></div>'); card.appendChild(below);
  if (c.scene === 'framing') {
    const V = mountViewport(lab, { env: 'small-room', pose: 'chair', main: 'camera' }); set(V);
    const S = V.studio; const ff = Math.min(lens.fmax, Math.max(lens.fmin, 24));
    V.setGear(cam, cam.video[0], lens, ff); S.person.anchor.position.set(0.45, 0, -0.6); S.placeCamera('front', 1.3);
    const k = S.addLight('softbox', 'key'); S.placeLightPolar(k, -45, 1.2, 1.9);
    const crop = V.gear.crop;
    below.append(h(`<p style="font-size:13px">Même position de caméra (${fmtM(1.3)}), focales différentes, sur votre ${esc(cam.name)} (facteur ${fmt(crop, 2)}×). Les valeurs ne sont pas limitées à votre objectif.</p>`),
      segmented([10, 16, 24, 35, 50, 85].map((f) => ({ id: String(f), label: `${f} mm · éq. ${fmt(f * crop, 0)}` })), String(ff), (v) => S.setFocal(+v)));
    return;
  }
  if (c.scene === 'light') {
    const V = mountViewport(lab, { env: 'empty', pose: 'chair', ambient: 0.06 }); set(V);
    const S = V.studio; V.setGear(cam, cam.video[0], lens, Math.min(lens.fmax, Math.max(lens.fmin, 50))); S.placeCamera('front', 1.6); S.addFurniture('backdrop', 0, -1.6, 0); S.applyScheme(LIGHT_SCHEMES[0]); S.setView('orbit');
    below.appendChild(segmented(LIGHT_SCHEMES.map((s) => ({ id: s.id, label: s.name })), '3pts', (id) => { const s = LIGHT_SCHEMES.find((x) => x.id === id); S.applyScheme(s); toast(s.desc); }));
    below.appendChild(h('<small style="display:block;margin-top:8px">Faites glisser les lumières dans la scène, observez le visage dans l\'incrustation.</small>'));
    return;
  }
  if (c.scene === 'audio') {
    const V = mountViewport(lab, { env: 'office', pose: 'chair' }); set(V);
    const S = V.studio; V.setGear(cam, cam.video[0], lens, Math.min(lens.fmax, Math.max(lens.fmin, 24))); S.person.anchor.position.set(0, 0, -0.4); S.placeCamera('front', 1.6);
    const k = S.addLight('softbox', 'key'); S.placeLightPolar(k, -45, 1.3, 1.9);
    const kit = buildAudioKit(S); kit.markAt(kit.lav);
    let t = 0; S.anims.push((dt) => { t += dt * 0.5; const p = kit.lav.getWorldPosition(new THREE.Vector3()); S.orbitCam.position.set(p.x + Math.sin(t) * 0.8, p.y + 0.15, p.z + Math.cos(t) * 0.8); S.controls.target.copy(p); });
    below.innerHTML = `<p style="font-size:13px">Le micro-cravate (anneau turquoise) est fixé sur le sternum. Animation complète pas à pas (émetteur, récepteur, câblage, perche, niveaux) dans le module Son.</p><a class="btn sm" href="#son">${icon('play')}Voir l'animation complète</a>`;
    return;
  }
  if (c.scene === 'profile') {
    const V = mountViewport(lab, { env: 'living', pose: 'sofa', main: 'camera', ambient: 0.2 }); set(V);
    const S = V.studio; V.setGear(cam, cam.video[0], lens, Math.min(lens.fmax, Math.max(lens.fmin, 24)));
    S.person.anchor.position.set(0, 0, -1.4); S.person.anchor.rotation.y = 0; S.placeCamera('front', 2.4); S.setNaturalLight(true, 2.4);
    S.renderer.toneMappingExposure = 1.05;
    below.append(h('<p style="font-size:13px">Scène à fort contraste : fenêtre lumineuse et visage dans la pénombre. Modifiez l\'exposition pour voir les hautes lumières se brûler (comportement proche d\'un profil Standard), puis comparez les profils dans le laboratoire d\'image.</p>'),
      slider({ label: 'Exposition', min: -2, max: 2, step: 0.1, value: 0, fmt: (v) => `${v > 0 ? '+' : ''}${fmt(v, 1)} IL`, onInput: (v) => (S.renderer.toneMappingExposure = 1.05 * Math.pow(2, v)) }),
      h(`<a class="btn sm" href="#image" style="margin-top:8px">${icon('image')}Ouvrir le laboratoire d'image</a>`));
  }
}
