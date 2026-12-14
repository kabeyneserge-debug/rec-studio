// =============================================================================
// MODÈLES 3D « RÉALISTES » — mobilier, caméra hybride, trépied, ombres de contact
// Tout est procédural (aucun fichier à télécharger) : bords arrondis, textures
// générées (bois veiné, tissu tissé, cuir, pierre), reflets grâce à la carte
// d'environnement du studio.
// =============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const D2R = Math.PI / 180;
export const rb = (w, h, d, r = 0.01, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg);
export function mk(geo, material, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive; return m; }

// ----------------------------------------------------------------- textures
const TX = {};
function seeded(seed) { let x = seed % 2147483647 || 1; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
function canvasTex(key, size, draw, { repeat = true, srgb = true } = {}) {
  if (TX[key]) return TX[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  draw(g, size, seeded([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0));
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  TX[key] = t; return t;
}
const WOODS = { oak: ['#c79c6b', '#b88a58', '#d4ab7c'], walnut: ['#6e4a32', '#5d3d28', '#7c563b'], light: ['#dcc29b', '#cfb38a', '#e3cca8'], ash: ['#cdb79a', '#bfa889', '#d8c4a8'] };
export function woodTex(kind = 'oak') {
  return canvasTex('wood-' + kind, 512, (g, S, r) => {
    const [a, b, c] = WOODS[kind] || WOODS.oak;
    const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, a); gr.addColorStop(0.5, c); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 140; k++) {
      const x0 = r() * S, amp = 4 + r() * 14, f = 0.004 + r() * 0.01, ph = r() * 6;
      g.strokeStyle = `rgba(${kind === 'walnut' ? '30,15,5' : '90,55,25'},${0.04 + r() * 0.1})`; g.lineWidth = 0.6 + r() * 1.8; g.beginPath();
      for (let y = 0; y <= S; y += 8) { const x = x0 + Math.sin(y * f + ph) * amp; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    }
    for (let k = 0; k < 3; k++) { const x = r() * S, y = r() * S; const rg = g.createRadialGradient(x, y, 1, x, y, 14 + r() * 10); rg.addColorStop(0, 'rgba(60,30,10,.45)'); rg.addColorStop(1, 'rgba(60,30,10,0)'); g.fillStyle = rg; g.fillRect(x - 30, y - 30, 60, 60); }
    g.fillStyle = b; g.globalAlpha = 0.12; for (let k = 0; k < 2500; k++) g.fillRect(r() * S, r() * S, 1, 2 + r() * 6); g.globalAlpha = 1;
  });
}
export function fabricTex(kind = 'weave') {
  return canvasTex('fab-' + kind, 256, (g, S, r) => {
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, S, S);
    if (kind === 'knit') {
      for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) { g.fillStyle = `rgba(255,255,255,${0.18 + r() * 0.1})`; g.beginPath(); g.ellipse(x + 4, y + 4, 2.6, 3.6, 0.5 * ((y / 8) % 2 ? 1 : -1), 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + 7, 8, 1); }
    } else if (kind === 'denim') {
      for (let i = -S; i < S * 2; i += 3) { g.strokeStyle = `rgba(255,255,255,${0.07 + r() * 0.08})`; g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
    } else {
      for (let y = 0; y < S; y += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; g.fillRect(0, y, S, 1); }
      for (let x = 0; x < S; x += 2) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.05})`; g.fillRect(x, 0, 1, S); }
    }
    for (let k = 0; k < 2000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  });
}
function leatherTex() { return canvasTex('leather', 256, (g, S, r) => { g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, S, S); for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, 7); g.fill(); } }); }
function stoneTex() { return canvasTex('stone', 512, (g, S, r) => { g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, S, S); for (let k = 0; k < 9000; k++) { const v = r(); g.fillStyle = v > 0.7 ? `rgba(80,80,80,${r() * 0.35})` : `rgba(255,255,255,${r() * 0.3})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); } for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(120,120,120,.18)'; g.lineWidth = 1 + r(); g.beginPath(); let x = r() * S, y = 0; g.moveTo(x, y); while (y < S) { x += (r() - 0.5) * 30; y += 20; g.lineTo(x, y); } g.stroke(); } }); }
function knurlTex() { return canvasTex('knurl', 128, (g, S) => { g.fillStyle = '#777'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 4) { g.fillStyle = '#222'; g.fillRect(x, 0, 2, S); g.fillStyle = '#aaa'; g.fillRect(x + 2, 0, 1, S); } }, { srgb: false }); }
function tileTex() { return canvasTex('subway', 512, (g, S, r) => { g.fillStyle = '#cfcac2'; g.fillRect(0, 0, S, S); const h = 32, w = 96; for (let row = 0; row < S / h; row++) for (let i = -1; i < S / w + 1; i++) { const x = i * w + (row % 2 ? w / 2 : 0); g.fillStyle = `hsl(40,${8 + r() * 6}%,${92 + r() * 4}%)`; g.fillRect(x + 2, row * h + 2, w - 4, h - 4); } }); }
function rugTex(seed = 'a') {
  return canvasTex('rug-' + seed, 512, (g, S, r) => {
    g.fillStyle = '#d8cbb6'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#7a5b46'; g.lineWidth = 10; g.strokeRect(24, 24, S - 48, S - 48); g.lineWidth = 3; g.strokeRect(46, 46, S - 92, S - 92);
    for (let y = 80; y < S - 80; y += 56) for (let x = 80; x < S - 80; x += 56) { g.save(); g.translate(x + 28, y + 28); g.rotate(Math.PI / 4); g.strokeStyle = r() > 0.5 ? '#9a6b52' : '#4f6470'; g.lineWidth = 3; g.strokeRect(-12, -12, 24, 24); g.restore(); }
    for (let k = 0; k < 16000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '40,25,10'},${r() * 0.08})`; g.fillRect(r() * S, r() * S, 1, 1 + r() * 2); }
  });
}
function artTex(seed) {
  return canvasTex('art-' + seed, 256, (g, S, r) => {
    const pals = [['#e9e3d6', '#d9704f', '#2f4858', '#f2b134'], ['#f1ede4', '#4a6c6f', '#c8553d', '#28536b'], ['#efe7dc', '#7d8c6b', '#d4a373', '#3d405b']];
    const p = pals[Math.floor(r() * pals.length)]; g.fillStyle = p[0]; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 7; k++) { g.fillStyle = p[1 + (k % 3)]; g.globalAlpha = 0.55 + r() * 0.4; g.beginPath(); if (r() > 0.5) g.arc(r() * S, r() * S, 20 + r() * 70, 0, 7); else g.rect(r() * S * 0.8, r() * S * 0.8, 30 + r() * 90, 20 + r() * 90); g.fill(); }
    g.globalAlpha = 1; for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * S, r() * S, 1, 1); }
  }, { repeat: false });
}
function screenTex() { return canvasTex('screen', 256, (g, S) => { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#1d3b5a'); gr.addColorStop(1, '#0c1726'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 6; i++) g.fillRect(20, 30 + i * 22, 60 + (i * 37) % 120, 6); g.fillStyle = '#ff6f61'; g.fillRect(150, 140, 80, 60); }, { repeat: false }); }
const BLOB = () => canvasTex('blob', 128, (g, S) => { const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); rg.addColorStop(0, 'rgba(0,0,0,0.9)'); rg.addColorStop(0.45, 'rgba(0,0,0,0.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S); }, { repeat: false, srgb: false });

// ----------------------------------------------------------------- matériaux (partagés)
const MC = {};
const cached = (k, f) => MC[k] || (MC[k] = f());
export const M = {
  wood: (kind = 'oak', rep = 1) => cached(`w${kind}${rep}`, () => { const t = woodTex(kind).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, bumpMap: t, bumpScale: 0.6, metalness: 0 }); }),
  fabric: (color, kind = 'weave', rep = 3) => cached(`f${color}${kind}${rep}`, () => { const t = fabricTex(kind).clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.92, bumpMap: t, bumpScale: 0.8 }); }),
  leather: (color) => cached(`l${color}`, () => { const t = leatherTex(); return new THREE.MeshStandardMaterial({ color, map: t, roughness: 0.48, bumpMap: t, bumpScale: 0.5 }); }),
  metal: (color = 0xb9bec4, rough = 0.32) => cached(`m${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.92, roughness: rough })),
  black: () => cached('blk', () => new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.55, roughness: 0.42 })),
  plastic: (color = 0x1a1b1d, rough = 0.5) => cached(`p${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 })),
  rubber: () => cached('rub', () => new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.95 })),
  matte: (color, rough = 0.85) => cached(`mt${color}${rough}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough })),
  ceramic: (color = 0xf2efe9) => cached(`c${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 })),
  stone: () => cached('stone', () => { const t = stoneTex(); return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 0.4 }); }),
  glass: () => cached('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x0b1220, metalness: 0.1, roughness: 0.04, clearcoat: 1, iridescence: 0.7, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 420] })),
  leaf: (c = 0x3f6e3a) => cached(`lf${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide })),
};

/** Ombre de contact douce (au sol) — donne du poids aux objets */
export function contactShadow(w, d, opacity = 0.42) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: BLOB(), transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = 1; m.userData.blob = true; return m;
}
function addBlobFor(g, pad = 1.25, op = 0.4) {
  const b = new THREE.Box3();
  g.traverse((o) => { if (o.isMesh && !o.userData.blob) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); b.union(bb); } });
  if (b.isEmpty() || b.min.y > 0.3) return;
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const blob = contactShadow(Math.max(0.2, s.x * pad), Math.max(0.2, s.z * pad), op); blob.position.x = c.x; blob.position.z = c.z; g.add(blob);
}

// =============================================================================
// MOBILIER
// =============================================================================
export function furnitureHQ(type, opts = {}) {
  const g = new THREE.Group();
  const A = (geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o) => { const m = mk(geo, material, o); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const leg = (x, z, h, r1, r2, material, sx = 0, sz = 0) => A(new THREE.CylinderGeometry(r1, r2, h, 14), material, x, h / 2, z, sz, 0, -sx);
  const oak = M.wood('oak'), walnut = M.wood('walnut'), light = M.wood('light');
  switch (type) {
    case 'chair': {
      const fab = M.fabric(opts.color || 0x6d7c80);
      A(rb(0.46, 0.035, 0.44, 0.012), oak, 0, 0.44, 0);
      A(rb(0.43, 0.04, 0.4, 0.018), fab, 0, 0.478, 0.01);
      for (const [x, z] of [[-0.2, 0.18], [0.2, 0.18]]) leg(x, z, 0.44, 0.017, 0.012, oak, Math.sign(x) * 0.05, 0.05);
      for (const x of [-0.2, 0.2]) { const p = A(new THREE.CylinderGeometry(0.016, 0.013, 0.88, 14), oak, x, 0.44, -0.2); p.rotation.x = -0.08; }
      A(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 20, 1, true, Math.PI - 0.4, 0.8), cached('oakDS', () => { const m = oak.clone(); m.side = THREE.DoubleSide; return m; }), 0, 0.8, 0.33);
      A(rb(0.38, 0.02, 0.02, 0.008), oak, 0, 0.62, -0.205);
      break;
    }
    case 'sofa': {
      const fab = M.fabric(opts.color || 0x8b9da3, 'weave', 4), acc = M.fabric(0xd8b48a, 'knit', 3), acc2 = M.fabric(0x4f6b75, 'weave', 3);
      A(rb(2.0, 0.22, 0.86, 0.04), fab, 0, 0.2, 0);
      for (const [x, z] of [[-0.94, 0.38], [0.94, 0.38], [-0.94, -0.38], [0.94, -0.38]]) leg(x, z, 0.09, 0.022, 0.016, walnut);
      for (const x of [-0.44, 0.44]) { A(rb(0.86, 0.16, 0.66, 0.07, 4), fab, x, 0.39, 0.08); const bc = A(rb(0.86, 0.46, 0.2, 0.08, 4), fab, x, 0.64, -0.27); bc.rotation.x = -0.13; }
      A(rb(2.0, 0.5, 0.16, 0.05), fab, 0, 0.55, -0.36);
      for (const x of [-0.92, 0.92]) A(rb(0.18, 0.32, 0.86, 0.07, 4), fab, x, 0.46, 0);
      A(rb(0.42, 0.38, 0.12, 0.07, 4), acc, -0.66, 0.64, -0.13, -0.15, 0.15, 0.22);
      A(rb(0.38, 0.34, 0.12, 0.07, 4), acc2, 0.68, 0.62, -0.13, -0.15, -0.2, -0.18);
      break;
    }
    case 'pouf': A(lathe([[0, 0], [0.22, 0.004], [0.26, 0.05], [0.275, 0.19], [0.262, 0.33], [0.225, 0.374], [0, 0.38]], 40), M.fabric(opts.color || 0x9c7a5b, 'knit', 6), 0, 0, 0); break;
    case 'bed': {
      A(rb(1.56, 0.26, 2.08, 0.03), M.fabric(0x8c8f94, 'weave', 5), 0, 0.15, 0);
      A(rb(1.44, 0.22, 1.96, 0.08, 4), M.matte(0xf3f1ec, 0.9), 0, 0.39, 0);
      A(rb(1.5, 0.08, 1.2, 0.04, 4), M.fabric(0x7aa6a0, 'weave', 4), 0, 0.5, 0.36);
      A(rb(1.6, 0.95, 0.1, 0.05, 4), M.fabric(0x8c8f94, 'weave', 5), 0, 0.62, -1.04);
      for (const x of [-0.36, 0.36]) A(rb(0.62, 0.13, 0.38, 0.06, 4), M.matte(0xfaf8f4, 0.9), x, 0.56, -0.76, -0.2);
      break;
    }
    case 'desk': {
      A(rb(1.4, 0.035, 0.7, 0.01), light, 0, 0.74, 0);
      const blk = M.black();
      for (const x of [-0.64, 0.64]) { A(rb(0.04, 0.7, 0.04, 0.008), blk, x, 0.37, 0.3); A(rb(0.04, 0.7, 0.04, 0.008), blk, x, 0.37, -0.3); A(rb(0.04, 0.03, 0.62, 0.008), blk, x, 0.06, 0); }
      A(rb(1.26, 0.03, 0.03, 0.008), blk, 0, 0.7, -0.3);
      // écran
      A(rb(0.22, 0.012, 0.16, 0.006), blk, 0.08, 0.763, -0.2);
      A(rb(0.035, 0.2, 0.02, 0.008), blk, 0.08, 0.86, -0.22);
      A(rb(0.62, 0.37, 0.025, 0.008), M.plastic(0x111214, 0.35), 0.08, 1.04, -0.2);
      const scr = A(new THREE.PlaneGeometry(0.6, 0.34), new THREE.MeshBasicMaterial({ map: screenTex(), toneMapped: true }), 0.08, 1.04, -0.186); scr.castShadow = false;
      A(rb(0.36, 0.014, 0.12, 0.005), M.plastic(0x2b2d31, 0.6), 0.02, 0.765, 0.08);
      A(rb(0.06, 0.02, 0.1, 0.01), M.plastic(0x2b2d31, 0.6), 0.32, 0.768, 0.1);
      A(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 24), M.ceramic(0xf3efe7), -0.45, 0.81, 0.05);
      break;
    }
    case 'table': {
      A(rb(1.1, 0.035, 0.6, 0.012), walnut, 0, 0.405, 0);
      A(rb(1.0, 0.02, 0.5, 0.008), walnut, 0, 0.13, 0);
      for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) leg(x, z, 0.39, 0.016, 0.012, M.black());
      A(rb(0.24, 0.035, 0.17, 0.006), M.matte(0x2f4858, 0.8), -0.25, 0.44, 0.02, 0, 0.2);
      A(rb(0.22, 0.028, 0.16, 0.006), M.matte(0xd9704f, 0.8), -0.24, 0.47, 0.02, 0, 0.05);
      A(lathe([[0, 0], [0.05, 0], [0.06, 0.09], [0.055, 0.11], [0, 0.11]], 24), M.ceramic(0xece6db), 0.3, 0.42, 0);
      for (let i = 0; i < 7; i++) { const l = A(new THREE.SphereGeometry(0.035, 8, 6), M.leaf(0x4c7a45), 0.3 + Math.sin(i) * 0.04, 0.55 + (i % 3) * 0.025, Math.cos(i * 1.7) * 0.04); l.scale.set(1, 0.5, 1.6); l.rotation.y = i; }
      break;
    }
    case 'shelf': {
      for (const x of [-0.44, 0.44]) A(rb(0.025, 1.8, 0.32, 0.006), oak, x, 0.9, 0);
      A(rb(0.88, 1.78, 0.012, 0.004), M.wood('oak', 2), 0, 0.9, -0.155);
      const levels = [0.03, 0.46, 0.9, 1.34, 1.78];
      levels.forEach((y) => A(rb(0.86, 0.025, 0.3, 0.006), oak, 0, y, 0));
      const cols = [0x2e3f5c, 0x7a2e2e, 0xc9a24a, 0x3f5e46, 0xe8e1d3, 0x2b2b2b, 0x8a6f5a, 0x5c4a6e, 0xb6463a];
      const r = seeded((opts.seed || 3) * 101);
      for (let s = 0; s < 4; s++) {
        let x = -0.41; const y0 = levels[s] + 0.0125;
        if (s === 1) { A(lathe([[0, 0], [0.05, 0], [0.065, 0.06], [0.04, 0.16], [0.028, 0.2], [0, 0.2]], 24), M.ceramic(0x6f8a83), 0.28, y0, 0); }
        if (s === 2) { A(rb(0.16, 0.2, 0.02, 0.004), M.black(), 0.3, y0 + 0.1, -0.04, -0.12); A(new THREE.PlaneGeometry(0.13, 0.17), new THREE.MeshStandardMaterial({ map: artTex('shelf' + s), roughness: 0.6 }), 0.3, y0 + 0.1, -0.028, -0.12); }
        const lim = s === 1 || s === 2 ? 0.16 : 0.4;
        while (x < lim) {
          const w = 0.022 + r() * 0.025, h = 0.17 + r() * 0.11, d = 0.16 + r() * 0.07;
          const lean = r() > 0.88 && x > -0.3 ? 0.18 : 0;
          const b = A(rb(w, h, d, 0.003, 1), M.matte(cols[Math.floor(r() * cols.length)], 0.75), x + w / 2 + (lean ? h * 0.09 : 0), y0 + h / 2 - (lean ? 0.008 : 0), 0.01, 0, 0, -lean);
          b.castShadow = true; x += w + 0.002 + (lean ? h * 0.18 : 0);
          if (r() > 0.93) x += 0.05;
        }
      }
      break;
    }
    case 'plant': {
      const pot = A(lathe([[0, 0], [0.12, 0], [0.15, 0.04], [0.17, 0.32], [0.18, 0.34], [0.165, 0.345], [0, 0.32]], 36), M.ceramic(opts.color || 0xeae6df), 0, 0, 0);
      pot.castShadow = true;
      A(new THREE.CircleGeometry(0.16, 24), M.matte(0x3b2d22, 1), 0, 0.325, 0, -Math.PI / 2);
      const leafGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.045, 0.22, 0, 0.5); s.quadraticCurveTo(-0.045, 0.22, 0, 0); const geo = new THREE.ShapeGeometry(s, 10); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, y * y * 0.6); p.setX(i, p.getX(i) * (1 - 0.15 * Math.abs(p.getX(i)) * 20)); } geo.computeVertexNormals(); return geo; })();
      const r = seeded(77); const greens = [0x3f6e3a, 0x4b7d40, 0x365f33, 0x55894a];
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4 + r() * 0.4, tilt = 0.25 + r() * 0.75;
        const l = mk(leafGeo, M.leaf(greens[i % 4]), { cast: true }); l.position.set(Math.cos(a) * 0.03, 0.33, Math.sin(a) * 0.03); l.rotation.set(0, -a + Math.PI / 2, 0); l.rotateX(tilt); l.scale.setScalar(0.8 + r() * 0.7); g.add(l);
      }
      break;
    }
    case 'counter': {
      const white = M.matte(0xeeece8, 0.55), blk = M.black();
      for (let i = 0; i < 4; i++) { A(rb(0.595, 0.8, 0.58, 0.006), white, -0.9 + i * 0.6, 0.45, 0); A(rb(0.14, 0.012, 0.012, 0.004), blk, -0.9 + i * 0.6, 0.78, 0.296); }
      A(rb(2.4, 0.08, 0.55, 0.01), M.matte(0x2a2a2a, 0.8), 0, 0.04, -0.02);
      A(rb(2.44, 0.035, 0.64, 0.006), M.stone(), 0, 0.868, 0.01);
      const bs = A(new THREE.PlaneGeometry(2.44, 0.62), new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex().clone(); t.repeat.set(3.5, 1.2); t.needsUpdate = true; return t; })(), roughness: 0.35 }), 0, 1.2, -0.3); bs.receiveShadow = true;
      for (let i = 0; i < 4; i++) { A(rb(0.595, 0.7, 0.34, 0.006), white, -0.9 + i * 0.6, 1.86, -0.13); A(rb(0.012, 0.14, 0.012, 0.004), blk, -0.9 + i * 0.6 + 0.24, 1.6, 0.045); }
      A(lathe([[0, 0], [0.075, 0], [0.08, 0.12], [0.06, 0.2], [0, 0.2]], 24), M.metal(0xc9ccd0, 0.2), 0.75, 0.885, -0.05);
      A(rb(0.42, 0.02, 0.28, 0.01), light, -0.3, 0.895, 0.05);
      A(lathe([[0, 0], [0.06, 0], [0.13, 0.08], [0.125, 0.085], [0.055, 0.01], [0, 0.01]], 32), M.ceramic(0xf0ebe3), 0.25, 0.886, 0.02);
      for (let i = 0; i < 5; i++) A(new THREE.SphereGeometry(0.035, 16, 12), M.matte([0xd94f30, 0xe8a33d, 0x7fa34a][i % 3], 0.5), 0.25 + Math.cos(i * 1.3) * 0.05, 0.93, 0.02 + Math.sin(i * 1.3) * 0.05);
      break;
    }
    case 'backdrop': {
      const col = opts.color || 0xc9d3d6; const paper = M.matte(col, 0.95);
      const sweep = new THREE.Group(); g.add(sweep);
      const wall = mk(new THREE.PlaneGeometry(3.2, 2.4), paper); wall.position.set(0, 1.7, 0); sweep.add(wall);
      const cove = mk(new THREE.CylinderGeometry(0.5, 0.5, 3.2, 24, 1, true, Math.PI, Math.PI / 2), paper.clone()); cove.material.side = THREE.DoubleSide; cove.rotation.z = Math.PI / 2; cove.position.set(0, 0.5, 0.5); sweep.add(cove);
      const fl = mk(new THREE.PlaneGeometry(3.2, 1.4), paper); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.003, 1.2); sweep.add(fl);
      A(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 24), paper, 0, 2.95, 0.02, 0, 0, Math.PI / 2);
      A(new THREE.CylinderGeometry(0.016, 0.016, 3.6, 12), M.metal(), 0, 3.05, 0.02, 0, 0, Math.PI / 2);
      for (const x of [-1.75, 1.75]) { A(new THREE.CylinderGeometry(0.014, 0.018, 3.05, 12), M.metal(), x, 1.53, 0.02); for (let i = 0; i < 3; i++) { const a = i * 2.094; A(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8), M.black(), x + Math.sin(a) * 0.22, 0.14, 0.02 + Math.cos(a) * 0.22, Math.cos(a) * 1.0, 0, -Math.sin(a) * 1.0); } }
      break;
    }
    case 'tree': {
      A(lathe([[0, 0], [0.2, 0], [0.15, 0.2], [0.12, 1.4], [0.09, 2.4], [0, 2.5]], 14), M.matte(0x4a3a2c, 0.95), 0, 0, 0);
      const r = seeded(9);
      for (let i = 0; i < 9; i++) {
        const geo = new THREE.IcosahedronGeometry(0.7 + r() * 0.5, 2); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k); v.multiplyScalar(0.85 + r() * 0.3); p.setXYZ(k, v.x, v.y, v.z); } geo.computeVertexNormals();
        A(geo, M.matte([0x35603a, 0x3f6e3a, 0x2f5532][i % 3], 0.9), (r() - 0.5) * 1.4, 2.4 + r() * 1.2, (r() - 0.5) * 1.4);
      }
      break;
    }
    case 'bench': {
      const iron = M.metal(0x2a2c2e, 0.6);
      for (let i = 0; i < 4; i++) A(rb(1.6, 0.03, 0.09, 0.01), oak, 0, 0.45, -0.15 + i * 0.1);
      for (let i = 0; i < 3; i++) A(rb(1.6, 0.08, 0.025, 0.01), oak, 0, 0.6 + i * 0.1, -0.22, 0.12);
      for (const x of [-0.7, 0.7]) { A(rb(0.04, 0.45, 0.04, 0.01), iron, x, 0.225, 0.15); A(rb(0.04, 0.8, 0.04, 0.01), iron, x, 0.4, -0.2, 0.1); A(rb(0.04, 0.04, 0.4, 0.01), iron, x, 0.42, -0.02); A(rb(0.04, 0.035, 0.38, 0.01), iron, x, 0.68, 0, 0.1); }
      break;
    }
    case 'rug': { const t = rugTex(String(opts.seed || 'a')); const m = A(rb(1.2, 0.012, 2.1, 0.005, 1), new THREE.MeshStandardMaterial({ map: t, roughness: 1, bumpMap: fabricTex('weave'), bumpScale: 1 }), 0, 0.007, 0); m.castShadow = false; break; }
    case 'stool': {
      A(lathe([[0, 0], [0.17, 0], [0.18, 0.02], [0.18, 0.045], [0.165, 0.06], [0, 0.062]], 36), M.leather(0x5a3a28), 0, 0.6, 0);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const l = A(new THREE.CylinderGeometry(0.012, 0.014, 0.62, 10), M.black(), Math.sin(a) * 0.15, 0.3, Math.cos(a) * 0.15); l.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); }
      A(new THREE.TorusGeometry(0.17, 0.009, 8, 40), M.black(), 0, 0.24, 0, Math.PI / 2);
      break;
    }
    case 'longtable': {
      const len = opts.len || 2.6;
      A(rb(len, 0.05, 0.8, 0.015), walnut, 0, 0.745, 0);
      A(rb(len - 0.2, 0.42, 0.02, 0.006), M.matte(0x22252a, 0.7), 0, 0.5, 0.33);
      for (const x of [-len / 2 + 0.12, len / 2 - 0.12]) { A(rb(0.05, 0.7, 0.05, 0.01), M.black(), x, 0.37, 0.32); A(rb(0.05, 0.7, 0.05, 0.01), M.black(), x, 0.37, -0.32); A(rb(0.05, 0.05, 0.69, 0.01), M.black(), x, 0.7, 0); }
      break;
    }
    case 'podtable': {
      A(rb(1.0, 0.045, 0.75, 0.018), walnut, 0, 0.745, 0);
      A(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 24), M.black(), 0, 0.36, 0);
      A(lathe([[0, 0], [0.32, 0], [0.33, 0.01], [0.3, 0.025], [0, 0.03]], 40), M.black(), 0, 0, 0);
      break;
    }
    case 'bigroundtable': case 'roundtable': {
      const R = type === 'bigroundtable' ? 0.75 : 0.55;
      A(lathe([[0, 0], [R - 0.02, 0], [R, 0.012], [R, 0.03], [R - 0.012, 0.042], [0, 0.042]], 64), type === 'bigroundtable' ? walnut : light, 0, 0.72, 0);
      A(new THREE.CylinderGeometry(0.06, 0.075, 0.72, 20), M.black(), 0, 0.36, 0);
      A(lathe([[0, 0], [R * 0.55, 0], [R * 0.56, 0.012], [R * 0.5, 0.028], [0, 0.03]], 40), M.black(), 0, 0, 0);
      break;
    }
    case 'lamp': {
      for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = A(new THREE.CylinderGeometry(0.013, 0.016, 1.42, 10), oak, Math.sin(a) * 0.14, 0.69, Math.cos(a) * 0.14); l.rotation.set(Math.cos(a) * -0.2, 0, Math.sin(a) * 0.2); }
      const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, map: fabricTex('weave'), emissive: 0xffc68a, emissiveIntensity: 0.55, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.96 });
      A(lathe([[0.2, 0], [0.15, 0.27]], 40), shadeMat, 0, 1.38, 0, 0, 0, 0, { cast: false });
      A(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe2b8 }), 0, 1.5, 0, 0, 0, 0, { cast: false });
      { const pl = new THREE.PointLight(0xffc48a, 0.9, 3.5, 2); pl.position.set(0, 1.5, 0); pl.userData.lamp = true; g.add(pl); }
      break;
    }
    case 'frame': {
      A(rb(0.9, 0.62, 0.035, 0.006), M.black(), 0, 1.55, 0);
      A(new THREE.PlaneGeometry(0.82, 0.54), M.matte(0xf7f4ee, 0.9), 0, 1.55, 0.019);
      A(new THREE.PlaneGeometry(0.62, 0.38), new THREE.MeshStandardMaterial({ map: artTex(String(opts.seed || 'f')), roughness: 0.8 }), 0, 1.55, 0.0195);
      break;
    }
    default: return null;
  }
  g.updateMatrixWorld(true);
  if (type !== 'frame' && type !== 'backdrop' && type !== 'rug') addBlobFor(g, 1.2, type === 'tree' ? 0.25 : 0.42);
  return g;
}

// =============================================================================
// CAMÉRA HYBRIDE + OBJECTIF + TRÉPIED
// =============================================================================
/** Construit le boîtier dans le groupe `tilt` (axe optique vers +z, à y = 0,045). */
export function buildCameraBody(tilt) {
  const leather = (() => { const t = leatherTex(); return new THREE.MeshStandardMaterial({ color: 0x1c1d1f, map: t, roughness: 0.62, bumpMap: t, bumpScale: 0.4 }); })();
  const body = M.plastic(0x202124, 0.38), metal = M.metal(0xc8cdd2, 0.25), rubber = M.rubber();
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = mk(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); tilt.add(o); return o; };
  add(rb(0.128, 0.074, 0.046, 0.009, 4), leather, 0, 0.045, -0.02);
  add(rb(0.124, 0.014, 0.044, 0.005), body, 0, 0.084, -0.02);
  add(rb(0.036, 0.074, 0.068, 0.016, 4), leather, 0.049, 0.042, -0.008);
  add(rb(0.052, 0.032, 0.052, 0.01, 4), body, 0, 0.1, -0.022);
  add(rb(0.042, 0.03, 0.018, 0.008, 3), rubber, 0, 0.1, -0.054);
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 40), metal, 0.038, 0.095, -0.03);
  add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 24), metal, 0.05, 0.08, 0.008);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 40), body, 0.05, 0.073, 0.012);
  add(rb(0.022, 0.004, 0.02, 0.0015), metal, 0, 0.1185, -0.022);
  add(new THREE.TorusGeometry(0.0275, 0.0028, 12, 48), metal, 0, 0.045, 0.004);
  add(rb(0.06, 0.008, 0.09, 0.003), M.metal(0x2a2d31, 0.5), 0, 0.004, -0.015);
  // écran articulé (affiche l'image de la caméra)
  add(rb(0.08, 0.056, 0.009, 0.004), body, -0.01, 0.042, -0.049);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const scr = mk(new THREE.PlaneGeometry(0.072, 0.0405), screenMat, { cast: false }); scr.position.set(-0.01, 0.042, -0.0538); scr.rotation.y = Math.PI; tilt.add(scr);
  const led = add(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xff2b2b, emissiveIntensity: 2 }), -0.052, 0.074, 0.004);
  return { screenMat, led };
}
/** Objectif : renvoie un groupe dont on règle la longueur avec setLensLength */
export function buildLens() {
  const g = new THREE.Group();
  const barrelM = M.plastic(0x141517, 0.42), metal = M.metal(0xc8cdd2, 0.25);
  const knurl = knurlTex();
  const ringM = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.85, bumpMap: knurl, bumpScale: 2.5 });
  const cyl = (r1, r2, m, seg = 48, open = false) => mk(new THREE.CylinderGeometry(r1, r2, 1, seg, 1, open), m);
  const P = {
    mount: cyl(0.026, 0.026, metal), barrel: cyl(0.031, 0.029, barrelM), zoom: cyl(0.0325, 0.0325, ringM, 64), focus: cyl(0.0322, 0.0322, ringM, 64),
    hood: cyl(0.04, 0.034, M.plastic(0x111214, 0.7), 48, true), glass: mk(new THREE.CircleGeometry(0.026, 48), M.glass()), lip: mk(new THREE.TorusGeometry(0.0305, 0.002, 8, 48), M.plastic(0x0d0e0f, 0.4)),
    dot: mk(new THREE.SphereGeometry(0.0017, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })),
  };
  P.hood.material = P.hood.material.clone(); P.hood.material.side = THREE.DoubleSide;
  for (const k of ['mount', 'barrel', 'zoom', 'focus', 'hood']) { P[k].rotation.x = Math.PI / 2; g.add(P[k]); }
  g.add(P.glass); g.add(P.lip); g.add(P.dot);
  g.userData.parts = P;
  return g;
}
export function setLensLength(g, len) {
  const P = g.userData.parts; let z = 0;
  const seg = (m, l) => { m.scale.y = l; m.position.z = z + l / 2; z += l; };
  seg(P.mount, 0.007);
  const body = Math.max(0.03, len - 0.02);
  const z0 = z; seg(P.barrel, body);
  P.zoom.scale.y = body * 0.38; P.zoom.position.z = z0 + body * 0.3;
  P.focus.scale.y = body * 0.18; P.focus.position.z = z0 + body * 0.75;
  P.dot.position.set(0, 0.0315, z0 + body * 0.52);
  P.lip.position.z = z; P.glass.position.z = z - 0.004;
  P.hood.scale.y = 0.022; P.hood.position.z = z + 0.011;
  return z + 0.022;
}
/** Jambe de trépied télescopique (longueur 1 le long de -y, on l'étire avec scale.y) */
export function buildTripodLeg() {
  const g = new THREE.Group();
  const alu = M.plastic(0x232528, 0.4), clamp = M.plastic(0x101112, 0.6), metal = M.metal(0x9aa0a6, 0.35);
  const sec = (r, a, b, m) => { const s = mk(new THREE.CylinderGeometry(r, r, b - a, 12), m); s.position.y = -(a + b) / 2; g.add(s); };
  sec(0.0135, 0, 0.42, alu); sec(0.0105, 0.4, 0.74, metal); sec(0.008, 0.72, 0.98, alu);
  for (const y of [0.4, 0.72]) { const c = mk(rb(0.034, 0.03, 0.03, 0.006), clamp); c.position.y = -y; g.add(c); }
  const foot = mk(new THREE.SphereGeometry(0.014, 12, 8), M.rubber()); foot.position.y = -0.99; g.add(foot);
  return g;
}
export function buildFluidHead() {
  const g = new THREE.Group(); const blk = M.plastic(0x1e2023, 0.45);
  const bowl = mk(lathe([[0.03, -0.03], [0.045, -0.015], [0.045, 0.0], [0.035, 0.008]], 32), blk); g.add(bowl);
  const base = mk(rb(0.075, 0.05, 0.085, 0.012), blk); base.position.y = 0.03; g.add(base);
  const plate = mk(rb(0.06, 0.012, 0.11, 0.004), M.metal(0x8f969c, 0.35)); plate.position.y = 0.06; g.add(plate);
  const arm = new THREE.Group(); arm.position.set(0.04, 0.035, -0.03); arm.rotation.set(-0.35, 0.15, 0); g.add(arm);
  const bar = mk(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 12), M.metal(0x9aa0a6, 0.35)); bar.rotation.x = Math.PI / 2; bar.position.z = -0.16; arm.add(bar);
  const grip = mk(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 14), M.rubber()); grip.rotation.x = Math.PI / 2; grip.position.z = -0.28; arm.add(grip);
  return g;
}

// =============================================================================
// TÊTE SCULPTÉE (une seule surface lisse : front, arcades, nez, pommettes, menton)
// =============================================================================
let HEAD_GEO = null;
export function headGeometry() {
  if (HEAD_GEO) return HEAD_GEO;
  const geo = new THREE.SphereGeometry(0.1, 64, 48); const p = geo.attributes.position; const v = new THREE.Vector3();
  const gs = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); const { x, y, z } = v;
    let X = x * 0.08, Y = y * 0.112, Z = z * (z > 0 ? 0.094 : 0.104);
    if (y < 0) { const t = Math.pow(-y, 1.6); X *= 1 - 0.24 * t; Z *= z > 0 ? 1 - 0.08 * t : 1 - 0.25 * t; }
    if (y < -0.2) Y *= 1.04;
    const front = Math.max(0, z);
    const d = 0.018 * gs(x, y, 0, -0.17, 0.1, 0.18) * Math.pow(front, 4)            // nez
      + 0.007 * gs(x, y, 0, -0.31, 0.09, 0.06) * front                             // bout du nez
      + 0.007 * (gs(x, y, -0.3, 0.28, 0.2, 0.07) + gs(x, y, 0.3, 0.28, 0.2, 0.07)) * front  // arcades
      - 0.009 * (gs(x, y, -0.31, 0.12, 0.13, 0.09) + gs(x, y, 0.31, 0.12, 0.13, 0.09)) * front // orbites
      + 0.006 * (gs(x, y, -0.48, -0.08, 0.15, 0.13) + gs(x, y, 0.48, -0.08, 0.15, 0.13)) * front // pommettes
      + 0.006 * gs(x, y, 0, -0.5, 0.16, 0.08) * front                              // bouche
      + 0.005 * gs(x, y, 0, -0.8, 0.22, 0.12) * front;                             // menton
    v.set(X, Y, Z); const n = v.clone().normalize(); v.addScaledVector(n, d); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); HEAD_GEO = geo; return geo;
}
/** Profondeur (z) de la surface du visage à (x, y) */
export function faceZ(x, y) {
  const p = headGeometry().attributes.position; let best = 1e9, z = 0.09;
  for (let i = 0; i < p.count; i++) { const pz = p.getZ(i); if (pz <= 0) continue; const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2; if (d < best) { best = d; z = pz; } }
  return z;
}

/** Barbe courte : coque du visage, masque doux peint dans les UV de la sphère */
export function beardMesh(color) {
  const t = canvasTex('beardmask', 256, (g, S) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(S * 0.03, S * 0.44); g.lineTo(S * 0.08, S * 0.44); g.quadraticCurveTo(S * 0.12, S * 0.62, S * 0.2, S * 0.62); g.lineTo(S * 0.3, S * 0.62); g.quadraticCurveTo(S * 0.38, S * 0.62, S * 0.42, S * 0.44); g.lineTo(S * 0.47, S * 0.44);
    g.lineTo(S * 0.47, S * 0.9); g.lineTo(S * 0.03, S * 0.9); g.closePath(); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(S * 0.25, S * 0.655, S * 0.045, S * 0.022, 0, 0, 7); g.fill();
    g.filter = 'none';
  }, { repeat: false, srgb: false });
  const m = new THREE.Mesh(headGeometry(), new THREE.MeshStandardMaterial({ color, roughness: 0.95, alphaMap: t, transparent: true, depthWrite: false }));
  m.scale.setScalar(1.018); m.renderOrder = 2; return m;
}
