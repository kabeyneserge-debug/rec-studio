// Caméras et objectifs
import { CAMERAS, LENSES, LENS_BRANDS, BRANDS, SENSORS, USAGES, APERTURES } from './data.js';
import { state, save, h, $, $$, esc, icon, cssVar, slider, segmented, selectEl, toggle, toast, currentCamera, currentLens, setCamera, setLens, pushRecent, soon } from './ui.js';
import { CameraViewer } from './engine.js';
import { effectiveSensor, hfov, vfov16x9, dof, blurDisk, fmt, fmtM, lensWarning, shotName, visibleHeight } from './optics.js';

// ======================================================================== CAMÉRAS
export function viewCameras(root, ctx) {
  let brand = state.brand || 'Sony';
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 02 · Bibliothèque</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Catalogue des caméras</h2><p>Chaque réglage affiché correspond aux possibilités réelles du modèle. Les points à confirmer selon le firmware sont signalés.</p></div></div>
    <div id="brands"></div><div class="grid g3" id="models" style="margin-top:14px"></div>
    <div class="note" style="margin-top:18px">${icon('info')}<div>Sources : fiches techniques et manuels des fabricants. Les cadences, codecs et profils évoluent avec les mises à jour : vérifiez toujours la documentation officielle de votre boîtier avant un tournage important.</div></div>
  </div>`;
  const render = () => {
    $('#brands', root).innerHTML = '';
    $('#brands', root).appendChild(segmented(BRANDS.map((b) => ({ id: b.name, label: b.name + (b.status === 'soon' ? ' · bientôt' : '') })), brand, (b) => { brand = b; state.brand = b; save(); render(); }));
    const m = $('#models', root);
    const B = BRANDS.find((b) => b.name === brand);
    if (B.status === 'soon') {
      m.innerHTML = B.models.map((n) => `<div class="card" style="opacity:.75"><div class="row" style="justify-content:space-between"><b>${esc(brand)} ${esc(n)}</b>${soon('Fiche à venir')}</div><p style="margin-top:8px;font-size:13px">La fiche sera ajoutée après vérification des caractéristiques sur la documentation du fabricant.</p></div>`).join('');
      return;
    }
    m.innerHTML = CAMERAS.filter((c) => c.brand === brand).map((c) => {
      const s = SENSORS[c.sensor];
      const top = c.video[0];
      return `<a class="tile" href="#camera-${c.id}" style="min-height:170px"><div class="row" style="justify-content:space-between"><span class="ti">${icon('camera')}</span>${c.id === state.camId ? '<span class="badge tq">Ma caméra</span>' : ''}</div>
        <h3>${esc(c.brand)} ${esc(c.name)} <small style="font-weight:400">· ${c.year}</small></h3>
        <p>${esc(s.label)} · ${c.mp} Mpx · ${esc(c.mount)}</p>
        <div class="chips"><span class="chip">${esc(top.res.split(' ')[0])} ${esc(c.video.find((v) => /60|59/.test(v.fps) && /4K/.test(v.res)) ? '60p' : '30p')}</span><span class="chip">${esc(c.bit.split(' (')[0])}</span><span class="chip">${c.ibis ? 'Stabilisation capteur' : 'Sans IBIS'}</span>${c.profiles.some((p) => /Log/.test(p)) ? `<span class="chip">${esc(c.profiles.filter((p) => /Log/.test(p)).join(' / '))}</span>` : ''}</div></a>`;
    }).join('');
  };
  render();
}

export function viewCamera(root, ctx, id) {
  const c = CAMERAS.find((x) => x.id === id);
  if (!c) { root.innerHTML = '<div class="page"><p>Modèle introuvable.</p><a href="#cameras">Retour au catalogue</a></div>'; return; }
  ctx.setTitle(`${c.brand} ${c.name}`, 'Fiche détaillée');
  pushRecent({ href: '#camera-' + c.id, label: `Fiche ${c.brand} ${c.name}`, icon: 'camera' });
  const s = SENSORS[c.sensor];
  const yes = (b) => (b ? `<span class="badge ok">Oui</span>` : `<span class="badge bad">Non</span>`);
  const aud = c.audio;
  root.innerHTML = `<div class="page">
    <a href="#cameras" class="btn sm ghost" style="margin-bottom:14px">${icon('back')}Catalogue</a>
    <div class="split">
      <div class="card" style="padding:0;overflow:hidden">
        <div style="position:relative;height:min(52vh,440px);background:radial-gradient(500px 300px at 50% 40%,rgba(46,230,214,.08),transparent),#07090b"><div class="stage" id="cv"></div>
        <span class="badge" style="position:absolute;left:12px;top:12px">Modèle 3D générique · GLB détaillé ${soon()}</span>
        <span style="position:absolute;left:12px;bottom:10px;font-size:11.5px;color:var(--mut)">Faites pivoter le boîtier, touchez un point pour afficher la commande.</span></div>
        <div style="padding:16px" id="ctrlInfo"><b>Boutons et molettes</b><p style="font-size:13px;margin:4px 0 0">Touchez un point lumineux sur le boîtier, ou une commande ci-dessous.</p></div>
        <div style="padding:0 16px 16px" class="chips" id="ctrls"></div>
      </div>
      <div class="grid" style="gap:14px">
        <div class="card"><span class="eyebrow">${esc(c.brand)} · ${c.year}</span><h2 class="disp" style="font-size:28px">${esc(c.name)}</h2>
          <dl class="kv" style="margin-top:12px"><dt>Capteur</dt><dd>${esc(s.label)} — ${s.w} × ${s.h} mm · facteur ≈ ${fmt(36 / s.w, 2)}×</dd><dt>Définition</dt><dd>${c.mp} Mpx</dd><dt>Monture</dt><dd>${esc(c.mount)}</dd><dt>Stabilisation capteur</dt><dd>${yes(c.ibis)}</dd><dt>Batterie</dt><dd>${esc(c.battery)}</dd><dt>Cartes</dt><dd>${esc(c.media)}</dd></dl>
          <div class="row" style="margin-top:14px"><button class="btn pri" id="useCam">${icon('check')}${c.id === state.camId ? 'Caméra active' : 'Utiliser cette caméra'}</button><a class="btn" href="#studio">${icon('cube')}Studio 3D</a><a class="btn ghost" href="#objectifs">${icon('lens')}Objectifs compatibles</a></div>
        </div>
        ${c.verify.length ? `<div class="note warn">${icon('warn')}<div><b>À vérifier sur la documentation officielle :</b> ${c.verify.map(esc).join(' · ')}</div></div>` : ''}
      </div>
    </div>
    <div class="sec-h"><div><h2>Vidéo</h2><p>Résolutions, cadences et recadrage réel du capteur.</p></div></div>
    <div class="card tw"><table class="t"><thead><tr><th>Résolution</th><th>Cadences</th><th>Recadrage</th><th>Champ d'un 24 mm</th><th>Note</th></tr></thead><tbody>
      ${c.video.map((v) => { const e = effectiveSensor(c, v.crop); return `<tr><td><b>${esc(v.res)}</b></td><td>${esc(v.fps)}</td><td>${v.crop > 1 ? `<span class="badge soon">${fmt(v.crop, 2)}×</span>` : '<span class="badge ok">Aucun</span>'}</td><td class="mono">${fmt(hfov(e.w, 24), 0)}° · éq. ${fmt(24 * e.crop, 0)} mm</td><td>${esc(v.note)}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card"><h3>Profils colorimétriques</h3><div class="chips" style="margin:8px 0 12px">${c.profiles.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</div>
        <dl class="kv"><dt>Profondeur / échantillonnage</dt><dd>${esc(c.bit)}</dd><dt>Codecs</dt><dd>${c.codecs.map(esc).join('<br>')}</dd><dt>RAW</dt><dd>${c.raw === 'interne' ? 'Interne' : c.raw === 'externe' ? 'Via enregistreur externe' : 'Non'}</dd></dl></div>
      <div class="card"><h3>Exposition &amp; mise au point</h3><dl class="kv"><dt>ISO</dt><dd>${esc(c.iso)}</dd><dt>Obturation</dt><dd>${esc(c.shutter)}</dd><dt>Ouverture</dt><dd>Dépend de l'objectif (voir le catalogue)</dd><dt>Autofocus</dt><dd>${esc(c.af)}</dd><dt>Balance des blancs</dt><dd>${esc(c.wb)}</dd></dl></div>
      <div class="card"><h3>Connexions audio</h3><dl class="kv"><dt>Entrée micro 3,5 mm</dt><dd>${yes(aud.mic)}</dd><dt>Prise casque</dt><dd>${yes(aud.hp)}</dd><dt>Entrées XLR</dt><dd>${aud.xlr ? `<span class="badge ok">Oui</span> ${esc(typeof aud.xlr === 'string' ? aud.xlr : '')}` : '<span class="badge bad">Non</span> — via adaptateur sur griffe ou enregistreur'}</dd><dt>Griffe</dt><dd>${esc(aud.shoe)}</dd></dl><p style="margin-top:10px;font-size:13px">${esc(aud.note)}</p><a href="#son" style="font-size:13px">Voir comment brancher un micro →</a></div>
      <div class="card"><h3>Limites techniques</h3><ul class="dots">${c.limits.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
      <div class="card"><h3>Structure des menus</h3><ol style="margin:0;padding-left:18px;color:var(--tx2);font-size:13.5px">${c.menus.map((m) => `<li style="margin:4px 0">${esc(m)}</li>`).join('')}</ol></div>
      <div class="card"><h3>Réglages de départ conseillés</h3>
        <p style="font-size:13px"><b>Photo :</b> mode A (priorité ouverture), ISO auto plafonné, AF-C avec détection de l'œil, RAW + JPEG.</p>
        <p style="font-size:13px"><b>Vidéo :</b> mode M, ${c.video[0].res.split(' ')[0]} à 25p, 1/50 s, ISO manuel, balance des blancs en Kelvin, ${c.profiles.includes('S-Cinetone') ? 'S-Cinetone pour publier sans étalonnage' : 'profil Standard ou Neutre'}${c.profiles.some((p) => /Log/.test(p)) ? `, ${c.profiles.find((p) => /Log3/.test(p)) || c.profiles.find((p) => /Log/.test(p))} si vous étalonnez` : ''}.</p>
        <a href="#image" style="font-size:13px">Parcours réglages d'image →</a></div>
    </div>
  </div>`;
  const ctrls = $('#ctrls', root), info = $('#ctrlInfo', root);
  const show = (k) => { const x = c.controls.find((y) => y.k === k); if (!x) return; info.innerHTML = `<b>${esc(x.name)}</b><p style="font-size:13px;margin:4px 0 0">${esc(x.desc)}</p>`; $$('button', ctrls).forEach((b) => b.classList.toggle('on', b.dataset.k === k)); viewer.highlight(k); };
  ctrls.innerHTML = c.controls.map((x) => `<button class="chip" data-k="${x.k}">${esc(x.name.split(' (')[0])}</button>`).join('');
  $$('button', ctrls).forEach((b) => (b.onclick = () => show(b.dataset.k)));
  const viewer = new CameraViewer($('#cv', root), c, show);
  ctx.onCleanup(() => viewer.dispose());
  $('#useCam', root).onclick = (e) => { setCamera(c.id); e.currentTarget.innerHTML = icon('check') + 'Caméra active'; toast(`${c.brand} ${c.name} est votre caméra active.`); };
}

// ======================================================================== OBJECTIFS
const STD_FOCALS = [10, 11, 12, 14, 16, 18, 20, 24, 28, 30, 35, 40, 50, 56, 70, 85, 100, 135, 200];
const snap = (f) => STD_FOCALS.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a));

export function viewObjectifs(root, ctx) {
  const cam = () => currentCamera();
  const mode = () => cam().video[Math.min(state.modeIdx || 0, cam().video.length - 1)];
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Module 03 · Catalogue intelligent</span>
    <div class="sec-h" style="margin-top:0"><div><h2 class="disp" style="font-size:30px">Quel objectif dois-je utiliser pour mon tournage ?</h2><p>Les recommandations tiennent compte du capteur, du mode vidéo et de la monture de votre caméra.</p></div></div>
    <a class="note" href="#tournage" style="margin-bottom:12px;text-decoration:none">${icon('wand')}<div><b>Plusieurs personnes, une pièce précise, vos propres objectifs ?</b> L'assistant de réalisation calcule l'objectif et la distance exacts pour votre installation, et vous montre le cadrage en 3D. →</div></a>
    <div class="card" id="ctxBar"></div>
    <div class="sec-h"><div><h2>1. Votre usage</h2></div></div>
    <div class="usage" id="usages"></div>
    <div id="reco" style="margin-top:14px"></div>
    <div class="sec-h"><div><h2>2. Comparateur visuel de focales</h2><p>Même distance, même sujet : voyez le cadrage et le flou d'arrière-plan changer.</p></div></div>
    <div class="card" id="cmpCtl" style="margin-bottom:12px"></div>
    <div class="cmp" id="cmp"></div>
    <div class="sec-h"><div><h2>3. Comprendre les ouvertures</h2><p>Calculé pour votre caméra, à la distance réglée dans le comparateur.</p></div></div>
    <div class="card tw" id="aps"></div>
    <div class="sec-h"><div><h2>4. Catalogue</h2><p>Prix neufs indicatifs constatés, variables selon les revendeurs.</p></div></div>
    <div class="card" id="filters"></div>
    <div class="grid g2" id="catalog" style="margin-top:12px"></div>
  </div>`;
  const C = { focals: [16, 24, 35], dist: 1.2, back: 1.5, N: 2.8, usage: null };

  // --- contexte matériel
  function renderCtx() {
    const c = cam(), m = mode(), e = effectiveSensor(c, m.crop);
    $('#ctxBar', root).innerHTML = '';
    const g = h(`<div class="row" style="gap:16px;align-items:end"></div>`);
    const groups = ['Sony', 'Canon'].map((b) => ({ group: b, items: CAMERAS.filter((x) => x.brand === b).map((x) => ({ id: x.id, label: `${x.brand} ${x.name}` })) }));
    const s1 = selectEl('Caméra', groups, c.id, (v) => { setCamera(v); state.modeIdx = 0; save(); all(); }); s1.style.minWidth = '200px';
    const s2 = selectEl('Mode vidéo', c.video.map((v, i) => ({ id: String(i), label: `${v.res.split(' ')[0]} ${v.fps}${v.crop > 1 ? ` · ${fmt(v.crop, 2)}×` : ''}` })), String(state.modeIdx || 0), (v) => { state.modeIdx = +v; save(); all(); }); s2.style.minWidth = '220px';
    g.append(s1, s2, h(`<div class="kv" style="flex:1;min-width:240px"><dt>Capteur</dt><dd>${esc(SENSORS[c.sensor].label)} · monture ${esc(c.mount)}</dd><dt>Facteur total</dt><dd class="mono">${fmt(e.crop, 2)}× ${m.crop > 1 ? `(capteur ${fmt(SENSORS[c.sensor].crop, 2)} × mode ${fmt(m.crop, 2)})` : ''}</dd></div>`));
    $('#ctxBar', root).appendChild(g);
    $('#ctxBar', root).appendChild(h(`<p style="margin:12px 0 0;font-size:13px">${icon('info')} <b>Focale réelle ≠ équivalent plein format.</b> Un objectif de 24 mm reste un 24 mm. Sur votre capteur, il cadre <b>comme un ${fmt(24 * e.crop, 0)} mm</b> sur un plein format.</p>`));
  }

  // --- usages et recommandations
  function renderUsages() {
    const u = $('#usages', root); u.innerHTML = '';
    USAGES.forEach((x, i) => { const b = h(`<button class="chip ${C.usage === x.id ? 'on' : ''}">${i + 1}. ${esc(x.name)}</button>`); b.onclick = () => { C.usage = x.id; applyUsage(x); renderUsages(); renderReco(); renderCmpCtl(); renderCmp(); renderAps(); }; u.appendChild(b); });
  }
  function applyUsage(x) {
    const e = effectiveSensor(cam(), mode().crop);
    const mid = (x.eq[0] + x.eq[1]) / 2;
    C.focals = [...new Set([snap(x.alt[0] / e.crop), snap(mid / e.crop), snap(x.alt[1] / e.crop)])];
    while (C.focals.length < 3) C.focals.push(snap(C.focals[C.focals.length - 1] * 1.5));
    C.dist = Math.min(x.dist[1], Math.max(x.dist[0], (x.dist[0] + x.dist[1]) / 2));
    C.N = x.f[0];
  }
  function renderReco() {
    const box = $('#reco', root);
    const x = USAGES.find((u) => u.id === C.usage);
    if (!x) { box.innerHTML = `<div class="note">${icon('info')}<div>Choisissez un usage pour obtenir les focales, ouvertures, distances et objectifs compatibles avec votre ${esc(cam().brand)} ${esc(cam().name)}.</div></div>`; return; }
    const c = cam(), e = effectiveSensor(c, mode().crop);
    const r0 = x.eq[0] / e.crop, r1 = x.eq[1] / e.crop;
    const ranked = LENSES.filter((l) => l.mount === c.mount).map((l) => {
      const le = effectiveSensor(c, mode().crop, l);
      const lo = x.eq[0] / le.crop, hi = x.eq[1] / le.crop;
      const ov = Math.max(0, Math.min(hi, l.fmax) - Math.max(lo, l.fmin));
      const covers = l.fmin <= hi * 1.08 && l.fmax >= lo * 0.92;
      let score = covers ? 50 + ov * 2 : 0;
      if (l.fstop <= x.f[1]) score += 15; if (l.fstop <= x.f[0]) score += 10;
      score += x.tags.filter((t) => l.uses.includes(t)).length * 8;
      if (lensWarning(c, l)) score -= 25;
      if (x.id === 'produit' && l.macro) score += 20;
      if ((x.id === 'mouvement' || x.id === 'vlog') && (l.ois || c.ibis)) score += 8;
      score -= l.price / 400;
      return { l, score, covers, le };
    }).filter((r) => r.covers).sort((a, b) => b.score - a.score).slice(0, 4);
    box.innerHTML = `<div class="grid g2">
      <div class="card"><span class="eyebrow">Recommandation · ${esc(x.name)}</span>
        <dl class="kv"><dt>Équivalent visé</dt><dd class="mono">${x.eq[0]}–${x.eq[1]} mm (variante ${x.alt[0]}–${x.alt[1]} mm)</dd>
        <dt>Focale réelle sur votre boîtier</dt><dd class="mono"><b style="color:var(--tqd)">${fmt(r0, 0)}–${fmt(r1, 0)} mm</b></dd>
        <dt>Ouverture conseillée</dt><dd class="mono">f/${x.f[0]} à f/${x.f[1]}</dd><dt>Distance caméra–sujet</dt><dd class="mono">${fmtM(x.dist[0])} à ${fmtM(x.dist[1])}</dd></dl>
        <div class="grid g2" style="margin-top:12px;gap:10px"><div><b style="font-size:13px;color:var(--ok)">Avantages</b><ul class="dots" style="font-size:13px">${x.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div><div><b style="font-size:13px;color:var(--warn)">Inconvénients</b><ul class="dots" style="font-size:13px">${x.cons.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div></div>
      </div>
      <div class="card"><span class="eyebrow">Objectifs compatibles ${esc(c.mount)}</span>
        ${ranked.length ? ranked.map((r) => { const w = lensWarning(c, r.l); const f = Math.min(r.l.fmax, Math.max(r.l.fmin, (x.eq[0] + x.eq[1]) / 2 / r.le.crop)); return `<div class="lens" style="margin-bottom:8px"><div><h4>${esc(r.l.name)}</h4><small>Utilisé vers ${fmt(f, 0)} mm → éq. ${fmt(f * r.le.crop, 0)} mm · f/${r.l.fstop} max${r.l.ois ? ' · stabilisé' : ''}</small>${w ? `<div style="font-size:12px;color:var(--warn);margin-top:3px">${esc(w)}</div>` : ''}</div><div class="px">≈ ${r.l.price} €<br><button class="btn sm" data-l="${r.l.id}" style="margin-top:6px">Choisir</button></div></div>`; }).join('') : '<p>Aucun objectif du catalogue ne couvre cette plage pour cette monture.</p>'}
      </div></div>`;
    $$('[data-l]', box).forEach((b) => (b.onclick = () => { setLens(b.dataset.l); toast('Objectif actif mis à jour — visible dans le studio 3D.'); renderCatalog(); }));
  }

  // --- comparateur
  function renderCmpCtl() {
    const el = $('#cmpCtl', root); el.innerHTML = '';
    const g = h('<div class="grid g4" style="gap:14px"></div>');
    C.focals.forEach((f, i) => g.appendChild(slider({ label: `Focale ${'ABC'[i]}`, min: 8, max: 200, value: f, fmt: (v) => `${v} mm`, onInput: (v) => { C.focals[i] = v; renderCmp(); } })));
    g.appendChild(slider({ label: 'Distance au sujet', min: 0.4, max: 5, step: 0.05, value: C.dist, fmt: fmtM, onInput: (v) => { C.dist = v; renderCmp(); renderAps(); } }));
    g.appendChild(slider({ label: 'Recul du fond derrière le sujet', min: 0.2, max: 6, step: 0.1, value: C.back, fmt: fmtM, onInput: (v) => { C.back = v; renderCmp(); } }));
    el.appendChild(g);
    el.appendChild(h('<h4 style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:12px 0 6px">Ouverture</h4>'));
    el.appendChild(segmented(APERTURES.map((a) => ({ id: String(a.f), label: `f/${a.f}` })), String(C.N), (v) => { C.N = +v; renderCmp(); }));
  }
  function renderCmp() {
    const wrap = $('#cmp', root);
    if (wrap.children.length !== C.focals.length) {
      wrap.innerHTML = C.focals.map(() => `<div class="cmpc"><div class="cvh"><canvas width="640" height="360"></canvas></div><div class="meta"></div><canvas class="map" width="400" height="110"></canvas></div>`).join('');
    }
    const c = cam(), e = effectiveSensor(c, mode().crop);
    $$('.cmpc', wrap).forEach((card, i) => {
      const f = C.focals[i];
      drawFrame($('canvas', card), e.w, f, C.N, C.dist, C.back);
      drawMap($('.map', card), e.w, f, C.dist, C.back);
      const vh = visibleHeight(e.h, f, C.dist), z = dof(f, C.N, C.dist, 0.03 / e.crop);
      $('.meta', card).innerHTML = `<b>${f} mm <small>· éq. ${fmt(f * e.crop, 0)} mm</small></b><span class="mono">Champ ${fmt(hfov(e.w, f), 0)}° × ${fmt(vfov16x9(e.w, f), 0)}° · ${esc(shotName(vh * 1.15))}</span><span class="mono">Netteté ${fmtM(z.near)} → ${fmtM(z.far)} (${Number.isFinite(z.total) ? fmtM(z.total) : '∞'})</span>${C.dist < 0.9 && f * e.crop < 30 ? '<span style="color:var(--warn)">Visage très proche d\'une courte focale : déformation du nez et du front.</span>' : ''}`;
    });
  }
  function renderAps() {
    const c = cam(), e = effectiveSensor(c, mode().crop), f = C.focals[1];
    $('#aps', root).innerHTML = `<table class="t"><thead><tr><th>Ouverture</th><th>Lumière</th><th>Profondeur de champ</th><th>Netteté à ${fmtM(C.dist)} avec ${f} mm</th><th>Usage</th></tr></thead><tbody>${APERTURES.map((a) => { const z = dof(f, a.f, C.dist, 0.03 / e.crop); return `<tr><td><b class="mono">f/${a.f}</b></td><td>${a.light}</td><td>${a.dof}</td><td class="mono">${Number.isFinite(z.total) ? fmtM(z.total) : '∞'}</td><td>${esc(a.use)}</td></tr>`; }).join('')}</tbody></table>
    <p style="margin:10px 0 0;font-size:12.5px">Cercle de confusion : 0,03 mm ÷ facteur de recadrage (${fmt(0.03 / e.crop, 3)} mm). Valeurs théoriques : en pratique, la netteté perçue dépend aussi de la définition et de l'écran de diffusion.</p>`;
  }

  // --- catalogue
  const F = { mount: 'cam', format: 'all', focal: 'all', fstop: 'all', ois: false, use: 'all', price: 3000, brand: 'all', af: 'all' };
  function renderFilters() {
    const el = $('#filters', root); el.innerHTML = '';
    const g = h('<div class="grid g4" style="gap:12px"></div>');
    g.appendChild(selectEl('Monture', [{ id: 'cam', label: `Ma caméra (${cam().mount})` }, { id: 'Sony E', label: 'Sony E' }, { id: 'Canon RF', label: 'Canon RF' }], F.mount, (v) => { F.mount = v; renderCatalog(); }));
    g.appendChild(selectEl('Couverture capteur', [{ id: 'all', label: 'Tous' }, { id: 'FF', label: 'Plein format' }, { id: 'APS-C', label: 'APS-C' }], F.format, (v) => { F.format = v; renderCatalog(); }));
    g.appendChild(selectEl('Focale', [{ id: 'all', label: 'Toutes' }, ...[10, 12, 16, 18, 24, 28, 30, 35, 50, 56, 85, 100, 135].map((x) => ({ id: String(x), label: `${x} mm` })), { id: 'zoom', label: 'Zooms polyvalents' }, { id: 'tele', label: 'Téléobjectifs' }, { id: 'macro', label: 'Macro' }, { id: 'wide', label: 'Grand-angle' }], F.focal, (v) => { F.focal = v; renderCatalog(); }));
    g.appendChild(selectEl('Ouverture maximale', [{ id: 'all', label: 'Toutes' }, ...['1.4', '1.8', '2', '2.8', '4'].map((x) => ({ id: x, label: `f/${x} ou plus lumineux` }))], F.fstop, (v) => { F.fstop = v; renderCatalog(); }));
    g.appendChild(selectEl('Type d\'utilisation', [{ id: 'all', label: 'Tous' }, { id: 'podcast', label: 'Podcast' }, { id: 'youtube', label: 'YouTube' }, { id: 'interview', label: 'Interview' }, { id: 'portrait', label: 'Portrait' }, { id: 'vlog', label: 'Vlog' }, { id: 'produit', label: 'Produit' }, { id: 'petite-piece', label: 'Petite pièce' }, { id: 'exterieur', label: 'Extérieur' }], F.use, (v) => { F.use = v; renderCatalog(); }));
    g.appendChild(selectEl('Marque', [{ id: 'all', label: 'Toutes' }, { id: 'asia', label: 'Petits prix (marques asiatiques)' }, ...LENS_BRANDS.map((b) => ({ id: b, label: b }))], F.brand, (v) => { F.brand = v; renderCatalog(); }));
    g.appendChild(selectEl('Mise au point', [{ id: 'all', label: 'Toutes' }, { id: 'af', label: 'Autofocus seulement' }, { id: 'mf', label: 'Manuelle seulement' }], F.af, (v) => { F.af = v; renderCatalog(); }));
    g.appendChild(slider({ label: 'Prix indicatif max', min: 50, max: 3000, step: 50, value: F.price, fmt: (v) => `${v} €`, onInput: (v) => { F.price = v; renderCatalog(); } }));
    const t = toggle('Stabilisé uniquement', F.ois, (v) => { F.ois = v; renderCatalog(); }); t.style.alignSelf = 'end'; g.appendChild(t);
    el.appendChild(g);
  }
  function renderCatalog() {
    const c = cam();
    const mount = F.mount === 'cam' ? c.mount : F.mount;
    const list = LENSES.filter((l) => l.mount === mount && (F.format === 'all' || l.format === F.format) && (F.fstop === 'all' || l.fstop <= +F.fstop) && (!F.ois || l.ois) && (F.use === 'all' || l.uses.includes(F.use)) && l.price <= F.price && (F.brand === 'all' || (F.brand === 'asia' ? ['7Artisans', 'TTArtisan', 'Viltrox', 'Sirui', 'Meike'].includes(l.brand) : l.brand === F.brand)) && (F.af === 'all' || (F.af === 'af') === !!l.af) && (() => {
      if (F.focal === 'all') return true;
      if (F.focal === 'zoom') return l.fmax / l.fmin >= 2 && l.fmax <= 150;
      if (F.focal === 'tele') return l.fmax >= 135;
      if (F.focal === 'macro') return l.macro;
      if (F.focal === 'wide') return l.fmin <= 16 || (l.format === 'FF' && l.fmin <= 24);
      const v = +F.focal; return l.fmin <= v && l.fmax >= v;
    })());
    const el = $('#catalog', root);
    el.innerHTML = list.length ? '' : '<p>Aucun objectif ne correspond à ces filtres.</p>';
    if (mount === 'Canon RF' && F.brand !== 'Canon') el.insertAdjacentHTML('afterbegin', '<p class="note" style="grid-column:1/-1;font-size:13px;margin:0 0 6px">Bon à savoir : en monture Canon RF, les objectifs 7Artisans, TTArtisan et Meike sont <b>à mise au point manuelle</b>. Canon limite l\'autofocus des marques tierces sur cette monture.</p>');
    for (const l of list) {
      const compat = l.mount === c.mount; const le = compat ? effectiveSensor(c, mode().crop, l) : null; const w = compat ? lensWarning(c, l) : 'Monture différente de votre caméra';
      const card = h(`<div class="lens ${l.id === state.lensId ? 'sel' : ''}"><div><h4>${esc(l.name)}</h4><small>${l.fmin === l.fmax ? `${l.fmin} mm` : `${l.fmin}–${l.fmax} mm`} · f/${l.fstop} · ${l.format === 'FF' ? 'Plein format' : 'APS-C'} · ${l.af ? 'AF' : 'Mise au point manuelle'}${l.ois ? ' · Stabilisé' : ''}${l.macro ? ' · Macro' : ''}</small>
        ${le ? `<div class="mono" style="font-size:11.5px;color:var(--tx2);margin-top:4px">Sur ${esc(c.name)} : éq. ${l.fmin === l.fmax ? fmt(l.fmin * le.crop, 0) : `${fmt(l.fmin * le.crop, 0)}–${fmt(l.fmax * le.crop, 0)}`} mm · champ ${fmt(hfov(le.w, l.fmin), 0)}°${l.fmin !== l.fmax ? `–${fmt(hfov(le.w, l.fmax), 0)}°` : ''}</div>` : ''}
        ${w ? `<div style="font-size:12px;color:var(--warn);margin-top:3px">${esc(w)}</div>` : ''}</div>
        <div class="px">≈ ${l.price} €${l.fisheye ? '<br><small>Fisheye</small>' : ''}${compat ? `<br><button class="btn sm" style="margin-top:6px">${l.id === state.lensId ? 'Actif' : 'Choisir'}</button>` : ''}</div>
        <div class="tags">${l.uses.map((u) => `<span class="chip" style="font-size:11px;padding:2px 8px">${esc(u)}</span>`).join('')}</div></div>`);
      const b = $('button', card); if (b) b.onclick = () => { setLens(l.id); renderCatalog(); toast(`${l.name} actif.`); };
      el.appendChild(card);
    }
  }
  function all() { renderCtx(); if (C.usage) applyUsage(USAGES.find((u) => u.id === C.usage)); renderUsages(); renderReco(); renderCmpCtl(); renderCmp(); renderAps(); renderFilters(); renderCatalog(); }
  all();
}

// ---------------------------------------------------------------- dessin du simulateur de cadrage
function drawScene(ctx, pxm, cx, horizonY, kind) {
  // kind 'bg' = mur du fond (bibliothèque, cadre, plante, lampe) ; dessiné en unités métriques
  const m = (v) => v * pxm;
  if (kind === 'bg') {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#e9e2d6'); g.addColorStop(1, '#d9d0c2'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const floorY = horizonY + m(1.3);
    ctx.fillStyle = '#c49a6c'; ctx.fillRect(0, floorY, W, H - floorY);
    // bibliothèque
    const bx = cx - m(1.6), bw = m(0.9), bh = m(1.8), by = floorY - bh;
    ctx.fillStyle = '#6b4a33'; ctx.fillRect(bx, by, bw, bh);
    const cols = ['#8c3b3b', '#3b6c8c', '#c9a54a', '#4d7a4a', '#9a9a9a', '#5a3b8c'];
    for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) { const hh = m(0.22 + ((i * 7 + s * 3) % 5) * 0.02); ctx.fillStyle = cols[(i + s) % 6]; ctx.fillRect(bx + m(0.05 + i * 0.12), by + m(0.42 + s * 0.44) - hh, m(0.1), hh); }
    // cadre
    ctx.fillStyle = '#d9d2c4'; ctx.fillRect(cx + m(0.55), horizonY - m(0.55), m(0.8), m(0.55));
    ctx.fillStyle = '#4f7da0'; ctx.fillRect(cx + m(0.6), horizonY - m(0.5), m(0.7), m(0.45));
    ctx.fillStyle = '#e2b36a'; ctx.beginPath(); ctx.arc(cx + m(1.05), horizonY - m(0.36), m(0.07), 0, 7); ctx.fill();
    // lampe
    const lg = ctx.createRadialGradient(cx + m(1.9), horizonY - m(0.1), 0, cx + m(1.9), horizonY - m(0.1), m(0.5)); lg.addColorStop(0, 'rgba(255,200,120,.9)'); lg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = lg; ctx.fillRect(cx + m(1.3), horizonY - m(0.7), m(1.2), m(1.2));
    ctx.fillStyle = '#f3d8a8'; ctx.fillRect(cx + m(1.8), horizonY - m(0.2), m(0.2), m(0.2));
    ctx.fillStyle = '#222'; ctx.fillRect(cx + m(1.89), horizonY, m(0.02), m(1.3));
    // plante
    ctx.fillStyle = '#3d6b3f'; ctx.beginPath(); ctx.arc(cx - m(2.5), floorY - m(0.85), m(0.35), 0, 7); ctx.fill();
    ctx.fillStyle = '#b7a99a'; ctx.fillRect(cx - m(2.65), floorY - m(0.35), m(0.3), m(0.35));
    // grille de repère (1 m)
    ctx.strokeStyle = 'rgba(14,159,154,.14)'; ctx.lineWidth = 1;
    for (let x = -6; x <= 6; x++) { ctx.beginPath(); ctx.moveTo(cx + m(x), 0); ctx.lineTo(cx + m(x), floorY); ctx.stroke(); }
  } else {
    // sujet assis (buste) : yeux à hauteur de l'objectif (horizonY)
    const skin = '#c08a6c';
    ctx.fillStyle = '#2f6470';
    ctx.beginPath(); ctx.moveTo(cx - m(0.24), horizonY + m(0.95)); ctx.lineTo(cx - m(0.22), horizonY + m(0.3)); ctx.quadraticCurveTo(cx - m(0.2), horizonY + m(0.17), cx - m(0.08), horizonY + m(0.15)); ctx.lineTo(cx + m(0.08), horizonY + m(0.15)); ctx.quadraticCurveTo(cx + m(0.2), horizonY + m(0.17), cx + m(0.22), horizonY + m(0.3)); ctx.lineTo(cx + m(0.24), horizonY + m(0.95)); ctx.fill();
    ctx.fillStyle = skin; ctx.fillRect(cx - m(0.045), horizonY + m(0.06), m(0.09), m(0.11));
    ctx.beginPath(); ctx.ellipse(cx, horizonY, m(0.085), m(0.115), 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#241a14'; ctx.beginPath(); ctx.ellipse(cx, horizonY - m(0.06), m(0.09), m(0.07), 0, Math.PI, 0); ctx.fill();
    { const sg = ctx.createLinearGradient(cx - m(0.085), 0, cx + m(0.085), 0); sg.addColorStop(0, 'rgba(255,230,210,.12)'); sg.addColorStop(0.55, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.28)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, horizonY, m(0.085), m(0.115), 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#1b1410'; ctx.beginPath(); ctx.arc(cx - m(0.03), horizonY - m(0.01), m(0.008), 0, 7); ctx.arc(cx + m(0.03), horizonY - m(0.01), m(0.008), 0, 7); ctx.fill();
  }
}
const bgCache = document.createElement('canvas');
function drawFrame(cv, sensorW, f, N, d, back) {
  const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
  const B = d + back;
  const pxBg = W / ((sensorW / f) * B), pxSub = W / ((sensorW / f) * d);
  // fond
  bgCache.width = W; bgCache.height = H;
  const b = bgCache.getContext('2d');
  drawScene(b, pxBg, W / 2, H / 2, 'bg');
  const blurMm = blurDisk(f, N, d, B);
  const blurPx = (blurMm / sensorW) * W;
  ctx.clearRect(0, 0, W, H);
  if (blurPx > 1.2) {
    // flou par réduction / agrandissement successifs (compatible Safari)
    const k = Math.min(48, blurPx / 1.6);
    const sw = Math.max(4, Math.round(W / k)), sh = Math.max(3, Math.round(H / k));
    const t = document.createElement('canvas'); t.width = sw; t.height = sh;
    const tc = t.getContext('2d'); tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high'; tc.drawImage(bgCache, 0, 0, sw, sh);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(t, 0, 0, W, H);
  } else ctx.drawImage(bgCache, 0, 0);
  drawScene(ctx, pxSub, W / 2, H * 0.42, 'subject');
  // grille des tiers
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
  for (const k of [1 / 3, 2 / 3]) { ctx.beginPath(); ctx.moveTo(W * k, 0); ctx.lineTo(W * k, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, H * k); ctx.lineTo(W, H * k); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(8, 8, 150, 24); ctx.fillStyle = '#0a7773'; ctx.font = '600 14px JetBrains Mono, monospace'; ctx.fillText(`${f} mm · f/${N}`, 16, 25);
}
function drawMap(cv, sensorW, f, d, back) {
  const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
  ctx.fillStyle = cssVar('--panel2'); ctx.fillRect(0, 0, W, H);
  const total = d + back + 0.3, sc = (W - 40) / total;
  const camX = 20, y = H / 2;
  const half = Math.atan(sensorW / (2 * f));
  ctx.fillStyle = 'rgba(14,159,154,.14)'; ctx.strokeStyle = 'rgba(14,159,154,.8)';
  ctx.beginPath(); ctx.moveTo(camX, y); ctx.lineTo(camX + total * sc, y - Math.tan(half) * total * sc); ctx.lineTo(camX + total * sc, y + Math.tan(half) * total * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b9b0a2'; ctx.fillRect(camX + (d + back) * sc, 6, 4, H - 12);
  ctx.fillStyle = '#c08a6c'; ctx.beginPath(); ctx.arc(camX + d * sc, y, 6, 0, 7); ctx.fill();
  ctx.fillStyle = cssVar('--tx'); ctx.fillRect(camX - 10, y - 5, 12, 10);
  ctx.fillStyle = cssVar('--tx2'); ctx.font = '11px JetBrains Mono, monospace';
  ctx.fillText(`${fmtM(d)}`, camX + (d * sc) / 2 - 12, H - 8); ctx.fillText('fond', camX + (d + back) * sc - 34, 16); ctx.fillText(`${fmt(hfov(sensorW, f), 0)}°`, camX + 14, y - 8);
}
