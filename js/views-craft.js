// Éclairage, son, réglages d'image
import { CAMERAS, LIGHT_TYPES, LIGHT_SCHEMES, LIGHT_ROLES, MICS, PROFILES, EXPORTS, LIGHT_GEAR, MODIFIERS } from './data.js';
import { state, save, h, $, $$, esc, icon, cssVar, slider, segmented, selectEl, toggle, toast, currentCamera, currentLens, setCamera } from './ui.js';
import { mountViewport } from './scene-ui.js';
import { buildAudioKit, THREE } from './engine.js';
import { fmt, fmtM } from './optics.js';
import { mountSoundTutos, mountMicCatalog } from './tutos-son.js';
import { mountNdTuto } from './tutos-pro.js';

const seqControls = (seq) => {
  const bar = h(`<div class="seqbar">
    <button class="ibtn" data-a="restart" title="Recommencer">${icon('restart')}</button><button class="ibtn" data-a="prev" title="Retour en arrière">${icon('prev')}</button>
    <button class="ibtn on" data-a="toggle" title="Lecture / pause">${icon('pause')}</button><button class="ibtn" data-a="next" title="Étape suivante">${icon('next')}</button></div>`);
  const tg = $('[data-a=toggle]', bar);
  const sync = () => { const s = seq(); if (!s) { setTimeout(() => seq() && sync(), 0); return; } tg.innerHTML = icon(s.playing ? 'pause' : 'play'); };
  bar.onclick = (e) => { const b = e.target.closest('button'); if (!b || !seq()) return; const a = b.dataset.a; const s = seq();
    if (a === 'toggle') s.playing ? s.pause() : s.play(); else if (a === 'restart') s.restart(); else if (a === 'prev') s.prev(); else s.next(); sync(); };
  bar.sync = sync;
  return bar;
};
export { seqControls };

// ======================================================================== ÉCLAIRAGE
export function viewEclairage(root, ctx) {
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 04 · Laboratoire</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Laboratoire d'éclairage 3D</h2><p>Déplacez les sources dans la scène, observez les ombres sur le visage dans la vue caméra (en incrustation).</p></div></div>
    <div class="split"><div class="lab3d" id="lab"></div><div class="grid" style="gap:12px" id="side"></div></div>
    <div class="sec-h"><div><h2>Les sources de lumière</h2></div></div>
    <div class="grid g4">${LIGHT_TYPES.map((t) => `<div class="card"><h3>${esc(t.name)}</h3><p style="font-size:13px">${esc(t.desc)}</p><div class="prog" title="Douceur"><i style="width:${t.soft * 100}%"></i></div><small>Douceur typique</small></div>`).join('')}</div>
    <div class="sec-h"><div><h2>Les rôles</h2></div></div>
    <div class="grid g4">${Object.values(LIGHT_ROLES).map((r) => `<div class="card"><h3>${esc(r.name)}</h3><p style="font-size:13px;margin:0">${esc(r.desc)}</p></div>`).join('')}</div>
    <div class="sec-h"><div><h2>Loi de l'inverse du carré</h2><p>Pourquoi rapprocher une source change autant l'exposition.</p></div></div>
    <div class="card" id="isq"></div>
    <div class="sec-h"><div><h2>Lumières Godox et softbox</h2><p>Les lumières les plus utilisées pour les podcasts et YouTube, et les « boîtes » qui adoucissent la lumière (softbox). Chaque fiche dit à quoi elle sert, simplement.</p></div></div>
    <div id="lgcat"></div>
  </div>`;
  mountLightCatalog($('#lgcat', root));
  const V = mountViewport($('#lab', root), { env: 'empty', pose: 'chair', ambient: 0.06, main: 'camera' });
  ctx.onCleanup(() => V.dispose());
  const S = V.studio;
  const cam = currentCamera(), lens = currentLens();
  V.setGear(cam, cam.video[0], lens, Math.min(lens.fmax, Math.max(lens.fmin, 85 / (cam.sensor === 'FF' ? 1 : 1.5))));
  S.setAperture(2.8);
  S.person.anchor.position.set(0, 0, 0);
  S.placeCamera('front', 1.6);
  S.setEnvironment('empty'); S.person.anchor.position.set(0, 0, 0); S.placeCamera('front', 1.6);
  S.addFurniture('backdrop', 0, -1.6, 0);
  S.tweenCam(new THREE.Vector3(2.2, 2.6, 3.2), new THREE.Vector3(0, 0.9, 0), 0.01);
  let scheme = LIGHT_SCHEMES[0], type = 'softbox', sel = null;
  const side = $('#side', root);
  function apply() { S.applyScheme(scheme, type); sel = S.lights[0]; renderSide(); }
  function renderSide() {
    side.innerHTML = '';
    const c1 = h(`<div class="card"><h3>Schéma</h3></div>`);
    const chips = h('<div class="chips"></div>');
    LIGHT_SCHEMES.forEach((s) => { const b = h(`<button class="chip ${s === scheme ? 'on' : ''}">${esc(s.name)}</button>`); b.onclick = () => { scheme = s; apply(); }; chips.appendChild(b); });
    c1.append(chips, h(`<p style="font-size:13px;margin:10px 0 0">${esc(scheme.desc)}</p>`));
    c1.appendChild(h('<h4 style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:12px 0 6px">Source principale</h4>'));
    c1.appendChild(segmented(LIGHT_TYPES.filter((t) => ['softbox', 'led', 'panel', 'ring'].includes(t.id)).map((t) => ({ id: t.id, label: t.name.replace('Projecteur ', '') })), type, (v) => { type = v; apply(); }));
    side.appendChild(c1);
    const c2 = h(`<div class="card"><h3>Sources de la scène</h3></div>`);
    S.lights.forEach((l) => {
      const r = h(`<div class="lightrow ${l === sel ? 'on' : ''}" style="margin-bottom:6px"><span class="sw" style="color:#${l.spot.color.getHexString()};background:#${l.spot.color.getHexString()}"></span><div><b>${esc(LIGHT_ROLES[l.role].name)}</b><small>${esc(LIGHT_TYPES.find((t) => t.id === l.type).name)} · ${Math.round(S.lightPolar(l).az)}° · ${fmtM(S.lightPolar(l).dist)}</small></div></div>`);
      r.onclick = () => { sel = l; S.select(l.group); renderSide(); }; c2.appendChild(r);
    });
    if (sel) {
      const pol = S.lightPolar(sel);
      const mv = () => S.placeLightPolar(sel, pol.az, pol.dist, sel.params.h);
      c2.append(
        slider({ label: 'Angle', min: -180, max: 180, value: Math.round(pol.az), fmt: (v) => `${v}°`, onInput: (v) => { pol.az = v; mv(); } }),
        slider({ label: 'Distance', min: 0.5, max: 3.5, step: 0.05, value: pol.dist, fmt: fmtM, onInput: (v) => { pol.dist = v; mv(); } }),
        slider({ label: 'Hauteur', min: 0.5, max: 3, step: 0.05, value: sel.params.h, fmt: fmtM, onInput: (v) => { sel.params.h = v; sel.apply(); } }),
        slider({ label: 'Orientation', min: -50, max: 50, value: sel.params.yaw, fmt: (v) => `${v}°`, onInput: (v) => { sel.params.yaw = v; } }),
        slider({ label: 'Intensité', min: 0, max: 2, step: 0.05, value: sel.params.int, fmt: (v) => `${Math.round(v * 100)} %`, onInput: (v) => { sel.params.int = v; sel.apply(); } }),
        slider({ label: 'Température', min: 2700, max: 6500, step: 100, value: sel.params.k, fmt: (v) => `${v} K`, onInput: (v) => { sel.params.k = v; sel.apply(); } }),
        slider({ label: 'Diffusion', min: 0, max: 1, step: 0.05, value: sel.params.diff, fmt: (v) => `${Math.round(v * 100)} %`, onInput: (v) => { sel.params.diff = v; sel.type === 'softbox' ? sel.build() : sel.apply(); } }),
      );
    }
    side.appendChild(c2);
    side.appendChild(recoCard());
  }
  function recoCard() {
    const c = h(`<div class="card"><h3>Recommandation selon votre pièce</h3></div>`);
    const R = { room: state.lroom || 'small', kit: state.lkit || '2sb' };
    const out = h('<div style="margin-top:10px;font-size:13px;color:var(--tx2)"></div>');
    const upd = () => {
      const t = {
        small: { '1sb': 'Softbox à 45°, à 1 m du visage. Mur blanc du côté opposé comme réflecteur naturel. Évitez la lumière du plafonnier.', '2sb': 'Key à 45° (1 m), fill de l\'autre côté à 30–40 %. Placez-vous à 80 cm minimum du mur pour éviter l\'ombre portée.', '3pts': 'Petite pièce : remplacez la backlight par un petit panneau LED ou un tube posé au sol derrière vous.', ring: 'Ring light autour de l\'objectif à 60–80 cm. Ajoutez une lampe d\'ambiance chaude dans le fond pour casser le côté plat.', window: 'Fenêtre à 45° devant vous, jamais dans le dos. Rideau blanc fin = diffuseur gratuit.' },
        medium: { '1sb': 'Softbox à 45°, 1,2–1,5 m. Un réflecteur blanc ou argent en fill de l\'autre côté.', '2sb': 'Key et fill en softbox, rapport 2:1. Éloignez le sujet du fond de 1,5 m pour pouvoir l\'éclairer séparément.', '3pts': 'Schéma trois points complet, backlight à 2–2,3 m de haut derrière le sujet.', ring: 'Ring light pour les plans face caméra, complétée par une softbox latérale à faible puissance pour le modelé.', window: 'Fenêtre en key, réflecteur en fill, éventuellement un panneau LED réglé à 5 600 K.' },
        large: { '1sb': 'Grande softbox (90 cm ou plus) assez proche : une petite source loin devient dure.', '2sb': 'Key et fill proches du sujet. Éclairez le fond avec des lampes pratiques (lampes de décor).', '3pts': 'Trois points + une lumière sur le fond. Coupez les sources ambiantes pour garder le contrôle.', ring: 'La ring light reste efficace seulement à courte distance. Ajoutez des sources pour le décor.', window: 'Grandes fenêtres : attention aux variations du nuage. Gardez un panneau LED d\'appoint.' },
      };
      out.innerHTML = `<p style="margin:0">${esc(t[R.room][R.kit])}</p>`;
    };
    c.append(
      segmented([{ id: 'small', label: 'Petite pièce' }, { id: 'medium', label: 'Moyenne' }, { id: 'large', label: 'Grande' }], R.room, (v) => { R.room = state.lroom = v; save(); upd(); }),
      h('<div style="height:8px"></div>'),
      segmented([{ id: 'window', label: 'Fenêtre' }, { id: 'ring', label: 'Ring light' }, { id: '1sb', label: '1 softbox' }, { id: '2sb', label: '2 softbox' }, { id: '3pts', label: '3 sources' }], R.kit, (v) => { R.kit = state.lkit = v; save(); upd(); }),
      out,
    );
    upd();
    return c;
  }
  S.on('select', (i) => { if (i && i.light) { sel = i.light; renderSide(); } });
  let t; S.on('change', () => { clearTimeout(t); t = setTimeout(renderSide, 300); });
  apply();
  // inverse du carré
  const isq = $('#isq', root);
  const bar = h('<div style="margin-top:12px"></div>');
  const upd = (d) => { const e = 1 / (d * d); const stops = Math.log2(e); bar.innerHTML = `<div class="prog" style="height:12px"><i style="width:${Math.min(100, e * 100)}%"></i></div><p class="mono" style="margin:8px 0 0">À ${fmtM(d)} : ${fmt(e * 100, 0)} % de la lumière reçue à 1 m (${stops >= 0 ? '+' : ''}${fmt(stops, 1)} stop)</p>`; };
  isq.append(slider({ label: 'Distance source – sujet', min: 0.5, max: 4, step: 0.05, value: 1, fmt: fmtM, onInput: upd }), bar);
  upd(1);
}

// ======================================================================== SON
export function viewSon(root, ctx) {
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 05 · Son et microphones</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Prise de son</h2><p>Des tutos animés pour brancher ton micro et bien régler ta caméra, pas à pas. Simple comme un dessin animé.</p></div></div>
    <div id="tutos"></div>
    <div class="sec-h"><div><h2>Tous les micros</h2><p>Les micros sans fil et les micros XLR. Touchez « Tuto » pour voir comment brancher celui que vous avez.</p></div></div>
    <div id="miccat"></div>
    <div class="sec-h"><div><h2>Installation en 3D</h2><p>La même installation, en vrai volume : micro, émetteur, récepteur, perche.</p></div></div>
    <div class="lab3d" id="lab" style="height:min(64vh,580px)"></div>
    <div class="sec-h"><div><h2>Réglage des niveaux</h2><p>Simulateur : ajustez le gain pour que les pics restent entre −12 et −6 dBFS.</p></div></div>
    <div class="split"><div class="cvwrap"><canvas id="wave" width="900" height="260"></canvas></div><div class="card" id="lvlctl"></div></div>
    <div class="sec-h"><div><h2>Les familles de micros</h2></div></div>
    <div class="grid g2" id="mics"></div>
    <div class="sec-h"><div><h2>Brancher sur votre caméra</h2></div></div>
    <div class="card" id="conn"></div>
    <div class="sec-h"><div><h2>Notions essentielles</h2></div></div>
    <div class="grid g3">
      <div class="card"><h3>Gain</h3><p style="font-size:13px">Amplification à l'entrée. Réglez-le une seule fois au bon endroit de la chaîne (micro → récepteur → caméra). Évitez de cumuler deux gains élevés : le souffle s'additionne.</p></div>
      <div class="card"><h3>Pics et saturation</h3><p style="font-size:13px">0 dBFS est le plafond numérique. Au-delà, l'onde est écrêtée : le son « crache » et ne peut pas être réparé. Gardez 6 dB de marge.</p></div>
      <div class="card"><h3>Bruits parasites</h3><p style="font-size:13px">Ventilation, réfrigérateur, circulation, frottements de vêtements, réverbération. Coupez les appareils, ajoutez tapis, rideaux et coussins, et rapprochez le micro.</p></div>
      <div class="card"><h3>Monitoring au casque</h3><p style="font-size:13px">Seul le casque révèle un grésillement, un frottement ou un micro coupé. Utilisez un casque fermé branché sur la sortie casque de la caméra, du récepteur ou de l'enregistreur.</p></div>
      <div class="card"><h3>Silence de la pièce</h3><p style="font-size:13px">Enregistrez 10 secondes de silence sur place : au montage, ce « room tone » sert à boucher les coupes et à entraîner la réduction de bruit.</p></div>
      <div class="card"><h3>32 bits flottants</h3><p style="font-size:13px">Certains enregistreurs et systèmes sans fil enregistrent en 32 bits flottants : un niveau trop fort peut être redescendu sans écrêtage. Ce n'est pas une raison pour négliger le placement du micro.</p></div>
    </div>
  </div>`;
  // ---------- tutos animés + catalogue
  const T = mountSoundTutos($('#tutos', root));
  ctx.onCleanup(() => T.dispose());
  mountMicCatalog($('#miccat', root), (kind, id) => T.select(kind, id));
  // ---------- scène 3D animée
  const lab = $('#lab', root);
  const V = mountViewport(lab, { env: 'office', pose: 'chair', ambient: 0.5 });
  ctx.onCleanup(() => V.dispose());
  const S = V.studio, cam = currentCamera(), lens = currentLens();
  V.setGear(cam, cam.video[0], lens, Math.min(lens.fmax, Math.max(lens.fmin, 24)));
  S.person.anchor.position.set(0, 0, -0.4);
  S.placeCamera('front', 1.6);
  const k = S.addLight('softbox', 'key', { int: 0.9 }); S.placeLightPolar(k, -45, 1.4, 1.9);
  S.subjectTarget = 'chest';
  const kit = buildAudioKit(S);
  const W = (o, x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z));
  const txt = h(`<div class="seqtxt"><b></b><p></p><div class="steps"></div></div>`); lab.appendChild(txt);
  const meterBox = h(`<div class="seqtxt" style="top:auto;bottom:100px;left:auto;right:12px;width:240px;display:none"><b>Niveau d'enregistrement</b><div class="meter" style="margin-top:8px"><i></i><u></u></div><div class="scale"><span>-48</span><span>-24</span><span>-12</span><span>-6</span><span>0</span></div><p class="mono" style="margin-top:6px"></p></div>`); lab.appendChild(meterBox);
  const focus = (obj, offset, d = 0.9) => { const p = obj.getWorldPosition(new THREE.Vector3()); S.tweenCam(p.clone().add(offset.clone().normalize().multiplyScalar(d)), p, 1.2); };
  let meterAnim = null;
  const steps = [
    { t: 'Fixer le micro-cravate', d: 'Sur le sternum, 15 à 20 cm sous le menton, capsule orientée vers la bouche. Faites une petite boucle de câble sous la pince pour éviter qu\'il tire.', dur: 5,
      enter: () => { kit.boom.visible = false; meterBox.style.display = 'none'; kit.markAt(kit.lav); focus(kit.lav, new THREE.Vector3(0.6, 0.2, 1), 0.75); kit.setCable(kit.cableLav, [W(kit.lav, 0, 0, 0)], 0); kit.setCable(kit.cableCam, [W(kit.rx, 0, 0, 0), W(kit.rx, 0, 0, 0.001)], 0); },
      update: (s, e) => { kit.setCable(kit.cableLav, [W(S.person.spine, 0.03, 0.39, 0.12), W(S.person.spine, 0.06, 0.25, 0.14), W(S.person.spine, 0.12, 0.08, 0.1), W(S.person.pelvis, 0.15, 0.04, -0.02), W(S.person.pelvis, 0.09, 0.03, -0.12)], Math.min(1, e * 0.5)); } },
    { t: 'Installer l\'émetteur', d: 'Faites passer le câble sous le vêtement et clipsez l\'émetteur à la ceinture, dans le dos. Allumez-le, vérifiez la batterie et l\'appairage.', dur: 5,
      enter: () => { kit.markAt(kit.tx); focus(kit.tx, new THREE.Vector3(0.7, 0.3, -1), 0.9); },
      update: (s, e) => { kit.setCable(kit.cableLav, [W(S.person.spine, 0.03, 0.39, 0.12), W(S.person.spine, 0.06, 0.25, 0.14), W(S.person.spine, 0.12, 0.08, 0.1), W(S.person.pelvis, 0.15, 0.04, -0.02), W(S.person.pelvis, 0.09, 0.03, -0.12)], 0.5 + e * 0.5); } },
    { t: 'Brancher le récepteur', d: 'Glissez le récepteur dans la griffe de la caméra. Certains systèmes se connectent en numérique par la griffe ou l\'USB-C ; sinon on utilise le câble jack.', dur: 4,
      enter: () => { kit.markAt(kit.rx); focus(kit.rx, new THREE.Vector3(-0.8, 0.6, 0.6), 0.7); } },
    { t: 'Connecter le micro à la caméra', d: `Câble jack 3,5 mm TRS du récepteur vers l'entrée MIC. ${cam.audio.mic ? `Votre ${cam.name} possède cette entrée.` : ''} ${cam.audio.hp ? 'Branchez votre casque sur la sortie casque.' : 'Pas de prise casque sur ce boîtier : écoutez sur le récepteur si possible.'}`, dur: 4,
      enter: () => { kit.markAt(kit.rx); },
      update: (s, e) => { kit.setCable(kit.cableCam, [W(kit.rx, 0.02, 0, 0), W(kit.rx, 0.06, 0.03, 0), W(S.rig.tilt, -0.09, 0.08, -0.02), W(S.rig.tilt, -0.07, 0.06, -0.01)], e); } },
    { t: 'Positionner un micro sur perche', d: 'Micro canon 30 à 60 cm au-dessus et en avant de la bouche, pointé vers elle, juste hors du cadre. Suivez le visage quand il tourne.', dur: 6,
      enter: () => { kit.boom.visible = true; kit.marker.visible = false; S.setView('side'); },
      update: (s, e) => { const mouth = S.person.headWorld().add(new THREE.Vector3(0, -0.06, 0.08)); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(S.person.anchor.quaternion); const p = mouth.clone().add(new THREE.Vector3(0, 1.1 - e * 0.65, 0)).add(fwd.multiplyScalar(0.3)); kit.boom.position.copy(p); kit.boom.lookAt(mouth); } },
    { t: 'Régler les niveaux audio', d: 'Faites parler la personne à voix normale puis forte. Ajustez le gain pour que les pics restent entre −12 et −6 dBFS. Écoutez au casque.', dur: 7,
      enter: () => { meterBox.style.display = 'block'; S.setView('camera'); },
      update: (s, e) => { const lvl = -30 + e * 20 + Math.sin(performance.now() / 90) * 4 + Math.random() * 3; const pct = Math.max(0, Math.min(100, ((lvl + 48) / 48) * 100)); $('i', meterBox).style.left = pct + '%'; $('u', meterBox).style.left = (((-9 + 48) / 48) * 100) + '%'; $('p', meterBox).textContent = `Pic : ${fmt(lvl, 0)} dBFS ${lvl > -12 && lvl < -6 ? '✓ zone idéale' : lvl <= -12 ? '↑ monter le gain' : '↓ baisser'}`; } },
  ];
  const ctl = seqControls(() => S.sequence); lab.appendChild(ctl);
  S.playSequence(steps.map((s) => ({ ...s })), (i, st, end) => {
    $('b', txt).textContent = `${i + 1}/${steps.length} · ${st.t}`; $('p', txt).textContent = st.d;
    $('.steps', txt).innerHTML = steps.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('');
    ctl.sync();
  });

  // ---------- simulateur de niveaux
  levelSim($('#wave', root), $('#lvlctl', root));

  // ---------- micros
  $('#mics', root).innerHTML = MICS.filter((m) => !['lav', 'usb'].includes(m.id)).map((m) => `<div class="card"><div class="row" style="justify-content:space-between"><h3>${esc(m.name)}</h3><span class="ti" style="width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:var(--panel2);color:var(--tqd)">${icon('mic')}</span></div>
    <dl class="kv" style="margin-top:6px"><dt>Branchement</dt><dd>${esc(m.conn)}</dd><dt>Placement</dt><dd>${esc(m.place)}</dd><dt>Exemples</dt><dd>${esc(m.ex)}</dd></dl>
    <div class="grid g2" style="gap:8px;margin-top:8px"><ul class="dots" style="font-size:12.5px">${m.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><ul class="dots" style="font-size:12.5px;color:var(--warn)">${m.cons.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div></div>`).join('');
  // ---------- connexions
  const conn = $('#conn', root);
  const yes = (b) => (b ? '<span class="badge ok">Oui</span>' : '<span class="badge bad">Non</span>');
  conn.innerHTML = `<div class="tw"><table class="t"><thead><tr><th>Caméra</th><th>Entrée micro 3,5 mm</th><th>Casque</th><th>XLR</th><th>Conseil</th></tr></thead><tbody>${CAMERAS.map((c) => `<tr><td><b>${esc(c.brand)} ${esc(c.name)}</b></td><td>${yes(c.audio.mic)}</td><td>${yes(c.audio.hp)}</td><td>${c.audio.xlr ? `<span class="badge ok">Oui</span> <small>${esc(typeof c.audio.xlr === 'string' ? c.audio.xlr : '')}</small>` : '<small>Adaptateur griffe ou enregistreur</small>'}</td><td><small>${esc(c.audio.note)}</small></td></tr>`).join('')}</tbody></table></div>`;
}

function levelSim(cv, ctl) {
  const P = { gain: 0, src: 'normal', noise: false, f32: false };
  ctl.append(
    h('<h3>Réglages</h3>'),
    slider({ label: 'Gain d\'entrée', min: -20, max: 30, value: 0, fmt: (v) => `${v > 0 ? '+' : ''}${v} dB`, onInput: (v) => (P.gain = v) }),
    segmented([{ id: 'calm', label: 'Voix calme' }, { id: 'normal', label: 'Voix normale' }, { id: 'loud', label: 'Rires / éclats' }], 'normal', (v) => (P.src = v)),
    toggle('Ventilation allumée (bruit de fond)', false, (v) => (P.noise = v)),
    toggle('Enregistrement 32 bits flottants', false, (v) => (P.f32 = v)),
  );
  const verdict = h('<div class="note" style="margin-top:4px"></div>'); ctl.appendChild(verdict);
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  const buf = new Float32Array(W); let t = 0, peakHold = -60, peakT = 0, alive = true, clipCount = 0;
  const base = { calm: -30, normal: -22, loud: -12 };
  function step() {
    if (!alive || !document.body.contains(cv)) { alive = false; return; }
    requestAnimationFrame(step);
    for (let k = 0; k < 6; k++) {
      t += 1;
      const syll = Math.max(0, Math.sin(t / 9) * Math.sin(t / 31 + 1) + (P.src === 'loud' && Math.sin(t / 47) > 0.7 ? 0.9 : 0));
      const envDb = base[P.src] + 20 * Math.log10(0.05 + syll) + P.gain;
      let a = Math.pow(10, envDb / 20) * (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 0.37) * 0.4);
      if (P.noise) a += (Math.random() - 0.5) * Math.pow(10, (-44 + P.gain) / 20);
      else a += (Math.random() - 0.5) * Math.pow(10, (-66 + P.gain) / 20);
      buf.copyWithin(0, 1); buf[W - 1] = a;
      const db = 20 * Math.log10(Math.abs(a) + 1e-6);
      if (db > peakHold || performance.now() - peakT > 1500) { peakHold = db; peakT = performance.now(); }
    }
    x.fillStyle = cssVar('--panel2'); x.fillRect(0, 0, W, H);
    const mid = H / 2;
    for (const db of [-6, -12]) { const y = Math.pow(10, db / 20) * mid; x.strokeStyle = db === -6 ? 'rgba(178,107,0,.5)' : 'rgba(35,133,77,.45)'; x.setLineDash([4, 6]); x.beginPath(); x.moveTo(0, mid - y); x.lineTo(W, mid - y); x.moveTo(0, mid + y); x.lineTo(W, mid + y); x.stroke(); x.setLineDash([]); x.fillStyle = cssVar('--tx2'); x.font = '11px JetBrains Mono, monospace'; x.fillText(`${db} dBFS`, 6, mid - y - 4); }
    x.strokeStyle = 'rgba(201,60,60,.6)'; x.beginPath(); x.moveTo(0, 1); x.lineTo(W, 1); x.moveTo(0, H - 1); x.lineTo(W, H - 1); x.stroke();
    clipCount = 0;
    for (let i = 0; i < W; i++) {
      let a = buf[i]; const clip = !P.f32 && Math.abs(a) > 1; if (clip) { clipCount++; a = Math.sign(a); }
      const disp = P.f32 ? Math.max(-1, Math.min(1, a)) : a;
      x.fillStyle = clip ? '#d64545' : Math.abs(a) > 0.5 ? '#d9a21b' : '#0e9f9a';
      const y = disp * mid; x.fillRect(i, mid - Math.max(0, y), 1, Math.abs(y) || 1);
    }
    const pk = Math.min(P.f32 ? 30 : 0, peakHold);
    let msg, cls = 'note';
    if (pk >= -0.1 && !P.f32) { msg = 'Saturation : la forme d\'onde est écrêtée (en rouge). Baissez le gain.'; cls = 'note warn'; }
    else if (peakHold > 0 && P.f32) { msg = `Au-delà de 0 dBFS, mais en 32 bits flottants le signal reste récupérable au montage (pic ${fmt(peakHold, 0)} dB). Baissez quand même le gain.`; cls = 'note warn'; }
    else if (peakHold > -6) { msg = `Pics à ${fmt(peakHold, 0)} dBFS : un peu chaud, peu de marge.`; cls = 'note warn'; }
    else if (peakHold >= -12) msg = `Pics à ${fmt(peakHold, 0)} dBFS : zone idéale.`;
    else { msg = `Pics à ${fmt(peakHold, 0)} dBFS : trop faible. Le bruit de fond deviendra audible quand vous monterez le volume au montage.`; cls = 'note warn'; }
    if (P.noise) msg += ' Bruit de ventilation audible : coupez-le ou rapprochez le micro.';
    if (verdict._m !== msg) { verdict.className = cls; verdict.innerHTML = `${icon(cls.includes('warn') ? 'warn' : 'check')}<div>${esc(msg)}</div>`; verdict._m = msg; }
  }
  step();
}

// ======================================================================== IMAGE & COLORIMÉTRIE
const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const oetf = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const rext = (x, w) => (x * (1 + x / (w * w))) / (1 + x);
const aces = (x) => Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
const ENC = {
  slog3: (x) => (x >= 0.01125 ? (420 + Math.log10((x + 0.01) / 0.19) * 261.5) / 1023 : (x * (171.2102946929 - 95) / 0.01125 + 95) / 1023),
  slog2: (x) => 0.432699 * Math.log10((155 * Math.max(0, x)) / 219 + 0.037584) + 0.646596,
  clog3: (x) => (x >= 0.014 ? 0.36726845 * Math.log10(14.98325 * x + 1) + 0.12783901 : 1.9754798 * x + 0.12512219),
  clog: (x) => 0.529136 * Math.log10(10.1596 * Math.max(0, x) + 1) + 0.0730597,
  hlg: (x) => { x = Math.min(1, Math.max(0, x / 4)); return x <= 1 / 12 ? Math.sqrt(3 * x) : 0.17883277 * Math.log(12 * x - 0.28466892) + 0.55991073; },
};
const DEC = {
  slog3: (e) => (e >= 171.2102946929 / 1023 ? Math.pow(10, (e * 1023 - 420) / 261.5) * 0.19 - 0.01 : ((e * 1023 - 95) * 0.01125) / (171.2102946929 - 95)),
  slog2: (e) => ((Math.pow(10, (e - 0.646596) / 0.432699) - 0.037584) * 219) / 155,
  clog3: (e) => (e >= 0.14 ? (Math.pow(10, (e - 0.12783901) / 0.36726845) - 1) / 14.98325 : (e - 0.12512219) / 1.9754798),
  clog: (e) => (Math.pow(10, (e - 0.0730597) / 0.529136) - 1) / 10.1596,
};
function profileSupported(cam, id) {
  const p = cam.profiles.join(' ');
  return { standard: true, flat: true, cinetone: /S-Cinetone/.test(p), slog2: /S-Log2/.test(p), slog3: /S-Log3/.test(p), clog: /(^|[^-])C-Log( |$|,)|C-Log$/.test(p) || cam.profiles.includes('C-Log'), clog3: /C-Log3/.test(p), hlg: /HLG|PQ/.test(p) }[id];
}

export function viewImage(root, ctx) {
  let track = state.itrack || 'A';
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 06 · Réglages de l'image et colorimétrie</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Qualité d'image</h2><p>Trois parcours, un laboratoire de comparaison avant/après basé sur les courbes réelles des profils.</p></div></div>
    <div id="tracks"></div>
    <div class="split" style="margin-top:14px"><div><div class="cvwrap" id="cvw" style="touch-action:none"><canvas id="img" width="640" height="360"></canvas><div id="splitbar" style="position:absolute;top:0;bottom:0;width:2px;background:#fff;box-shadow:0 0 8px #000"></div><span class="badge" id="lblA" style="position:absolute;left:8px;top:8px"></span><span class="badge tq" id="lblB" style="position:absolute;right:8px;top:8px"></span></div>
      <div class="row" style="margin-top:8px"><canvas id="hist" width="640" height="70" style="width:100%;height:70px;border-radius:10px;border:1px solid var(--line);background:var(--field)"></canvas></div>
      <p style="font-size:12px;margin-top:6px">${icon('info')} Simulation pédagogique : les courbes S-Log2/S-Log3, C-Log/C-Log3 et HLG sont les formules publiées par les fabricants, mais la colorimétrie (gamuts, LUT officielles) est simplifiée.</p></div>
      <div class="card" id="ictl"></div></div>
    <div id="trackBody"></div>
    <div class="sec-h" id="nd"><div><h2>Les filtres ND, en animation</h2><p>Pourquoi on en a besoin dehors, lequel choisir, et combien. 7 petites étapes.</p></div></div>
    <div id="ndTuto"></div>
  </div>`;
  { const T = mountNdTuto($('#ndTuto', root)); ctx.onCleanup(() => T.dispose()); if (window.__goNd) { window.__goNd = false; setTimeout(() => $('#nd', root)?.scrollIntoView({ behavior: 'smooth' }), 300); } }
  const cv = $('#img', root), W = cv.width, H = cv.height, g = cv.getContext('2d');
  const scene = buildScene(W, H);
  const P = { profile: 'standard', ev: 0, wb: 5600, light: 5600, contrast: 0, sat: 0, sharp: 0, lut: true, bits: 10, zebra: false, split: 0.5 };
  const tracks = { A: 'A · Image prête à publier', B: 'B · Image Flat et Log', C: 'C · Production avancée' };
  $('#tracks', root).appendChild(segmented(Object.entries(tracks).map(([id, label]) => ({ id, label })), track, (v) => { track = state.itrack = v; save(); setupTrack(); }));
  function setupTrack() {
    const cam = currentCamera();
    if (track === 'A') { P.profile = profileSupported(cam, 'cinetone') ? 'cinetone' : 'standard'; P.lut = false; }
    if (track === 'B') { P.profile = ['slog3', 'clog3', 'slog2', 'clog'].find((p) => profileSupported(cam, p)) || 'flat'; P.lut = true; }
    if (track === 'C') { P.profile = ['slog3', 'clog3'].find((p) => profileSupported(cam, p)) || 'flat'; P.lut = true; }
    P.bits = /10 bits/.test(cam.bit) ? 10 : 8;
    renderCtl(); renderTrack(); draw();
  }
  function renderCtl() {
    const cam = currentCamera(), c = $('#ictl', root); c.innerHTML = '';
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((x) => x.brand === b).map((x) => ({ id: x.id, label: `${x.brand} ${x.name}` })) }));
    c.appendChild(selectEl('Caméra', groups, cam.id, (v) => { setCamera(v); setupTrack(); }));
    const opts = PROFILES.map((p) => ({ id: p.id, label: p.name + (profileSupported(cam, p.id) ? '' : ' — indisponible sur ce boîtier'), disabled: !profileSupported(cam, p.id) }));
    const sel = selectEl('Profil d\'image', opts, P.profile, (v) => { if (!profileSupported(cam, v)) { toast('Ce profil n\'existe pas sur ce boîtier.'); sel.select.value = P.profile; return; } P.profile = v; renderCtl(); draw(); });
    $$('option', sel).forEach((o, i) => (o.disabled = opts[i].disabled));
    c.appendChild(sel);
    const pr = PROFILES.find((p) => p.id === P.profile);
    c.appendChild(h(`<div style="font-size:12.5px;color:var(--tx2)"><b style="color:var(--tx)">Quand l'utiliser :</b> ${esc(pr.when)}<br><span style="color:var(--ok)">+ ${pr.pros.map(esc).join(' · ')}</span><br><span style="color:var(--warn)">− ${pr.cons.map(esc).join(' · ')}</span></div>`));
    c.append(
      slider({ label: 'Exposition', min: -3, max: 3, step: 0.1, value: P.ev, fmt: (v) => `${v > 0 ? '+' : ''}${fmt(v, 1)} IL`, onInput: (v) => { P.ev = v; draw(); } }),
      slider({ label: 'Balance des blancs (caméra)', min: 2500, max: 9000, step: 100, value: P.wb, fmt: (v) => `${v} K`, onInput: (v) => { P.wb = v; draw(); } }),
      segmented([{ id: '5600', label: 'Lumière du jour 5 600 K' }, { id: '3200', label: 'Tungstène 3 200 K' }], String(P.light), (v) => { P.light = +v; draw(); }),
    );
    if (track === 'A') c.append(
      slider({ label: 'Contraste', min: -3, max: 3, value: P.contrast, onInput: (v) => { P.contrast = v; draw(); } }),
      slider({ label: 'Saturation', min: -3, max: 3, value: P.sat, onInput: (v) => { P.sat = v; draw(); } }),
      slider({ label: 'Netteté', min: -3, max: 3, value: P.sharp, onInput: (v) => { P.sharp = v; draw(); } }),
    );
    const isLog = ['slog2', 'slog3', 'clog', 'clog3'].includes(P.profile);
    if (isLog) c.appendChild(toggle('Appliquer la LUT de conversion vers Rec.709', P.lut, (v) => { P.lut = v; draw(); }));
    const can10 = /10 bits/.test(cam.bit);
    c.appendChild(segmented([{ id: '8', label: '8 bits' }, { id: '10', label: '10 bits', disabled: !can10, title: can10 ? '' : 'Non disponible sur ce boîtier' }], String(P.bits), (v) => { P.bits = +v; draw(); }));
    c.appendChild(toggle('Zébras (hautes lumières > 95 %)', P.zebra, (v) => { P.zebra = v; draw(); }));
    c.appendChild(h('<small>Glissez sur l\'image pour déplacer la séparation avant / après.</small>'));
  }
  function process(prof, opt) {
    const { ev, wb, light, contrast, sat, sharp, lut, bits } = opt;
    const out = new Float32Array(W * H * 3);
    const kc = (k) => { const t = k / 100; const r = t <= 66 ? 1 : Math.min(1, 1.2929 * Math.pow(t - 60, -0.1332)); const gg = t <= 66 ? Math.min(1, (99.47 * Math.log(t) - 161.12) / 255) : Math.min(1, 1.1298 * Math.pow(t - 60, -0.0755)); const b = t >= 66 ? 1 : t <= 19 ? 0 : Math.min(1, (138.52 * Math.log(t - 10) - 305.04) / 255); return [lin(r), lin(gg), lin(b)]; };
    const sl = kc(light), cw = kc(wb);
    const mul = [sl[0] / cw[0], sl[1] / cw[1], sl[2] / cw[2]]; const ng = mul[1]; mul[0] /= ng; mul[2] /= ng; mul[1] = 1;
    const expo = Math.pow(2, ev), q = (1 << bits) - 1;
    const isLog = !!ENC[prof] && prof !== 'hlg';
    const cK = 1 + contrast * 0.12, sK = 1 + sat * 0.18;
    for (let i = 0, n = W * H; i < n; i++) {
      let r = scene[i * 3] * expo * mul[0], gg = scene[i * 3 + 1] * expo * mul[1], b = scene[i * 3 + 2] * expo * mul[2];
      const noise = (((i * 2654435761) >>> 0) % 1000 / 1000 - 0.5) * 0.0025;
      let e;
      if (prof === 'standard') e = [r, gg, b].map((v) => oetf(Math.min(1, Math.max(0, v * 1.0 + noise))));
      else if (prof === 'cinetone') e = [r * 1.02, gg, b * 0.98].map((v) => oetf(Math.min(1, rext(Math.max(0, v + noise) * 1.15, 4.5))));
      else if (prof === 'flat') e = [r, gg, b].map((v) => 0.06 + 0.86 * Math.pow(Math.min(1, aces(Math.max(0, v + noise) * 0.75) * 1.2), 1 / 2.6));
      else e = [r, gg, b].map((v) => Math.min(1, Math.max(0, ENC[prof](Math.max(0, v + noise)))));
      if (isLog || prof === 'flat') { const L = e[0] * 0.2126 + e[1] * 0.7152 + e[2] * 0.0722; e = e.map((v) => L + (v - L) * 0.8); }
      e = e.map((v) => Math.round(Math.min(1, Math.max(0, v)) * q) / q);
      if (isLog && lut) { e = e.map((v) => oetf(Math.min(1, rext(Math.max(0, DEC[prof](v)) * 1.25, 9)))); const L = e[0] * 0.2126 + e[1] * 0.7152 + e[2] * 0.0722; e = e.map((v) => L + (v - L) * 1.3); }
      if (cK !== 1) e = e.map((v) => 0.5 + (v - 0.5) * cK);
      if (sK !== 1) { const L = e[0] * 0.2126 + e[1] * 0.7152 + e[2] * 0.0722; e = e.map((v) => L + (v - L) * sK); }
      out[i * 3] = e[0]; out[i * 3 + 1] = e[1]; out[i * 3 + 2] = e[2];
    }
    if (sharp) { const a = sharp * 0.25; const src = out.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let c = 0; c < 3; c++) { const i = (y * W + x) * 3 + c; const blur = (src[i - 3] + src[i + 3] + src[i - W * 3] + src[i + W * 3]) / 4; out[i] = src[i] + (src[i] - blur) * a * 2; } }
    return out;
  }
  let raf = 0;
  function draw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
  let cacheA = null, cacheKeyA = '';
  function render() {
    const isLog = ['slog2', 'slog3', 'clog', 'clog3'].includes(P.profile);
    let before, bLabel, aLabel = PROFILES.find((p) => p.id === P.profile).name.split(' (')[0];
    if (track === 'A') { before = { profile: 'standard', o: { ...P, contrast: 0, sat: 0, sharp: 0, wb: P.light } }; bLabel = 'Avant · Standard, réglages neutres'; aLabel = 'Après · ' + aLabel; }
    else if (track === 'B') { before = { profile: P.profile, o: { ...P, lut: false } }; bLabel = `Avant · ${aLabel} brut`; aLabel = `Après · ${aLabel}${isLog && P.lut ? ' + LUT' : ''}`; }
    else { before = { profile: P.profile, o: { ...P, bits: 8, lut: P.lut } }; bLabel = `8 bits ${isLog && P.lut ? '+ LUT' : ''}`; aLabel = `${P.bits} bits ${isLog && P.lut ? '+ LUT' : ''}`; }
    const key = JSON.stringify(before);
    if (key !== cacheKeyA) { cacheA = process(before.profile, before.o); cacheKeyA = key; }
    const B = process(P.profile, P);
    const img = g.createImageData(W, H), d = img.data, sx = Math.round(P.split * W);
    const hist = new Uint32Array(128);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, src = x < sx ? cacheA : B;
      let r = src[i * 3], gg = src[i * 3 + 1], b = src[i * 3 + 2];
      const L = r * 0.2126 + gg * 0.7152 + b * 0.0722;
      if (x >= sx) hist[Math.min(127, Math.max(0, Math.floor(L * 127)))]++;
      if (P.zebra && L > 0.95 && ((x + y) >> 3) % 2 === 0) { r = gg = b = 0.15; }
      d[i * 4] = r * 255; d[i * 4 + 1] = gg * 255; d[i * 4 + 2] = b * 255; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    $('#splitbar', root).style.left = `calc(${P.split * 100}% - 1px)`;
    $('#lblA', root).textContent = bLabel; $('#lblB', root).textContent = aLabel;
    const hc = $('#hist', root), hx = hc.getContext('2d'); hx.clearRect(0, 0, hc.width, hc.height);
    const mx = Math.max(...hist.slice(1, 126)) || 1;
    hx.fillStyle = 'rgba(14,159,154,.75)';
    hist.forEach((v, i) => { const hh = Math.min(1, v / mx) * (hc.height - 8); hx.fillRect(i * (hc.width / 128), hc.height - hh, hc.width / 128 - 1, hh); });
    hx.fillStyle = cssVar('--mut'); hx.font = '10px JetBrains Mono, monospace'; hx.fillText('Histogramme (image après) · noirs ← → blancs', 8, 12);
    if (hist[127] > W * H * 0.01) { hx.fillStyle = '#c93c3c'; hx.fillText('hautes lumières écrêtées', hc.width - 150, 12); }
  }
  const wrap = $('#cvw', root);
  const drag = (e) => { const r = wrap.getBoundingClientRect(); P.split = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)); draw(); };
  wrap.addEventListener('pointerdown', (e) => { wrap.setPointerCapture(e.pointerId); drag(e); wrap.onpointermove = drag; });
  wrap.addEventListener('pointerup', () => (wrap.onpointermove = null));

  function renderTrack() {
    const tb = $('#trackBody', root), cam = currentCamera();
    const avail = PROFILES.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${profileSupported(cam, p.id) ? '<span class="badge ok">Disponible</span>' : '<span class="badge bad">Non</span>'}</td><td>${esc(p.when)}</td></tr>`).join('');
    const matrix = `<div class="card tw" style="margin-top:14px"><h3>Profils disponibles sur votre ${esc(cam.brand)} ${esc(cam.name)}</h3><table class="t"><thead><tr><th>Profil</th><th>Ce boîtier</th><th>Usage</th></tr></thead><tbody>${avail}</tbody></table></div>`;
    if (track === 'A') tb.innerHTML = `<div class="sec-h"><div><h2>Parcours A · Image prête à publier</h2></div></div><div class="grid g3">
      <div class="card"><h3>Profils standards</h3><p style="font-size:13px">Standard (Sony) ou Style d'image Standard (Canon) : contraste et saturation déjà appliqués. Sur les Sony récents, S-Cinetone donne des carnations plus douces sans étalonnage.</p></div>
      <div class="card"><h3>Contraste, saturation, netteté</h3><p style="font-size:13px">Baissez légèrement la netteté interne (−1 à −2) : elle crée des contours artificiels. La saturation et le contraste se règlent à votre goût, sans excès sur les peaux.</p></div>
      <div class="card"><h3>Balance des blancs</h3><p style="font-size:13px">Réglez-la en Kelvin selon vos lumières (5 600 K jour, 3 200 K tungstène) ou sur une carte grise. L'automatique peut varier pendant la prise.</p></div>
      <div class="card"><h3>Exposition</h3><p style="font-size:13px">Zébras à 95–100 % pour repérer les zones brûlées. Sur la peau, visez environ 60–70 % en profil standard. Les hautes lumières écrêtées ne se récupèrent pas.</p></div>
      <div class="card"><h3>Exercice</h3><p style="font-size:13px">Dans le labo : passez la lumière en Tungstène 3 200 K, laissez la caméra à 5 600 K et observez la dominante orange. Corrigez ensuite la balance des blancs.</p></div>
      <div class="card"><h3>Checklist</h3><ul class="dots" style="font-size:13px"><li>Profil standard ou S-Cinetone</li><li>Netteté −1</li><li>Balance en Kelvin</li><li>Zébras actifs</li><li>Exposition verrouillée</li></ul></div></div>${matrix}`;
    else if (track === 'B') tb.innerHTML = `<div class="sec-h"><div><h2>Parcours B · Image Flat et Log</h2></div></div><div class="grid g3">
      <div class="card"><h3>Profils Flat</h3><p style="font-size:13px">Contraste et saturation réduits : un peu plus de marge sans les contraintes du Log. C'est l'option des boîtiers sans Log, comme le Canon R50 ou le R10 (style Neutre).</p></div>
      <div class="card"><h3>S-Log2 / S-Log3</h3><p style="font-size:13px">S-Log2 sur les anciens Sony (ZV-E10, A6400, A7 III). S-Log3 sur tous les Sony de ce catalogue. ISO minimum relevé. Surexposez légèrement et étalonnez au montage.</p></div>
      <div class="card"><h3>C-Log / C-Log3</h3><p style="font-size:13px">C-Log3 sur R7, R8, R6 Mark II, R5 (après mise à jour), R5 C et C70. Absent des R50 et R10. C-Log2 sur la gamme Cinema EOS.</p></div>
      <div class="card"><h3>Avantages</h3><p style="font-size:13px">Plus de détails dans les hautes lumières (voyez la fenêtre dans le labo), un étalonnage plus libre et une homogénéité entre caméras.</p></div>
      <div class="card"><h3>Inconvénients</h3><p style="font-size:13px">Étalonnage obligatoire. Bruit si vous sous-exposez. Risque de cassures en 8 bits. Écran difficile à juger sans LUT d'affichage.</p></div>
      <div class="card"><h3>Conditions d'utilisation</h3><p style="font-size:13px">Idéalement en 10 bits, avec une lumière maîtrisée, un logiciel d'étalonnage et le temps de le faire.</p></div></div>${matrix}`;
    else tb.innerHTML = `<div class="sec-h"><div><h2>Parcours C · Production avancée</h2></div></div>
      <div class="grid g2"><div class="card"><h3>8 bits contre 10 bits</h3><p style="font-size:13px">256 contre 1 024 niveaux par canal. Le dégradé ci-dessous est étiré comme lors d'un étalonnage poussé.</p><canvas id="bits" width="600" height="120" style="width:100%;border-radius:8px"></canvas></div>
      <div class="card"><h3>4:4:4, 4:2:2, 4:2:0</h3><p style="font-size:13px">Sous-échantillonnage de la couleur : en 4:2:0, un échantillon de couleur pour 4 pixels ; en 4:2:2, un pour 2 pixels (sur la ligne).</p><canvas id="chroma" width="600" height="120" style="width:100%;border-radius:8px"></canvas></div></div>
      <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>RAW</h3><p style="font-size:13px">Données du capteur avant traitement. Balance des blancs et ISO modifiables après coup. Interne sur R5, R5 C et C70 ; via enregistreur externe sur A7S III, FX3, FX30 et R6 Mark II.</p></div>
      <div class="card"><h3>LUT</h3><p style="font-size:13px">Table de correspondance des couleurs. LUT technique (Log → Rec.709) puis éventuellement une LUT créative. Les LUT officielles sont fournies par Sony et Canon.</p></div>
      <div class="card"><h3>Espaces colorimétriques</h3><p style="font-size:13px">Rec.709 (diffusion SDR standard), Rec.2020 (HDR), S-Gamut3.Cine ou Cinema Gamut (espaces caméra). Travaillez dans un espace large, exportez dans l'espace de diffusion.</p></div>
      <div class="card"><h3>Correction colorimétrique</h3><p style="font-size:13px">Étape technique : exposition, balance, contraste et raccords entre plans. Toujours avant l'étalonnage créatif.</p></div>
      <div class="card"><h3>Étalonnage</h3><p style="font-size:13px">Étape créative : ambiance, teintes, look. Utilisez les scopes (forme d'onde, vecteurscope) plutôt que l'œil seul.</p></div>
      <div class="card"><h3>Exportation</h3><p style="font-size:13px">Voir le tableau d'export ci-dessous et le module Montage.</p></div></div>
      <div class="card tw" style="margin-top:14px"><h3>Réglages d'export</h3><table class="t"><thead><tr><th>Cible</th><th>Résolution</th><th>Cadence</th><th>Codec</th><th>Débit</th><th>Audio</th></tr></thead><tbody>${EXPORTS.map((e) => `<tr><td><b>${esc(e.target)}</b></td><td>${esc(e.res)}</td><td>${esc(e.fps)}</td><td>${esc(e.codec)}</td><td>${esc(e.rate)}</td><td>${esc(e.audio)}</td></tr>`).join('')}</tbody></table><p style="font-size:12px;margin:8px 0 0">Débits indicatifs issus des recommandations d'envoi publiées par YouTube : vérifiez la page d'aide officielle, susceptible d'évoluer.</p></div>${matrix}`;
    if (track === 'C') { bitsDemo($('#bits', root)); chromaDemo($('#chroma', root)); }
  }
  setupTrack();
}

function buildScene(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d');
  mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
  // mur
  let g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#5a5148'); g.addColorStop(1, '#3a342f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // fenêtre (ciel lumineux très au-dessus du blanc)
  g = x.createLinearGradient(0, 30, 0, 200); g.addColorStop(0, '#8fbfe8'); g.addColorStop(0.7, '#e8f2fa'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fillRect(430, 30, 170, 170);
  mx.fillStyle = 'rgb(255,255,255)'; mx.fillRect(430, 30, 170, 170);
  x.fillStyle = '#ece6dc'; x.fillRect(512, 30, 6, 170); x.fillRect(430, 112, 170, 6);
  mx.fillStyle = '#000'; mx.fillRect(512, 30, 6, 170); mx.fillRect(430, 112, 170, 6);
  // nuage
  x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(470, 70, 30, 12, 0, 0, 7); x.ellipse(495, 64, 22, 12, 0, 0, 7); x.fill();
  // lampe
  g = x.createRadialGradient(80, 120, 0, 80, 120, 70); g.addColorStop(0, '#fff1d0'); g.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = g; x.fillRect(10, 50, 140, 140);
  g = mx.createRadialGradient(80, 120, 0, 80, 120, 40); g.addColorStop(0, 'rgb(128,128,128)'); g.addColorStop(1, 'rgba(0,0,0,0)'); mx.fillStyle = g; mx.fillRect(30, 70, 100, 100);
  // table et nuancier
  x.fillStyle = '#2a211b'; x.fillRect(0, 290, W, 70);
  const chart = ['#735244', '#c29682', '#627a9d', '#576c43', '#8580b1', '#67bdaa', '#d67e2c', '#505ba6', '#c15a63', '#5e3c6c', '#9dbc40', '#e0a32e', '#383d96', '#469449', '#af363c', '#e7c71f', '#bb5695', '#0885a1', '#f3f3f2', '#c8c8c8', '#a0a0a0', '#7a7a79', '#555555', '#343434'];
  chart.forEach((col, i) => { x.fillStyle = col; x.fillRect(24 + (i % 6) * 22, 296 + Math.floor(i / 6) * 15, 19, 12); });
  // ombre profonde
  g = x.createLinearGradient(W, H, W - 220, H - 120); g.addColorStop(0, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(W - 260, H - 160, 260, 160);
  // personnage
  x.fillStyle = '#2f6470'; x.beginPath(); x.moveTo(220, 360); x.lineTo(232, 250); x.quadraticCurveTo(250, 222, 290, 218); x.lineTo(350, 218); x.quadraticCurveTo(390, 222, 408, 250); x.lineTo(420, 360); x.fill();
  g = x.createLinearGradient(275, 0, 365, 0); g.addColorStop(0, '#e0a888'); g.addColorStop(0.55, '#c08a6c'); g.addColorStop(1, '#6e4a38');
  x.fillStyle = g; x.fillRect(302, 190, 36, 34);
  x.beginPath(); x.ellipse(320, 150, 42, 54, 0, 0, 7); x.fill();
  x.fillStyle = '#241a14'; x.beginPath(); x.ellipse(320, 118, 45, 34, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#1b1410'; x.beginPath(); x.arc(305, 148, 3.5, 0, 7); x.arc(335, 148, 3.5, 0, 7); x.fill();
  x.fillStyle = '#efe7de'; x.beginPath(); x.arc(304, 147, 1, 0, 7); x.fill();
  const a = x.getImageData(0, 0, W, H).data, b = mx.getImageData(0, 0, W, H).data;
  const out = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const boost = 1 + (b[i * 4] / 255) * 9;
    for (let k = 0; k < 3; k++) out[i * 3 + k] = lin(a[i * 4 + k] / 255) * 0.62 * boost;
  }
  return out;
}
function bitsDemo(cv) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, img = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
    const v = 0.3 + (i / W) * 0.08; // dégradé subtil (ciel)
    const bits = y < H / 2 ? 255 : 1023;
    const qv = Math.round(v * bits) / bits;
    const s = Math.min(1, Math.max(0, (qv - 0.3) / 0.08)); // étalonnage poussé (étirement ×12)
    const o = (i * 4) + y * W * 4; img.data[o] = 40 + s * 120; img.data[o + 1] = 90 + s * 110; img.data[o + 2] = 140 + s * 110; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(6, 6, 64, 18); x.fillRect(6, H / 2 + 6, 70, 18); x.fillStyle = '#fff'; x.font = '12px JetBrains Mono, monospace'; x.fillText('8 bits', 12, 19); x.fillText('10 bits', 12, H / 2 + 19);
}
function chromaDemo(cv) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, cols = 3, cw = W / cols;
  const labels = ['4:4:4', '4:2:2', '4:2:0'];
  for (let k = 0; k < 3; k++) {
    const px = 12, cells = 8, size = Math.min((cw - 20) / cells, (H - 30) / cells);
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const si = k === 0 ? i : Math.floor(i / 2) * 2, sj = k === 2 ? Math.floor(j / 2) * 2 : j;
      const red = (si - 3.5) ** 2 + (sj - 3.5) ** 2 < 9;
      x.fillStyle = red ? '#d8443f' : '#13b3aa';
      x.fillRect(k * cw + px + i * size, 22 + j * size, size - 1, size - 1);
    }
    x.fillStyle = cssVar('--tx'); x.font = '600 12px JetBrains Mono, monospace'; x.fillText(labels[k], k * cw + px, 15);
  }
}

const ROLE_TXT = { key: 'Lumière principale', fill: 'Débouchage (adoucit les ombres)', back: 'Contre-jour (détache du fond)', amb: 'Ambiance du décor' };
function mountLightCatalog(host) {
  let tab = 'lights';
  const render = () => {
    host.innerHTML = '';
    const seg = h(`<div class="seg" style="margin-bottom:12px"><button class="${tab === 'lights' ? 'on' : ''}" data-k="lights">💡 Lumières</button><button class="${tab === 'mods' ? 'on' : ''}" data-k="mods">⬜ Softbox & diffuseurs</button></div>`);
    seg.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (k) { tab = k; render(); } };
    host.appendChild(seg);
    const grid = h('<div class="grid g3"></div>');
    const yes = (v, t) => v === null || v === undefined ? '' : `<span class="chip ${v ? 'okc' : 'noc'}">${v ? '✓' : '✗'} ${t}</span>`;
    if (tab === 'lights') LIGHT_GEAR.forEach((l) => grid.appendChild(h(`<div class="card mic-card"><small class="eyebrow" style="margin:0">${esc(l.kind)}</small><h3 style="margin:2px 0 4px">${esc(l.name)}</h3><p class="mc-kid">${esc(l.kid)}</p>
      <div class="chips"><span class="chip">🌡️ ${esc(l.cct)}</span><span class="chip">🔩 ${esc(l.mount)}</span>${yes(l.battery, 'batterie')}${yes(l.silent, 'silencieux')}</div>
      <p class="mc-sub">Idéal pour : ${l.role.map((r) => ROLE_TXT[r]).join(' · ')}</p>${l.notes.length ? `<ul class="mc-notes">${l.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>`)));
    else MODIFIERS.forEach((m) => grid.appendChild(h(`<div class="card mic-card"><small class="eyebrow" style="margin:0">${esc(m.shape)} · ${esc(m.size)}</small><h3 style="margin:2px 0 4px">${esc(m.name)}</h3><p class="mc-kid">${esc(m.kid)}</p>
      <div class="chips"><span class="chip">🔩 ${esc(m.mount)}</span><span class="chip">${esc(ROLE_TXT[m.role] || '')}</span></div>${m.notes.length ? `<ul class="mc-notes">${m.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>`)));
    host.appendChild(grid);
    host.appendChild(h('<p class="mc-foot">Monture « Bowens » : le système d\'accroche le plus répandu. Une softbox Bowens va sur toutes les lumières Bowens, même d\'une autre marque. Plus la softbox est grande et proche, plus la lumière est douce.</p>'));
  };
  render();
}
