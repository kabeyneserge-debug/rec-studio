// =============================================================================
// REC STUDIO — L'IA regarde votre pièce et votre installation.
// Photos (ou une courte vidéo dont on extrait quelques images) → Claude → JSON.
// Les images ne sont envoyées qu'au clic sur « Analyser », et ne sont pas gardées.
// =============================================================================
import { ENVIRONMENTS } from './data.js';
import { h, $, esc, icon, toast } from './ui.js';
import { fmt, fmtM } from './optics.js';

let SAMPLE = null, LIMITS = null;
/** Renvoie la fonction Claude si elle accepte des images, sinon null (hors ligne, version installée…) */
export async function getVision() {
  try {
    if (!globalThis.claude || !claude.use) return null;
    SAMPLE = SAMPLE || (await claude.use('sample'));
    if (!SAMPLE) return null;
    LIMITS = LIMITS || (SAMPLE.limits ? await SAMPLE.limits() : null);
    return LIMITS && LIMITS.images ? SAMPLE : null;
  } catch (_) { return null; }
}

// ---------------------------------------------------------------- images
async function toJpeg(src, max = 1024) {
  const bmp = src instanceof Blob ? await createImageBitmap(src) : src;
  const w0 = bmp.width || bmp.videoWidth, h0 = bmp.height || bmp.videoHeight;
  const k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.82));
}
/** Extrait n images réparties dans une vidéo */
async function videoFrames(file, n = 6) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const url = URL.createObjectURL(file); v.src = url;
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('Vidéo illisible dans ce navigateur.')); });
  const out = [];
  for (let i = 0; i < n; i++) {
    v.currentTime = Math.min(v.duration - 0.05, (v.duration * (i + 0.5)) / n);
    await new Promise((res) => { v.onseeked = res; });
    out.push(await toJpeg(v));
  }
  URL.revokeObjectURL(url);
  return out;
}
/** Zone de dépôt : photos et/ou vidéo → liste de JPEG réduits */
function dropzone(host, { max = 6, video = true, label }) {
  const st = { blobs: [] };
  const el = h(`<div class="dz"><input type="file" accept="image/*${video ? ',video/*' : ''}" multiple hidden>
    <button type="button" class="dz-drop"><span class="dz-e">📷</span><b>${esc(label)}</b><small>Touchez pour prendre ou choisir des photos${video ? ' (ou une vidéo de 10 à 30 s)' : ''}</small></button>
    <div class="dz-thumbs"></div></div>`);
  host.appendChild(el);
  const input = $('input', el), thumbs = $('.dz-thumbs', el);
  const draw = () => {
    thumbs.innerHTML = '';
    st.blobs.forEach((b, i) => { const u = URL.createObjectURL(b); const t = h(`<div class="dz-t"><img alt="Photo ${i + 1}"><button type="button" title="Retirer">×</button></div>`); $('img', t).src = u; $('button', t).onclick = () => { st.blobs.splice(i, 1); draw(); st.onchange && st.onchange(); }; thumbs.appendChild(t); });
  };
  $('.dz-drop', el).onclick = () => input.click();
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('over'); add([...e.dataTransfer.files]); });
  input.onchange = () => { add([...input.files]); input.value = ''; };
  async function add(files) {
    for (const f of files) {
      if (st.blobs.length >= max) { toast(`${max} images maximum.`); break; }
      try {
        if (f.type.startsWith('video/')) { toast('Extraction de quelques images de la vidéo…'); const fr = await videoFrames(f, Math.min(6, max - st.blobs.length)); st.blobs.push(...fr); }
        else if (f.type.startsWith('image/')) st.blobs.push(await toJpeg(f));
      } catch (e) { toast(e.message || 'Fichier illisible : essayez une photo JPEG.'); }
    }
    draw(); st.onchange && st.onchange();
  }
  return st;
}
const parseJSON = (t) => { const m = String(t).match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : t); };
async function ask(S, prompt, images) {
  try { if (S.json) return await S.json(prompt, { images, modelTier: 'default' }); } catch (e) { if (e && e.code) throw e; }
  const r = await S(prompt, { images, modelTier: 'default' });
  return parseJSON(r.text);
}
const errMsg = (e) => e && e.code === 'not_granted' ? 'L\'accès à l\'IA a été refusé.' : e && e.code === 'rate_limited' ? 'L\'IA est très demandée : réessayez dans une minute.' : 'L\'analyse n\'a pas abouti. Réessayez avec des photos plus nettes.';
const WIN = { aucune: 'none', gauche: 'left', droite: 'right', derriere_personnes: 'behind-people', derriere_camera: 'behind-camera' };
const num = (v, lo, hi) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
const str = (v, n = 260) => (typeof v === 'string' ? v.slice(0, n) : '');

// ---------------------------------------------------------------- 1. la pièce
export function mountRoomScan(host, { inp, onApply }) {
  host.innerHTML = '';
  const box = h(`<div class="scan"><div class="scan-h"><span class="sc-badge">📸 IA</span><div><h3>Montrez-moi votre pièce</h3><p>2 à 4 photos prises depuis les coins, ou une petite vidéo en tournant sur vous-même. L'IA estime la taille, repère les fenêtres, choisit le meilleur fond et place tout le matériel.</p></div></div><div class="scan-body"></div><div class="scan-out"></div></div>`);
  host.appendChild(box);
  const body = $('.scan-body', box), out = $('.scan-out', box);
  getVision().then((S) => {
    if (!S) { body.innerHTML = '<p class="note">Cette fonction a besoin d\'une connexion et de l\'IA de Claude (ouvrez REC STUDIO depuis son lien Claude). Vous pouvez quand même choisir un décor proche et régler la taille dans « Affiner ».</p>'; return; }
    const dz = dropzone(body, { max: 6, label: 'Ajouter des photos de la pièce' });
    const tips = h('<ul class="scan-tips"><li>📐 Une photo par mur, prise depuis le coin opposé.</li><li>🚪 Une porte ou une chaise dans l\'image aide l\'IA à mesurer.</li><li>💡 Allumez la pièce comme le jour du tournage.</li></ul>');
    body.appendChild(tips);
    const go = h(`<button class="btn pri" disabled>${icon('wand')}Analyser ma pièce</button>`); body.appendChild(go);
    dz.onchange = () => { go.disabled = !dz.blobs.length; };
    go.onclick = async () => {
      go.disabled = true; go.innerHTML = '⏳ L\'IA regarde vos photos…';
      out.innerHTML = '<div class="scan-wait"><i></i><i></i><i></i></div>';
      const envs = ENVIRONMENTS.filter((e) => !e.outdoor).map((e) => `${e.id} (${e.name})`).join(', ');
      const prompt = `Tu es directeur de la photographie et ingénieur du son. Un débutant veut tourner : ${inp.type}, ${inp.people} personne(s), ${inp.cams || 1} caméra(s). Voici ${dz.blobs.length} image(s) de la pièce où il va filmer (photos ou images extraites d'une vidéo).
Analyse la pièce et propose l'installation idéale. Estime les mesures avec des objets de taille connue (porte ≈ 2,0 m de haut et 0,8 m de large, assise de chaise ≈ 0,45 m, prise électrique ≈ 0,3 m du sol). Si tu ne peux pas savoir, dis-le avec une confiance « faible ». N'invente rien que tu ne vois pas.
Choisis l'orientation de tournage (quel mur sert de fond) ; la position des fenêtres est donnée PAR RAPPORT à cette orientation, vue depuis la caméra.
Réponds UNIQUEMENT avec ce JSON (phrases très courtes et simples, en français, en vouvoyant) :
{"resume":"2 phrases","dimensions":{"largeur_m":nombre,"profondeur_m":nombre,"hauteur_m":nombre,"confiance":"faible|moyenne|bonne"},"fenetre":"aucune|gauche|droite|derriere_personnes|derriere_camera","lumiere_naturelle":"forte|moyenne|faible","fond":"quel mur utiliser comme fond et pourquoi","placement":{"personnes":"où les asseoir","camera":"où poser la caméra","lumieres":"où mettre les lumières"},"son":{"echo":"fort|moyen|faible","conseil":"1 phrase"},"problemes":[{"titre":"court","solution":"court"}],"rapides":["action simple"],"decor_proche":"un id parmi : ${envs}","photo_manquante":"quelle photo prendre en plus, ou vide"}
Maximum 5 problèmes et 5 actions rapides.`;
      try {
        const S2 = await getVision();
        const r = await ask(S2, prompt, dz.blobs);
        const d = r.dimensions || {};
        const res = {
          resume: str(r.resume, 400), width: num(d.largeur_m, 2, 30), depth: num(d.profondeur_m, 2, 30), height: num(d.hauteur_m, 2, 8), conf: ['faible', 'moyenne', 'bonne'].includes(d.confiance) ? d.confiance : 'faible',
          window: WIN[r.fenetre] || 'none', natural: str(r.lumiere_naturelle, 20), fond: str(r.fond), placement: { personnes: str(r.placement?.personnes), camera: str(r.placement?.camera), lumieres: str(r.placement?.lumieres) },
          son: { echo: str(r.son?.echo, 12), conseil: str(r.son?.conseil) }, problemes: (Array.isArray(r.problemes) ? r.problemes : []).slice(0, 5).map((p) => ({ titre: str(p.titre, 90), solution: str(p.solution, 200) })),
          rapides: (Array.isArray(r.rapides) ? r.rapides : []).slice(0, 5).map((x) => str(x, 160)), decor: ENVIRONMENTS.some((e) => e.id === r.decor_proche && !e.outdoor) ? r.decor_proche : null, missing: str(r.photo_manquante, 200), at: Date.now(),
        };
        showRoom(out, res, onApply);
      } catch (e) { out.innerHTML = `<p class="note warn">${esc(errMsg(e))}</p>`; }
      go.disabled = false; go.innerHTML = `${icon('wand')}Analyser à nouveau`;
    };
  });
  if (inp.scan) showRoom(out, inp.scan, onApply, true);
}
function showRoom(out, r, onApply, applied = false) {
  const dims = r.width && r.depth ? `${fmt(r.width, 1)} × ${fmt(r.depth, 1)} m${r.height ? `, ${fmt(r.height, 1)} m de haut` : ''}` : 'non mesurable';
  const wn = { none: 'aucune visible', left: 'à gauche', right: 'à droite', 'behind-people': 'derrière les personnes', 'behind-camera': 'derrière la caméra' }[r.window];
  out.innerHTML = `<div class="scan-res">
    <p class="scan-sum">${esc(r.resume)}</p>
    <div class="scan-kpis"><div><small>Taille estimée</small><b>${esc(dims)}</b><em class="conf ${esc(r.conf)}">confiance ${esc(r.conf)}</em></div><div><small>Fenêtre</small><b>${esc(wn)}</b></div><div><small>Lumière du jour</small><b>${esc(r.natural || '—')}</b></div><div><small>Écho</small><b>${esc(r.son.echo || '—')}</b></div></div>
    <div class="scan-grid">
      <div class="scan-c" data-c="violet"><b>🧑 Les personnes</b><p>${esc(r.placement.personnes)}</p></div>
      <div class="scan-c" data-c="sky"><b>🎥 La caméra</b><p>${esc(r.placement.camera)}</p></div>
      <div class="scan-c" data-c="amber"><b>💡 Les lumières</b><p>${esc(r.placement.lumieres)}</p></div>
      <div class="scan-c" data-c="green"><b>🖼️ Le fond</b><p>${esc(r.fond)}</p></div>
      <div class="scan-c" data-c="pink"><b>🎙️ Le son</b><p>${esc(r.son.conseil)}</p></div>
    </div>
    ${r.problemes.length ? `<h4 class="sub">À corriger</h4><ul class="scan-pb">${r.problemes.map((p) => `<li><b>⚠️ ${esc(p.titre)}</b><span>${esc(p.solution)}</span></li>`).join('')}</ul>` : ''}
    ${r.rapides.length ? `<h4 class="sub">En 5 minutes</h4><ul class="dots">${r.rapides.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${r.missing ? `<p class="note">📷 Pour être plus précis : ${esc(r.missing)}</p>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-apply>${icon('check')}${applied ? 'Appliqué à mon installation' : 'Appliquer à mon installation'}</button><small>La 3D, les distances, les lumières et le plan de tournage seront recalculés avec votre pièce.</small></div>
  </div>`;
  $('[data-apply]', out).onclick = () => { onApply(r); $('[data-apply]', out).innerHTML = `${icon('check')}Appliqué à mon installation`; };
}

// ---------------------------------------------------------------- 2. l'installation
export function mountSetupCheck(host, P) {
  host.innerHTML = '';
  const box = h(`<div class="scan"><div class="scan-h"><span class="sc-badge">🔍 IA</span><div><h3>Vérifiez mon installation</h3><p>Une photo de votre installation (prise derrière la caméra) et, si possible, une photo de l'écran de la caméra. L'IA compare avec votre plan et vous dit quoi corriger.</p></div></div><div class="scan-body"></div><div class="scan-out"></div></div>`);
  host.appendChild(box);
  const body = $('.scan-body', box), out = $('.scan-out', box);
  getVision().then((S) => {
    if (!S) { body.innerHTML = '<p class="note">Cette vérification a besoin d\'une connexion et de l\'IA de Claude (ouvrez REC STUDIO depuis son lien Claude).</p>'; return; }
    const dz = dropzone(body, { max: 4, video: false, label: 'Ajouter des photos de l\'installation' });
    const go = h(`<button class="btn pri" disabled>${icon('wand')}Vérifier</button>`); body.appendChild(go);
    dz.onchange = () => { go.disabled = !dz.blobs.length; };
    go.onclick = async () => {
      go.disabled = true; go.innerHTML = '⏳ Vérification…'; out.innerHTML = '<div class="scan-wait"><i></i><i></i><i></i></div>';
      const L = P.lens;
      const plan = [
        `Tournage : ${P.vt.name}, ${P.n} personne(s), ${P.layout.cameras?.length || 1} caméra(s), décor ${P.envDef?.name || ''}.`,
        `Caméra ${P.cam.brand} ${P.cam.name}${L ? `, ${L.lens.name} à ${L.f} mm, f/${fmt(L.N, 1)}` : ''}, à ${fmtM(P.D)} des personnes, objectif à ${fmtM(P.layout.camera.h)} (hauteur des yeux).`,
        `Lumières prévues : ${P.light.list.map((l) => `${l.roleName} (${l.typeName}) à ${Math.abs(Math.round(l.az))}° ${l.az < 0 ? 'à gauche' : 'à droite'} de la caméra, ${fmtM(l.dist)}, ${fmtM(l.h)} de haut`).join(' ; ') || 'aucune'}.`,
        `Son : ${P.audio.solution}`,
        `Réglages : ${P.settings.rows.slice(0, 7).map((r) => `${r.k} ${r.v}`).join(', ')}.`,
      ].join('\n');
      const prompt = `Tu es un réalisateur bienveillant qui aide un débutant. Voici son plan de tournage :\n${plan}\nVoici ${dz.blobs.length} photo(s) de son installation réelle (et peut-être de l'écran de sa caméra). Compare ce que tu VOIS avec le plan. Ne juge que ce qui est visible ; si une chose n'est pas visible, ne l'invente pas.
Réponds UNIQUEMENT avec ce JSON, phrases très courtes, en vouvoyant :
{"note":nombre de 0 à 10,"resume":"1 phrase encourageante et honnête","priorite":"LA chose n°1 à corriger","points":[{"sujet":"Cadrage|Lumière|Fond|Son|Caméra|Sécurité","etat":"ok|a_corriger","detail":"ce que vous voyez","action":"quoi faire, concrètement"}]}
Maximum 7 points.`;
      try {
        const r = await ask(await getVision(), prompt, dz.blobs);
        const pts = (Array.isArray(r.points) ? r.points : []).slice(0, 7).map((p) => ({ s: str(p.sujet, 20), ok: p.etat === 'ok', d: str(p.detail, 220), a: str(p.action, 220) }));
        const note = num(r.note, 0, 10);
        out.innerHTML = `<div class="scan-res"><div class="chk-score"><div class="ring" style="--p:${(note ?? 0) * 10}" data-v="${note ?? '?'}/10"></div><div><p class="scan-sum">${esc(str(r.resume, 300))}</p>${r.priorite ? `<p class="note"><b>👉 En premier :</b> ${esc(str(r.priorite, 240))}</p>` : ''}</div></div>
          <ul class="chk-pts">${pts.map((p) => `<li class="${p.ok ? 'ok' : 'ko'}"><span>${p.ok ? '✅' : '🛠️'}</span><div><b>${esc(p.s)}</b><p>${esc(p.d)}</p>${p.ok ? '' : `<p class="act">${esc(p.a)}</p>`}</div></li>`).join('')}</ul></div>`;
      } catch (e) { out.innerHTML = `<p class="note warn">${esc(errMsg(e))}</p>`; }
      go.disabled = false; go.innerHTML = `${icon('wand')}Vérifier à nouveau`;
    };
  });
}
