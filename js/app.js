// ============================================================================
// REC STUDIO — application (routeur, accueil, studio virtuel)
// ============================================================================
import { CAMERAS, LENSES, ENVIRONMENTS, POSES, LIGHT_TYPES, LIGHT_SCHEMES, LIGHT_ROLES } from './data.js';
import { COURSES } from './courses.js';
import { state, save, h, $, $$, esc, icon, LOGO, MARK, THEMES, applyTheme, APP_VERSION, slider, segmented, selectEl, toggle, toast, currentCamera, currentLens, setCamera, setLens, pushRecent, soon } from './ui.js';
import { mountViewport } from './scene-ui.js';
import { CameraViewer } from './engine.js';
import { FURNITURE_NAMES } from './engine.js';
import { fmt, fmtM, lensWarning } from './optics.js';
import { viewCameras, viewCamera, viewObjectifs } from './views-gear.js';
import { viewEclairage, viewSon, viewImage } from './views-craft.js';
import { viewCadrage, viewMontage, viewFormations, viewCourse } from './views-learn.js';
import { viewAssistant } from './views-assistant.js';
import { viewCoach } from './views-coach.js';
import { viewSetups } from './views-setups.js';
import { viewInstall, registerUpdates } from './views-install.js';
import { THREE } from './engine.js';

export const ROUTES = [
  { id: 'accueil', c: 'sky', label: 'Accueil', icon: 'home', view: viewHome },
  { id: 'studio', c: 'violet', label: 'Studio virtuel 3D', icon: 'cube', view: viewStudio, full: true, n: '01', desc: 'Construisez votre plateau : pièce, sujet, caméra, lumières.' },
  { id: 'formations', c: 'green', label: 'Formations', icon: 'learn', view: viewFormations, desc: 'Parcours guidés en 7 étapes.' },
  { id: 'cameras', c: 'blue', label: 'Caméras', icon: 'camera', view: viewCameras, n: '02', desc: 'Fiches détaillées par marque et modèle.' },
  { id: 'objectifs', c: 'cyan', label: 'Objectifs', icon: 'lens', view: viewObjectifs, n: '03', desc: 'Catalogue, recommandations et comparateur de focales.' },
  { id: 'eclairage', c: 'amber', label: 'Éclairage', icon: 'light', view: viewEclairage, n: '04', desc: 'Laboratoire 3D : key, fill, backlight, Rembrandt…' },
  { id: 'son', c: 'pink', label: 'Son & micros', icon: 'mic', view: viewSon, n: '05', desc: 'Micros, branchements, niveaux et monitoring.' },
  { id: 'image', c: 'magenta', label: 'Image & couleur', icon: 'image', view: viewImage, n: '06', desc: 'Profils Standard, Flat, Log, 10 bits, LUT.' },
  { id: 'cadrage', c: 'lime', label: 'Cadrage', icon: 'frame', view: viewCadrage, n: '07', desc: 'Valeurs de plan, angles et mouvements en 3D.' },
  { id: 'montage', c: 'sky', label: 'Montage', icon: 'edit', view: viewMontage, n: '08', desc: 'Organisation, synchronisation, étalonnage, export.' },
  { id: 'installer', c: 'slate', label: 'Installer l\'application', icon: 'download', view: viewInstall, desc: 'Téléphone, tablette, ordinateur.' },
  { id: 'coach', c: 'red', label: 'Coach REC', icon: 'spark', view: viewCoach, n: '10', desc: 'Il te pose les questions, puis te dit la puissance de chaque lampe, la température, les distances et les réglages.' },
  { id: 'angles', c: 'lime', label: 'Angles & caméras', icon: 'grid', view: viewSetups, n: '11', desc: 'Où placer 1 à 3 caméras : champ/contre-champ, profils, amorces, règle des 180°, en 3D.' },
  { id: 'tournage', c: 'coral', label: 'Assistant de réalisation', icon: 'wand', view: viewAssistant, n: '09', desc: 'Décrivez votre tournage : objectif, réglages, lumières, micros, calculés et expliqués.' },
];

// ------------------------------------------------------------------ coque
function buildShell() {
  const rail = $('#rail');
  const link = (r) => `<a href="#${r.id}" data-r="${r.id}" data-c="${r.c || 'slate'}"><span class="nb">${icon(r.icon)}</span><span>${esc(r.label)}</span></a>`;
  const L = (id) => link(ROUTES.find((r) => r.id === id));
  rail.innerHTML = `<a class="brand" href="#accueil">${LOGO}<span><b class="wm"><strong>RE${MARK()}</strong> STUDIO</b><small>Studio de formation</small></span></a>
    <nav class="nav">${L('accueil')}${L('coach')}${L('tournage')}${L('studio')}${L('angles')}${L('formations')}<div class="sec">Matériel</div>${L('cameras')}${L('objectifs')}${L('eclairage')}${L('son')}<div class="sec">Savoir-faire</div>${L('image')}${L('cadrage')}${L('montage')}<div class="sec">Application</div>${L('installer')}</nav>
    <div class="rail-foot">Version ${APP_VERSION}<br>Compte et synchronisation ${soon()}</div>`;
  const tb = $('#tabbar');
  const mob = ['accueil', 'coach', 'tournage', 'studio'];
  tb.innerHTML = mob.map((id) => { const r = ROUTES.find((x) => x.id === id); return `<a href="#${id}" data-r="${id}">${icon(r.icon)}<span>${id === 'tournage' ? 'Assistant' : id === 'studio' ? 'Studio 3D' : id === 'coach' ? 'Coach' : r.label}</span></a>`; }).join('') + `<button id="more">${icon('menu')}<span>Modules</span></button>`;
  const sheet = $('#sheet'), bg = $('#sheetbg');
  sheet.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:10px"><b>Tous les modules</b><button class="ibtn" id="closeSheet">${icon('close')}</button></div><nav class="nav">${ROUTES.map(link).join('')}</nav>`;
  const close = () => { sheet.classList.remove('open'); bg.classList.remove('open'); };
  $('#more').onclick = () => { sheet.classList.add('open'); bg.classList.add('open'); };
  bg.onclick = close; $('#closeSheet').onclick = close; $$('a', sheet).forEach((a) => a.addEventListener('click', close));
  if (!state.themeV2) { if (!state.theme || state.theme === 'ardoise') state.theme = 'couleurs'; state.themeV2 = true; }
  applyTheme(state.theme || 'couleurs');
  $('#themeBtn').onclick = (e) => {
    e.stopPropagation();
    let pop = $('.theme-pop'); if (pop) { pop.remove(); return; }
    pop = h(`<div class="theme-pop"><b style="padding:4px 8px">Couleurs de l'interface</b>${THEMES.map((t) => `<button data-t="${t.id}" class="${(state.theme || 'couleurs') === t.id ? 'on' : ''}"><span class="sw">${t.sw.map((c) => `<i style="background:${c}"></i>`).join('')}</span><span><b>${t.name}</b><small>${t.desc}</small></span></button>`).join('')}</div>`);
    pop.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; applyTheme(b.dataset.t); pop.remove(); toast(`Thème ${THEMES.find((t) => t.id === b.dataset.t).name}`); };
    document.body.appendChild(pop);
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('click', off); } }), 0);
  };
  const lvl = $('#level'); lvl.value = state.level;
  lvl.onchange = () => { state.level = lvl.value; save(); toast(`Niveau : ${lvl.value}`); route(); };
  document.addEventListener('gear', updateGear); updateGear();
}
function updateGear() {
  const c = currentCamera(), l = currentLens();
  $('#gear').innerHTML = `${icon('camera')}<span class="gtxt"><b>${esc(c.brand)} ${esc(c.name)}</b> · ${esc(l.name.replace(/^(Sony|Canon|Sigma|Samyang) /, ''))}</span>`;
}

// ------------------------------------------------------------------ routeur
let cleanup = null;
export function route() {
  const hash = (location.hash || '#accueil').slice(1);
  let r = ROUTES.find((x) => x.id === hash), param = null;
  if (!r && hash.startsWith('camera-')) { r = { id: 'cameras', label: 'Caméras', view: viewCamera }; param = hash.slice(7); }
  if (!r && hash.startsWith('capture-')) { r = { id: 'capture', label: '', view: viewCapture, full: true }; param = hash.slice(8); }
  if (!r && hash.startsWith('cours-')) { r = { id: 'formations', label: 'Formations', view: viewCourse }; param = hash.slice(6); }
  if (!r) r = ROUTES[0];
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  const view = $('#view');
  view.innerHTML = ''; view.scrollTop = 0;
  view.classList.toggle('full', !!r.full);
  $$('[data-r]').forEach((a) => a.classList.toggle('on', a.dataset.r === r.id));
  $('#title').innerHTML = esc(r.label);
  const ctx = { setTitle: (t, sub = '') => { $('#title').innerHTML = `${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}`; }, onCleanup: (fn) => { const prev = cleanup; cleanup = () => { prev && prev(); fn(); }; }, ROUTES };
  try { r.view(view, ctx, param); }
  catch (e) { console.error(e); view.innerHTML = `<div class="page"><div class="note warn">${icon('warn')}<div>Ce module n'a pas pu se charger (${esc(e.message)}).</div></div></div>`; }
  if (r.id !== 'accueil' && !param) pushRecent({ href: '#' + r.id, label: r.label, icon: ROUTES.find((x) => x.id === r.id)?.icon || 'cube' });
}

// ------------------------------------------------------------------ accueil
export function courseProgress() {
  const total = COURSES.length;
  const done = COURSES.filter((c) => state.progress[c.id]?.done).length;
  const steps = COURSES.reduce((a, c) => a + (state.progress[c.id]?.seen?.length || 0), 0);
  return { total, done, steps, pct: Math.round((steps / (total * 7)) * 100) };
}
function viewHome(root, ctx) {
  const cam = currentCamera(), lens = currentLens(), p = courseProgress();
  const tiles = '';
  const recent = state.recent.length ? state.recent.map((x) => `<a href="${x.href}">${icon(x.icon || 'cube')}<span style="flex:1">${esc(x.label)}</span>${icon('arrow')}</a>`).join('') : '<p>Aucun module consulté pour l\'instant. Commencez par le studio virtuel ou une formation.</p>';
  const next = COURSES.find((c) => !state.progress[c.id]?.done) || COURSES[0];
  const QS = [['podcast-1', '🎙️', 'Podcast solo', 'Seul face caméra', 'violet'], ['podcast-2', '🎧', 'Podcast à deux', 'Côte à côte', 'pink'], ['podcast-face', '🗣️', 'Face à face', '2 personnes, 1 table', 'magenta'], ['podcast-round', '🪑', 'Table ronde', 'Jusqu\'à 4 invités', 'blue'],
    ['youtube-1', '▶️', 'Vidéo YouTube', 'Face caméra', 'red'], ['vlog-ext', '🌤️', 'Vlog dehors', 'Quel que soit le temps', 'amber'], ['vlog-int', '🏠', 'Vlog maison', 'Caméra à la main', 'coral'], ['interview-2', '🎤', 'Interview', 'Le bon angle', 'sky'],
    ['portrait-1', '🎬', 'Portrait cinéma', 'Fond tout flou', 'magenta'], ['produit-1', '📦', 'Produit', 'Présenter un objet', 'green'], ['formation-1', '🧑‍🏫', 'Formation', 'Debout, en cours', 'lime'], ['podcast-long', '🎛️', 'Talk-show', 'Table longue, 4 pers.', 'violet']];
  const tiles2 = ROUTES.filter((r) => r.n && r.id !== 'tournage').map((r) => `<a class="tile" data-c="${r.c}" href="#${r.id}"><span class="ti">${icon(r.icon)}</span><h3>${esc(r.label)}</h3><p>${esc(r.desc)}</p></a>`).join('');
  root.innerHTML = `<div class="page">
    <section class="home-hero">
      <div class="hh-txt">
        <div class="hh-badges"><span>🎥 Assistant de tournage</span><span>✨ IA intégrée</span><span>📴 Marche hors connexion</span></div>
        <h2>Filmez comme un pro,<br><em>dès aujourd'hui.</em></h2>
        <p class="lead">Dites ce que vous voulez filmer. REC STUDIO vous donne le bon objectif, les réglages exacts, la place des lumières et des micros… et vous montre tout en 3D.</p>
        <div class="row" style="margin-top:6px;gap:10px;flex-wrap:wrap"><a class="btn pri big" href="#tournage">${icon('wand')}Commencer mon tournage</a><a class="btn glass big" href="#coach">🎬 Coach lumière</a><a class="btn glass big" href="#tournage" data-scan="1">📸 Montrer ma pièce</a></div>
      </div>
      <div class="hero-3d"><div class="stage" id="heroStage"></div><span class="lbl" style="color:#d9d8ff">${esc(cam.brand)} ${esc(cam.name)} · faites-la pivoter</span></div>
    </section>
    <div class="sec-h"><div><h2>Que voulez-vous filmer ?</h2><p>Un clic, et l'assistant prépare toute l'installation.</p></div></div>
    <div class="qs">${QS.map(([id, e, t, d, c]) => `<a href="#tournage" data-shoot="${id}" data-c="${c}"><span class="qe">${e}</span><b>${esc(t)}</b><small>${esc(d)}</small></a>`).join('')}</div>
    <a class="cx-cta" href="#coach" data-c="red"><span class="cx-av big">🎬</span><div><span class="eyebrow">Nouveau · Coach REC</span><h3>« Ma lampe, je la mets à combien ? À quelle distance ? »</h3><p>Le Coach te pose d'abord ses questions (dedans ou dehors, soleil, ombre, fenêtre, tes lampes). Puis il te donne tout : puissance en %, température en Kelvin, distance en mètres, réglages caméra. Et il te fait progresser de débutant à pro.</p></div><span class="btn pri">${icon('spark')}Parler au Coach</span></a>
    <div class="scan-cta" style="margin-top:18px"><span class="sc-ic">📸</span><div><h3>Montrez-moi votre pièce, je m'occupe du reste</h3><p>Prenez 2 ou 3 photos (ou une courte vidéo) de l'endroit où vous filmez. L'IA mesure la pièce, repère les fenêtres et le meilleur fond, puis place la caméra, les lumières et les micros pour vous.</p></div><a class="btn pri" href="#tournage" data-scan="1">Envoyer des photos</a></div>
    <div class="grid g3" style="margin-top:18px">
      <div class="card row" style="gap:16px;flex-wrap:nowrap"><div class="ring" style="--p:${p.pct}" data-v="${p.pct}%"></div><div class="stat"><b>${p.done}/${p.total}</b><span>formations terminées</span><a href="#cours-${next.id}">Continuer : ${esc(next.title)} ${icon('arrow')}</a></div></div>
      <div class="card"><span class="eyebrow">Mon matériel</span><b style="font-size:16px">${esc(cam.brand)} ${esc(cam.name)}</b><p style="margin:2px 0 8px;font-size:13px">${esc(lens.name)}</p><div class="row"><a class="btn sm" href="#cameras">Fiche caméra</a><a class="btn sm" href="#objectifs">Changer d'objectif</a></div></div>
      <div class="card recent"><span class="eyebrow">Derniers modules consultés</span>${recent}</div>
    </div>
    <div class="sec-h"><div><h2>Apprendre en s'amusant</h2><p>Chaque module a sa couleur. Tout est animé, en 3D, et expliqué simplement.</p></div></div>
    <div class="grid g4">${tiles2}</div>
    <div class="sec-h"><div><h2>Formations</h2><p>Explication simple, animation 3D, exemple, exercice, checklist.</p></div><a class="btn sm" href="#formations">Toutes les formations ${icon('arrow')}</a></div>
    <div class="grid g3">${COURSES.slice(0, 3).map(courseCard).join('')}</div>
    <details class="card" style="margin-top:18px"><summary style="cursor:pointer;font-weight:700">Ce qui arrive bientôt</summary><ul class="dots" style="margin-top:10px"><li>Nikon, Panasonic, Fujifilm, Blackmagic : fiches en préparation.</li><li>Modèles 3D détaillés (caméras, personnages, accessoires).</li><li>Comptes et sauvegarde en ligne.</li><li>Applications Google Play et App Store.</li></ul></details>
  </div>`;
  root.querySelectorAll('[data-shoot]').forEach((a) => (a.onclick = () => { window.__shoot = a.dataset.shoot; }));
  root.querySelectorAll('[data-scan]').forEach((a) => (a.onclick = () => { window.__scan = true; }));
  const viewer = new CameraViewer($('#heroStage', root), cam, (k) => { const c = cam.controls.find((x) => x.k === k); if (c) toast(`${c.name} — ${c.desc.slice(0, 90)}…`); viewer.highlight(k); });
  ctx.onCleanup(() => viewer.dispose());
}
export function courseCard(c) {
  const pr = state.progress[c.id];
  const pct = Math.round(((pr?.seen?.length || 0) / 7) * 100);
  const ic = { iris: 'lens', framing: 'frame', light: 'light', audio: 'mic', profile: 'image' }[c.scene] || 'learn';
  return `<a class="tile" href="#cours-${c.id}"><span class="ti">${icon(ic)}</span><h3>${esc(c.title)}</h3><p>${esc(c.simple.slice(0, 110))}…</p><div class="row" style="margin-top:auto"><span class="badge tq">${esc(c.level)}</span><span class="badge">${c.minutes} min</span>${pr?.done ? '<span class="badge ok">Terminé</span>' : ''}</div><div class="prog"><i style="width:${pct}%"></i></div></a>`;
}

// ------------------------------------------------------------------ studio virtuel
export function gearPicker(onChange, opts = {}) {
  // sélecteurs caméra / mode vidéo / objectif liés à l'état global
  const wrap = h('<div style="display:flex;flex-direction:column;gap:12px"></div>');
  const render = () => {
    wrap.innerHTML = '';
    const cam = currentCamera(), lens = currentLens();
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((c) => c.brand === b).map((c) => ({ id: c.id, label: `${c.brand} ${c.name}` })) }));
    wrap.appendChild(selectEl('Caméra', groups, cam.id, (v) => { setCamera(v); render(); onChange(); }));
    const modes = cam.video.map((m, i) => ({ id: String(i), label: `${m.res.replace(/ \d+×\d+/, '')} · ${m.fps}${m.crop > 1 ? ` · recadrage ${fmt(m.crop, 2)}×` : ''}` }));
    const mi = Math.min(state.modeIdx || 0, cam.video.length - 1);
    wrap.appendChild(selectEl('Mode vidéo', modes, String(mi), (v) => { state.modeIdx = +v; save(); onChange(); }));
    const ls = LENSES.filter((l) => l.mount === cam.mount);
    wrap.appendChild(selectEl(`Objectif (${cam.mount})`, [{ group: 'Plein format', items: ls.filter((l) => l.format === 'FF').map((l) => ({ id: l.id, label: l.name })) }, { group: 'APS-C', items: ls.filter((l) => l.format === 'APS-C').map((l) => ({ id: l.id, label: l.name })) }], lens.id, (v) => { setLens(v); state.focal = null; render(); onChange(); }));
    const w = lensWarning(cam, lens);
    if (w) wrap.appendChild(h(`<div class="note warn">${icon('warn')}<div>${esc(w)}</div></div>`));
  };
  render();
  wrap.refresh = render;
  return wrap;
}
export const currentMode = () => { const c = currentCamera(); return c.video[Math.min(state.modeIdx || 0, c.video.length - 1)]; };

function viewStudio(root, ctx) {
  root.innerHTML = `<div class="studio"><aside class="spanel"><div class="stabs"></div><div class="sbody"></div></aside><div class="vphost" style="position:relative;min-height:0"></div></div>`;
  const host = $('.vphost', root);
  host.style.display = 'grid';
  const V = mountViewport(host, { env: 'studio-podcast', pose: 'chair' });
  V.vp.style.height = '100%';
  const S = V.studio;
  ctx.onCleanup(() => V.dispose());
  // Scène initiale : personnage assis, caméra, deux softbox
  const applyGear = () => {
    const cam = currentCamera(), lens = currentLens();
    const f = Math.min(lens.fmax, Math.max(lens.fmin, state.focal || (lens.fmin <= 24 && lens.fmax >= 24 ? (cam.sensor === 'FF' ? 35 : 24) : lens.fmin)));
    state.focal = f;
    V.setGear(cam, currentMode(), lens, f);
    S.setAperture(Math.max(lens.fstop, state.aperture || 2.8));
  };
  let key;
  const pending = state.pendingPlan; state.pendingPlan = null;
  if (pending) {
    setCamera(pending.camId); if (pending.lensId) setLens(pending.lensId);
    const c = currentCamera(); state.modeIdx = Math.max(0, c.video.findIndex((m) => m.res === pending.modeRes)); state.focal = pending.focal; state.aperture = pending.N;
    applyGear(); S.applyPlan(pending.layout); applyGear(); S.setAperture(pending.N || 2.8);
    key = S.lights[0];
    toast('Configuration de l\'assistant chargée : modifiez-la librement.');
  } else {
    applyGear();
    S.person.anchor.position.set(0, 0, -1.3);
    S.placeCamera('front', 1.8);
    key = S.addLight('softbox', 'key', { int: 1, k: 5600, diff: 0.75 }); S.placeLightPolar(key, -45, 1.3, 1.9);
    const fill = S.addLight('softbox', 'fill', { int: 0.4, k: 5600, diff: 0.8 }); S.placeLightPolar(fill, 45, 1.3, 1.7);
    S.clampAll();
  }
  S.setView('orbit');

  const tabs = [
    { id: 'room', label: 'Pièce', icon: 'sofa' }, { id: 'subject', label: 'Sujet', icon: 'person' }, { id: 'camera', label: 'Caméra', icon: 'camera' },
    { id: 'lights', label: 'Lumières', icon: 'light' }, { id: 'objects', label: 'Objets', icon: 'layers' },
  ];
  let tab = 'camera', selLight = key, arr = 'side';
  const tabsEl = $('.stabs', root), body = $('.sbody', root);
  tabsEl.innerHTML = tabs.map((t) => `<button data-t="${t.id}">${icon(t.icon)}${t.label}</button>`).join('');
  $$('button', tabsEl).forEach((b) => (b.onclick = () => { tab = b.dataset.t; renderTab(); }));

  function renderTab() {
    $$('button', tabsEl).forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    body.innerHTML = '';
    ({ room: tabRoom, subject: tabSubject, camera: tabCamera, lights: tabLights, objects: tabObjects })[tab]();
  }
  const sec = (t) => body.appendChild(h(`<h4>${esc(t)}</h4>`));

  function tabRoom() {
    sec('Environnement');
    const envs = segmented(ENVIRONMENTS.map((e) => ({ id: e.id, label: e.name })), S.envId, (id) => { S.setEnvironment(id); keepSubject(); renderTab(); });
    body.appendChild(envs);
    const e = S.env;
    if (!e.outdoor) {
      sec('Dimensions');
      const dims = { L: e.L, W: e.W, H: e.H };
      let tm;
      const rebuild = () => { clearTimeout(tm); tm = setTimeout(() => { S.setEnvironment(S.envId, { ...dims, door: S.env.door, window: S.env.window, furniture: [] }); keepSubject(); }, 120); };
      body.appendChild(slider({ label: 'Longueur', min: 2, max: 12, step: 0.1, value: e.L, fmt: (v) => `${fmt(v, 1)} m`, onInput: (v) => { dims.L = v; rebuild(); } }));
      body.appendChild(slider({ label: 'Largeur', min: 2, max: 10, step: 0.1, value: e.W, fmt: (v) => `${fmt(v, 1)} m`, onInput: (v) => { dims.W = v; rebuild(); } }));
      body.appendChild(slider({ label: 'Hauteur sous plafond', min: 2.2, max: 5, step: 0.05, value: e.H, fmt: (v) => `${fmt(v, 2)} m`, onInput: (v) => { dims.H = v; rebuild(); } }));
      body.appendChild(h('<small>Le mobilier par défaut est retiré quand vous modifiez les dimensions : ajoutez-le depuis l\'onglet Objets.</small>'));
      const walls = [{ id: 'N', label: 'Fond' }, { id: 'E', label: 'Droite' }, { id: 'W', label: 'Gauche' }, { id: 'S', label: 'Avant' }];
      for (const kind of ['door', 'window']) {
        sec(kind === 'door' ? 'Porte' : 'Fenêtre');
        const cur = S.env[kind];
        body.appendChild(segmented([{ id: 'none', label: 'Aucune' }, ...walls], cur ? cur.wall : 'none', (w) => {
          const nv = w === 'none' ? null : { wall: w, pos: cur ? cur.pos : 0 };
          S.setEnvironment(S.envId, { L: S.env.L, W: S.env.W, H: S.env.H, door: kind === 'door' ? nv : S.env.door, window: kind === 'window' ? nv : S.env.window, furniture: S.furniture.map((f) => [f.userData.type, f.position.x, f.position.z, f.rotation.y * 57.3]) });
          keepSubject(); renderTab();
        }));
        if (cur) {
          const len = cur.wall === 'N' || cur.wall === 'S' ? S.env.L : S.env.W;
          body.appendChild(slider({ label: 'Position sur le mur', min: -len / 2 + 0.6, max: len / 2 - 0.6, step: 0.05, value: cur.pos, fmt: (v) => `${fmt(v, 2)} m`, onInput: (v) => { cur.pos = v; clearTimeout(tm); tm = setTimeout(() => { S.setEnvironment(S.envId, { L: S.env.L, W: S.env.W, H: S.env.H, door: S.env.door, window: S.env.window, furniture: S.furniture.map((f) => [f.userData.type, f.position.x, f.position.z, f.rotation.y * 57.3]) }); keepSubject(); }, 120); } }));
        }
      }
      sec('Lumière naturelle');
      body.appendChild(toggle('Lumière du jour par la fenêtre', S.sun.intensity > 0, (v) => S.setNaturalLight(v)));
    } else body.appendChild(h('<div class="note">' + icon('sun') + '<div>Extérieur : lumière du soleil active. En plein jour, prévoyez un filtre ND pour garder 1/50 s à grande ouverture.</div></div>'));
  }
  function keepSubject() { S.clampAll(); S.placeCamera('front'); }

  let selPerson = 0;
  function tabSubject() {
    sec('Nombre de personnes');
    body.appendChild(segmented([1, 2, 3].map((k) => ({ id: String(k), label: `${k} personne${k > 1 ? 's' : ''}` })), String(S.people.length), (v) => { const c = S.groupHead(); S.arrangePeople(+v, arr, null, { x: c.x, z: c.z }); selPerson = 0; renderTab(); }));
    if (S.people.length > 1) {
      body.appendChild(segmented([{ id: 'side', label: 'Côte à côte' }, { id: 'facing', label: 'Face à face' }, ...(S.people.length === 3 ? [{ id: 'arc', label: 'En arc' }] : [])], arr, (v) => { arr = v; const c = S.groupHead(); S.arrangePeople(S.people.length, v, null, { x: c.x, z: c.z }); }));
      sec('Personne sélectionnée');
      body.appendChild(segmented(S.people.map((p, i) => ({ id: String(i), label: `Personne ${i + 1}` })), String(selPerson), (v) => { selPerson = +v; S.select(S.people[selPerson].anchor); renderTab(); }));
    }
    const P = S.people[selPerson] || S.person;
    sec('Position du personnage');
    body.appendChild(segmented(POSES.map((p) => ({ id: p.id, label: p.name })), P.pose, (id) => { (S.people.length > 1 ? S.people : [P]).forEach((p) => p.setPose(id)); S.placeCamera(id === 'bed' || id === 'floor' ? 'high' : 'front'); }));
    sec('Orientation');
    body.appendChild(slider({ label: S.people.length > 1 ? `Rotation de la personne ${selPerson + 1}` : 'Rotation du sujet', min: -180, max: 180, value: Math.round(P.anchor.rotation.y * 57.3), fmt: (v) => `${v}°`, onInput: (v) => { P.anchor.rotation.y = v / 57.3; } }));
    sec('Point visé par la caméra');
    body.appendChild(segmented([{ id: 'head', label: 'Visage' }, { id: 'chest', label: 'Buste' }], S.subjectTarget, (v) => { S.subjectTarget = v; }));
    body.appendChild(h('<small>Astuce : faites glisser le personnage dans la vue 3D pour le déplacer dans la pièce.</small>'));
  }

  function tabCamera() {
    sec('Matériel');
    body.appendChild(gearPicker(() => { applyGear(); renderTab(); }));
    const lens = currentLens();
    sec('Optique');
    if (lens.fmin !== lens.fmax) body.appendChild(slider({ label: 'Focale', min: lens.fmin, max: lens.fmax, value: S.rig.focal, fmt: (v) => `${v} mm (éq. ${fmt(v * V.gear.crop, 0)} mm)`, onInput: (v) => { state.focal = v; S.setFocal(v); } }));
    else body.appendChild(h(`<div class="kv"><dt>Focale fixe</dt><dd>${lens.fmin} mm · éq. ${fmt(lens.fmin * V.gear.crop, 0)} mm</dd></div>`));
    const stops = [1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11].filter((n) => n >= lens.fstop - 0.01);
    body.appendChild(segmented(stops.map((n) => ({ id: String(n), label: `f/${n}` })), String(Math.max(lens.fstop, S.aperture)), (v) => { state.aperture = +v; S.setAperture(+v); }));
    sec('Placement');
    body.appendChild(segmented([{ id: 'front', label: 'Devant' }, { id: 'side', label: 'Côté' }, { id: 'diag', label: 'Diagonale' }, { id: 'top', label: 'Dessus' }, { id: 'low', label: 'Basse' }, { id: 'high', label: 'Haute' }], '', (p) => { S.placeCamera(p); renderTab(); }));
    const head = S.groupHead();
    const dist = Math.hypot(S.rig.group.position.x - head.x, S.rig.group.position.z - head.z);
    body.appendChild(slider({ label: 'Distance au sujet', min: 0.3, max: 6, step: 0.05, value: dist, fmt: (v) => fmtM(v), onInput: (v) => {
      const hh = S.groupHead(); const dx = S.rig.group.position.x - hh.x, dz = S.rig.group.position.z - hh.z; const n = Math.hypot(dx, dz) || 1;
      S.rig.group.position.set(hh.x + dx / n * v, 0, hh.z + dz / n * v); S.clampObj(S.rig.group);
    } }));
    {
      const hd0 = S.groupHead(); const fw = S.subjectFrame().fwd;
      const ang = Math.round((Math.atan2(S.rig.group.position.x - hd0.x, S.rig.group.position.z - hd0.z) - Math.atan2(fw.x, fw.z)) * 57.3);
      body.appendChild(slider({ label: 'Angle autour du sujet', min: -180, max: 180, value: ((ang + 540) % 360) - 180, fmt: (v) => `${v}°`, hint: '0° = de face · ±90° = de profil', onInput: (v) => {
        const hh = S.groupHead(); const f = S.subjectFrame().fwd; const d = Math.hypot(S.rig.group.position.x - hh.x, S.rig.group.position.z - hh.z) || 1.5;
        const dir = f.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), v / 57.3);
        S.rig.group.position.set(hh.x + dir.x * d, 0, hh.z + dir.z * d); S.clampObj(S.rig.group);
      } }));
    }
    body.appendChild(slider({ label: 'Hauteur de l\'objectif', min: 0.3, max: 2.6, step: 0.02, value: S.rig.height, fmt: (v) => fmtM(v), onInput: (v) => S.rig.setHeight(v) }));
    sec('Visée');
    body.appendChild(toggle('Visée automatique sur le sujet', S.rig.autoAim, (v) => { S.rig.autoAim = v; if (!v) { S.rig.yaw = S.rig.pan.rotation.y * 57.3; S.rig.pitch = -S.rig.tilt.rotation.x * 57.3; } renderTab(); }));
    if (!S.rig.autoAim) {
      body.appendChild(slider({ label: 'Panoramique', min: -180, max: 180, value: Math.round(S.rig.yaw), fmt: (v) => `${v}°`, onInput: (v) => (S.rig.yaw = v) }));
      body.appendChild(slider({ label: 'Inclinaison', min: -80, max: 60, value: Math.round(S.rig.pitch), fmt: (v) => `${v}°`, onInput: (v) => (S.rig.pitch = v) }));
    }
    body.appendChild(h('<small>La zone bleue translucide indique la profondeur de champ ; le plan turquoise est le plan de mise au point.</small>'));
  }

  function tabLights() {
    sec('Schémas d\'éclairage');
    const chips = h('<div class="chips"></div>');
    for (const s of LIGHT_SCHEMES) { const b = h(`<button class="chip">${esc(s.name)}</button>`); b.onclick = () => { S.applyScheme(s); selLight = S.lights[0]; toast(s.desc); renderTab(); }; chips.appendChild(b); }
    body.appendChild(chips);
    sec(`Sources (${S.lights.length})`);
    for (const l of S.lights) {
      const c = `#${l.spot.color.getHexString()}`;
      const r = h(`<div class="lightrow ${l === selLight ? 'on' : ''}"><span class="sw" style="color:${c};background:${c}"></span><div><b>${esc(LIGHT_TYPES.find((t) => t.id === l.type)?.name || l.type)}</b><small>${esc(LIGHT_ROLES[l.role]?.name || l.role)} · ${l.params.k} K · ${Math.round(l.params.int * 100)} %</small></div></div>`);
      r.onclick = () => { selLight = l; S.select(l.group); renderTab(); };
      body.appendChild(r);
    }
    const add = h(`<div class="row"></div>`);
    const typeSel = selectEl('Ajouter une source', LIGHT_TYPES.filter((t) => !['natural', 'diffuser'].includes(t.id)).map((t) => ({ id: t.id, label: t.name })), 'softbox', () => {});
    typeSel.style.flex = '1';
    const addB = h(`<button class="btn sm" style="align-self:end">${icon('plus')}Ajouter</button>`);
    addB.onclick = () => { if (S.lights.length >= 5) return toast('Maximum 5 sources pour garder une scène fluide.'); const l = S.addLight(typeSel.select.value, 'fill', { int: 0.6 }); S.placeLightPolar(l, 30 + S.lights.length * 25, 1.6, 1.8); S.clampAll(); selLight = l; renderTab(); };
    add.append(typeSel, addB); body.appendChild(add);
    if (selLight && S.lights.includes(selLight)) lightControls(selLight);
  }
  function lightControls(l) {
    sec('Réglages de la source sélectionnée');
    const t = LIGHT_TYPES.find((x) => x.id === l.type);
    body.appendChild(h(`<small>${esc(t?.desc || '')}</small>`));
    body.appendChild(segmented(Object.entries(LIGHT_ROLES).map(([id, r]) => ({ id, label: r.name.replace(' light', '').replace('Backlight', 'Back') })), l.role, (v) => { l.role = v; renderTab(); }));
    if (S.people.length > 1) body.appendChild(segmented([{ id: '-1', label: 'Vise le groupe' }, ...S.people.map((p, i) => ({ id: String(i), label: `Personne ${i + 1}` }))], String(l.params.target ?? -1), (v) => { l.params.target = +v; }));
    const pol = S.lightPolar(l);
    const move = () => { S.placeLightPolar(l, pol.az, pol.dist, l.params.h); S.clampAll(); };
    body.appendChild(slider({ label: 'Angle autour du sujet', min: -180, max: 180, value: Math.round(pol.az), fmt: (v) => `${v}°`, hint: '0° = face au sujet · ±45° = éclairage à 45° · ±90° = latéral', onInput: (v) => { pol.az = v; move(); } }));
    body.appendChild(slider({ label: 'Distance', min: 0.5, max: 4, step: 0.05, value: pol.dist, fmt: fmtM, onInput: (v) => { pol.dist = v; move(); } }));
    body.appendChild(slider({ label: 'Hauteur', min: 0.4, max: 3.2, step: 0.05, value: l.params.h, fmt: fmtM, onInput: (v) => { l.params.h = v; l.apply(); } }));
    body.appendChild(slider({ label: 'Orientation (décalage du faisceau)', min: -50, max: 50, value: l.params.yaw, fmt: (v) => `${v}°`, hint: 'Décaler le faisceau permet d\'utiliser le bord de la lumière, plus doux (« feathering »)', onInput: (v) => { l.params.yaw = v; } }));
    body.appendChild(slider({ label: 'Intensité', min: 0, max: 2, step: 0.05, value: l.params.int, fmt: (v) => `${Math.round(v * 100)} %`, onInput: (v) => { l.params.int = v; l.apply(); } }));
    body.appendChild(slider({ label: 'Température de couleur', min: 2700, max: 6500, step: 100, value: l.params.k, fmt: (v) => `${v} K`, onInput: (v) => { l.params.k = v; l.apply(); } }));
    body.appendChild(slider({ label: 'Diffusion', min: 0, max: 1, step: 0.05, value: l.params.diff, fmt: (v) => `${Math.round(v * 100)} %`, hint: 'Plus la source est diffuse, plus les ombres sont progressives', onInput: (v) => { l.params.diff = v; if (l.type === 'softbox') l.build(); else l.apply(); } }));
    const row = h('<div class="row"></div>');
    row.appendChild(toggle('Allumée', l.params.on, (v) => { l.params.on = v; l.apply(); }));
    const del = h(`<button class="btn sm ghost" style="margin-left:auto">${icon('trash')}Supprimer</button>`);
    del.onclick = () => { S.removeLight(l); selLight = S.lights[0]; renderTab(); };
    row.appendChild(del); body.appendChild(row);
  }
  function tabObjects() {
    sec('Ajouter du mobilier');
    const chips = h('<div class="chips"></div>');
    for (const t of ['chair', 'sofa', 'pouf', 'bed', 'desk', 'table', 'shelf', 'plant', 'counter', 'backdrop']) {
      const b = h(`<button class="chip">${icon('plus')} ${FURNITURE_NAMES[t]}</button>`);
      b.onclick = () => { const f = S.addFurniture(t, 0.8, 0.5, 0); S.clampObj(f); S.select(f); renderTab(); };
      chips.appendChild(b);
    }
    body.appendChild(chips);
    sec(`Dans la scène (${S.furniture.length})`);
    for (const f of S.furniture) {
      const on = S.selected === f;
      const r = h(`<div class="lightrow ${on ? 'on' : ''}"><div><b>${FURNITURE_NAMES[f.userData.type] || f.userData.type}</b><small>x ${fmt(f.position.x, 2)} · z ${fmt(f.position.z, 2)}</small></div></div>`);
      r.onclick = () => { S.select(f); renderTab(); };
      body.appendChild(r);
      if (on) {
        body.appendChild(slider({ label: 'Rotation', min: -180, max: 180, value: Math.round(f.rotation.y * 57.3), fmt: (v) => `${v}°`, onInput: (v) => (f.rotation.y = v / 57.3) }));
        const del = h(`<button class="btn sm ghost">${icon('trash')}Retirer</button>`); del.onclick = () => { S.removeFurniture(f); renderTab(); }; body.appendChild(del);
      }
    }
    body.appendChild(h('<small>Faites glisser un objet dans la vue 3D pour le déplacer.</small>'));
  }
  S.on('select', (info) => {
    if (!info) return;
    if (info.kind === 'light') { selLight = info.light; tab = 'lights'; }
    else if (info.kind === 'camera') tab = 'camera';
    else if (info.kind === 'person') { tab = 'subject'; selPerson = Math.max(0, S.people.indexOf(info.person)); }
    else tab = 'objects';
    renderTab();
  });
  let chT; S.on('change', () => { clearTimeout(chT); chT = setTimeout(() => { if (tab === 'lights' || tab === 'camera' || tab === 'objects') renderTab(); }, 250); });
  renderTab();
  ctx.setTitle('Studio virtuel 3D', 'Glissez les éléments · orbite à un doigt · zoom à deux doigts');
}

// ------------------------------------------------------------------ vignette d'un studio (usage interne : génération des images)
function viewCapture(root, ctx, envId) {
  document.body.classList.add('capture');
  const V = mountViewport(root, { env: envId, pose: 'chair', pip: false, labels: false });
  ctx.onCleanup(() => { V.dispose(); document.body.classList.remove('capture'); });
  const S = V.studio; S.showDof = false; S.showFrustum = false;
  const e = S.env; const z = e.outdoor ? 0 : -e.W / 2 + Math.min(1.6, e.W * 0.3);
  S.person.anchor.position.set(0, 0, z); S.placeCamera('front', 2);
  const k = S.addLight('softbox', 'key'); S.placeLightPolar(k, -40, 1.4, 1.75);
  const f = S.addLight('softbox', 'fill', { int: 0.4 }); S.placeLightPolar(f, 40, 1.5, 1.6); S.clampAll();
  const b = e.outdoor ? 6 : Math.max(e.L, e.W);
  S.tweenCam(new THREE.Vector3(b * 0.45, b * 0.75 + 1.2, z + b * 1.05), new THREE.Vector3(0, 0.9, z * 0.6), 0.01);
}

// ------------------------------------------------------------------ démarrage
buildShell();
window.addEventListener('hashchange', route);
route();
registerUpdates();
// Hors connexion : tout le moteur, la 3D et les tutos fonctionnent ; seule l'IA en ligne est indisponible.
(function netStatus() {
  const set = () => document.body.classList.toggle('offline', !navigator.onLine);
  addEventListener('online', () => { set(); toast('Connexion retrouvée : les mises à jour sont de nouveau possibles.'); });
  addEventListener('offline', () => { set(); toast('Hors connexion : tout fonctionne, sauf l\'assistant IA en ligne.'); });
  set();
})();
