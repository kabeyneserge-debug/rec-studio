// =============================================================================
// REC STUDIO — « Votre plan de tournage » : un schéma à suivre, étape par étape,
// construit à partir du calcul de l'assistant (et des photos de la pièce, si
// vous en avez envoyé). Chaque situation donne un plan différent.
// =============================================================================
import { state, save, h, $, $$, esc, icon } from './ui.js';
import { fmt, fmtM } from './optics.js';

export function buildRoadmap(P, inp) {
  const L = P.lens, cams = P.layout.cameras || [], scan = inp.scan, wx = P.weather;
  const g = (k) => (P.settings.rows.find((r) => r.k === k) || {}).v;
  const wireless = /sans fil/i.test(P.audio.solution || '');
  const phases = [];
  // 0 — montrer la pièce
  phases.push({ id: 'voir', e: '📸', c: 'sky', t: P.outdoor ? 'Repérer le lieu' : 'Montrer la pièce à l\'IA', when: 'Avant tout', tasks: P.outdoor
    ? [{ t: 'Choisissez un endroit à l\'ombre légère', d: 'Un fond un peu plus sombre que le visage, sans passage derrière vous.' }, { t: 'Regardez la météo du jour', d: wx ? `Prévu : ${wx.name.toLowerCase()}. ${wx.tips[0]}` : 'Le plan s\'adapte à la météo choisie.' }]
    : [{ t: scan ? 'Pièce analysée ✓' : 'Envoyez 2 à 4 photos de la pièce', d: scan ? `${scan.resume}` : 'Facultatif mais très utile : l\'IA mesure la pièce, trouve le meilleur fond et adapte tout le plan.', action: scan ? null : 'scan' }] });
  // 1 — préparer
  const prep = [
    { t: 'Chargez toutes les batteries', d: `Caméra${cams.length > 1 ? 's' : ''}${wireless ? ', micros sans fil' : ''}${P.outdoor ? ', et une batterie de secours au chaud' : ''}. La veille, c'est mieux.` },
    { t: 'Formatez les cartes mémoire dans la caméra', d: 'Formatez-les dans la caméra (pas sur l\'ordinateur), après avoir sauvegardé les anciens fichiers.' },
    { t: 'Rassemblez le matériel', d: P.materials.slice(0, 6).join(' · ') },
  ];
  if (P.outdoor && wx && ['pluie', 'neige'].includes(wx.id)) prep.push({ t: 'Protégez la caméra', d: 'Housse de pluie (ou sac congélation), chiffon microfibre, pare-soleil.' });
  if (/ND/.test(g('Filtre ND') || '') && !/Pas/.test(g('Filtre ND'))) prep.push({ t: 'Prenez un filtre ND', d: `Il en faudra environ ${g('Filtre ND')}. Un ND variable est le plus simple.` });
  phases.push({ id: 'prep', e: '🧳', c: 'violet', t: 'Préparer', when: 'La veille', tasks: prep });
  // 2 — installer le lieu
  const room = [];
  if (!P.outdoor) { const wall = (P.distances || []).find((x) => /mur/.test(x[0])); room.push({ t: 'Dégagez le fond', d: `Rien de gênant derrière les personnes. Laissez ${wall ? wall[1] : 'environ 1,5 m'} entre elles et le mur : le fond sera plus doux et plus flou.` }); }
  room.push({ t: P.n > 1 ? `Installez les ${P.n} personnes` : 'Placez la personne', d: P.n > 1 ? `${P.arrangement === 'facing' ? 'Face à face, légèrement tournées vers la caméra.' : P.arrangement === 'arc' ? 'En arc autour de la table.' : P.arrangement === 'long' ? 'Côte à côte derrière la table.' : 'Côte à côte.'} Toutes à la même distance de la caméra pour qu'elles soient nettes.` : 'Au centre, assise bien droite, un peu tournée (épaules à 3/4) : c\'est plus naturel.', focus: 'people' });
  if (scan) scan.problemes.forEach((p) => room.push({ t: p.titre, d: p.solution, ai: true }));
  if (!P.outdoor) room.push({ t: 'Coupez ce qui fait du bruit', d: 'Clim, frigo, notifications, téléphones en mode avion. Fermez portes et fenêtres.' });
  phases.push({ id: 'lieu', e: '🪑', c: 'green', t: P.outdoor ? 'S\'installer' : 'Installer la pièce', when: '15 min', tasks: room });
  // 3 — caméras
  const camT = cams.length > 1
    ? cams.map((c) => ({ t: `Caméra ${c.id} — ${c.role}`, d: `${c.id === 'A' ? `En face, à ${fmtM(P.D)}` : `À ${fmtM(c.dist)}, ${Math.round(c.angle)}° sur le côté`}, objectif à ${fmtM(c.h)}${c.lensName ? `, ${c.lensName} à ${c.focal} mm` : ''}.`, focus: 'cam' + c.id }))
    : [{ t: P.layout.camera.handheld ? 'Tenez la caméra à bout de bras' : `Posez la caméra à ${fmtM(P.D)}`, d: `${P.layout.camera.handheld ? 'Écran retourné vers vous, objectif un peu au-dessus des yeux.' : `Sur trépied, objectif à hauteur des yeux (${fmtM(P.layout.camera.h)}).`}${L ? ` ${L.lens.name} à ${L.f} mm.` : ''}`, focus: 'camera' }];
  if (cams.length > 1) camT.push({ t: 'Vérifiez la ligne imaginaire', d: 'Toutes les caméras du même côté de la ligne qui relie les personnes.' });
  phases.push({ id: 'cam', e: '🎥', c: 'blue', t: cams.length > 1 ? `Placer les ${cams.length} caméras` : 'Placer la caméra', when: '10 min', tasks: camT });
  // 4 — lumières
  if (P.light.list.length) phases.push({ id: 'lum', e: '💡', c: 'amber', t: 'Allumer les lumières', when: '10 min', tasks: [
    ...P.light.list.map((l, i) => ({ t: `${l.roleName} : ${l.typeName}`, d: `${Math.abs(Math.round(l.az))}° ${l.az < 0 ? 'à gauche' : l.az > 0 ? 'à droite' : 'dans l\'axe'} de la caméra, à ${fmtM(l.dist)} du visage, ${fmtM(l.h)} de haut. ${l.pct} % au départ, ${l.k} K.`, focus: 'light' + i })),
    { t: 'Éteignez les plafonniers', d: 'Ils donnent une lumière de dessus, dure, et d\'une autre couleur.' },
  ] });
  // 5 — son
  phases.push({ id: 'son', e: '🎙️', c: 'pink', t: 'Installer le son', when: '10 min', tasks: [
    { t: P.audio.solution, d: (P.audio.steps || []).slice(0, 2).join(' '), focus: 'mics' },
    ...((P.audio.steps || []).slice(2, 4).map((s) => ({ t: s.split(/[.:]/)[0], d: s }))),
    { t: 'Faites le test « 1, 2, 1, 2 »', d: 'Pics entre −12 et −6 dB, jamais dans le rouge. Écoutez au casque.' },
  ] });
  // 6 — réglages
  phases.push({ id: 'reg', e: '⚙️', c: 'cyan', t: 'Régler la caméra', when: '5 min', tasks: [
    { t: 'Mode M (manuel vidéo)', d: 'Ainsi l\'image ne change pas toute seule pendant la prise.' },
    { t: `${g('Résolution') || '4K'} · ${g('Fréquence d\'images') || '25 i/s'} · ${P.settings.shutterTxt}`, d: 'La vitesse reste à environ 2 fois le nombre d\'images par seconde : mouvements naturels.' },
    { t: `Ouverture ${L ? 'f/' + fmt(L.N, 1) : ''} · ISO ${String(g('ISO') || '').split(' ')[0]}`, d: 'Montez la lumière avant de monter l\'ISO.' },
    { t: `Balance des blancs ${P.settings.kelvin} K · Profil ${P.settings.profileName}`, d: cams.length > 1 ? 'Exactement pareil sur toutes les caméras.' : 'Jamais en automatique : les couleurs resteraient instables.' },
    { t: `Mise au point : ${g('Autofocus')}`, d: 'Touchez le visage sur l\'écran pour vérifier que le cadre suit bien les yeux.' },
  ] });
  // 7 — tester
  phases.push({ id: 'test', e: '✅', c: 'lime', t: 'Tester 10 secondes', when: '5 min', tasks: [
    { t: 'Filmez un essai de 10 secondes', d: 'Parlez normalement, bougez un peu, puis regardez et écoutez l\'essai.' },
    { t: 'Vérifiez l\'image', d: 'Visage net, pas de zone blanche (zébras), fond sans objet gênant, rien de penché.' },
    { t: 'Faites vérifier par l\'IA', d: 'Une photo de l\'installation et de l\'écran de la caméra : l\'IA compare avec ce plan.', action: 'check' },
  ] });
  // 8 — tourner
  const shoot = [];
  if (cams.length > 1) shoot.push({ t: 'Lancez toutes les caméras, puis un clap', d: 'Tapez une fois dans les mains devant les caméras : au montage tout se cale tout seul.' });
  shoot.push({ t: 'Enregistrez 10 s de silence', d: 'Le « son de la pièce » sert à boucher les trous au montage.' });
  shoot.push({ t: 'Pendant les pauses', d: `Regardez les batteries${cams.length > 1 ? ', et que chaque caméra tourne toujours' : ''}. Buvez un verre d'eau : la voix reste claire.` });
  phases.push({ id: 'go', e: '🎬', c: 'red', t: 'Tourner', when: 'Action !', tasks: shoot });
  // 9 — après
  phases.push({ id: 'apres', e: '💾', c: 'slate', t: 'Après le tournage', when: 'Le soir même', tasks: [
    { t: 'Copiez les fichiers à 2 endroits', d: 'Ordinateur + disque externe (ou cloud), avant de reformater les cartes.' },
    { t: 'Rangez par dossiers', d: '01_Vidéo · 02_Son · 03_Musique · 04_Export. Le montage sera bien plus simple.' },
  ] });
  return phases;
}

export function renderRoadmap(host, P, inp, { onFocus, onScan, onCheck }) {
  const key = `${P.vt.id}-${P.n}-${P.layout.cameras?.length || 1}-${inp.room.preset}-${inp.scan ? 'scan' : ''}`;
  const done = (state.checks.road || (state.checks.road = {}))[key] || (state.checks.road[key] = {});
  const phases = buildRoadmap(P, inp);
  const all = phases.reduce((n, p) => n + p.tasks.length, 0);
  const draw = () => {
    const nDone = Object.values(done).filter(Boolean).length;
    host.innerHTML = `<div class="road-h"><div><h3>${icon('wand')} Votre plan de tournage</h3><p>${phases.length} étapes, construites pour <b>votre</b> situation : ${esc(P.vt.name.toLowerCase())}, ${P.n} personne${P.n > 1 ? 's' : ''}, ${P.layout.cameras?.length || 1} caméra${(P.layout.cameras?.length || 1) > 1 ? 's' : ''}${P.outdoor ? ', dehors' : ''}${inp.scan ? ', avec votre vraie pièce' : ''}. Cochez au fur et à mesure.</p></div><div class="road-prog"><div class="ring" style="--p:${Math.round((nDone / all) * 100)}" data-v="${Math.round((nDone / all) * 100)}%"></div><small>${nDone}/${all} faits</small></div></div>
      <ol class="road">${phases.map((p, pi) => {
        const pd = p.tasks.filter((_, ti) => done[`${p.id}-${ti}`]).length;
        return `<li class="road-p ${pd === p.tasks.length ? 'done' : ''}" data-c="${p.c}"><div class="road-dot"><span>${p.e}</span></div><div class="road-body"><div class="road-t"><b>${pi + 1}. ${esc(p.t)}</b><em>${esc(p.when)}</em><span class="road-n">${pd}/${p.tasks.length}</span></div>
          <ul>${p.tasks.map((t, ti) => `<li class="${done[`${p.id}-${ti}`] ? 'ok' : ''} ${t.ai ? 'ai' : ''}"><label><input type="checkbox" data-k="${p.id}-${ti}" ${done[`${p.id}-${ti}`] ? 'checked' : ''}><span><b>${t.ai ? '🤖 ' : ''}${esc(t.t)}</b><small>${esc(t.d || '')}</small></span></label>
            ${t.focus ? `<button class="ibtn" data-focus="${t.focus}" title="Voir en 3D">${icon('eye')}</button>` : ''}${t.action === 'scan' ? '<button class="btn sm pri" data-act="scan">📸 Envoyer des photos</button>' : ''}${t.action === 'check' ? '<button class="btn sm pri" data-act="check">🔍 Vérifier</button>' : ''}</li>`).join('')}</ul></div></li>`;
      }).join('')}</ol>`;
    $$('input[type=checkbox]', host).forEach((c) => (c.onchange = () => { done[c.dataset.k] = c.checked; save(); draw(); }));
    $$('[data-focus]', host).forEach((b) => (b.onclick = () => onFocus(b.dataset.focus)));
    $$('[data-act=scan]', host).forEach((b) => (b.onclick = onScan));
    $$('[data-act=check]', host).forEach((b) => (b.onclick = onCheck));
  };
  draw();
}
