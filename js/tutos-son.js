// =============================================================================
// REC STUDIO — Tutos animés « Son » : brancher un micro sans fil, un micro XLR,
// régler la caméra, réparer les problèmes. Dessins SVG animés en CSS,
// textes simples (niveau enfant) + précisions pour les pros.
// =============================================================================
import { WIRELESS_MICS, XLR_MICS, XLR_ROUTES, CAMERAS } from './data.js';
import { state, h, $, esc, icon, selectEl, setCamera, currentCamera } from './ui.js';

// ---------------------------------------------------------------- dessins SVG
const C = { tq: 'var(--tq)', co: 'var(--coral)', ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)', tx: 'var(--tx)', mut: 'var(--mut)', pan: 'var(--panel2)', line: 'var(--line2)', bl: 'var(--bl)' };
const lbl = (x, y, t, o = {}) => `<text x="${x}" y="${y}" class="tz-lbl" text-anchor="${o.a || 'middle'}" fill="${o.c || C.tx}" font-size="${o.s || 15}" font-weight="${o.w || 700}">${esc(t)}</text>`;
/** Caméra vue de face, prises sur le côté gauche */
function camera(x, y, o = {}) {
  const hp = o.hp !== false;
  return `<g class="${o.cls || ''}">
  <rect x="${x + 70}" y="${y - 14}" width="80" height="16" rx="3" fill="${C.line}"/>
  <rect x="${x}" y="${y}" width="220" height="140" rx="22" fill="#2b2f36" stroke="#181b20" stroke-width="3"/>
  <rect x="${x + 172}" y="${y}" width="48" height="140" rx="18" fill="#23262c"/>
  <circle cx="${x + 100}" cy="${y + 74}" r="52" fill="#15171b" stroke="#3a3f47" stroke-width="6"/>
  <circle cx="${x + 100}" cy="${y + 74}" r="30" fill="#0b2a3a"/><circle cx="${x + 88}" cy="${y + 62}" r="9" fill="#ffffff" opacity=".35"/>
  <circle cx="${x + 196}" cy="${y + 22}" r="6" fill="${C.bad}" class="tz-blink"/>
  ${o.xlr ? `<g><rect x="${x + 40}" y="${y - 52}" width="140" height="40" rx="8" fill="#3a3f47"/><circle cx="${x + 75}" cy="${y - 32}" r="12" fill="#15171b"/><circle cx="${x + 145}" cy="${y - 32}" r="12" fill="#15171b"/>${lbl(x + 110, y - 58, o.xlrLabel || 'XLR', { s: 12, c: C.mut })}</g>` : ''}
  ${o.ports === false ? '' : `<g class="${o.hl === 'mic' ? 'tz-pulse' : ''}"><circle cx="${x - 2}" cy="${y + 42}" r="11" fill="#15171b" stroke="${C.co}" stroke-width="4"/>${lbl(x - 22, y + 47, 'MIC', { a: 'end', c: C.co, s: 14 })}</g>
  ${hp ? `<g><circle cx="${x - 2}" cy="${y + 84}" r="11" fill="#15171b" stroke="${C.ok}" stroke-width="4"/>${lbl(x - 22, y + 89, '🎧', { a: 'end', s: 16 })}</g>` : lbl(x - 22, y + 89, 'pas de 🎧', { a: 'end', s: 12, c: C.mut })}`}
  </g>`;
}
function receiver(x, y, o = {}) {
  return `<g class="${o.cls || ''}"><rect x="${x}" y="${y}" width="74" height="48" rx="10" fill="#1d2025" stroke="#3a3f47" stroke-width="3"/>
  <rect x="${x + 10}" y="${y + 10}" width="34" height="18" rx="3" fill="#0b2a3a"/><circle cx="${x + 60}" cy="${y + 16}" r="6" fill="${o.led || C.ok}" class="${o.blink ? 'tz-blink' : ''}"/>
  <rect x="${x + 20}" y="${y + 48}" width="34" height="10" rx="2" fill="#3a3f47"/>
  ${o.label !== false ? lbl(x + 37, y - 10, 'Récepteur', { s: 13, c: C.mut }) : ''}</g>`;
}
function transmitter(x, y, o = {}) {
  return `<g class="${o.cls || ''}">${o.fur ? `<circle cx="${x + 23}" cy="${y + 6}" r="20" fill="#8a8f96" stroke="#6d7279" stroke-width="6" stroke-dasharray="2 4"/>` : ''}
  <rect x="${x}" y="${y}" width="46" height="46" rx="12" fill="#1d2025" stroke="#3a3f47" stroke-width="3"/>
  ${[0, 1, 2].map((i) => [0, 1, 2].map((j) => `<circle cx="${x + 14 + i * 9}" cy="${y + 14 + j * 9}" r="2.2" fill="#5b616a"/>`).join('')).join('')}
  <circle cx="${x + 38}" cy="${y + 8}" r="4" fill="${o.led || C.ok}" class="tz-blink"/></g>`;
}
function person(x, y, o = {}) {
  return `<g class="${o.cls || ''}">
  <path d="M${x - 70} ${y + 230} Q${x - 70} ${y + 90} ${x} ${y + 88} Q${x + 70} ${y + 90} ${x + 70} ${y + 230} Z" fill="${C.tq}" opacity=".9"/>
  <path d="M${x - 18} ${y + 92} L${x} ${y + 118} L${x + 18} ${y + 92}" fill="none" stroke="#ffffff" stroke-width="4" opacity=".7"/>
  <circle cx="${x}" cy="${y + 40}" r="46" fill="#f2c9a0"/>
  <path d="M${x - 46} ${y + 34} Q${x - 40} ${y - 14} ${x} ${y - 8} Q${x + 44} ${y - 12} ${x + 46} ${y + 32} Q${x + 30} ${y + 8} ${x} ${y + 10} Q${x - 30} ${y + 8} ${x - 46} ${y + 34}Z" fill="#5a3b28"/>
  <circle cx="${x - 16}" cy="${y + 40}" r="5" fill="#2a2119" class="tz-eyes"/><circle cx="${x + 16}" cy="${y + 40}" r="5" fill="#2a2119" class="tz-eyes"/>
  <circle cx="${x - 28}" cy="${y + 54}" r="7" fill="#ff9a9a" opacity=".5"/><circle cx="${x + 28}" cy="${y + 54}" r="7" fill="#ff9a9a" opacity=".5"/>
  <ellipse cx="${x}" cy="${y + 62}" rx="11" ry="${o.talk ? 7 : 4}" fill="#8a3b2b" class="${o.talk ? 'tz-talk' : ''}"/>
  </g>`;
}
const cable = (d, o = {}) => `<path d="${d}" pathLength="1" fill="none" stroke="${o.c || C.co}" stroke-width="${o.w || 6}" stroke-linecap="round" class="tz-draw" style="animation-delay:${o.delay || 0.3}s"/>`;
const waves = (x, y, o = {}) => `<g transform="translate(${x} ${y}) rotate(${o.rot || 0})">${[0, 1, 2].map((i) => `<path d="M${10 + i * 14} -${14 + i * 10} Q${22 + i * 16} 0 ${10 + i * 14} ${14 + i * 10}" fill="none" stroke="${o.c || C.tq}" stroke-width="5" stroke-linecap="round" class="tz-wave" style="animation-delay:${i * 0.25}s"/>`).join('')}</g>`;
function meter(x, y, o = {}) {
  const n = 12, w = 18, hmax = 110; const zone = o.zone || 'good';
  let s = `<g><rect x="${x - 10}" y="${y - hmax - 16}" width="${n * (w + 6) + 14}" height="${hmax + 34}" rx="12" fill="${C.pan}" stroke="${C.line}"/>`;
  for (let i = 0; i < n; i++) {
    const col = i < 7 ? C.ok : i < 10 ? C.warn : C.bad;
    const top = zone === 'low' ? 4 : zone === 'high' ? 12 : 9;
    const on = i < top;
    s += `<rect x="${x + i * (w + 6)}" y="${y - 10 - (i + 1) * (hmax / n) * 0.8}" width="${w}" height="${(i + 1) * (hmax / n) * 0.8}" rx="3" fill="${col}" opacity="${on ? 1 : 0.18}" class="${on ? 'tz-bar' : ''}" style="animation-delay:${(i % 4) * 0.12}s"/>`;
  }
  s += lbl(x + 6 * (w + 6), y + 14, zone === 'low' ? 'trop bas' : zone === 'high' ? 'trop fort !' : '−12 à −6 dB : parfait', { s: 13, c: zone === 'good' ? C.ok : zone === 'high' ? C.bad : C.warn });
  return s + '</g>';
}
const pointer = (x, y) => `<text x="${x}" y="${y}" font-size="40" class="tz-bounce">👆</text>`;
const bubble = (x, y, t) => `<g class="tz-pop"><rect x="${x}" y="${y}" width="${t.length * 11 + 34}" height="46" rx="23" fill="#ffffff"/><path d="M${x + 24} ${y + 44} l-10 18 l26 -18z" fill="#ffffff"/>${lbl(x + (t.length * 11 + 34) / 2, y + 30, t, { c: '#1c2427', s: 18 })}</g>`;
const stars = () => Array.from({ length: 18 }, (_, i) => `<text x="${40 + (i * 43) % 720}" y="${30 + (i * 67) % 180}" font-size="${18 + (i % 3) * 8}" class="tz-confetti" style="animation-delay:${(i % 6) * 0.15}s">${['⭐', '🎉', '✨', '🎵'][i % 4]}</text>`).join('');
const cross = (x, y) => `<g class="tz-pop" style="animation-delay:1.6s"><circle cx="${x}" cy="${y}" r="20" fill="${C.bad}"/><path d="M${x - 8} ${y - 8}l16 16m0-16l-16 16" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
const check = (x, y, d = 1.6) => `<g class="tz-pop" style="animation-delay:${d}s"><circle cx="${x}" cy="${y}" r="20" fill="${C.ok}"/><path d="M${x - 9} ${y}l6 7l12 -14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
function xlrPlug(x, y, o = {}) {
  return `<g class="${o.cls || ''}"><circle cx="${x}" cy="${y}" r="${o.r || 46}" fill="#3a3f47" stroke="#22252a" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${(o.r || 46) * 0.72}" fill="#15171b"/>
  ${[[-0.32, -0.22], [0.32, -0.22], [0, 0.34]].map(([a, b]) => `<circle cx="${x + a * (o.r || 46)}" cy="${y + b * (o.r || 46)}" r="${(o.r || 46) * 0.12}" fill="#d9b25a"/>`).join('')}
  <rect x="${x - 6}" y="${y - (o.r || 46) - 4}" width="12" height="10" rx="3" fill="#9aa1aa"/></g>`;
}
function micShape(x, y, kind) {
  if (/Canon/.test(kind)) return `<g><rect x="${x - 110}" y="${y - 16}" width="220" height="32" rx="16" fill="#3a3f47"/>${[...Array(9)].map((_, i) => `<rect x="${x - 90 + i * 18}" y="${y - 10}" width="8" height="20" rx="2" fill="#22252a"/>`).join('')}<rect x="${x + 110}" y="${y - 12}" width="26" height="24" rx="4" fill="#22252a"/></g>`;
  return `<g><rect x="${x - 34}" y="${y - 90}" width="68" height="120" rx="30" fill="#2b2f36"/>${[...Array(6)].map((_, i) => `<line x1="${x - 26}" y1="${y - 70 + i * 14}" x2="${x + 26}" y2="${y - 70 + i * 14}" stroke="#5b616a" stroke-width="3"/>`).join('')}<rect x="${x - 22}" y="${y + 30}" width="44" height="60" rx="8" fill="#3a3f47"/></g>`;
}
const knob = (x, y, deg, t = 'GAIN') => `<g><circle cx="${x}" cy="${y}" r="34" fill="#2b2f36" stroke="#3a3f47" stroke-width="4"/><g class="tz-knob" style="--to:${deg}deg;transform-origin:${x}px ${y}px"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 26}" stroke="${C.tq}" stroke-width="6" stroke-linecap="round"/></g>${lbl(x, y + 56, t, { s: 13, c: C.mut })}</g>`;
function toggle48(x, y, on) {
  return `<g><rect x="${x}" y="${y}" width="96" height="44" rx="22" fill="${on ? 'var(--warnbg)' : C.pan}" stroke="${on ? C.warn : C.line}" stroke-width="3"/><circle cx="${x + 22}" cy="${y + 22}" r="16" fill="${on ? C.warn : C.mut}" class="${on ? 'tz-toggle' : ''}"/>${lbl(x + 48, y + 72, on ? '48 V : ALLUMÉ ⚡' : '48 V : ÉTEINT', { s: 14, c: on ? C.warn : C.mut })}</g>`;
}
function screen(x, y, rows, sel, o = {}) {
  return `<g><rect x="${x}" y="${y}" width="340" height="${44 + rows.length * 38}" rx="16" fill="#1d2025" stroke="#3a3f47" stroke-width="4"/>${lbl(x + 18, y + 30, o.title || 'MENU', { a: 'start', s: 14, c: C.mut })}
  ${rows.map((r, i) => `<g class="${i === sel ? 'tz-sel' : ''}" style="animation-delay:${0.4 + i * 0.25}s"><rect x="${x + 10}" y="${y + 42 + i * 38}" width="320" height="32" rx="8" fill="${i === sel ? 'var(--tql)' : 'transparent'}" stroke="${i === sel ? C.tq : 'transparent'}" stroke-width="2"/>${lbl(x + 22, y + 64 + i * 38, r[0], { a: 'start', s: 14, c: '#e6edf2', w: 600 })}${r[1] ? lbl(x + 318, y + 64 + i * 38, r[1], { a: 'end', s: 14, c: i === sel ? C.tq : C.mut }) : ''}</g>`).join('')}</g>`;
}
function slider(x, y, pct, t) {
  return `<g><rect x="${x}" y="${y}" width="300" height="12" rx="6" fill="${C.pan}" stroke="${C.line}"/><rect x="${x}" y="${y}" width="${3 * pct}" height="12" rx="6" fill="${C.tq}" class="tz-grow" style="transform-origin:${x}px ${y}px"/><circle cx="${x + 3 * pct}" cy="${y + 6}" r="14" fill="#ffffff" stroke="${C.tq}" stroke-width="4" class="tz-slidein" style="--from:${-3 * pct}px"/>${lbl(x + 150, y + 44, t, { s: 14, c: C.tx2 || C.tx })}</g>`;
}
const svg = (inner) => `<svg viewBox="0 0 800 400" class="tz-svg" role="img">${inner}</svg>`;

// ---------------------------------------------------------------- textes caméra
function menuInfo(cam) {
  const sonyNew = cam.brand === 'Sony' && /Prise de vue/.test(cam.menus[0] || '');
  if (cam.id === 'canon-c70') return { path: 'MENU → Configuration audio', manual: ['Mode d\'enregistrement audio', 'Manuel'], level: 'Niveau d\'enregistrement', wind: ['Filtre anti-vent', 'Désactivé'], meter: 'Les vumètres sont affichés à l\'écran' };
  if (cam.brand === 'Sony') return { path: sonyNew ? 'MENU → Prise de vue → Enregistrement audio' : 'MENU → Réglages caméra 2 → Audio', manual: ['Enregistrement audio', 'Activé'], level: 'Niveau d\'enr. audio', wind: ['Réduct. bruit vent', 'Désactivé'], meter: 'Affichage niveau audio : Activé' };
  return { path: 'MENU → onglet rouge (Prise de vue) → Enr. son', manual: ['Enr. son', 'Manuel'], level: 'Niveau d\'enr.', wind: ['Filtre anti-vent', 'Désactivé'], meter: 'Les vumètres apparaissent à l\'écran en vidéo' };
}

// ---------------------------------------------------------------- les tutos
function tutoWireless(cam, mic) {
  const S = [];
  S.push({ t: 'Ouvre la boîte', kid: 'Sors les micros de leur boîte : ils s\'allument et se connectent tout seuls. Quand le petit voyant est vert, ils sont « copains » avec le récepteur !', pro: `Les kits sont livrés appairés. Sinon, relancez l'appairage depuis le récepteur (notice du ${mic.name}). Chargez tout avant le tournage.`,
    svg: () => svg(`<rect x="240" y="230" width="320" height="120" rx="26" fill="${C.pan}" stroke="${C.line}" stroke-width="3"/>${lbl(400, 380, 'Boîte de charge', { s: 13, c: C.mut })}${transmitter(250, 120, { cls: 'tz-up', led: C.ok })}${receiver(360, 118, { cls: 'tz-up', label: false })}${transmitter(500, 120, { cls: 'tz-up', led: C.ok })}${waves(300, 140)}${waves(500, 140, { rot: 180 })}${bubble(560, 40, 'Connectés !')}`) });
  S.push({ t: 'Accroche le micro', kid: 'Pince le micro sur ton t-shirt, au milieu de la poitrine, à environ une main sous le menton.', pro: 'Capsule à 15–20 cm de la bouche, orientée vers elle. Loin des colliers, foulards et cheveux longs. Bonnette en extérieur.',
    svg: () => svg(`${person(400, 60)}${transmitter(377, 196, { cls: 'tz-drop' })}<path d="M470 110 v80" stroke="${C.warn}" stroke-width="4" stroke-dasharray="6 6" class="tz-pop" style="animation-delay:1s"/>${lbl(480, 156, '15–20 cm', { a: 'start', c: C.warn, s: 15 })}${pointer(300, 240)}`) });
  S.push({ t: 'Pose le récepteur sur la caméra', kid: 'Glisse le récepteur dans la petite glissière tout en haut de la caméra. On l\'appelle la « griffe ».', pro: `Griffe de la ${cam.name} : ${cam.audio.shoe}. Une griffe « froide » suffit : la liaison audio passe par le câble.`,
    svg: () => svg(`${camera(300, 190, { hp: cam.audio.hp })}${receiver(373, 60, { cls: 'tz-slidedown' })}${lbl(410, 380, cam.name, { s: 14, c: C.mut })}`) });
  S.push({ t: 'Branche le câble dans le bon trou', kid: 'Prends le petit câble. Un bout dans le récepteur, l\'autre dans le trou marqué MIC sur le côté de la caméra. Pas dans le trou du casque 🎧 !', pro: 'Câble jack 3,5 mm TRS (2 anneaux noirs sur la fiche) pour une caméra. Le TRRS (3 anneaux) est fait pour les téléphones : sur une caméra, il peut donner un son absent ou très faible.',
    svg: () => svg(`${camera(380, 190, { hl: 'mic', hp: cam.audio.hp })}${receiver(453, 118)}${cable('M455 150 C 300 150, 300 232, 372 232')}${cam.audio.hp ? cross(290, 274) : ''}${check(290, 232, 2)}<g transform="translate(40 60)"><rect width="220" height="120" rx="14" fill="${C.pan}" stroke="${C.line}"/>${lbl(110, 26, 'La bonne fiche', { s: 14 })}<rect x="30" y="48" width="140" height="18" rx="9" fill="#c9ced4"/><rect x="80" y="48" width="6" height="18" fill="#22252a"/><rect x="120" y="48" width="6" height="18" fill="#22252a"/>${lbl(110, 92, 'TRS = 2 anneaux ✓', { s: 13, c: C.ok })}</g>`) });
  S.push({ t: 'Allume et vérifie les voyants', kid: 'Allume la caméra. Les voyants des micros et du récepteur doivent être verts. Si un voyant clignote en rouge, il faut recharger.', pro: `Portée annoncée : jusqu'à ${mic.range} m sans obstacle. Le corps humain et les murs la réduisent beaucoup : gardez le récepteur en vue des micros.`,
    svg: () => svg(`${camera(420, 200, { hp: cam.audio.hp })}${receiver(493, 128, { blink: true })}${cable('M495 160 C 380 160, 380 242, 412 242', { delay: 0 })}${transmitter(110, 150)}${waves(170, 172)}${waves(250, 172)}${waves(330, 172)}${lbl(130, 230, 'Micro', { s: 13, c: C.mut })}`) });
  S.push({ t: 'Règle la caméra (vite fait)', kid: 'Dans le menu de la caméra, mets le son en MANUEL et le niveau assez bas, vers un tiers. Le tuto « Régler la caméra » t\'explique tout.', pro: `${menuInfo(cam).path} (chemin indicatif, les noms exacts varient selon le firmware). Réglez principalement le volume sur le récepteur et gardez un niveau caméra modéré.`,
    svg: () => svg(`${screen(60, 70, [[menuInfo(cam).manual[0], menuInfo(cam).manual[1]], [menuInfo(cam).level, '≈ 1/3'], [menuInfo(cam).wind[0], menuInfo(cam).wind[1]]], 1, { title: 'SON' })}${slider(450, 200, 33, 'Niveau caméra ≈ 1/3')}`) });
  S.push({ t: 'Fais le test « 1, 2, 1, 2 »', kid: 'Parle normalement, comme si tu racontais une histoire. Les barres doivent danser dans le vert, et ne jamais toucher le rouge.', pro: 'Visez des pics entre −12 et −6 dBFS sur une voix normale, puis faites un essai en parlant fort. Écoutez au casque : souffle, frottements, coupures.',
    svg: () => svg(`${person(170, 90, { talk: true })}${bubble(250, 40, '1, 2… 1, 2 !')}${meter(470, 300)}`) });
  if (mic.rec) S.push({ t: 'Active la copie de secours', kid: 'Ton micro peut garder une copie du son à l\'intérieur. Allume-la : si le son coupe, tu auras quand même ta voix !', pro: `${mic.name} : enregistrement interne ${mic.rec}. Au montage, calez ce fichier sur le son de la caméra (synchronisation automatique dans la plupart des logiciels).`,
    svg: () => svg(`${transmitter(330, 130, { led: C.bad })}<circle cx="430" cy="150" r="14" fill="${C.bad}" class="tz-blink"/>${lbl(470, 156, 'REC', { a: 'start', c: C.bad, s: 22 })}<g class="tz-pop" style="animation-delay:.8s"><rect x="250" y="230" width="300" height="70" rx="14" fill="${C.pan}" stroke="${C.line}"/>${lbl(400, 262, '💾 Copie gardée dans le micro', { s: 15 })}${lbl(400, 286, String(mic.rec), { s: 12, c: C.mut, w: 500 })}</g>`) });
  S.push({ t: 'Bravo, tu es prêt !', kid: 'Micro accroché, câble dans MIC, voyants verts, barres dans le vert. Tu peux filmer !', pro: 'Avant chaque prise : batteries, voyants, niveau, casque. Enregistrez 10 s de silence de la pièce pour le montage.',
    svg: () => svg(`${stars()}${camera(300, 170, { hp: cam.audio.hp })}${receiver(373, 98, { label: false })}${check(560, 120, 0.3)}${lbl(400, 370, 'Tout est prêt 🎬', { s: 22 })}`) });
  return S;
}
function tutoXlr(cam, mic) {
  const S = [];
  const routes = XLR_ROUTES.filter((r) => r.when(cam));
  const route = routes[0];
  S.push({ t: 'Reconnais la prise XLR', kid: 'C\'est une grosse prise ronde avec 3 petits trous. C\'est la prise des pros : elle se verrouille avec un petit « clic ».', pro: 'XLR 3 broches symétrique : le câble peut être long (plusieurs mètres) sans ramasser de parasites. Pour débrancher, appuyez sur le petit bouton.',
    svg: () => svg(`${xlrPlug(260, 200, { cls: 'tz-pop' })}${lbl(260, 290, 'Prise XLR', { s: 16 })}${micShape(560, 210, mic.kind)}${lbl(560, 340, mic.name, { s: 14, c: C.mut })}${bubble(320, 50, 'Clic !')}`) });
  S.push({ t: mic.p48 ? 'Ton micro a besoin d\'un peu d\'électricité' : 'Ton micro n\'a pas besoin d\'électricité', kid: mic.p48 ? `Le ${mic.name} a besoin d\'un petit courant qui passe par le câble : le « 48 V » (on dit aussi « alimentation fantôme »).${mic.aa ? ' Ou alors une pile AA dedans.' : ''}` : `Le ${mic.name} est un micro dynamique : il marche tout seul. Laisse le « 48 V » éteint.`, pro: `${mic.kind} · Alimentation : ${mic.power}.${mic.p48 ? ' Sans 48 V, aucun son.' : ' Le 48 V ne l\'abîme pas, mais il ne sert à rien.'}`,
    svg: () => svg(`${micShape(250, 210, mic.kind)}${mic.p48 ? `<text x="330" y="190" font-size="70" class="tz-bounce">⚡</text>` : `<text x="330" y="190" font-size="60" class="tz-pop">🙂</text>`}${toggle48(500, 160, mic.p48)}`) });
  S.push({ t: cam.audio.xlr ? 'Ta caméra a des prises XLR' : 'Choisis ton « traducteur »', kid: cam.audio.xlr ? `Super : ta caméra (${cam.name}) peut recevoir des prises XLR.` : `Ta caméra (${cam.name}) n\'a pas de prise XLR. Il faut un petit boîtier qui fait le lien entre le micro et la caméra.`, pro: routes.map((r) => `• ${r.name} : ${r.how(cam)}`).join(' '),
    svg: () => svg(`${routes.slice(0, 3).map((r, i) => `<g class="tz-pop" style="animation-delay:${0.3 + i * 0.4}s"><rect x="${30 + i * 255}" y="70" width="230" height="230" rx="18" fill="${i === 0 ? 'var(--tql)' : C.pan}" stroke="${i === 0 ? C.tq : C.line}" stroke-width="3"/>${xlrPlug(95 + i * 255, 140, { r: 26 })}<path d="M${125 + i * 255} 140 h40" stroke="${C.co}" stroke-width="5" stroke-linecap="round"/><rect x="${170 + i * 255}" y="118" width="60" height="44" rx="8" fill="#2b2f36"/>${lbl(145 + i * 255, 230, r.short, { s: 15 })}${i === 0 ? lbl(145 + i * 255, 270, '✓ conseillé', { s: 13, c: C.ok }) : ''}</g>`).join('')}`) });
  S.push({ t: 'Branche le câble XLR', kid: 'Une prise dans le micro, l\'autre dans la caméra ou le boîtier. Pousse jusqu\'au « clic ».', pro: `${route ? route.how(cam) : ''}`,
    svg: () => svg(`${micShape(140, 220, mic.kind)}${route && route.id === 'recorder' ? `<rect x="520" y="170" width="200" height="120" rx="16" fill="#2b2f36"/>${lbl(620, 240, 'Enregistreur', { s: 16, c: '#fff' })}` : camera(520, 200, { xlr: true, xlrLabel: cam.audio.xlr ? 'Entrées XLR' : 'Adaptateur XLR', hp: cam.audio.hp })}${cable(route && route.id === 'recorder' ? 'M140 310 C 140 380, 520 380, 540 250' : 'M140 310 C 140 380, 480 380, 595 150', { w: 8 })}${bubble(300, 60, 'Clic !')}`) });
  S.push({ t: mic.p48 ? 'Allume le 48 V' : 'Laisse le 48 V éteint', kid: mic.p48 ? 'Sur la caméra ou le boîtier, mets l\'interrupteur 48 V sur ON. Le micro se réveille !' : 'Ton micro n\'en a pas besoin : laisse l\'interrupteur sur OFF.', pro: mic.p48 ? 'Branchez le câble avant d\'activer le 48 V, et coupez-le avant de débrancher (évite les « pops » dans le casque).' : 'Réglez l\'entrée sur « MIC » (et non « LINE »).',
    svg: () => svg(`${toggle48(250, 150, mic.p48)}${mic.p48 ? `<text x="430" y="200" font-size="64" class="tz-bounce">⚡</text>` : ''}${lbl(400, 330, 'Entrée réglée sur : MIC', { s: 16, c: C.tq })}`) });
  S.push({ t: 'Monte le gain', kid: 'Tourne le bouton GAIN doucement, en parlant, jusqu\'à ce que les barres dansent dans le vert.', pro: mic.hungry ? `${mic.name} : micro dynamique peu sensible, il demande beaucoup de gain (souvent ≈ 60 dB sur un SM7B). Si l'adaptateur n'en a pas assez, ajoutez un booster en ligne ou un enregistreur à préamplis puissants.` : 'Micro sensible : peu de gain suffit. Si ça sature, baissez le gain plutôt que le niveau caméra.',
    svg: () => svg(`${knob(220, 200, mic.hungry ? 230 : 140)}${meter(380, 300)}`) });
  S.push({ t: 'Place bien le micro', kid: `${mic.kid}`, pro: `Distance conseillée : ${mic.place}.`,
    svg: () => svg(`${person(260, 90, { talk: true })}${/Canon/.test(mic.kind) ? `<g class="tz-slidedown"><line x1="560" y1="20" x2="330" y2="70" stroke="#6d7279" stroke-width="8" stroke-linecap="round"/><g transform="translate(330 70) rotate(40) scale(.5)">${micShape(0, 0, mic.kind)}</g></g>${lbl(560, 130, 'Au-dessus, hors du cadre', { s: 14, c: C.warn })}` : `<g transform="translate(360 150) scale(.7)" class="tz-slidein" style="--from:120px">${micShape(0, 0, mic.kind)}</g>${lbl(520, 150, mic.place, { s: 14, c: C.warn, a: 'start' })}`}`) });
  S.push({ t: 'Bravo, c\'est branché !', kid: 'Prise XLR « clic », 48 V seulement si besoin, gain réglé, barres dans le vert. Action !', pro: 'Faites un essai de 10 s et réécoutez au casque avant la vraie prise.',
    svg: () => svg(`${stars()}${micShape(300, 220, mic.kind)}${check(500, 180, 0.3)}${lbl(400, 370, 'Son de pro 🎙️', { s: 22 })}`) });
  return S;
}
function tutoCamera(cam) {
  const m = menuInfo(cam);
  const S = [];
  S.push({ t: 'Ouvre le menu du son', kid: 'Appuie sur MENU et cherche la page du son (une petite icône de micro ou le mot « audio »).', pro: `${m.path}. Chemin indicatif : selon le modèle et la version du logiciel, les noms peuvent changer légèrement.`,
    svg: () => svg(`${screen(230, 60, [['Vidéo', ''], ['Son / Audio', '🎙️'], ['Mise au point', ''], ['Réglages', '']], 1)}${pointer(600, 190)}`) });
  S.push({ t: 'Mets le son en MANUEL', kid: 'En automatique, la caméra monte le son toute seule quand c\'est calme : ça fait « chhhh ». En manuel, c\'est toi le chef !', pro: `${m.manual[0]} : ${m.manual[1]}. ${cam.brand === 'Sony' ? 'Sur Sony, le niveau se règle ensuite dans « ' + m.level + ' ».' : 'Choisissez « Manuel » pour accéder au réglage du niveau.'}`,
    svg: () => svg(`${screen(230, 70, [[m.manual[0], m.manual[1]], [m.level, ''], [m.wind[0], '']], 0, { title: 'SON' })}${bubble(560, 40, 'Manuel !')}`) });
  S.push({ t: 'Règle le niveau vers un tiers', kid: 'Mets le niveau de la caméra assez bas, vers un tiers. On montera plutôt le volume sur le récepteur du micro.', pro: 'Le préampli d\'un appareil photo souffle quand on le pousse : partez d\'un niveau caméra modéré (point de départ indicatif) et ajustez avec le gain de la source pour des pics à −12/−6 dBFS.',
    svg: () => svg(`${slider(250, 160, 33, m.level + ' ≈ 1/3')}${knob(620, 170, 200, 'Récepteur')}${lbl(400, 330, 'Caméra plutôt bas · micro un peu plus haut', { s: 15, c: C.tq })}`) });
  S.push({ t: 'Éteins le filtre « vent » de la caméra', kid: 'Ce filtre sert surtout au petit micro de la caméra. Avec ton vrai micro, éteins-le et mets plutôt la bonnette poilue dehors.', pro: `${m.wind[0]} : ${m.wind[1]} avec un micro externe. Le vent se traite à la source (bonnette « poils »), un filtre coupe-bas peut s'ajouter au montage.`,
    svg: () => svg(`${screen(80, 90, [[m.wind[0], m.wind[1]]], 0, { title: 'SON' })}${transmitter(560, 200, { fur: true })}${lbl(583, 290, 'Bonnette dehors', { s: 14, c: C.mut })}<text x="660" y="160" font-size="44" class="tz-wind">💨</text>`) });
  S.push({ t: cam.audio.hp ? 'Branche ton casque' : 'Pas de prise casque ? Pas de panique', kid: cam.audio.hp ? 'Branche un casque dans le trou 🎧. Monte le volume du casque pour bien entendre : ça ne change pas l\'enregistrement.' : `Ta caméra (${cam.name}) n\'a pas de prise casque. Regarde les barres à l\'écran, et écoute sur le récepteur s\'il a une prise casque.`, pro: cam.audio.hp ? 'Volume casque ≠ niveau d\'enregistrement. Un casque fermé isole mieux du bruit autour.' : 'Faites un essai, relisez-le avec des écouteurs avant la vraie prise.',
    svg: () => svg(`${camera(380, 180, { hp: cam.audio.hp })}${cam.audio.hp ? `<text x="160" y="240" font-size="80" class="tz-bounce">🎧</text>${cable('M240 230 C 300 230, 320 264, 372 264', { c: C.ok })}` : `<text x="160" y="240" font-size="70">👀</text>${lbl(200, 290, 'Regarde les barres', { s: 14, c: C.mut })}`}`) });
  S.push({ t: 'Affiche les barres de son', kid: 'Fais apparaître les barres de son sur l\'écran : elles bougent quand tu parles.', pro: `${m.meter}.`,
    svg: () => svg(`<rect x="160" y="60" width="480" height="290" rx="20" fill="#0b2a3a" stroke="#3a3f47" stroke-width="6"/>${person(400, 110)}<g transform="translate(-70 0)">${meter(270, 330)}</g>`) });
  S.push({ t: 'Test et réécoute', kid: 'Filme 10 secondes en parlant, puis regarde la vidéo et écoute. Si c\'est clair, c\'est gagné !', pro: 'Vérifiez : pas de saturation, pas de souffle, pas de frottements, les deux voix (si deux micros) sur la bonne piste.',
    svg: () => svg(`${stars()}<rect x="250" y="100" width="300" height="200" rx="20" fill="#1d2025"/><path d="M370 160 l70 40 l-70 40 z" fill="#ffffff" class="tz-pop"/>${lbl(400, 340, '▶ Réécoute', { s: 18 })}`) });
  return S;
}
function tutoTrouble(cam) {
  return [
    { t: 'Pas de son du tout', kid: 'Vérifie : le câble est-il dans le trou MIC (pas 🎧) ? Le récepteur est-il allumé ? Le son est-il activé dans la caméra ?', pro: 'Câble TRRS (téléphone) au lieu de TRS, micro XLR à condensateur sans 48 V, ou « Enregistrement audio » désactivé.', svg: () => svg(`${camera(380, 180, { hl: 'mic', hp: cam.audio.hp })}${cross(300, 222)}<text x="120" y="230" font-size="70">🔇</text>`) },
    { t: 'Le son est tout petit', kid: 'Monte le volume sur le récepteur ou le gain, un petit peu à la fois, jusqu\'au vert.', pro: 'Micro dynamique avec peu de gain disponible, niveau caméra trop bas, ou micro trop loin de la bouche.', svg: () => svg(`${meter(260, 300, { zone: 'low' })}<text x="600" y="220" font-size="70" class="tz-bounce">🔈</text>`) },
    { t: 'Ça grésille ou ça « crache »', kid: 'Le son est trop fort : baisse le volume jusqu\'à ce que les barres ne touchent plus le rouge.', pro: 'Saturation (0 dBFS) : irréparable sur la piste caméra. Activez le canal de sécurité ou l\'enregistrement 32 bits flottants si votre micro le propose.', svg: () => svg(`${meter(260, 300, { zone: 'high' })}<text x="600" y="220" font-size="70" class="tz-shake">📢</text>`) },
    { t: 'On entend des frottements', kid: 'Le micro touche ton vêtement ou ton collier. Remets-le bien droit et loin des choses qui bougent.', pro: 'Faites une petite boucle de câble sous la pince (micro-cravate) et fixez-le avec un adhésif spécial si besoin.', svg: () => svg(`${person(400, 60)}${transmitter(377, 196)}<text x="470" y="250" font-size="50" class="tz-shake">👕</text>`) },
    { t: 'Le son coupe par moments', kid: 'Le micro est trop loin ou caché derrière ton corps. Rapproche-toi de la caméra ou tourne le micro vers elle.', pro: 'Le corps absorbe le 2,4 GHz : gardez une ligne de vue, évitez de mettre l\'émetteur dans une poche arrière, et activez l\'enregistrement interne si disponible.', svg: () => svg(`${transmitter(120, 170)}${waves(180, 192, { c: C.warn })}${lbl(400, 200, '. . . ✂ . . .', { s: 26, c: C.warn })}${receiver(600, 160)}`) },
    { t: 'Le vent souffle dans le micro', kid: 'Mets la bonnette poilue sur le micro et tourne le dos au vent.', pro: 'Bonnette « poils » sur chaque micro, émetteur sous le vêtement si possible. Un filtre coupe-bas au montage aide pour les restes.', svg: () => svg(`${transmitter(360, 180, { fur: true })}<text x="520" y="220" font-size="60" class="tz-wind">💨</text><text x="160" y="220" font-size="60">🧣</text>`) },
  ];
}

// ---------------------------------------------------------------- lecteur
const TABS = [
  { id: 'wireless', name: 'Micro sans fil', icon: 'mic' },
  { id: 'xlr', name: 'Micro XLR', icon: 'mic' },
  { id: 'camera', name: 'Régler la caméra', icon: 'camera' },
  { id: 'trouble', name: 'Ça ne marche pas ?', icon: 'wand' },
];
export function mountSoundTutos(host, opts = {}) {
  const st = { tab: opts.tab || 'wireless', i: 0, play: true, wId: opts.wireless || WIRELESS_MICS[0].id, xId: opts.xlr || XLR_MICS[0].id };
  let timer = null;
  host.innerHTML = `<div class="tuto">
    <div class="tz-tabs"></div>
    <div class="tz-pick"></div>
    <div class="tz-stage"><div class="tz-art"></div>
      <div class="tz-cap"><div class="tz-head"><span class="tz-num"></span><h3></h3></div><p class="tz-kid"></p><details class="tz-pro"><summary>🔧 Pour aller plus loin</summary><p></p></details></div></div>
    <div class="tz-ctl"><button class="btn sm" data-k="prev">◀</button><button class="btn sm pri" data-k="play"></button><button class="btn sm" data-k="next">▶</button><div class="tz-dots"></div><button class="btn sm" data-k="speak" title="Lire à voix haute">🔊 Lire</button><button class="btn sm" data-k="restart">↺ Recommencer</button></div>
  </div>`;
  const cam = () => currentCamera();
  const steps = () => st.tab === 'wireless' ? tutoWireless(cam(), WIRELESS_MICS.find((m) => m.id === st.wId)) : st.tab === 'xlr' ? tutoXlr(cam(), XLR_MICS.find((m) => m.id === st.xId)) : st.tab === 'camera' ? tutoCamera(cam()) : tutoTrouble(cam());
  function renderTabs() {
    const t = $('.tz-tabs', host); t.innerHTML = '';
    TABS.forEach((x) => { const b = h(`<button class="tz-tab ${x.id === st.tab ? 'on' : ''}">${icon(x.icon)}<span>${esc(x.name)}</span></button>`); b.onclick = () => { st.tab = x.id; st.i = 0; renderAll(); }; t.appendChild(b); });
  }
  function renderPick() {
    const p = $('.tz-pick', host); p.innerHTML = '';
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((x) => x.brand === b).map((x) => ({ id: x.id, label: `${x.brand} ${x.name}` })) }));
    p.appendChild(selectEl('Ma caméra', groups, cam().id, (v) => { setCamera(v); st.i = 0; renderAll(); }));
    if (st.tab === 'wireless') p.appendChild(selectEl('Mon micro sans fil', WIRELESS_MICS.map((m) => ({ id: m.id, label: m.name })), st.wId, (v) => { st.wId = v; st.i = 0; renderAll(); }));
    if (st.tab === 'xlr') p.appendChild(selectEl('Mon micro XLR', XLR_MICS.map((m) => ({ id: m.id, label: `${m.name} · ${m.kind}` })), st.xId, (v) => { st.xId = v; st.i = 0; renderAll(); }));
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
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!st.play) return;
    const S = steps(); const s = S[st.i];
    const ms = Math.max(6500, (s.kid.length + (state.level === 'Débutant' ? 0 : s.pro.length * 0.5)) * 60);
    timer = setTimeout(() => { if (!host.isConnected) return; if (st.i < S.length - 1) { st.i++; renderStep(); } else { st.play = false; renderStep(); } }, ms);
  }
  const stop = () => { st.play = false; clearTimeout(timer); };
  function renderAll() { renderTabs(); renderPick(); renderStep(); }
  host.querySelector('.tz-ctl').onclick = (e) => {
    const k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (k === 'prev') { stop(); st.i--; renderStep(); }
    if (k === 'next') { stop(); st.i++; renderStep(); }
    if (k === 'play') { st.play = !st.play; if (st.play && st.i >= steps().length - 1) st.i = 0; renderStep(); }
    if (k === 'restart') { st.i = 0; st.play = true; renderStep(); }
    if (k === 'speak') { try { const s = steps()[st.i]; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`${s.t}. ${s.kid}`); u.lang = 'fr-FR'; u.rate = 0.95; speechSynthesis.speak(u); } catch (_) { /* lecture vocale indisponible */ } }
  };
  renderAll();
  return {
    select(tab, id) { st.tab = tab; if (tab === 'wireless') st.wId = id; if (tab === 'xlr') st.xId = id; st.i = 0; st.play = true; renderAll(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    dispose() { clearTimeout(timer); try { speechSynthesis.cancel(); } catch (_) { /* rien */ } },
  };
}

// ---------------------------------------------------------------- catalogue
const yes = (v, t) => v === null || v === undefined ? '' : `<span class="chip ${v ? 'okc' : 'noc'}">${v ? '✓' : '✗'} ${t}</span>`;
export function mountMicCatalog(host, onTuto) {
  const F = { kind: 'wireless', brand: 'all', rec: false };
  host.innerHTML = `<div class="mc-filter"></div><div class="grid g2 mc-list"></div>`;
  function render() {
    const f = $('.mc-filter', host); f.innerHTML = '';
    const seg = h(`<div class="seg">${[['wireless', '📡 Sans fil'], ['xlr', '🎙️ XLR']].map(([k, t]) => `<button class="${F.kind === k ? 'on' : ''}" data-k="${k}">${t}</button>`).join('')}</div>`);
    seg.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (k) { F.kind = k; F.brand = 'all'; render(); } };
    f.appendChild(seg);
    const list = F.kind === 'wireless' ? WIRELESS_MICS : XLR_MICS;
    f.appendChild(selectEl('Marque', [{ id: 'all', label: 'Toutes' }, ...[...new Set(list.map((m) => m.brand))].map((b) => ({ id: b, label: b }))], F.brand, (v) => { F.brand = v; render(); }));
    if (F.kind === 'wireless') { const t = h(`<label class="mc-chk"><input type="checkbox" ${F.rec ? 'checked' : ''}> Avec copie de secours dans le micro</label>`); t.querySelector('input').onchange = (e) => { F.rec = e.target.checked; render(); }; f.appendChild(t); }
    const el = $('.mc-list', host); el.innerHTML = '';
    list.filter((m) => (F.brand === 'all' || m.brand === F.brand) && (!F.rec || m.rec)).forEach((m) => {
      const card = F.kind === 'wireless'
        ? h(`<div class="card mic-card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><small class="eyebrow" style="margin:0">${esc(m.brand)}</small><h3 style="margin:2px 0 4px">${esc(m.name)}</h3></div>${m.price ? `<span class="badge">≈ ${m.price} €*</span>` : ''}</div>
          <p class="mc-kid">${esc(m.kid)}</p>
          <div class="chips"><span class="chip">📶 ${m.range} m</span><span class="chip">👥 ${m.txMax} micro${m.txMax > 1 ? 's' : ''} max</span>${yes(!!m.rec, 'copie interne')}${yes(m.hp, 'prise casque')}${yes(m.lavIn, 'entrée cravate')}${yes(m.nc, 'anti-bruit')}</div>
          <p class="mc-sub">Sortie : ${esc(m.out)} · Kit : ${esc(m.kit)}${m.rec ? ` · Enregistrement : ${esc(m.rec)}` : ''}</p>
          ${m.notes.length ? `<ul class="mc-notes">${m.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
          <button class="btn sm pri">▶ Tuto : le brancher</button></div>`)
        : h(`<div class="card mic-card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><small class="eyebrow" style="margin:0">${esc(m.brand)}</small><h3 style="margin:2px 0 4px">${esc(m.name)}</h3></div><span class="badge ${m.p48 ? 'warn' : 'tq'}">${m.p48 ? '⚡ ' + esc(m.power) : 'Sans 48 V'}</span></div>
          <p class="mc-kid">${esc(m.kid)}</p>
          <div class="chips"><span class="chip">${esc(m.kind)}</span><span class="chip">🎯 ${esc(m.use)}</span>${m.usb ? '<span class="chip okc">+ USB-C</span>' : ''}${m.hungry ? '<span class="chip">🔊 demande beaucoup de gain</span>' : ''}</div>
          <p class="mc-sub">Placement : ${esc(m.place)}</p>
          <button class="btn sm pri">▶ Tuto : le brancher</button></div>`);
      $('button', card).onclick = () => onTuto(F.kind, m.id);
      el.appendChild(card);
    });
    if (F.kind === 'wireless') el.insertAdjacentHTML('beforeend', '<p class="mc-foot" style="grid-column:1/-1">* Prix neufs indicatifs du kit indiqué, relevés chez des revendeurs ; ils varient selon les offres. « — » : information non vérifiée, non affichée.</p>');
    else el.insertAdjacentHTML('beforeend', '<p class="mc-foot" style="grid-column:1/-1">Console de podcast type RØDECaster : elle a des entrées XLR et enregistre le son à part (on le cale sur l\'image au montage). Voir le tuto « Micro XLR ».</p>');
  }
  render();
}
export const TZ = { camera, receiver, transmitter, person, cable, waves, meter, pointer, bubble, stars, cross, check, lbl, svg, slider, knob, screen, C };
