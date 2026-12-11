// =============================================================================
// REC STUDIO — Tutos animés : filtres ND et tournage à plusieurs caméras.
// Même principe que les tutos « Son » : dessins SVG animés + phrases simples.
// =============================================================================
import { TZ } from './tutos-son.js';
import { state, h, $, esc, icon } from './ui.js';

const { camera, person, bubble, stars, cross, check, lbl, svg, C } = TZ;

/** Lecteur générique : tabs = [{ id, name, icon, steps: () => [...] }] */
export function mountTutoPlayer(host, tabs, opts = {}) {
  const st = { tab: opts.tab || tabs[0].id, i: 0, play: opts.autoplay !== false };
  let timer = null;
  host.innerHTML = `<div class="tuto">
    ${tabs.length > 1 ? '<div class="tz-tabs"></div>' : ''}
    <div class="tz-stage"><div class="tz-art"></div>
      <div class="tz-cap"><div class="tz-head"><span class="tz-num"></span><h3></h3></div><p class="tz-kid"></p><details class="tz-pro"><summary>🔧 Pour aller plus loin</summary><p></p></details></div></div>
    <div class="tz-ctl"><button class="btn sm" data-k="prev">◀</button><button class="btn sm pri" data-k="play"></button><button class="btn sm" data-k="next">▶</button><div class="tz-dots"></div><button class="btn sm" data-k="speak" title="Lire à voix haute">🔊 Lire</button><button class="btn sm" data-k="restart">↺ Recommencer</button></div>
  </div>`;
  const steps = () => tabs.find((t) => t.id === st.tab).steps();
  function renderTabs() {
    const t = $('.tz-tabs', host); if (!t) return; t.innerHTML = '';
    tabs.forEach((x) => { const b = h(`<button class="tz-tab ${x.id === st.tab ? 'on' : ''}">${icon(x.icon)}<span>${esc(x.name)}</span></button>`); b.onclick = () => { st.tab = x.id; st.i = 0; renderTabs(); renderStep(); }; t.appendChild(b); });
  }
  function renderStep() {
    const S = steps(); st.i = Math.max(0, Math.min(S.length - 1, st.i)); const s = S[st.i];
    $('.tz-art', host).innerHTML = s.svg();
    $('.tz-num', host).textContent = st.i + 1; $('.tz-head h3', host).textContent = s.t;
    $('.tz-kid', host).textContent = s.kid; $('.tz-pro p', host).textContent = s.pro;
    $('.tz-pro', host).open = state.level !== 'Débutant';
    $('.tz-dots', host).innerHTML = S.map((_, j) => `<i class="${j === st.i ? 'on' : j < st.i ? 'done' : ''}"></i>`).join('');
    [...$('.tz-dots', host).children].forEach((d, j) => { d.onclick = () => { st.i = j; stop(); renderStep(); }; });
    $('[data-k=play]', host).textContent = st.play ? '⏸ Pause' : '▶ Lecture';
    clearTimeout(timer);
    if (st.play) timer = setTimeout(() => { if (!host.isConnected) return; if (st.i < S.length - 1) st.i++; else st.play = false; renderStep(); }, Math.max(6500, (s.kid.length + (state.level === 'Débutant' ? 0 : s.pro.length * 0.5)) * 60));
  }
  const stop = () => { st.play = false; clearTimeout(timer); };
  host.querySelector('.tz-ctl').onclick = (e) => {
    const k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (k === 'prev') { stop(); st.i--; renderStep(); }
    if (k === 'next') { stop(); st.i++; renderStep(); }
    if (k === 'play') { st.play = !st.play; if (st.play && st.i >= steps().length - 1) st.i = 0; renderStep(); }
    if (k === 'restart') { st.i = 0; st.play = true; renderStep(); }
    if (k === 'speak') { try { const s = steps()[st.i]; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`${s.t}. ${s.kid}`); u.lang = 'fr-FR'; u.rate = 0.95; speechSynthesis.speak(u); } catch (_) { /* lecture vocale indisponible */ } }
  };
  renderTabs(); renderStep();
  return { dispose() { clearTimeout(timer); try { speechSynthesis.cancel(); } catch (_) { /* rien */ } } };
}

// ---------------------------------------------------------------- filtres ND
const sunSvg = (x, y, r = 40) => `<g class="tz-spin-slow" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd166"/>${[...Array(10)].map((_, i) => { const a = i * Math.PI / 5; return `<line x1="${x + Math.cos(a) * (r + 8)}" y1="${y + Math.sin(a) * (r + 8)}" x2="${x + Math.cos(a) * (r + 26)}" y2="${y + Math.sin(a) * (r + 26)}" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>`; }).join('')}</g>`;
function lcd(x, y, mode) {
  // écran de contrôle : 'over' (brûlé, zébras), 'ok', 'cross' (croix du ND variable)
  const fill = mode === 'over' ? '#f6f6f2' : '#7fb0d6';
  return `<g><rect x="${x}" y="${y}" width="260" height="150" rx="14" fill="#1d2025" stroke="#3a3f47" stroke-width="5"/><rect x="${x + 12}" y="${y + 12}" width="236" height="126" rx="6" fill="${fill}"/>
  ${mode === 'over' ? `<g opacity=".55" class="tz-blink">${[...Array(12)].map((_, i) => `<line x1="${x + 12 + i * 22}" y1="${y + 12}" x2="${x + 12 + i * 22 - 60}" y2="${y + 138}" stroke="#222" stroke-width="5"/>`).join('')}</g>` : `<rect x="${x + 12}" y="${y + 100}" width="236" height="38" fill="#6aa36a"/><circle cx="${x + 130}" cy="${y + 72}" r="22" fill="#f2c9a0"/><rect x="${x + 104}" y="${y + 94}" width="52" height="44" rx="14" fill="${C.tq}"/>`}
  ${mode === 'cross' ? `<path d="M${x + 12} ${y + 12} L${x + 248} ${y + 138} M${x + 248} ${y + 12} L${x + 12} ${y + 138}" stroke="#2a1d3a" stroke-width="34" opacity=".55"/>` : ''}</g>`;
}
const ndDisc = (x, y, dark, cls = '') => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="56" fill="#22252a" stroke="#9aa1aa" stroke-width="6"/><circle cx="${x}" cy="${y}" r="46" fill="#000" opacity="${dark}"/><circle cx="${x - 16}" cy="${y - 16}" r="10" fill="#fff" opacity=".25"/></g>`;
export function ndSteps() {
  return [
    { t: 'Trop de soleil = image blanche', kid: 'Dehors, en plein soleil, il y a énormément de lumière. Si tu gardes tes réglages normaux, l\'image devient toute blanche : on dit qu\'elle est « brûlée ».', pro: 'Les zébras clignotent sur les zones surexposées. Une zone brûlée ne se récupère pas au montage.',
      svg: () => svg(`${sunSvg(110, 90)}${lcd(400, 110, 'over')}${lbl(530, 300, 'Trop clair !', { c: C.bad, s: 20 })}`) },
    { t: 'Les fausses bonnes idées', kid: 'Tu pourrais fermer le diaphragme ou accélérer la vitesse. Mais si tu fermes, l\'arrière-plan devient net. Et si tu accélères, les mouvements deviennent saccadés, comme un robot.', pro: 'On garde la règle des 180° : vitesse ≈ 2 × la cadence (1/50 s en 25 i/s). Fermer à f/16 fait perdre le flou d\'arrière-plan et peut adoucir l\'image (diffraction).',
      svg: () => svg(`<g transform="translate(70 70)"><rect width="300" height="230" rx="18" fill="${C.pan}" stroke="${C.line}"/>${lbl(150, 40, 'Fermer à f/16', { s: 18 })}${lbl(150, 120, '🌳🏠🌳', { s: 46 })}${lbl(150, 180, 'fond trop net', { s: 15, c: C.mut })}</g>${cross(220, 330)}<g transform="translate(430 70)"><rect width="300" height="230" rx="18" fill="${C.pan}" stroke="${C.line}"/>${lbl(150, 40, 'Vitesse 1/1000', { s: 18 })}<text x="150" y="130" font-size="46" text-anchor="middle" class="tz-shake">🤖</text>${lbl(150, 180, 'mouvements saccadés', { s: 15, c: C.mut })}</g>${cross(580, 330)}`) },
    { t: 'Le filtre ND : des lunettes de soleil', kid: 'Le filtre ND se visse devant l\'objectif. Il assombrit tout, sans changer les couleurs. Comme des lunettes de soleil pour ta caméra !', pro: 'ND = « densité neutre ». Il retire de la lumière de façon égale sur toutes les couleurs. Chaque « stop » divise la lumière par 2.',
      svg: () => svg(`${sunSvg(90, 80, 30)}${camera(180, 170, { ports: false })}${ndDisc(280, 244, 0.6, 'tz-slidein')}<text x="245" y="140" font-size="44" class="tz-drop">🕶️</text>${lcd(500, 120, 'ok')}${check(630, 320, 1.4)}`) },
    { t: 'Fixe ou variable ?', kid: 'Le filtre fixe a toujours la même force. Le filtre variable se tourne comme un bouton de volume : plus tu tournes, plus il assombrit. Pour débuter, le variable est le plus pratique.', pro: 'ND variable : 2 polariseurs superposés, souvent ND2–ND32 ou ND8–ND128. Les fixes donnent une meilleure image aux fortes densités.',
      svg: () => svg(`${ndDisc(220, 190, 0.5)}${lbl(220, 300, 'Fixe : ND16', { s: 16 })}<g class="tz-turn" style="transform-origin:560px 190px">${ndDisc(560, 190, 0.5)}<path d="M560 120 l10 14 h-20z" fill="${C.tq}"/></g><circle cx="560" cy="190" r="46" fill="#000" class="tz-darken"/>${lbl(560, 300, 'Variable : on tourne', { s: 16 })}`) },
    { t: 'Combien de ND ?', kid: 'Plus il y a de soleil, plus le filtre doit être fort. L\'assistant fait le calcul pour toi selon la météo : regarde la ligne « Filtre ND » dans ta fiche.', pro: 'Repère à f/2.8, 1/50 s, ISO 100 : ciel couvert ≈ 3 à 4 stops (ND8–ND16) ; plein soleil ≈ 6 à 7 stops (ND64–ND128). En profil Log (ISO de base plus haut, ex. 800), ajoutez ≈ 3 stops. Valeurs indicatives : vérifiez avec les zébras.',
      svg: () => svg(`${[['☁️', 'Nuageux', 'ND8 – ND16', 0.35], ['🌤️', 'Soleil voilé', 'ND16 – ND32', 0.55], ['☀️', 'Plein soleil', 'ND64 – ND128', 0.8], ['🏔️', 'Neige / plage', 'encore plus', 0.92]].map(([e, t, v, d], i) => `<g class="tz-pop" style="animation-delay:${0.2 + i * 0.35}s"><rect x="${30 + i * 190}" y="80" width="170" height="230" rx="16" fill="${C.pan}" stroke="${C.line}"/>${lbl(115 + i * 190, 140, e, { s: 44 })}${lbl(115 + i * 190, 185, t, { s: 16 })}<circle cx="${115 + i * 190}" cy="235" r="26" fill="#000" opacity="${d}" stroke="#9aa1aa" stroke-width="4"/>${lbl(115 + i * 190, 295, v, { s: 15, c: C.tq })}</g>`).join('')}`) },
    { t: 'Attention à la croix', kid: 'Si tu tournes un filtre variable jusqu\'au bout, une grande croix sombre peut apparaître sur l\'image. Arrête-toi avant la fin, ou prends un filtre plus fort.', pro: 'Le « X » vient de la polarisation croisée aux densités maximales, surtout aux focales courtes. Restez avant la butée « MAX ».',
      svg: () => svg(`${lcd(270, 90, 'cross')}${lbl(400, 300, 'Stop avant la fin !', { c: C.warn, s: 20 })}${cross(620, 160)}`) },
    { t: 'Et en intérieur ?', kid: 'Dans un studio ou une pièce, tu n\'as presque jamais besoin de filtre ND : la lumière est déjà douce. Il sert surtout dehors, ou devant une grande fenêtre en plein soleil.', pro: 'En intérieur, le problème est plutôt le manque de lumière : on règle avec les lumières, pas avec l\'ISO ni le ND.',
      svg: () => svg(`${stars()}${person(250, 90)}<rect x="450" y="90" width="200" height="220" rx="12" fill="#bfe3ff" stroke="${C.line}" stroke-width="6"/><line x1="550" y1="90" x2="550" y2="310" stroke="${C.line}" stroke-width="6"/>${lbl(550, 350, 'ND seulement si le soleil entre fort', { s: 14, c: C.mut })}`) },
  ];
}

// ---------------------------------------------------------------- multicam (vue de dessus)
const SAMPLE = {
  people: [{ x: -0.62, z: -1.6, ry: 1.3 }, { x: 0.62, z: -1.6, ry: -1.3 }],
  cameras: [{ id: 'A', x: 0, z: 0.9, color: '#2ec4b6', aim: -1, role: 'Plan large' }, { id: 'B', x: 1.7, z: -1.45, color: '#ff9a76', aim: 0, role: 'Plan serré · Personne 1' }, { id: 'C', x: -1.7, z: -1.45, color: '#a78bfa', aim: 1, role: 'Plan serré · Personne 2' }],
};
function topView(L, show = {}) {
  const pts = [...L.people, ...L.cameras];
  const minX = Math.min(...pts.map((p) => p.x)) - 0.9, maxX = Math.max(...pts.map((p) => p.x)) + 0.9;
  const minZ = Math.min(...pts.map((p) => p.z)) - 0.8, maxZ = Math.max(...pts.map((p) => p.z)) + 0.8;
  const k = Math.min(760 / (maxX - minX), 360 / (maxZ - minZ));
  const ox = 400 - ((minX + maxX) / 2) * k, oz = 200 - ((minZ + maxZ) / 2) * k;
  const X = (x) => ox + x * k, Y = (z) => oz + z * k;
  const cx = L.people.reduce((s, p) => s + p.x, 0) / L.people.length, cz = L.people.reduce((s, p) => s + p.z, 0) / L.people.length;
  let g = `<rect x="10" y="10" width="780" height="380" rx="18" fill="none" stroke="${C.line}" stroke-dasharray="4 8"/>`;
  if (show.line && L.people.length > 1) {
    const a = L.people[0], b = L.people[L.people.length - 1];
    const dx = b.x - a.x, dz = b.z - a.z, ext = 1.5;
    g += `<line x1="${X(a.x - dx * ext)}" y1="${Y(a.z - dz * ext)}" x2="${X(b.x + dx * ext)}" y2="${Y(b.z + dz * ext)}" stroke="${C.warn}" stroke-width="5" stroke-dasharray="12 10" class="tz-draw" pathLength="1"/>`;
    g += `<rect x="0" y="0" width="0" height="0"/>`;
  }
  L.cameras.forEach((c, i) => {
    if (show.cams && !show.cams.includes(c.id)) return;
    const t = c.aim >= 0 && L.people[c.aim] ? L.people[c.aim] : { x: cx, z: cz };
    const ang = Math.atan2(t.z - c.z, t.x - c.x), spread = c.aim >= 0 ? 0.22 : 0.42, len = Math.hypot(t.x - c.x, t.z - c.z) * k + 30;
    const p1 = [X(c.x) + Math.cos(ang - spread) * len, Y(c.z) + Math.sin(ang - spread) * len], p2 = [X(c.x) + Math.cos(ang + spread) * len, Y(c.z) + Math.sin(ang + spread) * len];
    g += `<g class="tz-pop" style="animation-delay:${0.2 + i * 0.4}s"><path d="M${X(c.x)} ${Y(c.z)} L${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]}Z" fill="${c.color}" opacity=".18"/><g transform="translate(${X(c.x)} ${Y(c.z)}) rotate(${ang * 180 / Math.PI})"><rect x="-20" y="-15" width="34" height="30" rx="6" fill="${c.color}"/><rect x="14" y="-9" width="14" height="18" rx="3" fill="${c.color}"/></g>${lbl(X(c.x), Y(c.z) + 40, c.id, { s: 20, c: c.color })}</g>`;
  });
  L.people.forEach((p, i) => {
    const fx = Math.sin(p.ry || 0), fz = Math.cos(p.ry || 0);
    g += `<g><circle cx="${X(p.x)}" cy="${Y(p.z)}" r="24" fill="#f2c9a0" stroke="${C.tq}" stroke-width="5"/><line x1="${X(p.x)}" y1="${Y(p.z)}" x2="${X(p.x) + fx * 40}" y2="${Y(p.z) + fz * 40}" stroke="${C.tq}" stroke-width="5" stroke-linecap="round"/>${lbl(X(p.x), Y(p.z) + 6, String(i + 1), { s: 16, c: '#1c2427' })}</g>`;
  });
  return g;
}
export function multicamSteps(P) {
  const L = P && P.layout && P.layout.cameras && P.layout.cameras.length > 1 ? { people: P.layout.people, cameras: P.layout.cameras } : SAMPLE;
  const ids = L.cameras.map((c) => c.id);
  const tight = L.cameras.filter((c) => c.aim >= 0);
  return [
    { t: 'D\'abord le plan large', kid: 'La caméra A montre tout le monde. Elle ne bouge pas de tout le tournage : c\'est ta « sécurité » si un autre plan rate.', pro: 'On l\'appelle le « master ». Au montage, on revient sur lui quand plusieurs personnes parlent en même temps.',
      svg: () => svg(topView(L, { cams: ['A'] })) },
    { t: tight.length ? 'Puis les plans serrés, en croix' : 'Puis un deuxième angle', kid: tight.length ? 'Chaque caméra serrée filme UNE personne. Elle se place du côté opposé : comme ça, on voit bien le visage, tourné vers l\'autre.' : 'La deuxième caméra filme de côté. Elle donne du rythme quand on passe d\'un plan à l\'autre.', pro: tight.length ? 'Champ / contrechamp croisé : axes caméra à 15–35° du regard de la personne. Focale plus longue (≈ 65 mm équivalent) pour un plan rapproché.' : 'Un écart d\'au moins 30° entre deux angles évite l\'effet de « saut » au montage.',
      svg: () => svg(topView(L, { cams: ids })) },
    { t: 'La ligne imaginaire', kid: 'Imagine une ligne qui relie les personnes. Toutes les caméras restent du même côté. Si une caméra passe de l\'autre côté, on dirait que les gens se tournent le dos !', pro: 'Règle des 180° : franchir l\'axe inverse les directions de regard entre les plans.',
      svg: () => svg(topView(L, { cams: ids, line: true })) },
    { t: 'Les mêmes réglages partout', kid: 'Règle toutes les caméras pareil : même cadence, même vitesse, même couleur (balance des blancs en Kelvin), même profil. Sinon les images ne se ressemblent pas.', pro: 'Avec des modèles différents, filmez une charte grise au début pour égaliser les couleurs au montage.',
      svg: () => svg(`${L.cameras.slice(0, 3).map((c, i) => `<g class="tz-pop" style="animation-delay:${0.2 + i * 0.3}s"><rect x="${60 + i * 240}" y="70" width="200" height="240" rx="18" fill="${C.pan}" stroke="${c.color}" stroke-width="4"/>${lbl(160 + i * 240, 110, `Caméra ${c.id}`, { s: 18, c: c.color })}${['25 i/s', '1/50 s', '5 600 K', 'Même profil'].map((t, j) => lbl(160 + i * 240, 160 + j * 38, t, { s: 16 })).join('')}</g>`).join('')}${check(400, 350, 1.4)}`) },
    { t: 'Le clap de départ', kid: 'Lance toutes les caméras, puis tape une fois dans tes mains devant elles. Au montage, ce petit bruit sert à mettre toutes les vidéos ensemble, pile au même moment.', pro: 'Le pic sonore se repère sur chaque piste. Beaucoup de logiciels synchronisent aussi automatiquement par la forme d\'onde du son.',
      svg: () => svg(`<text x="400" y="150" font-size="90" text-anchor="middle" class="tz-bounce">👏</text>${L.cameras.slice(0, 4).map((c, i) => `<g><rect x="120" y="${200 + i * 42}" width="560" height="30" rx="6" fill="${C.pan}"/>${lbl(100, 222 + i * 42, c.id, { s: 16, c: c.color, a: 'end' })}<path d="M${140} ${215 + i * 42} ${[...Array(26)].map((_, j) => `L${140 + j * 20} ${215 + i * 42 + (j === 12 ? -14 : Math.sin(j * 1.7 + i) * 4)}`).join(' ')}" fill="none" stroke="${c.color}" stroke-width="3"/></g>`).join('')}<line x1="380" y1="190" x2="380" y2="${200 + L.cameras.length * 42}" stroke="${C.bad}" stroke-width="3" stroke-dasharray="6 6" class="tz-pop" style="animation-delay:1s"/>`) },
    { t: 'Au montage : on alterne', kid: 'Au montage, tu passes d\'une caméra à l\'autre : le plan serré quand quelqu\'un parle, le plan large quand tout le monde rit. C\'est ça qui rend la vidéo vivante !', pro: 'Montage multicam : créez une séquence multicaméra synchronisée, puis coupez en direct. Coupez sur un mouvement ou une fin de phrase.',
      svg: () => svg(`${stars()}<rect x="60" y="150" width="680" height="70" rx="12" fill="${C.pan}" stroke="${C.line}"/>${[0, 1, 0, 2, 0, 1, 2].map((ci, i) => { const c = L.cameras[ci] || L.cameras[0]; return `<g class="tz-pop" style="animation-delay:${0.2 + i * 0.25}s"><rect x="${70 + i * 95}" y="160" width="88" height="50" rx="8" fill="${c.color}"/>${lbl(114 + i * 95, 192, c.id, { s: 18, c: '#1c2427' })}</g>`; }).join('')}${lbl(400, 280, 'A · B · A · C … on change de caméra', { s: 16, c: C.mut })}`) },
  ];
}
export function mountMulticamTuto(host, P) { return mountTutoPlayer(host, [{ id: 'mc', name: 'Plusieurs caméras', icon: 'camera', steps: () => multicamSteps(P) }], { autoplay: false }); }
export function mountNdTuto(host) { return mountTutoPlayer(host, [{ id: 'nd', name: 'Filtres ND', icon: 'sun', steps: ndSteps }], { autoplay: false }); }
