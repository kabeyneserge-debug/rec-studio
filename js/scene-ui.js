// Habillage commun des scènes 3D : barre d'outils, viseur, informations
import { Studio } from './engine.js';
import { h, icon, segmented, $ } from './ui.js';
import { effectiveSensor, hfov, fmt, fmtM, shotName, visibleHeight } from './optics.js';

export function mountViewport(host, opts = {}) {
  const vp = h(`<div class="viewport">
    <div class="vtools"></div>
    <div class="vf"><div class="thirds"></div><div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div><div class="rec"><i></i><span class="mono rl">REC</span></div><div class="lbl"></div></div>
    <div class="hud"></div><div class="qlabels"><span>Vue libre (glissez pour tourner)</span><span>Dessus</span><span>Côté</span><span class="qcam">Image de la caméra</span></div></div>`);
  host.appendChild(vp);
  const studio = new Studio(vp, opts); window.__studio = studio;
  studio.pipBottom = 0;
  const tools = $('.vtools', vp), vf = $('.vf', vp), hud = $('.hud', vp), thirds = $('.thirds', vf);
  const views = [
    { id: 'orbit', label: 'Orbite', icon: 'orbit', title: 'Tourner librement autour de la scène (360°)' },
    { id: 'top', label: 'Dessus', icon: 'top', title: 'Vue du dessus' },
    { id: 'front', label: 'Face', icon: 'person', title: 'Vue de face' },
    { id: 'side', label: 'Côté', icon: 'side', title: 'Vue de côté' },
    { id: 'camera', label: 'Caméra', icon: 'eye', title: 'Voir à travers la caméra' },
    { id: 'quad', label: '4 vues', icon: 'grid', title: 'Quatre angles en même temps : libre, dessus, côté, caméra' },
  ];
  const seg = segmented(views, opts.main === 'camera' ? 'camera' : 'orbit', (v) => studio.setView(v));
  tools.appendChild(seg);
  const mk = (ic, title, on, fn) => { const b = h(`<button class="ibtn ${on ? 'on' : ''}" title="${title}" aria-label="${title}">${icon(ic)}</button>`); b.onclick = () => { b.classList.toggle('on'); fn(b.classList.contains('on')); }; tools.appendChild(b); return b; };
  const act = (ic, title, fn) => { const bt = h(`<button class="ibtn" title="${title}" aria-label="${title}">${icon(ic)}</button>`); bt.onclick = fn; tools.appendChild(bt); return bt; };
  act('plus', 'Zoom avant', () => { if (studio.main !== 'orbit') studio.setView('orbit'); studio.zoomBy(0.75); });
  act('minus', 'Zoom arrière', () => { if (studio.main !== 'orbit') studio.setView('orbit'); studio.zoomBy(1.33); });
  const rot = mk('rotate', 'Rotation automatique à 360°', false, (v) => studio.setAutoRotate(v));
  mk('tag', 'Étiquettes (caméra, lumières, personnes, micros)', studio.showLabels, (v) => { studio.showLabels = v; studio.updateLabels(); });
  let grid = opts.grid ?? true;
  mk('pip', 'Incrustation (vue secondaire)', studio.pipOn, (v) => { studio.pipOn = v; });
  if (opts.dofTool !== false) mk('dof', 'Zone de netteté et champ de la caméra', true, (v) => { studio.showDof = v; studio.showFrustum = v; });
  mk('grid', 'Grille des tiers', grid, (v) => { grid = v; });
  studio.on('view', (v) => { seg.set(v); rot.classList.remove('on'); vp.classList.toggle('quad', v === 'quad'); });
  studio.on('camselect', () => { const q = $('.qcam', vp); if (q) q.textContent = `Image de la caméra ${studio.rig.id || 'A'}`; });

  const gear = { cam: null, mode: null, lens: null, crop: 1, w: 23.5, fps: '25p' };
  function setGear(cam, mode, lens, focal) {
    const eff = effectiveSensor(cam, mode ? mode.crop : 1, lens);
    Object.assign(gear, { cam, mode, lens, crop: eff.crop, w: eff.w, aps: eff.apsMode });
    studio.setSensor(eff.w);
    if (focal) studio.setFocal(focal);
  }
  let acc = 0;
  studio.on('frame', (dt) => {
    const r = studio.vfRect;
    if (r) { vf.style.display = 'block'; Object.assign(vf.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
    else vf.style.display = 'none';
    thirds.style.display = grid ? 'block' : 'none';
    if (r) { const small = r.w < 460; $('.lbl', vf).style.display = small ? 'none' : ''; $('.rec', vf).style.display = r.w < 300 ? 'none' : ''; }
    acc += dt; if (acc < 0.12) return; acc = 0;
    const f = studio.rig.focal, d = studio.subjectDistance(), info = studio.dofInfo || {};
    const visH = visibleHeight(gear.w * 9 / 16, f, d);
    const eq = f * gear.crop;
    hud.innerHTML = `<span>Focale <b>${fmt(f, 0)} mm</b></span><span>Éq. 24×36 <b>${fmt(eq, 0)} mm</b></span><span>Champ H <b>${fmt(hfov(gear.w, f), 0)}°</b></span><span>Distance <b>${fmtM(d)}</b></span><span>f/<b>${fmt(studio.aperture, 1)}</b> · netteté <b>${fmtM(info.near)} → ${fmtM(info.far)}</b></span>`;
    $('.lbl', vf).textContent = `${fmt(f, 0)} mm · f/${fmt(studio.aperture, 1)} · ${shotName(visH)}`;
    $('.rl', vf).textContent = gear.cam ? `${gear.cam.name} · ${gear.mode ? gear.mode.res.split(' ')[0] : ''} ${gear.fps}` : 'REC';
    opts.onInfo && opts.onInfo({ f, eq, d, visH, shot: shotName(visH), dof: info });
  });
  const dispose = () => studio.dispose();
  return { vp, studio, setGear, gear, dispose };
}
