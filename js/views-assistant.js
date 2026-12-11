// ============================================================================
// ASSISTANT DE RÉALISATION — description libre → formulaire → fiche complète
// ============================================================================
import { CAMERAS, LENSES, ENVIRONMENTS, POSES, gearForRole } from './data.js';
import { state, save, h, $, $$, esc, icon, segmented, selectEl, toggle, toast, setCamera, setLens } from './ui.js';
import { mountViewport } from './scene-ui.js';
import { buildPlan, defaultInput, parseDescription, lensesFromFocals, deviceInstructions, roomFromEnv, SHOOTS, WEATHERS, blurLabel, VIDEO_TYPES, ARRANGEMENTS, RENDERS, PUBLICATIONS, WINDOWS } from './planner.js';
import { fmt, fmtM, lensWarning } from './optics.js';
import { mountMulticamTuto } from './tutos-pro.js';
import { mountRoomScan, mountSetupCheck } from './vision.js';
import { renderRoadmap } from './roadmap.js';
const SHOOT_C = { podcast: 'violet', youtube: 'red', interview: 'sky', formation: 'green', produit: 'amber', portrait: 'magenta', vlog: 'coral', exterieur: 'coral' };

const EXAMPLES = [
  'Podcast à deux dans mon salon de 5 x 4 m avec un Sony A7 IV, un objectif 24-70 mm, deux softbox et un DJI Mic 2 pour YouTube en 4K.',
  'Je suis seul face caméra dans une petite chambre, Canon R50 avec le 18-45 mm, une ring light et un micro canon. Rendu naturel pour YouTube.',
  'Interview en face à face dans un bureau, Sony FX30, fond flou cinématographique, trois panneaux LED, enregistreur Zoom 4 entrées et deux micros dynamiques.',
  'Podcast à trois autour d\'une table dans un studio, Canon R6 Mark II, 24-105 mm, trois softbox, rendu Log pour étalonner, publication YouTube et Shorts.',
];
const POSE_OPTS = ['chair', 'sofa', 'stool', 'standing'].map((id) => ({ id, label: POSES.find((p) => p.id === id).name }));

let aiSample = null, aiDict = null;
async function initAI() {
  try { if (globalThis.claude && claude.use) { aiSample = await claude.use('sample'); aiDict = await claude.use('dictation'); } } catch (e) { aiSample = null; }
}

export function viewAssistant(root, ctx) {
  const inp = state.assist ? { ...defaultInput(), ...state.assist, room: { ...defaultInput().room, ...(state.assist.room || {}) }, lights: { ...defaultInput().lights, ...(state.assist.lights || {}) }, mics: { ...defaultInput().mics, ...(state.assist.mics || {}) } } : defaultInput();
  if (!inp.camId) inp.camId = state.camId;
  const persist = () => { state.assist = inp; save(); };
  let V = null, plan = null, detail = state.level === 'Débutant' ? 'simple' : 'avance';
  ctx.onCleanup(() => V && V.dispose());

  root.innerHTML = `<div class="page assistant">
    <div class="ahead"><span class="eyebrow">Assistant de réalisation</span>
    <h2 class="disp" style="font-size:clamp(26px,3.4vw,36px);margin-bottom:6px">Que voulez-vous filmer ?</h2>
    <p style="max-width:760px">Faites 3 choix. L'assistant s'occupe du reste : objectif, réglages, lumières, décor et micros. Tout s'affiche en 3D, et vous pouvez tout déplacer à la main.</p></div>
    <div class="picks">
      <section class="pick" data-c="coral"><div class="pick-h"><i>1</i><b>Votre caméra</b></div><div id="pCam"></div></section>
      <section class="pick wide" data-c="violet"><div class="pick-h"><i>2</i><b>Type de tournage</b></div><div class="shoots" id="pShoot"></div></section>
      <section class="pick full" data-c="sky"><div class="pick-h"><i>3</i><b>Votre studio</b><small>${ENVIRONMENTS.length} décors · faites glisser pour tous les voir</small><button class="btn sm pri" id="openScan" type="button">📸 Ma vraie pièce</button></div><div id="scanBox" style="display:none;margin-bottom:12px"></div><div class="mood-chips" id="pMood"></div><div class="studios" id="pStudio"></div></section>
      <section class="pick full" data-c="amber" id="pWeatherBox" style="display:none"><div class="pick-h"><i>4</i><b>Quel temps fait-il ?</b><small>Les réglages s'adaptent à la météo</small></div><div class="weathers" id="pWeather"></div></section>
    </div>
    <div class="live">
      <div class="live3d"><div class="lab3d" id="plan3d"><div class="fsbtns"><button class="btn sm" id="open4">${icon('grid')}4 angles en plein écran</button><button class="btn sm" id="open3d">${icon('eye')}Plein écran</button></div><button class="btn sm fsclose" id="close3d">${icon('close')}Fermer</button></div><div class="kpis" id="kpis"></div></div>
      <aside class="card coach"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${icon('wand')} À faire, dans l'ordre</h3><span class="badge tq" id="coachBadge">Automatique</span></div><ol class="steps-list" id="actions"></ol><button class="btn sm" id="aiSum" style="display:none">${icon('spark')}Résumé personnalisé par l'IA</button><div class="ai-answer" id="aiSumOut"></div></aside>
    </div>
    <div class="pilot" id="pilot"></div>
    <section class="card road-card" id="road"></section>
    <div id="checkBox" style="display:none;margin-top:14px"></div>
    <div class="card" id="amb" style="margin-top:14px"></div>
    <details class="refine" id="refine"><summary>${icon('edit')}<b>Affiner</b><span>Optionnel : votre matériel exact, la taille de la pièce, le rendu souhaité</span></summary>
    <div class="card ai-box" style="margin-top:12px">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">${icon('wand')} 1. En quelques mots</h3><span class="badge" id="aiState">Analyse locale</span></div>
      <textarea id="desc" rows="3" placeholder="Ex. : Podcast à deux dans mon salon avec un Sony A7 IV, deux softbox et un micro sans fil, pour YouTube."></textarea>
      <div class="row"><button class="btn pri" id="analyse">${icon('wand')}Analyser ma description</button><button class="btn" id="dict" style="display:none">${icon('mic')}<span>Dicter</span></button><small id="parseMsg"></small></div>
      <div class="chips" id="ex"></div>
    </div>
    <div class="card" id="form" style="margin-top:14px"></div></details>
    <div id="result"></div>
  </div>`;
  const desc = $('#desc', root); desc.value = inp.description || '';
  EXAMPLES.forEach((e) => { const b = h(`<button class="chip">${esc(e.slice(0, 58))}…</button>`); b.onclick = () => { desc.value = e; analyse(); }; $('#ex', root).appendChild(b); });

  initAI().then(() => {
    if (aiSample) $('#aiState', root).textContent = 'Analyse locale + IA';
    if (aiDict) { const b = $('#dict', root); b.style.display = ''; let on = false;
      aiDict.onFinal(({ text }) => { desc.value = (desc.value + ' ' + text).trim(); });
      aiDict.onState(({ state: st }) => { on = st === 'listening'; b.querySelector('span').textContent = on ? 'Arrêter' : 'Dicter'; b.classList.toggle('pri', on); });
      b.onclick = () => { if (on) aiDict.stop(); else aiDict.start().catch(() => toast('Dictée indisponible.')); };
    }
  });

  // ------------------------------------------------------------------ analyse
  async function analyse() {
    inp.description = desc.value.trim();
    if (!inp.description) { toast('Décrivez votre tournage en une ou deux phrases.'); return; }
    const before = inp.camId;
    const { patch, found } = parseDescription(inp.description, inp);
    applyPatch(patch, found, before);
    $('#parseMsg', root).textContent = found.length ? `Compris : ${found.map(labelOf).join(', ')}.` : 'Rien de précis détecté : complétez le formulaire.';
    renderPicks(); renderForm(); generate();
    if (aiSample) {
      $('#aiState', root).textContent = 'IA : analyse…';
      try {
        const res = await aiSample.json(aiPrompt(inp.description), { modelTier: 'quick' });
        const { patch: p2, found: f2 } = sanitizeAI(res, inp);
        if (f2.length) { applyPatch(p2, f2, inp.camId); renderPicks(); $('#parseMsg', root).textContent = `Compris : ${[...new Set([...found, ...f2])].map(labelOf).join(', ')}.`; renderForm(); generate(); }
        $('#aiState', root).textContent = 'Analyse locale + IA ✓';
      } catch (e) { $('#aiState', root).textContent = e && e.code === 'not_granted' ? 'Analyse locale' : 'IA indisponible — analyse locale'; }
    }
  }
  function applyPatch(patch, found, prevCam) {
    const { _focals, ...rest } = patch;
    Object.assign(inp, rest);
    if (inp.camId !== prevCam) { setCamera(inp.camId); inp.lenses = inp.lenses.filter((id) => LENSES.find((l) => l.id === id)?.mount === cam().mount); }
    if (_focals) { const ids = lensesFromFocals(_focals, cam().mount); if (ids.length) { inp.lenses = ids; inp.lensMode = 'mine'; } }
    inp.known = [...new Set([...(inp.known || []), ...found])];
    persist();
  }
  const cam = () => CAMERAS.find((c) => c.id === inp.camId) || CAMERAS[0];
  const labelOf = (k) => ({ type: 'type de vidéo', people: 'nombre de personnes', arrangement: 'disposition', pose: 'position', room: 'pièce', camera: 'caméra', lenses: 'objectifs', lights: 'lumières', mics: 'micros', render: 'rendu', publication: 'publication', weather: 'météo' }[k] || k);
  $('#analyse', root).onclick = analyse;

  // ------------------------------------------------------------------ formulaire
  function mark(field) { if (!inp.known.includes(field)) inp.known.push(field); persist(); }
  const hyp = (field) => (inp.known.includes(field) ? '' : '<span class="badge soon" title="Valeur par défaut : à confirmer">hypothèse</span>');
  function block(title, field, body) { const b = h(`<div class="fblock"><div class="fbh"><b>${title}</b>${hyp(field)}</div></div>`); b.appendChild(body); return b; }
  function stepper(label, val, max, onChange) {
    const el = h(`<div class="stepper"><span>${esc(label)}</span><button type="button" aria-label="moins">−</button><b>${val}</b><button type="button" aria-label="plus">+</button></div>`);
    const [m, p] = $$('button', el), out = $('b', el);
    const set = (v) => { v = Math.max(0, Math.min(max, v)); out.textContent = v; onChange(v); };
    m.onclick = () => set(+out.textContent - 1); p.onclick = () => set(+out.textContent + 1);
    return el;
  }
  function renderForm() {
    const f = $('#form', root); f.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><h3 style="margin:0">2. Vérifiez et complétez</h3><small>Les champs marqués « hypothèse » utilisent une valeur par défaut.</small></div><div class="fgrid"></div><div class="row" style="margin-top:16px"><button class="btn pri" id="gen">${icon('wand')}Générer ma configuration</button></div>`;
    const g = $('.fgrid', f);
    const ch = (field, fn) => (v) => { fn(v); mark(field); renderPicks(); renderForm(); generate(); };
    g.appendChild(block('Type de vidéo', 'type', selectEl('', VIDEO_TYPES.map((v) => ({ id: v.id, label: `${v.name} — ${v.desc}` })), inp.type, ch('type', (v) => { inp.type = v; const vt = VIDEO_TYPES.find((x) => x.id === v); if (!inp.known.includes('pose')) inp.pose = vt.pose; }))));
    g.appendChild(block('Nombre de personnes', 'people', segmented([1, 2, 3, 4].map((k) => ({ id: String(k), label: `${k}` })), String(inp.people), ch('people', (v) => (inp.people = +v)))));
    const posBox = h('<div style="display:flex;flex-direction:column;gap:8px"></div>');
    if (inp.people > 1) posBox.appendChild(segmented(ARRANGEMENTS.filter((a) => inp.people === 3 || a.id !== 'arc').map((a) => ({ id: a.id, label: a.name })), inp.arrangement, ch('arrangement', (v) => (inp.arrangement = v))));
    posBox.appendChild(segmented(POSE_OPTS, inp.pose, ch('pose', (v) => (inp.pose = v))));
    g.appendChild(block('Position des personnes', 'pose', posBox));
    const room = h('<div style="display:flex;flex-direction:column;gap:8px"></div>');
    room.appendChild(selectEl('Pièce', ENVIRONMENTS.map((e) => ({ id: e.id, label: e.name })), inp.room.preset, ch('room', (v) => { inp.room = roomFromEnv(v); renderPicks(); })));
    if (inp.room.preset !== 'outdoor') {
      const dims = h(`<div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1"><span class="fl"><span>Profondeur (m)</span></span><input type="number" step="0.1" min="2" max="20" value="${inp.room.depth}" data-k="depth"></label><label class="field" style="flex:1"><span class="fl"><span>Largeur (m)</span></span><input type="number" step="0.1" min="2" max="20" value="${inp.room.width}" data-k="width"></label><label class="field" style="flex:1"><span class="fl"><span>Hauteur (m)</span></span><input type="number" step="0.05" min="2" max="6" value="${inp.room.height}" data-k="height"></label></div>`);
      $$('input', dims).forEach((i) => (i.onchange = () => { inp.room[i.dataset.k] = Math.max(+i.min, Math.min(+i.max, +i.value || +i.min)); mark('room'); generate(); }));
      room.appendChild(dims);
      room.appendChild(selectEl('Fenêtre', WINDOWS.map((w) => ({ id: w.id, label: w.name })), inp.room.window, ch('room', (v) => (inp.room.window = v))));
      room.appendChild(h('<small>Profondeur = distance du mur du fond (derrière les personnes) au mur derrière la caméra.</small>'));
    }
    g.appendChild(block('Taille de la pièce', 'room', room));
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((c) => c.brand === b).map((c) => ({ id: c.id, label: `${c.brand} ${c.name}` })) }));
    g.appendChild(block('Caméra utilisée', 'camera', selectEl('', groups, inp.camId, ch('camera', (v) => { inp.camId = v; setCamera(v); inp.lenses = inp.lenses.filter((id) => LENSES.find((l) => l.id === id)?.mount === cam().mount); }))));
    // objectifs
    const lensBox = h('<div class="lenspick"></div>');
    lensBox.appendChild(segmented([{ id: 'mine', label: 'Mes objectifs' }, { id: 'advise', label: 'Je ne sais pas, conseillez-moi' }], inp.lensMode, ch('lenses', (v) => (inp.lensMode = v))));
    if (inp.lensMode === 'mine') {
      const list = h('<div class="lenslist"></div>');
      LENSES.filter((l) => l.mount === cam().mount).forEach((l) => {
        const w = lensWarning(cam(), l);
        const r = h(`<label class="chk ${inp.lenses.includes(l.id) ? 'done-sel' : ''}"><input type="checkbox" ${inp.lenses.includes(l.id) ? 'checked' : ''}><span>${esc(l.name)}${w ? ' <small style="color:var(--warn)">· recadrage APS-C</small>' : ''}</span></label>`);
        $('input', r).onchange = (e) => { inp.lenses = e.target.checked ? [...inp.lenses, l.id] : inp.lenses.filter((x) => x !== l.id); mark('lenses'); generate(); };
        list.appendChild(r);
      });
      lensBox.appendChild(list);
      lensBox.appendChild(h(`<small>Seuls les objectifs à monture ${esc(cam().mount)} sont proposés : les autres ne se fixent pas sur votre caméra sans adaptateur.</small>`));
    }
    g.appendChild(block('Objectifs disponibles', 'lenses', lensBox));
    const lb = h('<div class="steps2"></div>');
    [['softbox', 'Softbox'], ['panel', 'Panneaux LED'], ['led', 'Projecteurs LED'], ['ring', 'Ring light'], ['reflector', 'Réflecteurs']].forEach(([k, lab]) => lb.appendChild(stepper(lab, inp.lights[k] | 0, k === 'ring' ? 1 : 4, (v) => { inp.lights[k] = v; mark('lights'); generate(); })));
    g.appendChild(block('Lumières disponibles', 'lights', lb));
    const mb = h('<div class="steps2"></div>');
    [['wireless', 'Émetteurs sans fil', 4], ['lav', 'Micros-cravate filaires', 3], ['shotgun', 'Micros canon', 2], ['dynamic', 'Micros dynamiques XLR', 3], ['condenser', 'Micros à condensateur XLR', 3], ['usb', 'Micros USB', 2]].forEach(([k, lab, mx]) => mb.appendChild(stepper(lab, inp.mics[k] | 0, mx, (v) => { inp.mics[k] = v; mark('mics'); generate(); })));
    const rec = selectEl('Enregistreur audio', [{ id: '0', label: 'Aucun' }, { id: '2', label: '2 entrées' }, { id: '4', label: '4 entrées' }, { id: '6', label: '6 entrées ou plus' }], String(inp.mics.recorderInputs | 0), (v) => { inp.mics.recorderInputs = +v; mark('mics'); generate(); });
    mb.appendChild(rec); mb.appendChild(toggle('Enregistrement 32 bits flottants', inp.mics.recorder32, (v) => { inp.mics.recorder32 = v; mark('mics'); generate(); }));
    g.appendChild(block('Microphones disponibles', 'mics', mb));
    g.appendChild(block('Rendu d\'image souhaité', 'render', segmented(RENDERS.map((r) => ({ id: r.id, label: r.name })), inp.render, ch('render', (v) => (inp.render = v)))));
    g.appendChild(block('Résolution et format de publication', 'publication', segmented(PUBLICATIONS.map((r) => ({ id: r.id, label: r.name })), inp.publication, ch('publication', (v) => (inp.publication = v)))));
    $('#gen', f).onclick = () => { generate(); $('#result', root).scrollIntoView({ behavior: 'smooth' }); };
  }

  // ------------------------------------------------------------------ choix rapides
  let moodF = 'all';
  function renderPicks() {
    const c = cam();
    const pc = $('#pCam', root); pc.innerHTML = '';
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((x) => x.brand === b).map((x) => ({ id: x.id, label: `${x.brand} ${x.name}` })) }));
    pc.appendChild(selectEl('Caméra', groups, inp.camId, (v) => { inp.camId = v; setCamera(v); mark('camera'); inp.lenses = inp.lenses.filter((id) => LENSES.find((l) => l.id === id)?.mount === cam().mount); if (!inp.lenses.length) inp.lensMode = 'advise'; renderPicks(); renderForm(); generate(); }));
    const comp = LENSES.filter((l) => l.mount === c.mount);
    const cur = inp.lensMode === 'advise' || !inp.lenses.length ? 'auto' : inp.lenses.length === 1 ? inp.lenses[0] : 'multi';
    const opts = [{ id: 'auto', label: '✨ Automatique : l\'assistant choisit' }, ...(cur === 'multi' ? [{ id: 'multi', label: `Mes ${inp.lenses.length} objectifs (l'assistant choisit parmi eux)` }] : []), { group: `Objectifs ${c.mount}`, items: comp.map((l) => ({ id: l.id, label: l.name + (lensWarning(c, l) ? ' (recadrage APS-C)' : '') })) }];
    pc.appendChild(selectEl('Objectif', opts, cur, (v) => { if (v === 'auto') { inp.lensMode = 'advise'; inp.lenses = []; } else if (v !== 'multi') { inp.lensMode = 'mine'; inp.lenses = [v]; } mark('lenses'); renderForm(); generate(); }));
    pc.appendChild(h(`<small>${esc(c.mount)} · ${esc(c.sensor.startsWith('APS') ? 'capteur APS-C' : c.sensor === 'FF' ? 'plein format' : 'Super 35')}. Seuls les objectifs compatibles sont proposés.</small>`));
    const ncw = h(`<div class="field"><label>Combien de caméras ?</label><div class="seg camseg">${[1, 2, 3, 4].map((k) => `<button type="button" class="${(inp.cams || 1) === k ? 'on' : ''}" data-k="${k}"><span>${'▣'.repeat(k)}</span><b>${k}</b></button>`).join('')}</div><small>${(inp.cams || 1) > 1 ? 'Plusieurs angles : l\'assistant place chaque caméra et vous dit quoi filmer.' : 'Une seule caméra : le plus simple pour commencer.'}</small></div>`);
    ncw.querySelector('.camseg').onclick = (e) => { const k = +e.target.closest('button')?.dataset.k; if (!k) return; inp.cams = k; mark('cams'); renderPicks(); generate(); };
    pc.appendChild(ncw);
    const STY = [['naturel', '🙂', 'Naturel', 'Propre, prêt à publier'], ['cinema', '🎬', 'Cinéma', 'Fond flou, look film'], ['log', '🎨', 'Log', 'Pour étalonner (experts)']];
    const sty = h(`<div class="field"><label>Style d'image</label><div class="seg styseg">${STY.map(([k, e, t, d]) => `<button type="button" class="${inp.render === k ? 'on' : ''}" data-k="${k}" title="${esc(d)}"><span>${e}</span><b>${t}</b></button>`).join('')}</div><small>${esc((STY.find((x) => x[0] === inp.render) || STY[0])[3])}.</small></div>`);
    sty.querySelector('.styseg').onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (!k) return; inp.render = k; mark('render'); renderPicks(); renderForm(); generate(); };
    pc.appendChild(sty);
    const ps = $('#pShoot', root); ps.innerHTML = '';
    SHOOTS.forEach((sh) => {
      const isOut = !!(ENVIRONMENTS.find((e) => e.id === inp.room.preset) || {}).outdoor;
      const on = inp.type === sh.type && +inp.people === sh.people && (!sh.place || (sh.place === 'outdoor') === isOut) && (sh.people === 1 || sh.type === 'vlog' || inp.arrangement === sh.arrangement) && (!!sh.table === !!inp.table);
      const b = h(`<button class="shoot ${on ? 'on' : ''}" data-c="${SHOOT_C[sh.type] || 'violet'}"><span class="si">${icon(sh.icon)}</span><span class="sn">${esc(sh.name)}</span><span class="pp">${'<i></i>'.repeat(sh.people)}<em>${sh.people} pers.</em></span></button>`);
      b.onclick = () => {
        Object.assign(inp, { type: sh.type, people: sh.people, arrangement: sh.arrangement, pose: sh.pose, table: !!sh.table }); ['type', 'people', 'arrangement', 'pose'].forEach(mark);
        const cur = ENVIRONMENTS.find((e) => e.id === inp.room.preset) || {};
        if (sh.place === 'outdoor' && !cur.outdoor) inp.room = roomFromEnv('street');
        if (sh.place === 'indoor' && cur.outdoor) inp.room = roomFromEnv('living');
        renderPicks(); renderForm(); generate();
      };
      ps.appendChild(b);
    });
    const MOODS = [['all', 'Tous'], ['lumineux', '☀️ Lumineux'], ['sombre', '🌙 Sombre'], ['coloré', '🎨 Coloré'], ['naturel', '🌿 Naturel'], ['pro', '🎬 Pro'], ['grand', '🏟️ Grands plateaux'], ['exterieur', '🌳 Extérieur']];
    const pm = $('#pMood', root); pm.innerHTML = '';
    MOODS.forEach(([k, t]) => { const n = k === 'all' ? ENVIRONMENTS.length : ENVIRONMENTS.filter((e) => (e.mood || []).includes(k)).length; const b = h(`<button class="mood ${moodF === k ? 'on' : ''}">${t} <em>${n}</em></button>`); b.onclick = () => { moodF = k; renderPicks(); }; pm.appendChild(b); });
    const st = $('#pStudio', root); st.innerHTML = '';
    ENVIRONMENTS.filter((e) => moodF === 'all' || (e.mood || []).includes(moodF) || inp.room.preset === e.id).forEach((e) => {
      const on = inp.room.preset === e.id;
      const back = e.back && e.back.color ? '#' + e.back.color.toString(16).padStart(6, '0') : e.back && e.back.tex === 'brick' ? '#b9715a' : '#' + (e.wall || 0xe9e2d6).toString(16).padStart(6, '0');
      const b = h(`<button class="studio-card ${on ? 'on' : ''}"><span class="thumb" style="--b:${back}"><img src="img/env-${e.id}.jpg" alt="" loading="lazy" onerror="this.remove()"></span><b>${esc(e.name)}</b><small>${e.outdoor ? 'Plein air' : `${fmt(e.L, 1)} × ${fmt(e.W, 1)} m`}</small></button>`);
      b.onclick = () => { inp.room = roomFromEnv(e.id); inp.scan = null; mark('room'); renderPicks(); renderForm(); generate(); };
      st.appendChild(b);
    });
    const envNow = ENVIRONMENTS.find((e) => e.id === inp.room.preset) || {};
    $('#pWeatherBox', root).style.display = envNow.outdoor ? '' : 'none';
    const pw = $('#pWeather', root); pw.innerHTML = '';
    WEATHERS.forEach((w) => {
      const b = h(`<button class="shoot wx ${inp.weather === w.id ? 'on' : ''}"><span class="si">${icon(w.icon)}</span><span class="sn">${esc(w.name)}</span><span class="pp"><em>${w.k} K</em></span></button>`);
      b.onclick = () => { inp.weather = w.id; mark('weather'); renderPicks(); generate(); };
      pw.appendChild(b);
    });
  }
  function renderLive() {
    const P = plan, L = P.lens, c = P.cam;
    const host = $('#plan3d', root);
    if (!V) {
      V = mountViewport(host, { env: P.layout.env, pose: P.layout.people[0].pose });
      $('#open3d', root).onclick = () => { host.classList.add('fs'); document.body.classList.add('noscroll'); V.studio.resize(); };
      $('#open4', root).onclick = () => { host.classList.add('fs'); document.body.classList.add('noscroll'); V.studio.resize(); V.studio.setView('quad'); };
      $('#close3d', root).onclick = () => { host.classList.remove('fs'); document.body.classList.remove('noscroll'); V.studio.resize(); };
    }
    V.setGear(c, P.mode, L ? L.lens : null, L ? L.f : 24);
    V.studio.applyPlan(P.layout);
    V.setGear(c, P.mode, L ? L.lens : null, L ? L.f : 24);
    V.studio.setAmbient(P.layout.ambient);
    V.studio.setView('orbit');
    renderSwitcher(P);
    $('#kpis', root).innerHTML = [[icon('lens'), L ? `${L.f} mm` : '—', L ? `éq. ${fmt(L.eq, 0)} mm` : 'focale'], [icon('dof'), L ? `f/${fmt(L.N, 1)}` : '—', 'ouverture'], [icon('camera'), fmtM(P.D), 'caméra → personnes'], [icon('light'), String(P.light.list.length), 'sources'], [icon('mic'), P.audio.layout.filter((m) => m.type !== 'recorder').length || '—', 'micros'], ...(P.nc > 1 ? [[icon('camera'), String(P.layout.cameras.length), 'caméras']] : []), ...(P.expo ? [[icon('sun'), esc(P.expo.rows[0].v.replace('≈ ', '')), P.expo.rows[0].k === 'Filtre ND' ? 'filtre ND' : 'ISO']] : [])].map(([i, v, l]) => `<div class="kpi">${i}<b>${v}</b><small>${l}</small></div>`).join('');
    const act = $('#actions', root); act.innerHTML = '';
    P.actions.forEach((a, i) => {
      const li = h(`<li><span class="n">${i + 1}</span><div><b>${esc(a.t)}</b><p>${esc(a.d)}</p></div>${a.focus ? `<button class="ibtn" title="Montrer en 3D">${icon('eye')}</button>` : ''}</li>`);
      const fb = $('button', li); if (fb) fb.onclick = () => focus(a.focus);
      act.appendChild(li);
    });
    renderPilot(P);
    renderRoadmap($('#road', root), P, inp, { onFocus: (k) => focus(k), onScan: openScan, onCheck: openCheck });
    $('#amb', root).innerHTML = `<h3>${icon('spark')} Ambiance du décor</h3><div class="amb-grid">${P.ambiance.items.map((x) => `<div class="amb">${icon(x.icon)}<div><b>${esc(x.t)}</b><p>${esc(x.d)}</p></div></div>`).join('')}</div>`;
  }
  /** L'IA regarde la pièce (photos / vidéo) et adapte toute l'installation */
  function openScan() {
    const box = $('#scanBox', root); box.style.display = '';
    mountRoomScan(box, { inp, onApply: (r) => {
      inp.scan = r;
      const base = roomFromEnv(r.decor || inp.room.preset || 'living');
      inp.room = { ...base, width: r.width || base.width, depth: r.depth || base.depth, height: r.height || base.height, window: r.window || base.window };
      mark('room'); persist(); renderPicks(); renderForm(); generate();
      toast('Votre pièce est appliquée : 3D, distances et plan recalculés.');
    } });
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function openCheck() {
    const box = $('#checkBox', root); box.style.display = '';
    mountSetupCheck(box, plan);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  /** Pilote : réglages exacts façon écran de caméra + objectif idéal + flou d'arrière-plan */
  function renderPilot(P) {
    const el = $('#pilot', root); if (!el) return;
    const g = (k) => (P.settings.rows.find((r) => r.k === k) || {}).v || '—';
    const L = P.lens;
    const lcd = [
      ['MODE', 'M', 'Manuel (vidéo)'], ['RÉS.', String(g('Résolution')).replace(/ UHD.*| HD.*/, ''), ''], ['IPS', String(g('Fréquence d\'images')).replace(' i/s', 'p'), ''],
      ['VITESSE', P.settings.shutterTxt.replace(' s', '').replace(/ \(.*\)/, ''), ''], ['OUVERT.', L ? `f/${fmt(L.N, 1)}` : '—', ''], ['ISO', String(g('ISO')).split(' ')[0], ''],
      ['BALANCE', `${P.settings.kelvin}K`, ''], ['PROFIL', P.settings.profileName.replace('Style d\'image ', ''), ''], ['AF', /œil|yeux/i.test(g('Autofocus')) ? 'Œil' : 'Continu', ''],
      ['FOCALE', L ? `${L.f}mm` : '—', ''], ['ND', /Pas/.test(g('Filtre ND')) ? 'Non' : String(g('Filtre ND')).replace('≈ ', '').split(' (')[0], ''], ['SON', 'Manuel', ''],
    ];
    const A = P.advisor || { picks: [], guide: { real: [0, 0], eq: [0, 0] } };
    const bk = P.bokeh;
    const pct = bk ? Math.min(100, (bk.now / 2.5) * 100) : 0;
    el.innerHTML = `
      <div class="card lcd-card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${icon('camera')} Réglez exactement ceci</h3><small>${esc(P.cam.name)}${L ? ' · ' + esc(L.lens.name) : ''}</small></div>
        <div class="lcd">${lcd.map(([k, v], i) => `<div class="lcd-c" style="animation-delay:${i * 0.04}s"><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
        <p class="lcd-tip">Dans cet ordre : <b>mode M</b>, puis résolution et images/s, vitesse, ouverture, ISO en dernier. Touchez « 3. Réglages » plus bas pour savoir où trouver chaque menu.</p></div>
      <div class="card adv-card"><h3 style="margin:0 0 4px">${icon('lens')} L'objectif idéal</h3>
        <p class="adv-guide">Pour <b>${esc(P.vt.name.toLowerCase())}</b> sur votre capteur : <span class="fpill">${A.guide.real[0]}–${A.guide.real[1]} mm</span> <small>(${A.guide.eq[0]}–${A.guide.eq[1]} mm en équivalent plein format)</small>. ${esc(A.guide.why)}</p>
        <div class="adv-picks">${A.picks.map((p) => `<div class="adv-pick ${p.tag}"><span class="adv-tag">${esc(p.title)}</span><b>${esc(p.r.lens.name)}</b><div class="adv-meta"><span>${p.r.f} mm</span><span>f/${fmt(p.r.Nmax, 1)} max</span><span>≈ ${p.r.lens.price} €</span><span>flou ${esc(blurLabel(p.r.blurOpen).toLowerCase())}</span></div><p>${esc(p.why)}</p>${L && L.lens.id === p.r.lens.id ? '<span class="badge tq">Sélectionné</span>' : `<button class="btn sm" data-uselens="${p.r.lens.id}">Utiliser cet objectif</button>`}</div>`).join('') || '<p>Aucun objectif compatible dans le catalogue.</p>'}</div>
        <small class="mc-foot">Choisi parmi ${A.count || 0} objectifs ${esc(P.cam.mount)} du catalogue. Prix neufs indicatifs.</small></div>
      ${bk ? `<div class="card bk-card"><h3 style="margin:0 0 6px">${icon('eye')} Flou d'arrière-plan (bokeh)</h3>
        <div class="bk-gauge"><div class="bk-bar"><i style="width:${100 - pct}%"></i></div><div class="bk-lbl"><b>${esc(bk.label)}</b><small>${fmt(bk.now, 2)} % de la largeur de l'image</small></div></div>
        <div class="bk-scale"><span>Léger</span><span>Moyen</span><span>Fort</span><span>Très fort</span></div>
        <h4 class="sub">Pour un fond plus flou</h4><ul class="bk-tips">${bk.tips.map((t) => `<li><b>${esc(t.t)}</b>${t.p ? ` <span class="bk-gain">→ ${esc(blurLabel(t.p).toLowerCase())} (${fmt(t.p, 1)} %)</span>` : ''}<br><small>${esc(t.d)}</small></li>`).join('')}</ul>
        ${inp.render !== 'cinema' ? '<button class="btn sm pri" id="goCine">🎬 Passer en style Cinéma</button>' : ''}</div>` : ''}`;
    el.querySelectorAll('[data-uselens]').forEach((b) => (b.onclick = () => { inp.lensMode = 'mine'; inp.lenses = [b.dataset.uselens]; mark('lenses'); renderPicks(); renderForm(); generate(); toast('Objectif choisi : tout est recalculé'); }));
    const gc = $('#goCine', el); if (gc) gc.onclick = () => { inp.render = 'cinema'; mark('render'); renderPicks(); renderForm(); generate(); };
  }
  /** Régie : boutons A/B/C/D au-dessus des vignettes, pour choisir la caméra affichée */
  function renderSwitcher(P) {
    const host = $('#plan3d', root);
    let bar = $('.camswitch', host);
    const cams = P.layout.cameras || [];
    if (cams.length < 2) { bar && bar.remove(); return; }
    if (!bar) { bar = h('<div class="camswitch"></div>'); host.appendChild(bar); }
    const S = V.studio;
    const draw = () => {
      const act = S.rigs.indexOf(S.rig);
      bar.innerHTML = `<span class="cs-t">Caméras</span>` + cams.map((c, i) => `<button class="${i === act ? 'on' : ''}" data-i="${i}" style="--c:${c.color}"><b>${c.id}</b><small>${esc(c.role)}</small></button>`).join('') + `<button class="cs-cam" data-v="camera" title="Voir l'image de la caméra choisie en grand">${icon('eye')}Voir son image</button>`;
    };
    draw();
    bar.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) { S.setView(S.main === 'camera' ? 'orbit' : 'camera'); return; } S.selectCam(+b.dataset.i); draw(); };
    if (!S._csBound) { S._csBound = true; S.on('camselect', () => { const b = $('.camswitch', host); if (b) [...b.querySelectorAll('button[data-i]')].forEach((x, i) => x.classList.toggle('on', i === S.rigs.indexOf(S.rig))); }); }
  }
  function focus(k) {
    const S = V.studio; let o = null;
    if (k === 'people') o = S.people[0].anchor; else if (k === 'camera') o = S.rigs[0].group; else if (k && k.startsWith('cam') && k.length === 4) { const i = S.rigs.findIndex((r) => r.id === k[3]); if (i >= 0) { S.selectCam(i); o = S.rigs[i].group; } } else if (k && k.startsWith('light')) o = S.lights[+k.slice(5)]?.group;
    else if (k === 'mics') o = S.mics[0]?.obj; else if (k === 'decor') o = S.furniture.find((f) => f.userData.type === 'lamp') || S.furniture[0];
    if (o) { S.focusOn(o, k === 'decor' ? 3 : 2); $('#plan3d', root).scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }

  // ------------------------------------------------------------------ résultat
  let genT = 0;
  function generate() {
    persist();
    plan = buildPlan({ ...inp, level: state.level }, state.level);
    renderLive();
    renderResult();
  }
  function renderResult() {
    const P = plan, L = P.lens, c = P.cam, r = $('#result', root);
    const adv = detail === 'avance';
    const sec = (n, t, body, id = '') => `<section class="card fsec" ${id ? `id="${id}"` : ''}><h3><i class="num">${n}</i>${t}</h3>${body}</section>`;
    const conn = P.audio.conn.map((x) => `<li class="${x.ok ? 'ok' : 'ko'}">${icon(x.ok ? 'check' : 'warn')}<span>${esc(x.txt)}</span></li>`).join('');
    const whyRows = P.why.map((w) => `<tr><td><b>${w.f} mm</b> <small>éq. ${fmt(w.eq, 0)}</small></td><td>${w.ok ? '<span class="badge ok">possible</span>' : '<span class="badge bad">non</span>'}</td><td>${esc(w.verdict)}</td></tr>`).join('');
    r.innerHTML = `
    <div class="result-head">
      <div><span class="eyebrow">Fiche de configuration</span><h2 class="disp" style="font-size:26px">${esc(P.vt.name)} · ${P.n} personne${P.n > 1 ? 's' : ''}</h2><p style="margin:4px 0 0">${esc(c.brand)} ${esc(c.name)}${L ? ` · ${esc(L.lens.name)}` : ''} · ${esc(P.outdoor ? 'Extérieur' : `pièce ${fmt(P.depth, 1)} × ${fmt(P.width, 1)} m`)}</p></div>
      <div class="row">${segmented([{ id: 'simple', label: 'Mode débutant' }, { id: 'avance', label: 'Mode avancé' }], detail, (v) => { detail = v; renderResult(); }).outerHTML}</div>
    </div>
    <div class="row actions"><button class="btn pri" id="see3d">${icon('cube')}Visualiser mon installation en 3D</button><button class="btn" id="edit">${icon('edit')}Modifier la configuration</button><button class="btn" id="howto">${icon('camera')}Afficher les instructions pour régler mon appareil</button></div>
    <div id="howtoBox"></div>
    ${P.questions.length ? `<div class="card qbox"><h3>${icon('info')} Précisions utiles</h3>${P.questions.map((q) => `<div class="q"><p>${esc(q.text)}</p><div class="chips">${q.options.map((o, i) => `<button class="chip" data-q="${q.id}" data-i="${i}">${esc(o.label)}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
    ${P.hypotheses.length ? `<div class="note" style="margin-top:12px">${icon('info')}<div><b>Hypothèses retenues</b><ul class="dots" style="margin-top:4px">${P.hypotheses.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
    ${P.warnings.length ? `<div class="note warn" style="margin-top:10px">${icon('warn')}<div><b>Points d'attention</b><ul class="dots" style="margin-top:4px">${P.warnings.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
    <div class="fiche">
    ${sec(1, 'Matériel recommandé', `<ul class="dots">${P.materials.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`)}
    ${sec(2, 'Objectif recommandé', L ? `<div class="big-val">${esc(L.lens.name)} <span>à ${L.f} mm · f/${fmt(L.N, 1)}</span></div>
      <p>Pour cadrer ${P.n > 1 ? `${P.n} personnes (${fmtM(P.reqWidth)} de large)` : `une personne en ${P.vt.frameH > 1.1 ? 'plan taille' : 'plan poitrine'} (${fmtM(P.reqWidth)} de large)`} à <b>${fmtM(L.D)}</b>, il faut un champ horizontal de <b>${fmt(L.hf, 0)}°</b> : <b>${L.f} mm</b> sur votre capteur, soit l'équivalent d'un <b>${fmt(L.eq, 0)} mm</b> en plein format${L.eff.crop > 1.05 ? ` (facteur de recadrage total ${fmt(L.eff.crop, 2)}×)` : ''}.</p>
      ${L.notes.length ? `<ul class="dots">${L.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <p>${P.n > 1 ? `f/${fmt(L.N, 1)} garde ${fmtM(L.z.total)} de netteté autour du point de mise au point : les visages, répartis sur environ ${fmtM(P.spread)} de profondeur, restent nets.` : `f/${fmt(L.N, 1)} : zone nette de ${fmtM(L.z.total)}, ${L.N <= 2.8 ? 'le fond se détache en douceur.' : 'confortable si la personne bouge.'}`}</p>
      ${adv ? `<h4 class="sub">Pourquoi pas une autre focale ?</h4><div class="tw"><table class="t"><thead><tr><th>Focale</th><th>Dans cette pièce</th><th>Explication</th></tr></thead><tbody>${whyRows}</tbody></table></div>
      <h4 class="sub">Tous les objectifs évalués</h4><div class="tw"><table class="t"><thead><tr><th>Objectif</th><th>Réglage</th><th>Distance</th><th>Verdict</th></tr></thead><tbody>${P.lensResults.slice(0, 8).map((x) => `<tr><td><b>${esc(x.lens.name)}</b></td><td class="mono">${x.f} mm · f/${fmt(x.N, 1)} · éq. ${fmt(x.eq, 0)}</td><td class="mono">${fmtM(x.D)}</td><td>${x.status === 'tight' ? '<span class="badge bad">trop serré</span>' : x.status === 'wide' ? '<span class="badge soon">trop large</span>' : x === L ? '<span class="badge ok">retenu</span>' : '<span class="badge">possible</span>'} <small>${esc(x.notes.join(' '))}</small></td></tr>`).join('')}${P.incompatible.map((x) => `<tr><td><b>${esc(x.lens.name)}</b></td><td colspan="2">—</td><td><span class="badge bad">incompatible</span> <small>${esc(x.why)}</small></td></tr>`).join('')}</tbody></table></div>` : `<p><small>Passez en mode avancé pour voir pourquoi les autres focales (16, 24, 35, 50, 85 mm) conviennent ou non à votre pièce.</small></p>`}
      <div class="row"><button class="btn sm" id="useLens">${icon('check')}Utiliser cet objectif dans l'application</button></div>` : '<p>Aucun objectif compatible.</p>')}
    ${sec(3, 'Réglages de la caméra', `<div class="tw"><table class="t settings"><tbody>${P.settings.rows.map((x) => `<tr><td><b>${esc(x.k)}</b></td><td class="val">${esc(x.v)}</td><td>${esc(x.s)}${adv ? `<div class="adv">${esc(x.a)}</div>` : ''}${x.k === 'Filtre ND' ? ' <a href="#image" class="ndlink">Comprendre le filtre ND en animation →</a>' : ''}</td></tr>`).join('')}</tbody></table></div>`)}
    ${sec(4, 'Positions des personnes', `<ul class="dots">${P.layout.people.map((p, i) => `<li>Personne ${i + 1} : ${esc(POSES.find((x) => x.id === p.pose)?.name || p.pose)}${P.n > 1 ? `, ${p.x < -0.05 ? 'à gauche' : p.x > 0.05 ? 'à droite' : 'au centre'} de l'image` : ''}${Math.abs(p.ry) > 0.3 ? ', tournée de trois quarts' : ', face caméra'}.</li>`).join('')}<li>${P.outdoor ? 'Personnes à l\'ombre légère ou dos au soleil direct.' : `À ${fmtM(P.layout.people[0].z + P.depth / 2)} du mur du fond : le fond se détache et reste moins éclairé.`}</li></ul>`)}
    ${sec(5, 'Placement de la caméra', `<p>Caméra sur trépied à <b>${fmtM(P.D)}</b> des personnes, objectif à <b>${fmtM(P.layout.camera.h)}</b> du sol (hauteur des yeux), centrée sur le groupe.${P.vertical === 'camera' ? ' Caméra tournée à 90° pour la vidéo verticale.' : ''}</p><div class="row" style="margin-top:8px"><button class="btn sm" id="toStudio">${icon('cube')}Ouvrir dans le studio pour modifier à la main</button><small>Vue « Caméra » : le cadrage réel obtenu avec ${L ? `${L.f} mm` : 'cette focale'}.</small></div>`, 'sec5')}
    ${P.multicam ? sec('🎥', `Vos ${P.layout.cameras.length} caméras`, multicamHTML(P), 'secMc') : ''}
    ${sec(6, 'Placement des lumières', `${P.light.list.length ? `<div class="tw"><table class="t"><thead><tr><th>Rôle</th><th>Source</th><th>Position</th><th>Hauteur</th><th>Intensité</th><th>Température</th><th>Exemple de matériel</th></tr></thead><tbody>${P.light.list.map((l) => `<tr><td><b>${esc(l.roleName)}</b>${l.target >= 0 ? ` <small>(personne ${l.target + 1})</small>` : ''}</td><td>${esc(l.typeName)}</td><td>${Math.abs(Math.round(l.az))}° ${l.az < -1 ? 'à gauche' : l.az > 1 ? 'à droite' : 'dans l\'axe'}${Math.abs(l.az) > 120 ? ' (derrière)' : ''}, ${fmtM(l.dist)}</td><td>${fmtM(l.h)}</td><td>${l.pct} % au départ</td><td>${l.k} K</td><td><small>${esc(gearForRole(l.role, P.n) || l.typeName)}</small></td></tr>`).join('')}</tbody></table></div>` : ''}<ul class="dots">${P.light.list.map((l) => `<li>${esc(l.why)}</li>`).join('')}${P.light.why.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${adv ? '<p class="adv">Angles mesurés depuis l\'axe caméra–personnes, vus de derrière la caméra. Intensité : point de départ à ajuster en regardant les zébras. Rapport key/fill ≈ 2:1 en rendu naturel, 3–4:1 en rendu cinéma.</p>' : ''}`)}
    ${sec(7, 'Placement des microphones', `<p><b>${esc(P.audio.solution)}</b></p><ul class="dots">${P.audio.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4 class="sub">Vérification des connexions</h4><ul class="conn">${conn}</ul>`)}
    ${sec(8, 'Distances recommandées', `<div class="tw"><table class="t"><tbody>${P.distances.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="mono"><b>${esc(b)}</b></td></tr>`).join('')}</tbody></table></div>`)}
    ${sec(9, 'Réglages audio', `<ul class="dots">${P.audio.levels.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)}
    ${sec(10, 'Checklist avant tournage', `<div id="ck"></div>`)}
    </div>
    <div class="card" id="aiq" style="margin-top:14px;display:none"><h3>${icon('wand')} Poser une question à l'assistant IA</h3><p style="font-size:13px">L'IA explique et reformule la fiche ci-dessus. Les valeurs restent celles calculées par le moteur.</p><div class="row" style="flex-wrap:nowrap"><input type="text" id="aiQ" placeholder="Ex. : pourquoi pas un 50 mm ? Comment éviter les reflets sur mes lunettes ?"><button class="btn pri" id="aiAsk">${icon('send')}Demander</button></div><div id="aiA" class="ai-answer"></div></div>`;
    // segment interactif (outerHTML a perdu les écouteurs)
    $$('.result-head .seg button', r).forEach((b, i) => (b.onclick = () => { detail = i ? 'avance' : 'simple'; renderResult(); }));
    $$('[data-q]', r).forEach((b) => (b.onclick = () => { const q = P.questions.find((x) => x.id === b.dataset.q); const o = q.options[+b.dataset.i]; Object.assign(inp, o.patch); mark(q.id); renderForm(); generate(); }));
    $('#edit', r).onclick = () => { $('#refine', root).open = true; $('#refine', root).scrollIntoView({ behavior: 'smooth' }); };
    $('#howto', r).onclick = () => {
      const box = $('#howtoBox', r);
      if (box.innerHTML) { box.innerHTML = ''; return; }
      box.innerHTML = `<div class="card" style="margin-top:12px"><h3>${icon('camera')} Régler votre ${esc(c.brand)} ${esc(c.name)}, étape par étape</h3><ol class="howto">${deviceInstructions(P).map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol><p style="font-size:12px;margin:8px 0 0">${icon('info')} Les intitulés de menu sont indicatifs : ils varient selon le modèle et la version du firmware. <a href="#camera-${c.id}">Fiche de la caméra →</a></p></div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const lensBtn = $('#useLens', r); if (lensBtn) lensBtn.onclick = () => { setLens(L.lens.id); state.focal = L.f; state.aperture = L.N; save(); toast('Objectif actif mis à jour.'); };
    $$('.ndlink', r).forEach((a) => (a.onclick = () => { window.__goNd = true; }));
    $$('[data-cam]', r).forEach((b) => (b.onclick = () => focus('cam' + b.dataset.cam)));
    if (P.multicam && $('#tutoMc', r)) mountMulticamTuto($('#tutoMc', r), P);
    const sv = state.checks.assist || (state.checks.assist = {});
    P.checklist.forEach((t, i) => { const row = h(`<label class="chk ${sv[t] ? 'done' : ''}"><input type="checkbox" ${sv[t] ? 'checked' : ''}><span>${esc(t)}</span></label>`); $('input', row).onchange = (e) => { sv[t] = e.target.checked; row.classList.toggle('done', e.target.checked); save(); }; $('#ck', r).appendChild(row); });
    const host = $('#plan3d', root);
    $('#see3d', r).onclick = () => { host.classList.add('fs'); document.body.classList.add('noscroll'); V.studio.resize(); V.studio.setView('orbit'); };
    $('#toStudio', r).onclick = () => { state.pendingPlan = { layout: P.layout, camId: c.id, lensId: L ? L.lens.id : null, modeRes: P.mode.res, focal: L ? L.f : null, N: L ? L.N : null }; if (L) setLens(L.lens.id); location.hash = '#studio'; };
    // IA
    if (aiSample) { $('#aiq', r).style.display = ''; $('#aiAsk', r).onclick = () => askAI(); $('#aiQ', r).onkeydown = (e) => { if (e.key === 'Enter') askAI(); }; }
    $$('[data-q]', r).forEach((b) => b.addEventListener('click', () => renderPicks()));
  }
  function multicamHTML(P) {
    const M = P.multicam;
    const cards = M.cards.map((c) => `<div class="mc-cam" style="--c:${c.color}"><div class="mc-h"><span class="mc-id">${c.id}</span><div><b>${esc(c.role)}</b><small>${esc(c.framing)}</small></div><button class="ibtn" data-cam="${c.id}" title="Voir en 3D">${icon('eye')}</button></div>
      <ul class="mc-facts"><li>📍 ${c.id === 'A' ? `En face, à ${fmtM(P.D)}` : `À ${fmtM(c.dist)} ${c.aim >= 0 ? `de la personne ${c.aim + 1}` : 'du groupe'}, ${Math.round(c.angle)}° sur le côté`}</li><li>📏 Hauteur : ${fmtM(c.h)} (hauteur des yeux${c.h > (P.layout.camera.h + 0.3) ? ', un peu au-dessus' : ''})</li><li>🔭 ${c.lensName ? esc(c.lensName) + ' · ' : ''}${c.focal} mm</li></ul>
      <ul class="dots">${c.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
    return `<p>Chaque caméra a un rôle. Le carré de couleur est le même que dans la 3D : touchez 👁 pour la voir.</p><div class="mc-grid">${cards}</div>
      <h4 class="sub">Les mêmes réglages sur toutes les caméras</h4><div class="tw"><table class="t"><tbody>${M.same.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="mono"><b>${esc(b)}</b></td></tr>`).join('')}</tbody></table></div>
      <h4 class="sub">Les 5 règles d'or</h4><div class="amb-grid">${M.rules.map((x) => `<div class="amb">${icon(x.icon)}<div><b>${esc(x.t)}</b><p>${esc(x.d)}</p></div></div>`).join('')}</div>
      <div id="tutoMc" style="margin-top:14px"></div>`;
  }
  async function aiSummary() {
    const out = $('#aiSumOut', root); out.textContent = 'Rédaction…';
    try { await aiSample(explainPrompt(plan, 'Résume en 5 étapes simples et chaleureuses ce que je dois faire pour installer ce tournage, dans l\'ordre, en reprenant les chiffres calculés.', state.level), { cache: false, onText: ({ text }) => { out.textContent = text; } }); }
    catch (e) { out.textContent = 'L\'IA n\'est pas disponible pour le moment : le plan ci-dessus reste valable.'; }
  }
  let aiCtl = null;
  async function askAI() {
    const q = $('#aiQ', root).value.trim(); if (!q || !aiSample) return;
    const out = $('#aiA', root); out.textContent = 'Réflexion…';
    if (aiCtl) aiCtl.abort(); aiCtl = new AbortController();
    try {
      await aiSample(explainPrompt(plan, q, state.level), { signal: aiCtl.signal, cache: false, onText: ({ text }) => { out.textContent = text; } });
    } catch (e) { out.textContent = e && e.code === 'rate_limited' ? 'Trop de demandes, réessayez dans un instant.' : 'L\'assistant IA n\'est pas disponible pour le moment.'; }
  }

  initAI().then(() => { if (aiSample) { const b = $('#aiSum', root); b.style.display = ''; b.onclick = aiSummary; $('#coachBadge', root).textContent = 'Automatique + IA'; } });
  if (window.__shoot) {
    const sh = SHOOTS.find((x) => x.id === window.__shoot); window.__shoot = null;
    if (sh) {
      Object.assign(inp, { type: sh.type, people: sh.people, arrangement: sh.arrangement, pose: sh.pose, table: !!sh.table }); ['type', 'people', 'arrangement', 'pose'].forEach(mark);
      const cur = ENVIRONMENTS.find((e) => e.id === inp.room.preset) || {};
      if (sh.place === 'outdoor' && !cur.outdoor) inp.room = roomFromEnv('street');
      if (sh.place !== 'outdoor' && cur.outdoor) inp.room = roomFromEnv('living');
    }
  }
  renderPicks();
  renderForm();
  generate();
  $('#openScan', root).onclick = openScan;
  if (window.__scan) { window.__scan = false; setTimeout(openScan, 500); }
  ctx.setTitle('Assistant de réalisation', 'Choisissez, l\'assistant installe tout');
}

// ------------------------------------------------------------------ IA : prompts et validation
function aiPrompt(text) {
  return `Tu extrais des informations d'une description de tournage vidéo écrite en français. Réponds UNIQUEMENT par un objet JSON, sans texte autour. Omets toute clé non mentionnée explicitement.
Clés possibles :
- "type": un de ${VIDEO_TYPES.map((v) => `"${v.id}"`).join(', ')}
- "people": 1, 2 ou 3
- "arrangement": "side" (côte à côte), "facing" (face à face), "arc" (autour d'une table)
- "pose": "chair", "sofa", "stool", "standing"
- "room": { "preset": un de ${ENVIRONMENTS.map((e) => `"${e.id}"`).join(', ')}, "depth": mètres, "width": mètres, "window": "none"|"left"|"right"|"behind-camera"|"behind-people" }
- "camera": un de ${CAMERAS.map((c) => `"${c.id}"`).join(', ')}
- "focals": liste de [focale_min, focale_max] en mm des objectifs cités
- "lights": { "softbox": n, "panel": n, "led": n, "ring": 0|1, "reflector": n }
- "mics": { "wireless": nombre d'émetteurs, "lav": n, "shotgun": n, "dynamic": n, "condenser": n, "usb": n, "recorderInputs": 0|2|4|6 }
- "render": "naturel"|"cinema"|"log"
- "publication": "yt4k"|"yt1080"|"vertical"|"both"
Description : """${text.slice(0, 1200)}"""`;
}
function sanitizeAI(res, inp) {
  const patch = {}, found = [];
  if (!res || typeof res !== 'object') return { patch, found };
  const inSet = (v, arr) => arr.includes(v);
  if (inSet(res.type, VIDEO_TYPES.map((v) => v.id))) { patch.type = res.type; found.push('type'); }
  if ([1, 2, 3, 4].includes(+res.people)) { patch.people = +res.people; found.push('people'); }
  if (inSet(res.arrangement, ['side', 'facing', 'arc'])) { patch.arrangement = res.arrangement; found.push('arrangement'); }
  if (inSet(res.pose, ['chair', 'sofa', 'stool', 'standing'])) { patch.pose = res.pose; found.push('pose'); }
  if (res.room && typeof res.room === 'object') {
    const r = { ...inp.room }; let ok = false;
    if (ENVIRONMENTS.find((e) => e.id === res.room.preset)) { Object.assign(r, roomFromEnv(res.room.preset)); ok = true; }
    for (const k of ['depth', 'width']) if (+res.room[k] >= 2 && +res.room[k] <= 25) { r[k] = +res.room[k]; ok = true; }
    if (inSet(res.room.window, WINDOWS.map((w) => w.id))) r.window = res.room.window;
    if (ok) { patch.room = r; found.push('room'); }
  }
  if (CAMERAS.find((c) => c.id === res.camera)) { patch.camId = res.camera; found.push('camera'); }
  if (Array.isArray(res.focals) && res.focals.length) { patch._focals = res.focals.filter((f) => Array.isArray(f) && f.length === 2 && f.every((x) => +x > 5 && +x < 900)).map((f) => [+f[0], +f[1]]); if (patch._focals.length) found.push('lenses'); else delete patch._focals; }
  const num = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
  if (res.lights && typeof res.lights === 'object') { patch.lights = { softbox: num(res.lights.softbox, 4), panel: num(res.lights.panel, 4), led: num(res.lights.led, 4), ring: num(res.lights.ring, 1), reflector: num(res.lights.reflector, 4) }; found.push('lights'); }
  if (res.mics && typeof res.mics === 'object') { const m = res.mics; patch.mics = { ...inp.mics, wireless: num(m.wireless, 4), lav: num(m.lav, 3), shotgun: num(m.shotgun, 2), dynamic: num(m.dynamic, 3), condenser: num(m.condenser, 3), usb: num(m.usb, 2), recorderInputs: [0, 2, 4, 6].includes(+m.recorderInputs) ? +m.recorderInputs : inp.mics.recorderInputs }; found.push('mics'); }
  if (inSet(res.render, ['naturel', 'cinema', 'log'])) { patch.render = res.render; found.push('render'); }
  if (inSet(res.publication, ['yt4k', 'yt1080', 'vertical', 'both'])) { patch.publication = res.publication; found.push('publication'); }
  return { patch, found };
}
function explainPrompt(P, q, level) {
  const L = P.lens;
  const summary = {
    video: P.vt.name, personnes: P.n, disposition: P.arrangement, piece: P.outdoor ? 'extérieur' : `${P.depth} m × ${P.width} m`,
    camera: `${P.cam.brand} ${P.cam.name}`, capteur: P.cam.sensor, profils_disponibles: P.cam.profiles, codecs: P.cam.codecs,
    objectif: L ? { nom: L.lens.name, focale_mm: L.f, equivalent_24x36: Math.round(L.eq), ouverture: L.N, distance_m: Math.round(L.D * 100) / 100, champ_horizontal_deg: Math.round(L.hf) } : null,
    autres_focales: P.why.map((w) => `${w.f} mm : ${w.verdict}`), reglages: P.settings.rows.map((r) => `${r.k} : ${r.v}`),
    lumieres: P.light.list.map((l) => `${l.roleName} ${l.typeName} ${Math.round(l.az)}° ${l.dist.toFixed(1)} m h ${l.h} m ${l.pct}%`), audio: P.audio.solution, connexions: P.audio.conn.map((c) => c.txt),
    hypotheses: P.hypotheses, alertes: P.warnings,
  };
  return `Tu es l'assistant pédagogique de l'application « Rec Studio ». Un utilisateur de niveau ${level} pose une question sur la configuration de tournage calculée ci-dessous par le moteur de l'application.
Règles : réponds en français, simplement, en 120 mots maximum. Appuie-toi uniquement sur ces données et sur des principes généraux d'optique, d'éclairage et de prise de son. Ne modifie pas les valeurs calculées et n'invente aucune caractéristique du matériel (ISO, profils, codecs) : si l'information manque, dis-le et conseille de vérifier la notice du fabricant.
Configuration : ${JSON.stringify(summary)}
Question : ${q}`;
}
