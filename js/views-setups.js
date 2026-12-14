// =============================================================================
// ANGLES & DISPOSITIFS DE CAMÉRA — règle des 180°, schémas vus de dessus,
// scène 3D navigable, image réelle de chaque caméra (A, B, C…)
// =============================================================================
import { Studio } from './engine.js';
import { CAMERAS, ENVIRONMENTS } from './data.js';
import { state, save, $, $$, esc, icon, toast } from './ui.js';
import { SETUPS, setupById, setupLayout, camColor, mirror, sideOf } from './setups.js';

const ENVS = [['studio-podcast', 'Studio podcast'], ['podcast-dark', 'Studio sombre'], ['living', 'Salon'], ['scandi', 'Salon clair'], ['loft-indus', 'Loft'], ['cafe', 'Café'], ['library', 'Bibliothèque']];
const fr = (x, d = 2) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d });
function cropOf() { const c = CAMERAS.find((x) => x.id === state.camId); if (!c) return { crop: 1.5, name: 'ta caméra' }; return { crop: /FF/.test(c.sensor) ? 1 : c.brand === 'Canon' ? 1.6 : 1.5, name: `${c.brand} ${c.name}` }; }

// --------------------------------------------------------------- géométrie
function camTarget(S, c, people) {
  if (c.target) return { x: c.target.x, z: c.target.z };
  if (c.aim >= 0 && people[c.aim]) return people[c.aim];
  const n = people.length; return { x: people.reduce((s, p) => s + p.x, 0) / n, z: people.reduce((s, p) => s + p.z, 0) / n };
}
function camFacts(S, c, people) {
  const t = camTarget(S, c, people); const d = Math.hypot(c.x - t.x, c.z - t.z);
  let ang = null;
  if (c.aim >= 0 && people[c.aim]) { const p = people[c.aim]; const fx = Math.sin(p.ry), fz = Math.cos(p.ry); const vx = (c.x - p.x) / d, vz = (c.z - p.z) / d; ang = Math.round((Math.acos(Math.max(-1, Math.min(1, fx * vx + fz * vz))) * 180) / Math.PI); }
  return { d, ang };
}

// --------------------------------------------------------------- schéma « papier »
export function schemaSVG(S, { people = S.people, cams = S.cams, crossed = false, small = false } = {}) {
  const pts = [...people, ...cams];
  const minX = Math.min(...pts.map((p) => p.x)) - 0.7, maxX = Math.max(...pts.map((p) => p.x)) + 0.7, minZ = Math.min(...pts.map((p) => p.z)) - 0.75, maxZ = Math.max(...pts.map((p) => p.z)) + 0.55;
  const W = small ? 220 : 480, sc = W / (maxX - minX), H = Math.round((maxZ - minZ) * sc);
  const X = (x) => (x - minX) * sc, Z = (z) => (z - minZ) * sc;
  let g = '';
  // mobilier
  for (const [t, x, z, ry] of S.decor) {
    const dims = { podtable: [1.0, 0.75], desk: [1.4, 0.7], counter: [2.4, 0.62], table: [1.1, 0.6] }[t];
    if (t === 'roundtable') g += `<circle cx="${X(x)}" cy="${Z(z)}" r="${0.55 * sc}" class="ink-f"/>`;
    else if (dims) g += `<rect x="${X(x - dims[0] / 2)}" y="${Z(z - dims[1] / 2)}" width="${dims[0] * sc}" height="${dims[1] * sc}" class="ink-f" transform="rotate(${-(ry || 0) * 57.3} ${X(x)} ${Z(z)})"/>`;
  }
  // ligne des 180°
  if (S.axis) {
    const a = people[S.axis[0]], b = people[S.axis[1]]; const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, e = 2.2;
    g += `<line x1="${X(a.x - ux * e)}" y1="${Z(a.z - uz * e)}" x2="${X(b.x + ux * e)}" y2="${Z(b.z + uz * e)}" class="axis"/>`;
    if (!small) g += `<text x="${X(a.x - ux * 0.55)}" y="${Z(a.z - uz * 0.55) - 7}" class="axt">ligne des 180°</text>`;
  }
  // champs des caméras
  for (const c of cams) {
    const t = camTarget(S, c, people); const ang = Math.atan2(t.z - c.z, t.x - c.x); const half = Math.atan(18 / c.f); const len = Math.hypot(t.x - c.x, t.z - c.z) + 0.25;
    const col = c.crossed ? '#e53935' : camColor(c.id);
    g += `<path d="M${X(c.x)} ${Z(c.z)} L${X(c.x + Math.cos(ang - half) * len)} ${Z(c.z + Math.sin(ang - half) * len)} L${X(c.x + Math.cos(ang + half) * len)} ${Z(c.z + Math.sin(ang + half) * len)}Z" fill="${col}" opacity="${small ? 0.16 : 0.13}"/>`;
  }
  // personnes (vue de dessus : épaules, tête, nez)
  people.forEach((p, i) => {
    const deg = -p.ry * 57.3;
    g += `<g transform="translate(${X(p.x)} ${Z(p.z)}) rotate(${deg})"><ellipse cx="0" cy="0" rx="${0.25 * sc}" ry="${0.12 * sc}" class="ink-p"/><circle cx="0" cy="0" r="${0.105 * sc}" class="ink-h"/><path d="M${-0.03 * sc} ${0.095 * sc} L0 ${0.16 * sc} L${0.03 * sc} ${0.095 * sc}" class="ink-n"/></g>`;
    if (!small && people.length > 1) g += `<text x="${X(p.x)}" y="${Z(p.z) - 0.3 * sc}" class="pt">${i + 1}</text>`;
  });
  // caméras
  for (const c of cams) {
    const t = camTarget(S, c, people); const deg = (Math.atan2(t.z - c.z, t.x - c.x) * 180) / Math.PI;
    const col = c.crossed ? '#e53935' : camColor(c.id); const s = sc * (small ? 1.3 : 1);
    g += `<g transform="translate(${X(c.x)} ${Z(c.z)}) rotate(${deg})"><rect x="${-0.11 * s}" y="${-0.07 * s}" width="${0.16 * s}" height="${0.14 * s}" rx="${0.02 * s}" class="cam"/><path d="M${0.05 * s} ${-0.04 * s} L${0.13 * s} ${-0.065 * s} L${0.13 * s} ${0.065 * s} L${0.05 * s} ${0.04 * s}Z" class="cam"/></g>`;
    g += `<circle cx="${X(c.x)}" cy="${Z(c.z) + 0.2 * s}" r="${small ? 8 : 11}" fill="${col}"/><text x="${X(c.x)}" y="${Z(c.z) + 0.2 * s + (small ? 3.5 : 4.5)}" class="cl" ${small ? 'font-size="10"' : ''}>${c.id}</text>`;
    if (c.crossed) g += `<text x="${X(c.x) + 16}" y="${Z(c.z) - 10}" class="x">✗</text>`;
  }
  return `<svg class="an-svg ${small ? 'sm' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schéma vu de dessus">${g}</svg>`;
}

// =============================================================================
export function viewSetups(root, ctx) {
  state.angles = state.angles || {};
  const AS = state.angles;
  let S = setupById(AS.sel || 'croise');
  let crossed = false; let showAxis = true;
  let studio = null;
  root.innerHTML = `<div class="page an">
    <section class="an-hero">
      <div><span class="eyebrow">Angles & dispositifs caméra</span><h2>Où mettre mes caméras ?</h2>
      <p>Choisis une situation : je te montre la scène en 3D, où poser chaque caméra (A, B, C), <b>ce que voit chaque caméra</b>, et comment monter les plans.</p></div>
      <div class="an-rule">${ruleSVG()}<div><b>La règle des 180°</b><p>Trace une ligne imaginaire entre les deux personnes qui se parlent. <b>Toutes les caméras restent du même côté</b> (zone verte). Si une caméra passe de l'autre côté, au montage on croit que les personnes se tournent le dos.</p></div></div>
    </section>
    <div class="an-pick" id="pick">${SETUPS.map((x) => `<button class="an-card ${x.id === S.id ? 'on' : ''}" data-s="${x.id}"><div class="an-mini">${schemaSVG(x, { small: true })}</div><b>${x.emoji} ${esc(x.name)}</b><small>${esc(x.tag)}</small></button>`).join('')}</div>
    <section id="det"></section>
  </div>`;
  $$('.an-card', root).forEach((b) => (b.onclick = () => { S = setupById(b.dataset.s); AS.sel = S.id; crossed = false; save(); $$('.an-card', root).forEach((x) => x.classList.toggle('on', x === b)); renderDetail(true); }));

  function renderDetail(scroll) {
    const det = $('#det', root); const env = AS.env || (S.id === 'demo' ? 'loft-indus' : 'studio-podcast');
    const C = cropOf();
    det.innerHTML = `
      <div class="an-head"><span class="an-emo">${S.emoji}</span><div><h3>${esc(S.name)}</h3><p>${esc(S.kid)}</p><small><b>Idéal pour :</b> ${esc(S.use)}</small></div></div>
      <div class="an-stage">
        <div class="an-3d" id="an3d"></div>
        <div class="an-tools">
          <div class="an-tg"><button data-v="free" class="on">${icon('orbit')}Vue libre</button><button data-v="top">${icon('top')}Dessus</button>${S.cams.map((c, i) => `<button data-cam="${i}"><i style="background:${camColor(c.id)}">${c.id}</i>Caméra ${c.id}</button>`).join('')}<button data-v="quad">${icon('grid')}4 vues</button></div>
          <div class="an-tg">${S.axis ? `<button id="axBtn" class="on">${icon('ruler')}Ligne des 180°</button><button id="errBtn" class="warn">⚠️ Montre-moi l'erreur</button>` : ''}<label class="an-env">Décor <select id="envSel">${ENVS.map(([id, n]) => `<option value="${id}" ${id === env ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        </div>
        <p class="an-hint">Fais glisser pour tourner autour de la scène, pince ou molette pour zoomer. Les vignettes en bas montrent l'image de chaque caméra en direct.</p>
      </div>
      <h3 class="an-h">${icon('camera')} Ce que voit chaque caméra</h3>
      <div class="an-frames" id="frames">${S.cams.map((c) => `<figure><div class="an-fr"><span>Préparation de l'image…</span></div><figcaption><i style="background:${camColor(c.id)}">${c.id}</i>${esc(c.role)}</figcaption></figure>`).join('')}</div>
      <div id="errMsg"></div>
      <div class="an-2">
        <div class="card an-paper"><h3 class="an-h2">${icon('top')} Le plan vu de dessus</h3><div id="schema">${schemaSVG(S)}</div><p class="an-cap">Le trait pointillé rouge est la ligne des 180°. Les triangles montrent ce que voit chaque caméra.</p></div>
        <div class="card"><h3 class="an-h2">${icon('settings')} Réglage de chaque caméra</h3><div class="an-cams">${S.cams.map((c) => camCard(c, C)).join('')}</div></div>
      </div>
      <div class="an-3c">
        <div class="card"><h4>🛠️ Installation, pas à pas</h4><ol>${S.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
        <div class="card"><h4>✂️ Au montage</h4><ul>${S.edit.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="card"><h4>⚠️ Erreurs à éviter</h4><ul>${S.mistakes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </div>`;
    mount3D(env);
    $$('.an-tg button[data-v]', det).forEach((b) => (b.onclick = () => setV(b.dataset.v, b)));
    $$('.an-tg button[data-cam]', det).forEach((b) => (b.onclick = () => { if (!studio) return; studio.selectCam(+b.dataset.cam); studio.setView('camera'); mark(b); }));
    const ab = $('#axBtn', det); if (ab) ab.onclick = () => { showAxis = !showAxis; ab.classList.toggle('on', showAxis); drawAxis(); };
    const eb = $('#errBtn', det); if (eb) eb.onclick = () => { crossed = !crossed; eb.textContent = crossed ? '✅ Remettre la caméra C à sa place' : '⚠️ Montre-moi l\'erreur'; apply(); };
    $('#envSel', det).onchange = (e) => { AS.env = e.target.value; save(); if (studio) { studio.dispose(); studio = null; } mount3D(AS.env); };
    if (scroll) setTimeout(() => det.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
  const mark = (b) => { $$('.an-tg button[data-v], .an-tg button[data-cam]', root).forEach((x) => x.classList.toggle('on', x === b)); };
  function setV(v, b) {
    if (!studio) return; mark(b);
    if (v === 'quad') { studio.setView('quad'); return; }
    studio.setView('orbit');
    if (v === 'top') { studio.tweenCam(new studio.orbitCam.position.constructor(0, 6.2, 1.2), new studio.orbitCam.position.constructor(0, 0, 0.9)); }
    else home();
  }
  function home() { const V = studio.orbitCam.position.constructor; studio.tweenCam(new V(2.9, 2.7, 4.4), new V(0, 0.75, 0.7)); }
  function mount3D(env) {
    const host = $('#an3d', root); if (!host) return;
    if (studio) { studio.dispose(); studio = null; }
    try {
      studio = new Studio(host, { env, pose: 'chair', pip: false, main: 'orbit', labels: true });
      studio.thumbBottom = 10; studio.showDof = false; studio.showFrustum = false;
      window.__studio = studio;
    } catch (e) { host.innerHTML = '<p class="an-cap" style="padding:20px">La 3D n\'est pas disponible sur cet appareil. Le schéma ci-dessous reste valable.</p>'; return; }
    apply(true);
  }
  function drawAxis() {
    if (!studio) return;
    if (S.axis && showAxis) { const L = setupLayout(S, { crossC: crossed }); const a = L.people[S.axis[0]], b = L.people[S.axis[1]]; const good = S.cams.find((c) => c.id === 'B') || S.cams[0]; studio.setAxisLine([a, b], good); }
    else studio.setAxisLine(null);
  }
  function apply(first) {
    if (!studio) return;
    const envId = AS.env || (S.id === 'demo' ? 'loft-indus' : 'studio-podcast');
    const envDef = ENVIRONMENTS.find((e) => e.id === envId);
    const L = setupLayout(S, { env: envId, envDef, crossC: crossed });
    studio.sensor.w = 36; studio.applyPlan(L); studio.setSensor(36);
    drawAxis();
    if (first) { studio.orbitCam.position.set(3.4, 3.2, 5.2); studio.controls.target.set(0, 0.75, 0.7); studio.controls.update(); home(); }
    $('#schema', root).innerHTML = schemaSVG(S, { cams: L.cameras.map((c, i) => ({ ...S.cams[i], x: c.x, z: c.z, crossed: c.color === '#ff4d4d' })), people: L.people });
    const em = $('#errMsg', root);
    if (crossed) em.innerHTML = `<div class="note warn">${icon('warn')}<div><b>Regarde les images A et C :</b> les deux personnes regardent maintenant vers le même côté de l'écran. Au montage, on a l'impression qu'elles ne se parlent plus. C'est pour ça que toutes les caméras restent du même côté de la ligne.</div></div>`;
    else em.innerHTML = '';
    setTimeout(capture, first ? 1200 : 500);
  }
  function capture() {
    if (!studio) return;
    const figs = $$('#frames figure', root);
    studio.rigs.forEach((r, i) => {
      const f = figs[i]; if (!f) return; let url = null;
      try { url = studio.captureRig(i, 480, 270); } catch (_) { url = null; }
      const fr0 = $('.an-fr', f);
      fr0.innerHTML = url ? `<img src="${url}" alt="Image de la caméra ${esc(r.id)}">` : '<span>Image indisponible</span>';
      fr0.classList.toggle('bad', crossed && r.id === 'C');
      f.onclick = () => { studio.selectCam(i); studio.setView('camera'); mark($(`.an-tg button[data-cam="${i}"]`, root)); $('#an3d', root).scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    });
  }
  function camCard(c, C) {
    const F = camFacts(S, c, S.people);
    const real = Math.round(c.f / C.crop);
    return `<div class="an-cam"><i style="background:${camColor(c.id)}">${c.id}</i><div><b>${esc(c.role)}</b><p>${esc(c.framing)}</p>
      <div class="an-kv"><span><small>Focale</small>${c.f} mm <em>équiv. 24×36</em>${C.crop !== 1 ? `<em>≈ ${real} mm sur ${esc(C.name)}</em>` : ''}</span><span><small>Hauteur</small>${fr(c.h)} m</span><span><small>Distance</small>${fr(F.d, 1)} m</span>${F.ang != null ? `<span><small>Angle / regard</small>${F.ang}° ${F.ang < 25 ? '(presque de face)' : F.ang < 60 ? '(3/4)' : '(profil)'}</span>` : ''}</div></div></div>`;
  }
  renderDetail(false);
  ctx.onCleanup(() => { if (studio) { studio.dispose(); studio = null; } });
}

function ruleSVG() {
  return `<svg viewBox="0 0 220 120" class="an-rsvg" aria-hidden="true"><rect x="0" y="0" width="220" height="60" fill="#ff4d4d" opacity=".12"/><rect x="0" y="60" width="220" height="60" fill="#3ddc84" opacity=".16"/>
  <line x1="6" y1="60" x2="214" y2="60" stroke="#ff4d4d" stroke-width="2.5" stroke-dasharray="7 5"/>
  <g transform="translate(70 60) rotate(-90)"><ellipse rx="16" ry="8" fill="#e9e4dc"/><circle r="7" fill="#c69a7a"/><path d="M-2 6 L0 11 L2 6" fill="none" stroke="#333"/></g>
  <g transform="translate(150 60) rotate(90)"><ellipse rx="16" ry="8" fill="#e9e4dc"/><circle r="7" fill="#8a5a3e"/><path d="M-2 6 L0 11 L2 6" fill="none" stroke="#333"/></g>
  <g fill="#fff"><rect x="44" y="92" width="16" height="11" rx="2"/><rect x="102" y="100" width="16" height="11" rx="2"/><rect x="160" y="92" width="16" height="11" rx="2"/></g>
  <text x="110" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="#ff8a80">✗ interdit</text><text x="110" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#6ff0a8">✓ caméras ici</text></svg>`;
}
