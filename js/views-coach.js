// =============================================================================
// COACH REC — l'agent qui pose les questions, puis donne une fiche exacte :
// température (K), puissance des lampes (%), distances, hauteurs, angles,
// réglages caméra. Parcours Débutant → Semi-débutant → Confirmé → Pro.
// Les chiffres viennent du moteur coach.js (aucune IA dans les calculs).
// L'IA (Claude, si disponible) sert seulement à comprendre une phrase et à
// répondre aux questions en s'appuyant sur la fiche calculée.
// =============================================================================
import { CAMERAS, LENSES } from './data.js';
import { state, save, h, $, $$, esc, icon, toast } from './ui.js';
import { coachPlan, planText, parseSituation, searchKB, defaultAnswers, cameraFacts, modsFor, STYLES } from './coach.js';
import { LAMPS, lampById, modById, OUTDOOR, WINDOWS_C, SKIN, LEVELS, MISSIONS, KB } from './coach-data.js';
import { SETUPS } from './setups.js';
import { schemaSVG } from './views-setups.js';

let AI = null, DICT = null, aiTried = false;
async function initAI() {
  if (aiTried) return; aiTried = true;
  try { if (globalThis.claude && claude.use) { AI = await claude.use('sample'); try { DICT = await claude.use('dictation'); } catch (_) { DICT = null; } } } catch (_) { AI = null; }
}
const LVL_FROM_GLOBAL = { 'Débutant': 1, 'Intermédiaire': 2, 'Avancé': 3 };
const LVL_TO_GLOBAL = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé', 4: 'Avancé' };
function getC() {
  state.coach = state.coach || {};
  const C = state.coach;
  if (!C.A) C.A = defaultAnswers(state.camId);
  C.A = { ...defaultAnswers(state.camId), ...C.A };
  if (!C.done) C.done = {};
  if (!C.lvl) C.lvl = LVL_FROM_GLOBAL[state.level] || 1;
  if (!C.mis) C.mis = {};
  if (!C.mchk) C.mchk = {};
  if (!C.steps) C.steps = {};
  return C;
}
const W_EMO = { soleil: '☀️', ombre: '🌳', nuageux: '☁️', sombre: '🌧️', golden: '🌅', bleue: '🌆', nuit: '🌙' };
const WIN_EMO = { none: '🌑', sun: '🌞', bright: '🪟', grey: '🌥️' };
const isCob = (id) => { const l = lampById(id); return l && l.kind === 'cob'; };
const POP_KEYS = ['sl60iibi', 'ml60iibi', 'ul60bi', 'sl150iiibi', 'am100ds', 'lp600r'];
const lampOpts = (exclude = []) => {
  const groups = {};
  LAMPS.forEach((l) => { if (exclude.includes(l.id)) return; (groups[l.brand] = groups[l.brand] || []).push(l); });
  return Object.entries(groups).map(([b, ls]) => `<optgroup label="${esc(b)}">${ls.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</optgroup>`).join('');
};

// ----------------------------------------------------------------- QUESTIONS
function questions(A, lvl) {
  const int = A.place === 'int', ext = !int;
  const F = cameraFacts(A);
  const adv = lvl < 3;
  return [
    { id: 'place', q: 'Tu filmes où ?', kid: 'Dedans ou dehors, la lumière n\'a rien à voir.', opts: [['int', '🏠 À l\'intérieur'], ['ext', '🌳 Dehors']] },
    { id: 'weather', when: ext, q: 'Quel temps fait-il ?', kid: 'Le Coach connaît la force de chaque lumière du ciel.', opts: OUTDOOR.map((o) => [o.id, `${W_EMO[o.id] || ''} ${o.name}`]) },
    { id: 'sunPos', when: ext && ['soleil', 'golden'].includes(A.weather), q: 'Où est le soleil par rapport à la personne filmée ?', kid: 'Le soleil dans le dos, c\'est le secret des pros dehors.', opts: [['derriere', '🔙 Dans son dos (conseillé)'], ['cote', '↔️ Sur le côté'], ['face', '😣 Dans son visage']] },
    { id: 'nd', when: ext && ['soleil', 'ombre', 'nuageux'].includes(A.weather) && A.cam !== 'phone', q: 'As-tu un filtre ND ?', kid: 'C\'est une « paire de lunettes de soleil » qu\'on visse sur l\'objectif.', opts: [['oui', '🕶️ Oui'], ['non', 'Non']] },
    { id: 'window', when: int, q: 'Y a-t-il une fenêtre ? Comment est la lumière dehors ?', kid: 'Une fenêtre, c\'est une énorme lampe gratuite.', opts: WINDOWS_C.map((w) => [w.id, `${WIN_EMO[w.id]} ${w.name}`]) },
    { id: 'house', when: int, q: 'Les lampes de la maison (plafonnier, lampes) restent allumées ?', kid: 'Elles sont orange et peuvent faire des bandes à l\'image.', opts: [['off', '💡 Non, je les éteins'], ['on', 'Oui, je les garde']] },
    { id: 'ambiance', when: int && A.window === 'none', q: 'Quelle ambiance veux-tu ?', kid: 'C\'est la couleur de la lumière : blanche ou dorée.', opts: [['neutre', '☀️ Neutre, comme en journée'], ['chaude', '🕯️ Chaude et cosy (soirée)']] },
    { id: 'room', when: int, q: 'Ta pièce est…', kid: 'Pour que les lampes tiennent dans la pièce.', opts: [['s', 'Petite (moins de 3 m de recul)'], ['m', 'Moyenne (3 à 5 m)'], ['l', 'Grande (plus de 5 m)']] },
    { id: 'people', q: 'Combien de personnes à l\'image ?', kid: 'Plus il y a de monde, plus la lumière doit être large.', opts: [[1, '🙂 1'], [2, '🙂🙂 2'], [3, '👨‍👩‍👧 3 ou plus']] },
    { id: 'style', q: 'Quel rendu veux-tu ?', kid: 'Doux = peu d\'ombre. Cinéma = plus d\'ombre et de mystère.', opts: Object.entries(STYLES).map(([k, s]) => [k, `${{ doux: '🌤️', pro: '🎙️', cine: '🎬', drama: '🖤' }[k]} ${s.name}`]) },
    { id: 'key', type: 'lamp', q: 'Quelle est ta lampe principale ?', kid: 'Celle qui éclaire le visage. Pas de lampe ? Pas grave !' },
    { id: 'customLux', type: 'lux', when: A.key === 'custom' || A.fill === 'custom' || A.back === 'custom', q: 'Combien de lux à 1 m indique la fiche de ta lampe ?', kid: 'Regarde sur la boîte ou le site : « lux @1m ».' },
    { id: 'mod', when: isCob(A.key), q: 'Qu\'y a-t-il devant ta lampe ?', kid: 'La softbox rend la lumière douce, mais elle en garde un peu pour elle.', opts: () => modsFor(lampById(A.key)).map((id) => [id, modById(id).name]) },
    { id: 'keySrc', when: int && A.window !== 'none' && A.key !== 'none', q: 'Qui éclaire le visage ?', kid: 'La fenêtre change avec les nuages. La lampe, elle, ne bouge pas.', opts: [['lampe', '💡 Ma lampe (stable)'], ['fenetre', '🪟 La fenêtre (naturel)']] },
    { id: 'fill', type: 'fill', q: 'Et de l\'autre côté du visage ?', kid: 'Pour que le côté sombre ne soit pas tout noir.' },
    { id: 'fillMod', when: isCob(A.fill), q: 'Devant la deuxième lampe ?', kid: 'Le même choix que pour la première.', opts: () => modsFor(lampById(A.fill)).map((id) => [id, modById(id).name]) },
    { id: 'back', type: 'back', q: 'Une lumière derrière la personne (contre-jour) ?', kid: 'Elle dessine un contour lumineux dans les cheveux.' },
    { id: 'cam', type: 'cam', q: 'Avec quoi filmes-tu ?', kid: 'Le Coach ne propose que des réglages que ta caméra possède.' },
    { id: 'profile', when: F.logOk, adv, q: 'Quel profil d\'image ?', kid: 'Standard = couleurs prêtes. Log = image grise à retoucher au montage.', opts: [['std', '🎨 Standard (couleurs prêtes)'], ['log', `🧪 ${F.logName || 'Log'} (à étalonner)`]] },
    { id: 'fps', adv, q: 'Combien d\'images par seconde ?', kid: '25 en Europe et en Afrique, 24 pour le cinéma, 50 pour ralentir.', opts: [[25, '25 i/s'], [24, '24 i/s (cinéma)'], [30, '30 i/s'], [50, '50 i/s (ralenti)']] },
    { id: 'hz', adv, q: 'Dans quelle partie du monde ?', kid: 'L\'électricité ne « clignote » pas à la même vitesse partout.', opts: [[50, 'Europe, Afrique, la plupart de l\'Asie (50 Hz)'], [60, 'Amérique du Nord, Brésil, Corée du Sud… (60 Hz)']] },
    { id: 'pose', adv, q: 'La personne est…', kid: 'Pour régler la hauteur des lampes.', opts: [['assis', '🪑 Assise'], ['debout', '🧍 Debout']] },
    { id: 'shot', adv, q: 'Quel cadrage ?', kid: 'Plan large = les lampes doivent être plus loin pour ne pas se voir.', opts: [['close', 'Gros plan (visage)'], ['medium', 'Plan poitrine'], ['wide', 'Plan large (corps entier)']] },
    { id: 'skin', adv, q: 'Teinte de peau principale ?', kid: 'Pour viser la bonne luminosité avec les zébras.', opts: Object.entries(SKIN).map(([k, s]) => [k, s.name]) },
  ].filter((x) => x.when === undefined || x.when);
}
const ANS_LABEL = (q, A) => {
  const v = A[q.id];
  if (q.type === 'lamp' || q.type === 'back') return v === 'none' ? 'Aucune' : lampById(v)?.name || v;
  if (q.type === 'fill') return v === 'refl' ? 'Réflecteur blanc' : v === 'none' ? 'Rien' : v === 'noir' ? 'Tissu noir' : lampById(v)?.name || v;
  if (q.type === 'cam') return v === 'phone' ? 'Smartphone' : (CAMERAS.find((c) => c.id === v)?.name || v);
  if (q.type === 'lux') return `${Number(v).toLocaleString('fr-FR')} lx`;
  const o = (typeof q.opts === 'function' ? q.opts() : q.opts || []).find((x) => String(x[0]) === String(v));
  return o ? o[1].replace(/^[^\wÀ-ÿ]+\s/, '') : String(v);
};

function anglesFor(A) {
  const n = +A.people || 1;
  const ids = n >= 3 ? ['table3', 'croise', 'canape'] : n === 2 ? (A.style === 'cine' || A.style === 'drama' ? ['amorce', 'profils', 'croise'] : ['croise', 'canape', 'amorce']) : ['face', 'interview', 'demo'];
  return ids.map((id) => SETUPS.find((s) => s.id === id)).filter(Boolean);
}
// =============================================================================
export function viewCoach(root, ctx) {
  const C = getC();
  let tab = C.tab || 'tournage';
  root.innerHTML = `<div class="page cx" data-c="red">
    <section class="cx-hero">
      <div class="cx-hero-t">
        <span class="cx-av big">🎬</span>
        <div><span class="eyebrow">Ton coach de tournage</span><h2>Coach REC</h2><p>Je te pose quelques questions, puis je te dis <b>exactement</b> quoi faire : puissance de chaque lampe en %, température en Kelvin, distance en mètres, réglages de la caméra.</p></div>
      </div>
      <div class="cx-lvl" id="lvlBar"></div>
    </section>
    <div class="cx-tabs" role="tablist">
      <button data-tab="tournage">${icon('wand')}<span class="lg">Mon tournage</span><span class="sh">Tournage</span></button>
      <button data-tab="parcours">${icon('learn')}<span class="lg">Mon parcours</span><span class="sh">Parcours</span></button>
      <button data-tab="questions">${icon('spark')}<span class="lg">Poser une question</span><span class="sh">Questions</span></button>
    </div>
    <div id="cxBody"></div>
  </div>`;
  const body = $('#cxBody', root);
  const setTab = (t) => { tab = t; C.tab = t; save(); $$('.cx-tabs button', root).forEach((b) => b.classList.toggle('on', b.dataset.tab === t)); render(); };
  $$('.cx-tabs button', root).forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
  const renderLvl = () => {
    const done = (n) => MISSIONS.filter((m) => m.lvl === n && C.mis[m.id]).length;
    $('#lvlBar', root).innerHTML = LEVELS.map((L) => { const tot = MISSIONS.filter((m) => m.lvl === L.n).length; return `<button class="cx-lv ${C.lvl === L.n ? 'on' : ''}" data-c="${L.color}" data-l="${L.n}"><i>${L.n}</i><span><b>${L.name}</b><small>${L.tag}</small></span><em><u style="width:${Math.round((done(L.n) / tot) * 100)}%"></u></em></button>`; }).join('');
    $$('.cx-lv', root).forEach((b) => (b.onclick = () => { C.lvl = +b.dataset.l; state.level = LVL_TO_GLOBAL[C.lvl]; const sel = document.getElementById('level'); if (sel) sel.value = state.level; save(); renderLvl(); render(); toast(`Niveau : ${LEVELS[C.lvl - 1].name} — ${LEVELS[C.lvl - 1].kid}`); }));
  };
  const render = () => { if (tab === 'parcours') renderParcours(); else if (tab === 'questions') renderAsk(); else renderTournage(); };

  // =========================================================== MON TOURNAGE
  function renderTournage(scrollTo) {
    const A = C.A; const lvl = C.lvl;
    const Q = questions(A, lvl);
    const main = Q.filter((q) => !q.adv);
    const cur = main.find((q) => !C.done[q.id]);
    const allDone = !cur;
    body.innerHTML = `
      <div class="card cx-say">
        <div class="cx-bot"><span class="cx-av">🎬</span><div class="cx-bub"><b>Raconte-moi ton tournage en une phrase</b><small>Exemple : « Interview à deux dans mon salon, fenêtre lumineuse, une Godox SL60 avec softbox 90, Sony A6700 ». Je remplis les réponses pour toi.</small></div></div>
        <div class="cx-sayrow"><textarea id="say" rows="2" placeholder="Décris où tu filmes, la lumière, ton matériel…">${esc(C.say || '')}</textarea>
        <div class="cx-saybtns"><button class="btn sm" id="dict" style="display:none">${icon('mic')}<span>Dicter</span></button><button class="btn pri sm" id="sayGo">${icon('spark')}Comprendre</button></div></div>
        <div id="sayOut"></div>
      </div>
      ${allDone ? `<details class="card cx-answers" id="ansBox" ${C.ansOpen ? 'open' : ''}><summary><b>Tes réponses</b> <span class="cx-pills">${main.map((q) => `<i>${esc(ANS_LABEL(q, A))}</i>`).join('')}</span><span class="cx-edit">${icon('edit')}Modifier</span></summary><div class="cx-chat" id="chat"></div></details>` : `<div class="cx-chat" id="chat"></div>`}
      <div id="fiche"></div>`;
    // phrase libre
    const say = $('#say', root);
    $('#sayGo', root).onclick = () => understand(say.value);
    if (DICT) { const b = $('#dict', root); b.style.display = ''; let on = false; DICT.onFinal(({ text }) => { say.value = (say.value + ' ' + text).trim(); }); DICT.onState(({ state: st }) => { on = st === 'listening'; b.querySelector('span').textContent = on ? 'Arrêter' : 'Dicter'; b.classList.toggle('pri', on); }); b.onclick = () => { if (on) DICT.stop(); else DICT.start().catch(() => toast('Dictée indisponible.')); }; }
    // questions
    const chat = $('#chat', root);
    const shown = allDone ? main : main.slice(0, main.indexOf(cur) + 1);
    chat.innerHTML = shown.map((q, i) => qHTML(q, A, q === cur, i + 1, main.length)).join('') +
      (allDone ? '' : `<button class="cx-skip" id="skip">Je ne sais pas, réponds pour moi et montre la fiche ${icon('arrow')}</button>`) +
      (allDone ? advHTML(Q.filter((q) => q.adv), A) : '');
    bindQuestions(chat);
    const ab = $('#ansBox', root); if (ab) ab.ontoggle = () => { C.ansOpen = ab.open; save(); };
    const sk = $('#skip', root); if (sk) sk.onclick = () => { main.forEach((q) => (C.done[q.id] = true)); save(); renderTournage('fiche'); };
    if (allDone) renderFiche($('#fiche', root));
    else { const c = $('.cx-q.cur', root); if (c && scrollTo !== false) setTimeout(() => c.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }
    if (scrollTo === 'fiche') setTimeout(() => $('#fiche', root)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }
  function qHTML(q, A, isCur, n, tot) {
    const chosen = C.done[q.id];
    const chip = (v, label, extra = '') => `<button class="cx-chip ${chosen && String(A[q.id]) === String(v) ? 'on' : ''}" data-q="${q.id}" data-v="${esc(String(v))}" ${extra}>${esc(label)}</button>`;
    let ans = '';
    if (q.type === 'lamp' || q.type === 'back' || q.type === 'fill') {
      const pops = q.type === 'back' ? ['tl60', 'lc500r', 'ml60iibi'] : POP_KEYS;
      const first = q.type === 'lamp' ? [['none', '🚫 Aucune lampe']] : q.type === 'back' ? [['none', '🚫 Non']] : [['refl', '⬜ Réflecteur ou drap blanc'], ['none', '🚫 Rien'], ['noir', '⬛ Tissu noir (dramatique)']];
      const cur = A[q.id]; const inPops = first.some((x) => x[0] === cur) || pops.includes(cur);
      ans = first.map(([v, l]) => chip(v, l)).join('') + pops.map((id) => chip(id, '💡 ' + lampById(id).name.replace('Godox ', '').replace(' (silencieuse)', ' silencieuse'))).join('') +
        `<label class="cx-other ${chosen && !inPops ? 'on' : ''}"><span>Autre :</span><select data-sel="${q.id}"><option value="">Choisir un modèle…</option>${lampOpts()}</select></label>`;
    } else if (q.type === 'cam') {
      ans = chip(state.camId, '📷 ' + (CAMERAS.find((c) => c.id === state.camId)?.brand + ' ' + CAMERAS.find((c) => c.id === state.camId)?.name)) + chip('phone', '📱 Smartphone') +
        `<label class="cx-other ${chosen && A.cam !== 'phone' && A.cam !== state.camId ? 'on' : ''}"><span>Autre :</span><select data-sel="cam"><option value="">Choisir…</option>${['Sony', 'Canon'].map((b) => `<optgroup label="${b}">${CAMERAS.filter((c) => c.brand === b).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
    } else if (q.type === 'lux') {
      ans = `<div class="cx-lux"><input type="number" min="100" max="400000" step="100" id="luxIn" value="${A.customLux || ''}"><span>lux à 1 m</span>
        <div class="seg sm"><button data-r="oui" class="${A.customRefl !== 'non' ? 'on' : ''}">Avec réflecteur (le plus courant)</button><button data-r="non" class="${A.customRefl === 'non' ? 'on' : ''}">Lampe nue / panneau</button></div>
        <button class="btn sm pri" id="luxOk">Valider</button></div>`;
    } else {
      const opts = typeof q.opts === 'function' ? q.opts() : q.opts;
      ans = opts.map(([v, l]) => chip(v, l)).join('');
    }
    return `<div class="cx-q ${isCur ? 'cur' : ''} ${chosen ? 'ok' : ''}" data-id="${q.id}">
      <div class="cx-bot"><span class="cx-av">🎬</span><div class="cx-bub"><span class="cx-n">${n}/${tot}</span><b>${esc(q.q)}</b><small>${esc(q.kid || '')}</small></div></div>
      <div class="cx-ans">${ans}</div></div>`;
  }
  function advHTML(list, A) {
    if (!list.length) return '';
    return `<div class="cx-adv"><b>Plus de précisions (facultatif)</b><div class="cx-advg">${list.map((q) => { const opts = typeof q.opts === 'function' ? q.opts() : q.opts; return `<label><span>${esc(q.q)}</span><select data-adv="${q.id}">${opts.map(([v, l]) => `<option value="${esc(String(v))}" ${String(A[q.id]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`; }).join('')}</div></div>`;
  }
  const NUMERIC = ['people', 'fps', 'hz', 'customLux'];
  function answer(id, v) {
    const A = C.A; A[id] = NUMERIC.includes(id) ? +v : v; C.done[id] = true;
    if (id === 'key' && isCob(v) && !modsFor(lampById(v)).includes(A.mod)) A.mod = 'sb90';
    if (id === 'fill' && isCob(v) && !modsFor(lampById(v)).includes(A.fillMod)) A.fillMod = 'sb60';
    if (id === 'cam') { const F = cameraFacts(A); if (!F.logOk) A.profile = 'std'; }
    save(); renderTournage();
  }
  function bindQuestions(chat) {
    $$('.cx-chip', chat).forEach((b) => (b.onclick = () => answer(b.dataset.q, b.dataset.v)));
    $$('select[data-sel]', chat).forEach((s) => (s.onchange = () => { if (s.value) answer(s.dataset.sel, s.value); }));
    $$('select[data-adv]', chat).forEach((s) => (s.onchange = () => { const id = s.dataset.adv; C.A[id] = NUMERIC.includes(id) ? +s.value : s.value; C.done[id] = true; save(); renderFiche($('#fiche', root)); }));
    const li = $('#luxIn', chat);
    if (li) {
      $$('.cx-lux .seg button', chat).forEach((b) => (b.onclick = () => { C.A.customRefl = b.dataset.r; $$('.cx-lux .seg button', chat).forEach((x) => x.classList.toggle('on', x === b)); save(); }));
      $('#luxOk', chat).onclick = () => { const v = +li.value; if (!(v >= 100)) { toast('Entrez la valeur en lux (par exemple 25 000).'); return; } answer('customLux', v); };
    }
  }
  async function understand(text) {
    C.say = text; save();
    if (!text.trim()) { toast('Écrivez quelques mots sur votre tournage.'); return; }
    const out = $('#sayOut', root);
    const A = C.A; const got = parseSituation(text, A, LAMPS);
    let aiGot = [];
    await initAI();
    if (AI && AI.json) {
      out.innerHTML = `<div class="cx-wait">${icon('spark')} Je lis ta phrase…</div>`;
      try { aiGot = await aiUnderstand(text, A); } catch (_) { aiGot = []; }
    }
    const seen = new Set(); const all = [...got, ...aiGot].filter((g) => { const k = g.toLowerCase().replace(/^l'|^à l'/, ''); if (seen.has(k)) return false; seen.add(k); return true; });
    // marquer comme répondues les questions comprises
    const map = { place: 'place', weather: 'weather', sunPos: 'sunPos', nd: 'nd', window: 'window', house: 'house', room: 'room', people: 'people', style: 'style', key: 'key', mod: 'mod', fill: 'fill', back: 'back', cam: 'cam', profile: 'profile', fps: 'fps', pose: 'pose', skin: 'skin' };
    Object.keys(map).forEach((k) => { if (A.__set && A.__set.includes(k)) C.done[k] = true; });
    delete A.__set;
    save();
    renderTournage();
    $('#sayOut', root).innerHTML = all.length ? `<div class="cx-got"><b>J'ai compris :</b> ${all.map((g) => `<i>${esc(g)}</i>`).join('')}<small>Il me reste quelques questions juste en dessous.</small></div>` : '<div class="cx-got"><b>Je n\'ai pas tout compris.</b><small>Pas grave : réponds simplement aux questions ci-dessous.</small></div>';
  }
  async function aiUnderstand(text, A) {
    const allowed = { place: ['int', 'ext'], weather: OUTDOOR.map((o) => o.id), sunPos: ['derriere', 'cote', 'face'], window: WINDOWS_C.map((w) => w.id), house: ['on', 'off'], room: ['s', 'm', 'l'], people: [1, 2, 3], style: Object.keys(STYLES), key: ['none', ...LAMPS.map((l) => l.id)], mod: ['sb90', 'sb60', 'octa', 'lantern', 'strip', 'umb', 'bounce', 'refl', 'none'], fill: ['refl', 'none', 'noir', ...LAMPS.map((l) => l.id)], back: ['none', ...LAMPS.map((l) => l.id)], cam: ['phone', ...CAMERAS.map((c) => c.id)], profile: ['std', 'log'], pose: ['assis', 'debout'] };
    const prompt = `Tu extrais des informations d'une description de tournage vidéo, en français. Réponds UNIQUEMENT en JSON. Ne mets une clé que si l'information est clairement dite dans le texte (sinon n'écris pas la clé).
Clés et valeurs autorisées :
${Object.entries(allowed).map(([k, v]) => `- ${k} : ${v.join(' | ')}`).join('\n')}
Aides : place int=intérieur, ext=dehors. window : none=pas de fenêtre/volets fermés/nuit, sun=soleil qui entre, bright=fenêtre lumineuse sans soleil direct, grey=ciel gris. Lampes (id) : ${LAMPS.filter((l) => !l.custom).map((l) => `${l.id}=${l.name}`).join(', ')}. Caméras (id) : ${CAMERAS.map((c) => `${c.id}=${c.brand} ${c.name}`).join(', ')}. style : doux, pro (podcast, interview, YouTube), cine (cinéma), drama (très sombre). people : nombre de personnes filmées (3 = 3 ou plus).
Texte : """${text.slice(0, 800)}"""`;
    const res = await AI.json(prompt, { modelTier: 'quick' });
    const got = []; const setK = [];
    if (res && typeof res === 'object') {
      Object.entries(res).forEach(([k, v]) => { if (!allowed[k]) return; const ok = allowed[k].map(String).includes(String(v)); if (!ok) return; A[k] = NUMERIC.includes(k) ? +v : v; setK.push(k); const q = questions(A, C.lvl).find((x) => x.id === k); got.push(q ? ANS_LABEL(q, A) : String(v)); });
    }
    A.__set = [...(A.__set || []), ...setK];
    return got;
  }
  // -------------------------------------------------------------- la fiche
  function renderFiche(host) {
    const P = coachPlan({ ...C.A, level: C.lvl, lens: state.lensId });
    const lvl = C.lvl; const key = JSON.stringify(C.A);
    const stepState = C.steps[key] || (C.steps = {}, C.steps[key] = {});
    host.innerHTML = `
      <section class="cx-fiche">
        <div class="cx-sum"><span class="eyebrow">Ta fiche de tournage · niveau ${esc(LEVELS[lvl - 1].name)}</span><h3>${esc(P.summary)}</h3>
          <div class="cx-kpis">${kpi('Température', `${P.K.toLocaleString('fr-FR')} K`, 'thermo')}${P.meta.cam.phone ? '' : kpi('Ouverture', `f/${String(P.meta.N).replace('.', ',')}`, 'lens')}${kpi('Vitesse', P.meta.shutter, 'clock')}${P.meta.cam.phone ? '' : kpi('ISO', P.meta.iso, 'iso')}${P.lights[0] ? kpi('Lampe principale', P.lights[0].over ? '100 %+' : P.lights[0].pct + ' %', 'bulb') : ''}</div>
        </div>
        ${P.warn.map((w) => `<div class="note warn">${icon('warn')}<div>${esc(w)}</div></div>`).join('')}
        <h3 class="cx-h">${icon('list')} Fais exactement ça, dans l'ordre</h3>
        <ol class="cx-steps">${P.steps.map((s, i) => stepHTML(s, i, stepState[i], lvl)).join('')}</ol>
        <div class="cx-2">
          <div class="card"><h3 class="cx-h2">${icon('top')} Le plan vu de dessus</h3>${diagram(P)}<p class="cx-cap">La caméra est en bas. Les distances sont mesurées depuis le visage.</p></div>
          <div class="card"><h3 class="cx-h2">${icon('camera')} Réglages de la caméra · ${esc(P.meta.cam.name)}</h3><table class="cx-set">${P.camRows.map((r) => `<tr><th>${esc(r.k)}</th><td><b>${esc(r.v)}</b>${lvl >= 2 || r.k === 'Balance des blancs' ? `<small>${esc(r.why)}</small>` : ''}</td></tr>`).join('')}</table></div>
        </div>
        <details class="card cx-fix"><summary>${icon('warn')} Si ça ne va pas à l'écran</summary>${P.fixes.map((f) => `<div><b>${esc(f.q)}</b><p>${esc(f.a)}</p></div>`).join('')}</details>
        <div class="card"><h3 class="cx-h2">${icon('grid')} Où mettre ta ou tes caméras</h3><p class="cx-cap" style="margin:-4px 0 10px">Choisis un dispositif : je te le montre en 3D avec l'image de chaque caméra.</p><div class="cx-angles">${anglesFor(C.A).map((x) => `<a class="an-card" href="#angles" data-ang="${x.id}"><div class="an-mini">${schemaSVG(x, { small: true })}</div><b>${x.emoji} ${esc(x.name)}</b><small>${esc(x.tag)}</small></a>`).join('')}</div></div>
        <div class="card cx-learn"><h3 class="cx-h2">${icon('learn')} Ce que tu apprends avec ce tournage</h3><div class="cx-kbg">${P.learnList.filter((k) => k.lvl <= lvl + 1).map((k) => kbCard(k, lvl)).join('')}</div></div>
        ${lvl >= 3 ? `<details class="card"><summary><b>Comment le Coach a calculé</b></summary><ul class="dots" style="margin-top:8px"><li>Lumière nécessaire au visage : 330 × N² ÷ (temps × ISO)${P.meta.log ? ' × 2 pour le Log' : ''} = ≈ ${Math.round(P.meta.E)} lux.</li><li>Lumière d'une lampe : lux à 1 m (fiche fabricant) × perte du modificateur ÷ distance².</li>${P.lights.map((l) => `<li>${esc(l.roleName)} : ${esc(l.lamp.src || '')} ; ${esc(l.mod.name)} (perte estimée ${l.mod.useRefl ? '0' : l.mod.loss} stop) → ${Math.round(l.target)} lx visés ÷ ${Math.round((l.target / l.pct) * 100)} lx disponibles à ${l.d.toFixed(2).replace('.', ',')} m = ${l.pct} %.</li>`).join('')}${P.meta.natLux ? `<li>Lumière naturelle estimée au visage : ≈ ${Math.round(P.meta.natLux)} lux (valeurs typiques, à vérifier à l'écran).</li>` : ''}</ul></details>` : ''}
        <div class="cx-acts"><button class="btn" id="copy">${icon('list')}Copier la fiche</button><button class="btn" id="askF">${icon('spark')}Poser une question sur cette fiche</button><button class="btn" id="redo">${icon('restart')}Recommencer</button><a class="btn" href="#tournage">${icon('cube')}Voir en 3D (assistant)</a></div>
      </section>`;
    $$('.cx-step input', host).forEach((cb) => (cb.onchange = () => { stepState[cb.dataset.i] = cb.checked; save(); cb.closest('li').classList.toggle('done', cb.checked); const all = $$('.cx-step input', host).every((x) => x.checked); if (all) toast('Bravo, ton installation est prête ! 🎬'); }));
    $$('[data-ang]', host).forEach((a) => (a.onclick = () => { state.angles = { ...(state.angles || {}), sel: a.dataset.ang }; save(); }));
    $('#copy', host).onclick = async () => { try { await navigator.clipboard.writeText(planText(P)); toast('Fiche copiée.'); } catch (_) { toast('Copie impossible sur ce navigateur.'); } };
    $('#askF', host).onclick = () => setTab('questions');
    $('#redo', host).onclick = () => { C.ansOpen = false; C.A = defaultAnswers(state.camId); C.done = {}; C.say = ''; save(); renderTournage(); window.scrollTo?.(0, 0); };
  }
  const kpi = (k, v, ic) => `<div class="cx-kpi"><small>${esc(k)}</small><b>${esc(String(v))}</b></div>`;
  function stepHTML(s, i, done, lvl) {
    const L = s.lamp;
    const lampBox = L ? `<div class="cx-lamp" data-role="${L.role}">
        <div class="cx-ln"><div><small>Puissance</small><b>${L.over ? '100 %' : L.pct + ' %'}</b></div><div><small>Température</small><b>${L.k.toLocaleString('fr-FR')} K</b></div><div><small>Distance du visage</small><b>${L.d.toFixed(1).replace('.', ',')} m</b></div><div><small>Hauteur du centre</small><b>${String(L.h).replace('.', ',')} m</b></div><div><small>Angle</small><b>${L.role === 'back' ? 'derrière' : `${L.ang}° ${L.side}`}</b></div></div>
        ${L.why ? `<p class="cx-why">${esc(L.why)}</p>` : ''}
        ${lvl >= 3 ? `<p class="cx-lx">≈ ${Math.round(L.target)} lux au visage${L.role === 'fill' ? ' (côté ombre)' : ''}</p>` : ''}
        ${L.est ? `<p class="cx-est">≈ Puissance de cette lampe estimée (${esc(L.lamp.src || '')}). Ajustez à l'œil avec les zébras.</p>` : ''}
      </div>` : '';
    return `<li class="cx-step ${done ? 'done' : ''}"><label><input type="checkbox" data-i="${i}" ${done ? 'checked' : ''}><span class="cx-num">${i + 1}</span></label><div><b>${esc(s.t)}</b>${L ? '' : `<p>${esc(s.d)}</p>`}${lampBox}</div></li>`;
  }

  // =========================================================== MON PARCOURS
  function renderParcours() {
    const lvl = C.lvl; const L = LEVELS[lvl - 1];
    const ms = MISSIONS.filter((m) => m.lvl === lvl);
    const done = ms.filter((m) => C.mis[m.id]).length;
    const total = MISSIONS.filter((m) => C.mis[m.id]).length;
    body.innerHTML = `
      <div class="cx-road">${LEVELS.map((x) => { const d = MISSIONS.filter((m) => m.lvl === x.n && C.mis[m.id]).length, t = MISSIONS.filter((m) => m.lvl === x.n).length; return `<button class="cx-rstep ${x.n === lvl ? 'on' : ''} ${d === t ? 'full' : ''}" data-c="${x.color}" data-l="${x.n}"><i>${d === t ? '✓' : x.n}</i><b>${x.name}</b><small>${d}/${t} missions</small></button>`; }).join('<span class="cx-rl"></span>')}</div>
      <div class="card cx-lvcard" data-c="${L.color}"><span class="eyebrow">Niveau ${L.n} · ${esc(L.tag)}</span><h3>${esc(L.name)}</h3><p>${esc(L.kid)}</p><div class="prog"><i style="width:${Math.round((done / ms.length) * 100)}%"></i></div><small>${done}/${ms.length} missions réussies · ${total}/${MISSIONS.length} au total${done >= 3 && lvl < 4 ? ` · <b>Tu peux passer au niveau ${LEVELS[lvl].name} !</b>` : ''}</small></div>
      <div class="cx-mis">${ms.map((m) => missionHTML(m)).join('')}</div>`;
    $$('.cx-rstep', body).forEach((b) => (b.onclick = () => { C.lvl = +b.dataset.l; state.level = LVL_TO_GLOBAL[C.lvl]; save(); renderLvl(); renderParcours(); }));
    $$('.cx-mi', body).forEach((el) => {
      const id = el.dataset.m; const m = MISSIONS.find((x) => x.id === id);
      $$('input[data-k]', el).forEach((cb) => (cb.onchange = () => { (C.mchk[id] = C.mchk[id] || {})[cb.dataset.k] = cb.checked; save(); }));
      const go = $('[data-go]', el); if (go) go.onclick = () => { C.A = { ...defaultAnswers(state.camId), ...m.preset, cam: C.A.cam || state.camId, level: C.lvl }; questions(C.A, C.lvl).forEach((q) => (C.done[q.id] = true)); C.mission = id; save(); setTab('tournage'); setTimeout(() => $('#fiche', root)?.scrollIntoView({ behavior: 'smooth' }), 120); toast(`Mission : ${m.title}`); };
      $('[data-ok]', el).onclick = () => { C.mis[id] = !C.mis[id]; save(); renderLvl(); renderParcours(); if (C.mis[id]) toast('Mission réussie ! ⭐'); };
    });
  }
  function missionHTML(m) {
    const ok = !!C.mis[m.id]; const chk = C.mchk[m.id] || {};
    return `<details class="card cx-mi ${ok ? 'ok' : ''}" data-m="${m.id}"><summary><span class="cx-mic">${ok ? '⭐' : '🎯'}</span><span><b>${esc(m.title)}</b><small>${esc(m.goal)}</small></span></summary>
      <div class="cx-mib"><div><h4>À faire</h4><ol>${m.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div><h4>C'est réussi si…</h4>${m.check.map((c, i) => `<label class="cx-ck"><input type="checkbox" data-k="${i}" ${chk[i] ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div></div>
      <div class="cx-mif">${m.kb.map((id) => KB.find((k) => k.id === id)).filter(Boolean).map((k) => `<span class="chip">📘 ${esc(k.t)}</span>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:10px">${m.preset ? `<button class="btn pri sm" data-go>${icon('wand')}Lancer avec le Coach</button>` : ''}<button class="btn sm" data-ok>${ok ? 'Annuler la validation' : '⭐ Mission réussie'}</button></div></details>`;
  }

  // =========================================================== QUESTIONS
  function renderAsk() {
    const lvl = C.lvl;
    const SUG = ['Pourquoi on met 1/50 en vitesse ?', 'Mon visage est orange, pourquoi ?', 'À quelle distance mettre ma softbox ?', 'Comment filmer dehors en plein soleil ?', 'C\'est quoi un rapport 4:1 ?', 'Comment filmer une peau foncée ?', 'Il y a des bandes qui défilent à l\'image', 'Comment avoir le fond flou ?'];
    body.innerHTML = `<div class="card cx-ask">
        <div class="cx-bot"><span class="cx-av">🎬</span><div class="cx-bub"><b>Pose-moi ta question</b><small>${AI ? 'Je réponds avec ta fiche de tournage et mes fiches de savoir.' : 'Je cherche dans mes fiches de savoir (fonctionne hors connexion).'}</small></div></div>
        <div class="cx-sayrow"><textarea id="askIn" rows="2" placeholder="Ex. : pourquoi ma lampe doit être au-dessus des yeux ?"></textarea><div class="cx-saybtns"><button class="btn pri sm" id="askGo">${icon('send')}Demander</button></div></div>
        <div class="cx-sug">${SUG.map((s) => `<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div id="askOut"></div>
      </div>
      <div class="sec-h"><div><h2>Toutes les fiches de savoir</h2><p>${KB.length} fiches, du débutant au pro. Elles marchent sans internet.</p></div></div>
      <div class="cx-kball">${LEVELS.map((L) => `<div><h4 data-c="${L.color}"><i>${L.n}</i>${esc(L.name)}</h4>${KB.filter((k) => k.lvl === L.n).map((k) => `<details class="cx-kbd"><summary>${esc(k.t)}</summary><p>${esc(k.kid)}</p>${lvl >= 2 ? `<p class="cx-pro"><b>Pour aller plus loin :</b> ${esc(k.pro)}</p>` : ''}</details>`).join('')}</div>`).join('')}</div>`;
    const inp = $('#askIn', body);
    const go = () => ask(inp.value);
    $('#askGo', body).onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } };
    $$('.cx-sug .chip', body).forEach((b) => (b.onclick = () => { inp.value = b.dataset.s; go(); }));
    initAI().then(() => { const s = $('.cx-ask small', body); if (s && AI) s.textContent = 'Je réponds avec ta fiche de tournage et mes fiches de savoir.'; });
  }
  let aiCtl = null;
  async function ask(q) {
    if (!q.trim()) return;
    const out = $('#askOut', body); const lvl = C.lvl;
    const hits = searchKB(q, 4);
    out.innerHTML = `<div id="aiAns"></div><div class="cx-kbg">${hits.length ? hits.map((k) => kbCard(k, lvl)).join('') : '<p>Je n\'ai pas trouvé de fiche sur ce sujet. Essaie avec d\'autres mots (lumière, vitesse, fond flou, Kelvin…).</p>'}</div>`;
    await initAI();
    if (!AI) { if (hits.length) $('#aiAns', out).innerHTML = `<p class="cx-cap">Réponse tirée des fiches de savoir${navigator.onLine === false ? ' (hors connexion)' : ''}.</p>`; return; }
    const P = coachPlan({ ...C.A, level: lvl, lens: state.lensId });
    const kbTxt = (hits.length ? hits : searchKB(q + ' lumière', 2)).map((k) => `• ${k.t} : ${k.kid} ${k.pro}`).join('\n');
    const L = LEVELS[lvl - 1];
    const prompt = `Tu es « Coach REC », le coach de tournage de l'application REC STUDIO. L'élève est au niveau ${L.name} (${L.kid}).
RÈGLES :
- Réponds en français très simple${lvl === 1 ? ' (un enfant de 10 ans doit comprendre)' : ''}, chaleureux, 4 à 8 phrases, avec des étapes numérotées si c'est utile.
- N'invente JAMAIS de chiffres. Utilise seulement les chiffres de la FICHE CALCULÉE ou des FICHES DE SAVOIR ci-dessous. Si la question demande un nouveau calcul (autre lampe, autre lieu, autre caméra), dis à l'élève de changer ses réponses dans l'onglet « Mon tournage » pour que l'application recalcule.
- Ne propose jamais une fonction ou un réglage que la caméra n'a pas.
FICHE CALCULÉE PAR L'APPLICATION (tournage actuel de l'élève) :
${planText(P)}
FICHES DE SAVOIR :
${kbTxt}
QUESTION : ${q}`;
    const box = $('#aiAns', out);
    box.innerHTML = `<div class="ai-answer cx-ai"><span class="cx-av">🎬</span><div class="cx-ait">…</div></div>`;
    const t = $('.cx-ait', box);
    try { if (aiCtl) aiCtl.abort(); aiCtl = new AbortController(); await AI(prompt, { signal: aiCtl.signal, cache: false, onText: ({ text }) => { t.textContent = text; } }); }
    catch (e) { if (e && e.name === 'AbortError') return; t.textContent = 'Je ne peux pas répondre avec l\'IA pour le moment. Voici mes fiches sur le sujet.'; }
  }
  const kbCard = (k, lvl) => `<div class="cx-kb" data-l="${k.lvl}"><span class="cx-kbl">${esc(LEVELS[k.lvl - 1].name)}</span><b>${esc(k.t)}</b><p>${esc(k.kid)}</p>${lvl >= 3 ? `<p class="cx-pro">${esc(k.pro)}</p>` : lvl === 2 ? `<details><summary>Pour aller plus loin</summary><p class="cx-pro">${esc(k.pro)}</p></details>` : ''}</div>`;

  renderLvl();
  $$('.cx-tabs button', root).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  render();
  initAI().then(() => { if (tab === 'tournage' && DICT && $('#dict', root)) renderTournage(false); });
  ctx.onCleanup(() => { try { aiCtl && aiCtl.abort(); } catch (_) { /* rien */ } });
}

// =============================================================================
// Schéma vu de dessus (SVG) : caméra en bas, personne au centre
// =============================================================================
function diagram(P) {
  const it = P.scene.items;
  const xs = it.map((i) => i.x), zs = it.map((i) => i.z);
  const minX = Math.min(-1.2, ...xs) - 0.6, maxX = Math.max(1.2, ...xs) + 0.6, minZ = Math.min(-1, ...zs) - 0.6, maxZ = Math.max(1, ...zs) + 0.5;
  const W = 360, Hh = Math.round(W * ((maxZ - minZ) / (maxX - minX)));
  const H = Math.max(260, Math.min(460, Hh));
  const sx = (x) => ((x - minX) / (maxX - minX)) * W, sz = (z) => ((z - minZ) / (maxZ - minZ)) * H;
  const P0 = it.find((i) => i.t === 'person');
  const cx = P0 ? sx(0) : W / 2, cz = sz(0);
  const COL = { key: '#ffb347', fill: '#8ab4ff', back: '#c58cff' };
  let g = '';
  // grille 1 m
  for (let x = Math.ceil(minX); x <= maxX; x++) g += `<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" class="gl"/>`;
  for (let z = Math.ceil(minZ); z <= maxZ; z++) g += `<line x1="0" y1="${sz(z)}" x2="${W}" y2="${sz(z)}" class="gl"/>`;
  it.forEach((i) => {
    const x = sx(i.x), y = sz(i.z);
    if (i.t === 'lamp') {
      const c = COL[i.role] || '#ffb347'; const ang = Math.atan2(cz - y, cx - x);
      g += `<path d="M${x} ${y} L${cx + Math.cos(ang + 1.75) * 16} ${cz + Math.sin(ang + 1.75) * 16} L${cx + Math.cos(ang - 1.75) * 16} ${cz + Math.sin(ang - 1.75) * 16}Z" fill="${c}" opacity=".18"/>`;
      g += `<line x1="${x}" y1="${y}" x2="${cx}" y2="${cz}" stroke="${c}" stroke-dasharray="4 4" stroke-width="1.5" opacity=".8"/>`;
      g += `<g transform="translate(${x} ${y}) rotate(${(ang * 180) / Math.PI + 90})"><rect x="-15" y="-6" width="30" height="12" rx="4" fill="${c}"/></g>`;
      g += `<text x="${x}" y="${y + (y < cz ? -14 : 22)}" class="tl" fill="${c}">${i.label} ${i.pct} %</text>`;
      const d = Math.hypot(i.x, i.z); g += `<text x="${(x + cx) / 2 + 6}" y="${(y + cz) / 2 - 4}" class="td">${d.toFixed(1).replace('.', ',')} m</text>`;
    } else if (i.t === 'cam') {
      g += `<path d="M${x} ${y} L${x - 40} ${y - 70} M${x} ${y} L${x + 40} ${y - 70}" stroke="var(--tqd)" stroke-width="1" opacity=".5"/><rect x="${x - 14}" y="${y - 8}" width="28" height="18" rx="4" fill="var(--tq)"/><circle cx="${x}" cy="${y - 9}" r="6" fill="var(--tq)"/><text x="${x}" y="${y + 26}" class="tl" fill="var(--tqd)">Caméra</text>`;
    } else if (i.t === 'person') {
      g += `<circle cx="${x}" cy="${y}" r="13" fill="#ff8a65"/><path d="M${x - 5} ${y + 9} q5 6 10 0" stroke="#fff" fill="none"/><circle cx="${x}" cy="${y - 2}" r="2" fill="#fff"/>`;
      if (it.filter((k) => k.t === 'person').length > 1) g += `<text x="${x}" y="${y + 30}" class="tl" fill="#ffb199">${i.label}</text>`;
    } else if (i.t === 'window') {
      const a = Math.atan2(cz - y, cx - x) + Math.PI / 2;
      g += `<line x1="${x - Math.cos(a) * 46}" y1="${y - Math.sin(a) * 46}" x2="${x + Math.cos(a) * 46}" y2="${y + Math.sin(a) * 46}" stroke="#7dd3fc" stroke-width="7" stroke-linecap="round"/><text x="${x}" y="${y - 12}" class="tl" fill="#7dd3fc">Fenêtre</text>`;
      if (P.meta.windowDist) g += `<text x="${(x + cx) / 2}" y="${(y + cz) / 2 + 14}" class="td">${P.meta.windowDist.toFixed(1).replace('.', ',')} m</text><line x1="${x}" y1="${y}" x2="${cx}" y2="${cz}" stroke="#7dd3fc" stroke-dasharray="2 5" opacity=".7"/>`;
    } else if (i.t === 'sun') {
      g += `<circle cx="${x}" cy="${y}" r="15" fill="#fde047"/><text x="${x}" y="${y + 32}" class="tl" fill="#fde047">Soleil</text><line x1="${x}" y1="${y}" x2="${cx}" y2="${cz}" stroke="#fde047" stroke-dasharray="3 6" opacity=".6"/>`;
    } else if (i.t === 'refl' || i.t === 'neg') {
      const a = Math.atan2(cz - y, cx - x) + Math.PI / 2; const c = i.t === 'refl' ? '#f8fafc' : '#0b0b12';
      g += `<line x1="${x - Math.cos(a) * 18}" y1="${y - Math.sin(a) * 18}" x2="${x + Math.cos(a) * 18}" y2="${y + Math.sin(a) * 18}" stroke="${c}" stroke-width="6" stroke-linecap="round" ${i.t === 'neg' ? 'style="stroke:#000;filter:drop-shadow(0 0 1px #fff)"' : ''}/><text x="${x}" y="${y + 20}" class="tl" fill="var(--tx2)">${i.t === 'refl' ? 'Réflecteur' : 'Tissu noir'}</text>`;
    }
  });
  return `<svg class="cx-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan vu de dessus">${g}<text x="6" y="${H - 6}" class="td">1 case = 1 m</text></svg>`;
}
