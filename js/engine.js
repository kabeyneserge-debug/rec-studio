// ============================================================================
// Moteur 3D — studio virtuel, labo lumière, cadrage, son
// Modèles procéduraux (en attendant les modèles GLB issus de Blender).
// ============================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { furnitureHQ, buildCameraBody, buildLens, setLensLength, buildTripodLeg, buildFluidHead, contactShadow, rb, lathe, M, fabricTex, headGeometry, faceZ, beardMesh } from './models.js';
RectAreaLightUniformsLib.init();
import { ENVIRONMENTS } from './data.js';
import { dof } from './optics.js';

const D2R = Math.PI / 180;
const RIG_LAYER = 1;

export function kelvinToColor(k) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  const c = (v) => Math.min(255, Math.max(0, v)) / 255;
  return new THREE.Color(c(r), c(g), c(b));
}

const themeColor = (n, d) => { try { return new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d); } catch (e) { return new THREE.Color(d); } };
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
function mesh(geo, material, { cast = true, receive = true, layer = 0 } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast; m.receiveShadow = receive;
  if (layer) m.layers.set(layer);
  return m;
}
function setLayer(obj, layer) { obj.traverse((o) => o.layers.set(layer)); }

// Textures procédurales (bois, plâtre, carrelage, béton, herbe) — générées une fois, réutilisées
const TEX = {};
function rnd(seed) { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
export function texture(kind) {
  if (TEX[kind]) return TEX[kind];
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const r = rnd(kind.length * 977 + 13);
  if (kind === 'wood') {
    const tones = ['#d8b58a', '#cfa979', '#dcbc93', '#c9a273', '#d4b083'];
    for (let i = 0; i < 8; i++) {
      const x = i * 64; g.fillStyle = tones[i % tones.length]; g.fillRect(x, 0, 64, 512);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(120,80,40,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const xx = x + r() * 64; g.moveTo(xx, 0); g.bezierCurveTo(xx + r() * 8 - 4, 170, xx + r() * 8 - 4, 340, xx + r() * 6 - 3, 512); g.stroke(); }
      g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(x, 0, 1.5, 512);
      const cut = r() * 512; g.fillRect(x, cut, 64, 1.5);
    }
  } else if (kind === 'tile') {
    g.fillStyle = '#e9e4dc'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(36,${12 + r() * 6}%,${84 + r() * 6}%)`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  } else if (kind === 'concrete' || kind === 'plaster') {
    g.fillStyle = kind === 'plaster' ? '#f4f1ec' : '#dedad3'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 9000; k++) { const v = r(); g.fillStyle = `rgba(${v > 0.5 ? '255,255,255' : '120,110,95'},${0.035 + r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5); }
  } else if (kind === 'grass') {
    g.fillStyle = '#7fa55a'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 14000; k++) { g.fillStyle = `hsl(${85 + r() * 30},${35 + r() * 25}%,${32 + r() * 22}%)`; g.fillRect(r() * 512, r() * 512, 1.5, 3 + r() * 4); }
  } else if (kind === 'brick') {
    g.fillStyle = '#d9cfc4'; g.fillRect(0, 0, 512, 512);
    const bh = 32, bw = 96;
    for (let row = 0; row < 16; row++) for (let i = -1; i < 7; i++) {
      const x = i * bw + (row % 2 ? bw / 2 : 0), y = row * bh;
      g.fillStyle = `hsl(${12 + r() * 10},${38 + r() * 15}%,${46 + r() * 12}%)`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(x + 3 + r() * (bw - 8), y + 3 + r() * (bh - 8), 3, 2); }
    }
  } else if (kind === 'rug') {
    g.fillStyle = '#d9cbb5'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#b79f80'; g.lineWidth = 10;
    for (let i = 20; i < 256; i += 46) g.strokeRect(i, i, 512 - 2 * i, 512 - 2 * i);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  TEX[kind] = t; return t;
}
function skyTexture() {
  if (TEX.sky) return TEX.sky;
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8fc1ea'); gr.addColorStop(0.6, '#cfe4f5'); gr.addColorStop(1, '#f3efe6');
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TEX.sky = t; return t;
}
function texMat(kind, rx, ry, o = {}) { const t = texture(kind).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, ...o }); }

// Étiquettes flottantes (pédagogie : « Caméra », « Key light »…)
const LABEL_CACHE = {};
function labelSprite(text, color = '#0a7773') {
  const key = text + color;
  if (!LABEL_CACHE[key]) {
    const c = document.createElement('canvas'); const g = c.getContext('2d'); g.font = '600 34px Archivo, system-ui, sans-serif';
    const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = 58;
    g.font = '600 34px Archivo, system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.94)'; g.strokeStyle = color; g.lineWidth = 3;
    g.beginPath(); g.roundRect(2, 2, w - 4, 54, 27); g.fill(); g.stroke(); g.fillStyle = '#1c2427'; g.textBaseline = 'middle'; g.fillText(text, 20, 31);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; LABEL_CACHE[key] = { t, a: w / 58 };
  }
  const { t, a } = LABEL_CACHE[key];
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(0.16 * a, 0.16, 1); sp.renderOrder = 20; sp.layers.set(1);
  return sp;
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// ---------------------------------------------------------------------------
// MOBILIER
// ---------------------------------------------------------------------------
const WOOD = 0xb88b62, FABRIC = 0x9db2b6, DARK = 0x55595e;
export function buildFurniture(type, opts = {}) {
  const hq = furnitureHQ(type, opts); if (hq) return hq;
  const g = new THREE.Group();
  const add = (geo, color, x, y, z, o) => { const m = mesh(geo, mat(color, o)); m.position.set(x, y, z); g.add(m); return m; };
  switch (type) {
    case 'chair':
      add(new THREE.BoxGeometry(0.46, 0.05, 0.44), WOOD, 0, 0.45, 0);
      add(new THREE.BoxGeometry(0.46, 0.5, 0.04), WOOD, 0, 0.72, -0.21);
      for (const [x, z] of [[-.2, -.19], [.2, -.19], [-.2, .19], [.2, .19]]) add(new THREE.CylinderGeometry(0.018, 0.018, 0.45), DARK, x, 0.225, z);
      break;
    case 'sofa':
      add(new THREE.BoxGeometry(2.0, 0.4, 0.9), FABRIC, 0, 0.2, 0);
      add(new THREE.BoxGeometry(2.0, 0.5, 0.2), FABRIC, 0, 0.6, -0.35);
      add(new THREE.BoxGeometry(0.2, 0.25, 0.9), FABRIC, -0.9, 0.52, 0);
      add(new THREE.BoxGeometry(0.2, 0.25, 0.9), FABRIC, 0.9, 0.52, 0);
      add(new THREE.BoxGeometry(0.8, 0.12, 0.65), 0xb4c6c9, -0.42, 0.44, 0.08);
      add(new THREE.BoxGeometry(0.8, 0.12, 0.65), 0xb4c6c9, 0.42, 0.44, 0.08);
      break;
    case 'pouf':
      add(new THREE.CylinderGeometry(0.25, 0.25, 0.38, 24), 0x8a6d55, 0, 0.19, 0);
      break;
    case 'bed':
      add(new THREE.BoxGeometry(1.5, 0.3, 2.05), WOOD, 0, 0.15, 0);
      add(new THREE.BoxGeometry(1.42, 0.22, 1.95), 0xd8dcdf, 0, 0.41, 0);
      add(new THREE.BoxGeometry(1.5, 0.8, 0.08), WOOD, 0, 0.55, -1.02);
      add(new THREE.BoxGeometry(0.6, 0.1, 0.35), 0xf0f0f0, -0.35, 0.57, -0.75);
      add(new THREE.BoxGeometry(0.6, 0.1, 0.35), 0xf0f0f0, 0.35, 0.57, -0.75);
      add(new THREE.BoxGeometry(1.44, 0.04, 1.1), 0x7fb3ad, 0, 0.53, 0.4);
      break;
    case 'desk':
      add(new THREE.BoxGeometry(1.4, 0.04, 0.7), 0xbfa98f, 0, 0.74, 0);
      for (const [x, z] of [[-.66, -.31], [.66, -.31], [-.66, .31], [.66, .31]]) add(new THREE.BoxGeometry(0.04, 0.72, 0.04), DARK, x, 0.36, z);
      add(new THREE.BoxGeometry(0.55, 0.33, 0.03), 0x0d0f11, 0.1, 1.0, -0.2, { roughness: 0.3 });
      break;
    case 'table':
      add(new THREE.BoxGeometry(1.1, 0.04, 0.6), 0xbfa98f, 0, 0.4, 0);
      add(new THREE.BoxGeometry(0.9, 0.36, 0.45), DARK, 0, 0.19, 0);
      break;
    case 'shelf': {
      add(new THREE.BoxGeometry(0.9, 1.8, 0.32), WOOD, 0, 0.9, 0);
      const cols = [0x8c3b3b, 0x3b6c8c, 0xc9a54a, 0x4d7a4a, 0x9a9a9a, 0x5a3b8c];
      for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) {
        const h = 0.22 + ((i * 7 + s * 3) % 5) * 0.02;
        add(new THREE.BoxGeometry(0.1, h, 0.22), cols[(i + s) % 6], -0.33 + i * 0.13, 0.2 + s * 0.44 + h / 2, 0.06);
      }
      break; }
    case 'plant':
      add(new THREE.CylinderGeometry(0.16, 0.12, 0.35, 16), 0xb7a99a, 0, 0.175, 0);
      add(new THREE.SphereGeometry(0.32, 12, 10), 0x3d6b3f, 0, 0.75, 0);
      add(new THREE.SphereGeometry(0.22, 12, 10), 0x4f8551, 0.12, 1.02, 0.05);
      break;
    case 'counter':
      add(new THREE.BoxGeometry(2.4, 0.86, 0.62), 0xe0e0e0, 0, 0.43, 0);
      add(new THREE.BoxGeometry(2.44, 0.04, 0.66), 0x2b2b2b, 0, 0.88, 0, { roughness: 0.35 });
      add(new THREE.BoxGeometry(2.4, 0.7, 0.35), 0xd0d0d0, 0, 1.85, -0.13);
      break;
    case 'backdrop':
      add(new THREE.PlaneGeometry(3.4, 3.0), 0xc9d3d6, 0, 1.5, 0, { side: THREE.DoubleSide });
      add(new THREE.CylinderGeometry(0.06, 0.06, 3.6), 0x111111, 0, 3.0, 0.02).rotation.z = Math.PI / 2;
      break;
    case 'tree':
      add(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 10), 0x4e3a28, 0, 1.1, 0);
      add(new THREE.SphereGeometry(1.1, 12, 10), 0x35603a, 0, 2.8, 0);
      break;
    case 'bench':
      add(new THREE.BoxGeometry(1.6, 0.06, 0.42), WOOD, 0, 0.45, 0);
      add(new THREE.BoxGeometry(1.6, 0.35, 0.05), WOOD, 0, 0.75, -0.2);
      add(new THREE.BoxGeometry(0.06, 0.45, 0.4), DARK, -0.7, 0.22, 0);
      add(new THREE.BoxGeometry(0.06, 0.45, 0.4), DARK, 0.7, 0.22, 0);
      break;
    case 'rug': { const m = mesh(new THREE.BoxGeometry(1.2, 0.015, 2.1), texMat('rug', 1, 1), { cast: false }); m.position.y = 0.008; g.add(m); break; }
    case 'stool':
      add(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 24), WOOD, 0, 0.62, 0);
      for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.015, 0.02, 0.62), DARK, Math.sin(i * 2.09) * 0.13, 0.31, Math.cos(i * 2.09) * 0.13);
      break;
    case 'longtable': {
      const len = opts.len || 2.6;
      add(new THREE.BoxGeometry(len, 0.05, 0.8), 0x3a2f28, 0, 0.74, 0, { roughness: 0.5 });
      add(new THREE.BoxGeometry(len - 0.1, 0.5, 0.04), 0x22252a, 0, 0.47, 0.36);
      for (const x of [-len / 2 + 0.1, len / 2 - 0.1]) add(new THREE.BoxGeometry(0.06, 0.72, 0.7), DARK, x, 0.36, 0);
      break;
    }
    case 'podtable':
      add(new THREE.BoxGeometry(1.0, 0.05, 0.75), 0x3a2f28, 0, 0.74, 0, { roughness: 0.5 });
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 16), DARK, 0, 0.36, 0);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24), DARK, 0, 0.01, 0);
      break;
    case 'bigroundtable':
      add(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 48), 0x3a2f28, 0, 0.74, 0, { roughness: 0.5 });
      add(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 12), DARK, 0, 0.36, 0);
      add(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 24), DARK, 0, 0.01, 0);
      break;
    case 'roundtable':
      add(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 40), 0xd9c3a3, 0, 0.74, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 12), DARK, 0, 0.36, 0);
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), DARK, 0, 0.01, 0);
      break;
    case 'lamp':
      add(new THREE.CylinderGeometry(0.012, 0.012, 1.5), DARK, 0, 0.75, 0);
      add(new THREE.CylinderGeometry(0.14, 0.2, 0.25, 24, 1, true), 0xf3e2c2, 0, 1.55, 0, { emissive: 0xffd9a0, emissiveIntensity: 0.6, side: THREE.DoubleSide });
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), DARK, 0, 0.01, 0);
      { const pl = new THREE.PointLight(0xffc48a, 0.9, 3.5, 2); pl.position.set(0, 1.5, 0); pl.userData.lamp = true; g.add(pl); }
      break;
    case 'floorlamp-arc': break;
    case 'frame':
      add(new THREE.BoxGeometry(0.9, 0.6, 0.03), 0xf5f1ea, 0, 1.55, 0);
      add(new THREE.BoxGeometry(0.78, 0.48, 0.032), 0x7fa7c4, 0, 1.55, 0.002);
      break;
  }
  return g;
}
export const FURNITURE_NAMES = { chair: 'Chaise', sofa: 'Canapé', pouf: 'Pouf', bed: 'Lit', desk: 'Bureau', table: 'Table basse', shelf: 'Bibliothèque', plant: 'Plante', counter: 'Plan de travail', backdrop: 'Fond papier', tree: 'Arbre', bench: 'Banc', rug: 'Tapis', stool: 'Tabouret haut', roundtable: 'Table ronde', bigroundtable: 'Grande table ronde', longtable: 'Table longue', podtable: 'Table de podcast', lamp: 'Lampe d\'ambiance', frame: 'Cadre mural' };

// ---------------------------------------------------------------------------
// PERSONNAGE ARTICULÉ
// ---------------------------------------------------------------------------
const LOOKS = [
  { skin: 0xd9a888, shirt: 0x2f6f73, pants: 0x34465c, hair: 0x3b2a20, hairStyle: 'short', eyes: 0x4a6a3a },
  { skin: 0xb07a58, shirt: 0xe2c9a8, pants: 0x2b2f36, hair: 0x1f1712, hairStyle: 'long', knit: true, longSleeves: true, shoe: 0x6b4a33 },
  { skin: 0x6e4630, shirt: 0xb85a4a, pants: 0x3a4a5e, hair: 0x120d0a, hairStyle: 'beard', sole: 0x2a2522 },
  { skin: 0xe3b899, shirt: 0x5a6e8a, pants: 0x4a3f36, hair: 0x7a4a24, hairStyle: 'bun', longSleeves: true },
  { skin: 0x8a5a3e, shirt: 0xe8e4dc, pants: 0x2f3a4a, hair: 0x15100c, hairStyle: 'curly' },
  { skin: 0xc79474, shirt: 0x3e5641, pants: 0x2a2c30, hair: 0x2b1d14, hairStyle: 'short', longSleeves: true },
];
export class Person {
  constructor(index = 0) {
    this.index = index;
    const look = LOOKS[index % LOOKS.length];
    this.anchor = new THREE.Group();      // déplaçable : position au sol + orientation
    this.anchor.userData.draggable = 'person';
    this.body = new THREE.Group();
    this.anchor.add(this.body);
    this.propHolder = new THREE.Group();
    this.anchor.add(this.propHolder);
    const skin = new THREE.MeshPhysicalMaterial({ color: look.skin, roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0xffd9c4), sheenRoughness: 0.6 });
    const shirt = M.fabric(look.shirt, look.knit ? 'knit' : 'weave', 4), pants = M.fabric(look.pants, 'denim', 5), shoe = M.leather(look.shoe ?? 0x2a2522), hair = M.matte(look.hair, 0.7);
    const sole = M.matte(look.sole ?? 0xeae6df, 0.8);
    this.anchor.userData.ref = this;
    this.materials = { skin, shirt };
    const cap = (r, l, m) => mesh(new THREE.CapsuleGeometry(r, l, 8, 16), m);
    this.blob = contactShadow(0.75, 0.6, 0.38); this.anchor.add(this.blob);

    this.pelvis = new THREE.Group(); this.pelvis.position.y = 0.95; this.body.add(this.pelvis);
    const hip = mesh(lathe([[0, -0.13], [0.11, -0.125], [0.145, -0.06], [0.142, 0.0], [0.133, 0.06], [0, 0.07]], 28), pants); hip.scale.set(1, 1, 0.78); this.pelvis.add(hip);
    const belt = mesh(new THREE.TorusGeometry(0.136, 0.012, 8, 40), M.leather(0x2a211b)); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.78, 1); belt.position.y = 0.055; this.pelvis.add(belt);
    this.spine = new THREE.Group(); this.spine.position.y = 0.05; this.pelvis.add(this.spine);
    const torso = mesh(lathe([[0, -0.03], [0.13, -0.03], [0.134, 0.06], [0.128, 0.17], [0.142, 0.29], [0.158, 0.39], [0.163, 0.45], [0.15, 0.5], [0.1, 0.535], [0.055, 0.55], [0, 0.552]], 32), shirt); torso.scale.set(1.08, 1, 0.64); this.spine.add(torso);
    const collar = mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 28), shirt); collar.rotation.x = Math.PI / 2 - 0.25; collar.position.set(0, 0.545, 0.008); this.spine.add(collar);
    const neck = mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.12, 20), skin); neck.position.y = 0.58; this.spine.add(neck);
    this.head = new THREE.Group(); this.head.position.y = 0.68; this.spine.add(this.head);
    const skull = mesh(headGeometry(), skin); this.head.add(skull);
    const lips = mesh(new THREE.CapsuleGeometry(0.0048, 0.022, 4, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).lerp(new THREE.Color(0x9c4a44), 0.4), roughness: 0.45 })); lips.rotation.z = Math.PI / 2; lips.position.set(0, -0.056, faceZ(0, -0.056) - 0.0035); lips.scale.set(1, 1, 0.45); this.head.add(lips);
    const browM = M.matte(look.hair, 0.8), white = M.matte(0xf4f1ec, 0.3), iris = new THREE.MeshPhysicalMaterial({ color: look.eyes ?? 0x3b2a1e, roughness: 0.15, clearcoat: 1 });
    for (const s of [-1, 1]) {
      const ex = 0.031 * s, ey = 0.013, ez = faceZ(ex, ey);
      const eye = mesh(new THREE.SphereGeometry(0.0115, 16, 12), white); eye.position.set(ex, ey, ez - 0.006); this.head.add(eye);
      const ir = mesh(new THREE.SphereGeometry(0.0062, 14, 10), iris); ir.position.set(ex, ey, ez + 0.0035); this.head.add(ir);
      const lid = mesh(new THREE.SphereGeometry(0.0125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), skin); lid.position.copy(eye.position); lid.rotation.x = 0.35; this.head.add(lid);
      const bx = 0.032 * s, by = 0.032, bz = faceZ(bx, by);
      const brow = mesh(new THREE.CapsuleGeometry(0.0038, 0.024, 4, 8), browM); brow.position.set(bx, by, bz + 0.001); brow.rotation.set(-0.2, 0, Math.PI / 2 + 0.1 * s); this.head.add(brow);
      const ear = mesh(new THREE.SphereGeometry(0.024, 14, 10), skin); ear.position.set(0.079 * s, 0.0, -0.008); ear.scale.set(0.4, 1, 0.72); this.head.add(ear);
    }
    // coiffures
    const style = look.hairStyle || 'short';
    const cap0 = mesh(new THREE.SphereGeometry(0.1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), hair); cap0.position.set(0, 0.014, -0.012); cap0.scale.set(0.86, 1.18, 1.1); cap0.rotation.x = -0.42; this.head.add(cap0);
    if (style === 'long') { const back = mesh(new THREE.CapsuleGeometry(0.09, 0.16, 8, 16), hair); back.position.set(0, -0.08, -0.055); back.scale.set(1.0, 1, 0.55); this.head.add(back); for (const s of [-1, 1]) { const side = mesh(new THREE.CapsuleGeometry(0.03, 0.16, 6, 10), hair); side.position.set(0.075 * s, -0.07, -0.005); this.head.add(side); } }
    else if (style === 'curly') { for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 0.02 + (i % 5) * 0.022; const c = mesh(new THREE.SphereGeometry(0.034, 12, 10), hair); c.position.set(Math.cos(a) * 0.08, y, Math.sin(a) * 0.088 - 0.02); this.head.add(c); } }
    else if (style === 'bun') { const bun = mesh(new THREE.SphereGeometry(0.048, 18, 14), hair); bun.position.set(0, 0.1, -0.075); this.head.add(bun); }
    else if (style === 'beard') { this.head.add(beardMesh(look.hair)); }
    // Bras
    this.arms = [-1, 1].map((s) => {
      const sh = new THREE.Group(); sh.position.set(0.19 * s, 0.45, 0); this.spine.add(sh);
      const deltoid = mesh(new THREE.SphereGeometry(0.058, 20, 14), shirt); deltoid.scale.set(1, 0.9, 0.9); sh.add(deltoid);
      const up = cap(0.047, 0.2, shirt); up.position.y = -0.14; sh.add(up);
      const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
      const fo = cap(0.039, 0.19, look.longSleeves ? shirt : skin); fo.position.y = -0.13; el.add(fo);
      const cuff = mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.03, 16), shirt); cuff.position.y = look.longSleeves ? -0.25 : 0.0; el.add(cuff);
      const handG = new THREE.Group(); handG.position.y = -0.285; el.add(handG);
      const palm = mesh(rb(0.072, 0.08, 0.03, 0.013), skin); palm.position.y = -0.015; handG.add(palm);
      const fing = mesh(rb(0.066, 0.06, 0.024, 0.011), skin); fing.position.set(0, -0.07, 0.008); fing.rotation.x = 0.35; handG.add(fing);
      const th = cap(0.012, 0.035, skin); th.position.set(-0.04 * s, -0.02, 0.02); th.rotation.z = 0.6 * s; handG.add(th);
      handG.rotation.y = -s * Math.PI / 2 * 0.8;
      sh.rotation.z = 0.08 * s;
      return { sh, el, s };
    });
    // Jambes
    this.legs = [-1, 1].map((s) => {
      const hp = new THREE.Group(); hp.position.set(0.085 * s, -0.04, 0); this.pelvis.add(hp);
      const th = mesh(lathe([[0, 0.02], [0.078, 0.0], [0.074, -0.12], [0.062, -0.3], [0.056, -0.42], [0, -0.44]], 20), pants); hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.43; hp.add(kn);
      const knee = mesh(new THREE.SphereGeometry(0.058, 16, 12), pants); kn.add(knee);
      const sh = mesh(lathe([[0, 0], [0.057, 0], [0.058, -0.12], [0.05, -0.36], [0.052, -0.42], [0, -0.42]], 20), pants); kn.add(sh);
      const ftG = new THREE.Group(); ftG.position.set(0, -0.43, 0.05); kn.add(ftG);
      const up = mesh(rb(0.095, 0.07, 0.24, 0.035, 4), shoe); up.position.y = 0.012; ftG.add(up);
      const so = mesh(rb(0.1, 0.022, 0.255, 0.01, 2), sole); so.position.y = -0.03; ftG.add(so);
      return { hip: hp, kn, s };
    });
    this.pose = 'standing';
    this.walkT = 0;
    this.lav = null;
  }
  resetJoints() {
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    this.spine.rotation.set(0, 0, 0); this.head.rotation.set(0, 0, 0);
    for (const a of this.arms) { a.sh.rotation.set(0, 0, 0.08 * a.s); a.el.rotation.set(0, 0, 0); }
    for (const l of this.legs) { l.hip.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); }
  }
  sit(seatH, hip = -90, knee = 90, lean = 0) {
    this.body.position.y = seatH + 0.08 - 0.95;
    for (const l of this.legs) { l.hip.rotation.x = hip * D2R; l.kn.rotation.x = knee * D2R; l.hip.rotation.z = 0.06 * l.s; }
    this.spine.rotation.x = lean * D2R;
    for (const a of this.arms) { a.sh.rotation.x = -0.45; a.el.rotation.x = -0.9; a.sh.rotation.z = 0.12 * a.s; }
  }
  setPose(id) {
    this.pose = id; this.resetJoints();
    this.propHolder.clear();
    const prop = (t, x = 0, z = 0, ry = 0) => { const p = buildFurniture(t); p.position.set(x, 0, z); p.rotation.y = ry; this.propHolder.add(p); };
    switch (id) {
      case 'chair': prop('chair', 0, -0.1); this.sit(0.475, -90, 90, -4); break;
      case 'sofa': prop('sofa', 0.45, -0.15); this.sit(0.5, -84, 86, -10); this.body.position.z = 0.02; break;
      case 'pouf': prop('pouf', 0, -0.1); this.sit(0.38, -98, 112, 6); break;
      case 'stool': prop('stool', 0, -0.05); this.sit(0.66, -70, 72, 2); for (const l of this.legs) l.kn.rotation.x = 95 * D2R; break;
      case 'bed':
        prop('bed', 0, -0.2);
        this.body.rotation.x = -Math.PI / 2; this.body.position.set(0, 0.62, 0.8);
        this.head.rotation.x = 0.35; for (const a of this.arms) a.sh.rotation.z = 0.25 * a.s;
        break;
      case 'floor':
        prop('rug', 0, -0.2);
        this.body.rotation.x = -Math.PI / 2; this.body.position.set(0, 0.14, 0.75);
        this.head.rotation.x = 0.12; for (const a of this.arms) a.sh.rotation.z = 0.3 * a.s;
        break;
      case 'walking': break;
      default: for (const a of this.arms) a.sh.rotation.x = 0.04;
    }
  }
  update(dt) {
    if (this.pose !== 'walking') return;
    this.walkT += dt * 5.2;
    const t = this.walkT;
    for (const l of this.legs) {
      const ph = Math.sin(t + (l.s > 0 ? Math.PI : 0));
      l.hip.rotation.x = ph * 0.45;
      l.kn.rotation.x = Math.max(0, -Math.cos(t + (l.s > 0 ? Math.PI : 0))) * 0.8;
    }
    for (const a of this.arms) { a.sh.rotation.x = -Math.sin(t + (a.s > 0 ? Math.PI : 0)) * 0.35; a.el.rotation.x = -0.25; }
    this.body.position.y = Math.abs(Math.cos(t)) * 0.03 - 0.015;
    // aller-retour devant la caméra
    const span = 1.4;
    const u = (this.walkT * 0.06) % 2;
    const x = u < 1 ? -span + 2 * span * ease(u) : span - 2 * span * ease(u - 1);
    this.body.position.x = x;
    this.body.rotation.y = (u < 1 ? 1 : -1) * Math.PI / 2 * Math.min(1, Math.sin(Math.PI * (u % 1)) * 4);
  }
  headWorld(v = new THREE.Vector3()) { return this.head.getWorldPosition(v); }
  chestWorld(v = new THREE.Vector3()) { return this.spine.localToWorld(v.set(0, 0.32, 0.1)); }
}

// ---------------------------------------------------------------------------
// CAMÉRA SUR TRÉPIED
// ---------------------------------------------------------------------------
class CameraRig {
  constructor() {
    this.group = new THREE.Group(); this.group.userData.draggable = 'camera';
    this.head = new THREE.Group(); this.group.add(this.head);
    // trépied : moyeu, colonne, 3 jambes télescopiques, rotule fluide
    this.legs = [];
    for (let i = 0; i < 3; i++) { const l = buildTripodLeg(); this.group.add(l); this.legs.push([l, i * 120 * D2R]); }
    this.hub = mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.05, 24), M.plastic(0x1e2023, 0.45)); this.group.add(this.hub);
    this.col = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 16), M.metal(0x9aa0a6, 0.35)); this.group.add(this.col);
    this.fluid = buildFluidHead(); this.fluid.position.y = -0.066; this.head.add(this.fluid);
    this.blob = contactShadow(0.95, 0.95, 0.3); this.group.add(this.blob);
    this.pan = new THREE.Group(); this.head.add(this.pan);
    this.tilt = new THREE.Group(); this.pan.add(this.tilt);
    const parts = buildCameraBody(this.tilt); this.screenMat = parts.screenMat;
    this.lensG = buildLens(); this.lensG.position.set(0, 0.045, 0.006); this.tilt.add(this.lensG);
    // anneau de couleur (identifie la caméra A, B, C…)
    this.ring = mesh(new THREE.TorusGeometry(0.0335, 0.0026, 10, 48), new THREE.MeshStandardMaterial({ color: 0xc9302c, emissive: 0xc9302c, emissiveIntensity: 0.5, roughness: 0.4 })); this.tilt.add(this.ring);
    this.shoe = new THREE.Group(); this.shoe.position.set(0, 0.12, -0.022); this.tilt.add(this.shoe);
    setLayer(this.group, RIG_LAYER);
    this.height = 1.3; this.focal = 35; this.autoAim = true; this.yaw = 0; this.pitch = 0;
    this.setHeight(1.3); this.setFocal(35);
  }
  setHeight(h) {
    this.height = h; const legLen = Math.max(0.3, h - 0.12);
    this.head.position.y = h - 0.05;
    const topY = Math.max(0.35, h - 0.32);
    for (const [l, a] of this.legs) {
      const spread = Math.min(0.5, legLen * 0.36);
      const top = new THREE.Vector3(Math.sin(a) * 0.035, topY, Math.cos(a) * 0.035), bot = new THREE.Vector3(Math.sin(a) * spread, 0.0, Math.cos(a) * spread);
      l.position.copy(top); l.scale.y = top.distanceTo(bot);
      l.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), bot.clone().sub(top).normalize());
    }
    this.hub.position.y = topY;
    const colLen = Math.max(0.02, (h - 0.15) - topY); this.col.scale.y = colLen; this.col.position.y = topY + colLen / 2;
  }
  setHandheld(on) {
    this.handheld = on;
    for (const [l] of this.legs) l.visible = !on; this.col.visible = !on; this.hub.visible = !on; this.fluid.visible = !on; this.blob.visible = !on;
    if (!this.grip) { this.grip = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13), M.rubber()); this.grip.position.set(0, -0.07, -0.02); this.tilt.add(this.grip); setLayer(this.grip, 1); }
    this.grip.visible = on;
  }
  setFocal(f) {
    this.focal = f; const len = 0.04 + Math.min(0.2, f * 0.001);
    const front = setLensLength(this.lensG, len);
    this.ring.position.set(0, 0.045, 0.006 + front - 0.03);
    this.lensFront = 0.006 + front;
  }
  /** position de la pupille dans le repère monde */
  eye(v = new THREE.Vector3()) { return this.tilt.localToWorld(v.set(0, 0.045, this.lensFront + 0.01)); }
  aim(target) {
    // pan/tilt pour viser la cible
    const p = new THREE.Vector3(); this.head.getWorldPosition(p);
    const d = target.clone().sub(p);
    const yaw = Math.atan2(d.x, d.z) - this.group.rotation.y;
    const pitch = -Math.atan2(d.y - 0.045, Math.hypot(d.x, d.z));
    this.pan.rotation.y = yaw; this.tilt.rotation.x = pitch;
  }
  manual() { this.pan.rotation.y = this.yaw * D2R; this.tilt.rotation.x = -this.pitch * D2R; }
}

// ---------------------------------------------------------------------------
// SOURCE LUMINEUSE (softbox, panneau, LED, ring light, réflecteur)
// ---------------------------------------------------------------------------
let LIGHT_ID = 0;
class StudioLight {
  constructor(type = 'softbox', role = 'key') {
    this.id = ++LIGHT_ID; this.type = type; this.role = role;
    this.group = new THREE.Group(); this.group.userData.draggable = 'light'; this.group.userData.ref = this;
    this.stand = mesh(new THREE.CylinderGeometry(0.013, 0.016, 1, 14), M.metal(0xa3a9af, 0.3)); this.group.add(this.stand);
    this.base = new THREE.Group(); this.group.add(this.base);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.5, 10), M.plastic(0x232528, 0.4)); l.position.set(Math.sin(a) * 0.17, 0.2, Math.cos(a) * 0.17); l.rotation.set(Math.cos(a) * 0.95, 0, -Math.sin(a) * 0.95); this.base.add(l); const f = mesh(new THREE.SphereGeometry(0.014, 10, 8), M.rubber()); f.position.set(Math.sin(a) * 0.36, 0.012, Math.cos(a) * 0.36); this.base.add(f); }
    { const hub = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16), M.plastic(0x1e2023, 0.45)); hub.position.y = 0.38; this.base.add(hub); this.base.add(contactShadow(0.9, 0.9, 0.28)); }
    this.headG = new THREE.Group(); this.group.add(this.headG);
    this.spot = new THREE.SpotLight(0xffffff, 10, 0, 45 * D2R, 0.8, 2);
    this.spot.castShadow = true; this.spot.shadow.mapSize.set(1024, 1024); this.spot.shadow.bias = -0.0004; this.spot.shadow.normalBias = 0.02;
    this.spot.shadow.camera.near = 0.2; this.spot.shadow.camera.far = 20;
    this.target = new THREE.Object3D();
    this.spot.target = this.target;
    this.group.add(this.spot);
    this.params = { x: 1, z: 1, h: 1.9, int: 1, k: 5600, diff: 0.7, yaw: 0, on: true, target: -1 };
    this.build();
  }
  build() {
    this.headG.clear();
    const shell = mat(0x2c3035, { roughness: 0.6 });
    const front = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1, roughness: 1 });
    this.frontMat = front;
    let m;
    switch (this.type) {
      case 'softbox': {
        const s = 0.45 + this.params.diff * 0.35;
        const geo = new THREE.CylinderGeometry(s * 0.707, 0.09, 0.38, 4, 1, true);
        geo.rotateY(Math.PI / 4); geo.rotateX(Math.PI / 2);
        m = mesh(geo, new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.7, side: THREE.DoubleSide }), { cast: false }); m.position.z = -0.12;
        this.headG.add(m);
        const f = mesh(new THREE.PlaneGeometry(s, s), front, { cast: false }); f.position.z = 0.07; this.headG.add(f);
        const rim = M.plastic(0x18191b, 0.7);
        for (const [w, hh, x, y] of [[s + 0.03, 0.018, 0, s / 2], [s + 0.03, 0.018, 0, -s / 2], [0.018, s, s / 2, 0], [0.018, s, -s / 2, 0]]) { const e = mesh(rb(w, hh, 0.03, 0.006), rim, { cast: false }); e.position.set(x, y, 0.06); this.headG.add(e); }
        const cob = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 28), M.plastic(0x2a2d31, 0.45), { cast: false }); cob.rotation.x = Math.PI / 2; cob.position.z = -0.4; this.headG.add(cob);
        const fins = mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 28), M.metal(0x6d7379, 0.4), { cast: false }); fins.rotation.x = Math.PI / 2; fins.position.z = -0.51; this.headG.add(fins);
        this.spot.position.set(0, 0, 0.1);
        break; }
      case 'panel': {
        m = mesh(new THREE.BoxGeometry(0.32, 0.22, 0.04), shell, { cast: false }); this.headG.add(m);
        const f = mesh(new THREE.PlaneGeometry(0.29, 0.19), front, { cast: false }); f.position.z = 0.021; this.headG.add(f);
        this.spot.position.set(0, 0, 0.06); break; }
      case 'led': {
        m = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.25, 24), shell, { cast: false }); m.rotation.x = Math.PI / 2; this.headG.add(m);
        const f = mesh(new THREE.CircleGeometry(0.085, 24), front, { cast: false }); f.position.z = 0.126; this.headG.add(f);
        this.spot.position.set(0, 0, 0.15); break; }
      case 'ring': {
        const f = mesh(new THREE.TorusGeometry(0.23, 0.025, 12, 48), front, { cast: false }); this.headG.add(f);
        this.spot.position.set(0, 0, 0.05); break; }
      case 'reflector': {
        const f = mesh(new THREE.CircleGeometry(0.4, 32), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), { cast: false });
        this.headG.add(f); this.frontMat = null; this.spot.position.set(0, 0, 0.05); break; }
    }
    this.apply();
  }
  apply() {
    const p = this.params;
    this.group.position.set(p.x, 0, p.z);
    this.stand.scale.y = p.h; this.stand.position.y = p.h / 2;
    this.headG.position.y = p.h; this.spot.position.y = p.h;
    const col = kelvinToColor(p.k);
    this.spot.color.copy(col);
    const base = { softbox: 7, panel: 4.5, led: 9, ring: 3.5, reflector: 1.2 }[this.type] || 6;
    this.spot.intensity = p.on ? base * p.int : 0;
    const soft = this.type === 'softbox' ? p.diff : this.type === 'led' ? p.diff * 0.4 : this.type === 'reflector' ? 0.9 : p.diff * 0.7;
    this.spot.penumbra = 0.25 + soft * 0.75;
    this.spot.angle = (35 + soft * 25) * D2R;
    this.spot.shadow.radius = 1 + soft * 3.5;
    this.spot.shadow.blurSamples = 12;
    if (this.frontMat) { this.frontMat.emissive.copy(col); this.frontMat.emissiveIntensity = p.on ? 0.4 + p.int * 1.2 : 0.02; }
  }
  aimAt(point) {
    const p = this.params;
    const origin = new THREE.Vector3(p.x, p.h, p.z);
    const dir = point.clone().sub(origin);
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const tgt = point.clone().add(right.multiplyScalar(Math.tan(p.yaw * D2R) * dir.length()));
    this.target.position.copy(tgt).sub(new THREE.Vector3(p.x, 0, p.z));
    this.headG.lookAt(tgt);
  }
}

// ---------------------------------------------------------------------------
// STUDIO
// ---------------------------------------------------------------------------
export class Studio {
  constructor(el, opts = {}) {
    this.el = el;
    this.opts = { env: 'small-room', pose: 'chair', pip: true, main: 'orbit', lights: 2, ambient: 0.5, ...opts };
    this.listeners = {};
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.autoClear = false;
    el.appendChild(r.domElement);
    r.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    try { const pm = new THREE.PMREMGenerator(r); this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); this.scene.environment = this.envTex; this.scene.environmentIntensity = 0.32; } catch (_) { /* sans reflets */ }
    this.bgColor = themeColor('--viewport', '#34495f');
    this.scene.background = this.bgColor;
    this.themeH = () => { this.bgColor = themeColor('--viewport', '#34495f'); if (!this.env.outdoor) this.scene.background = this.bgColor; };
    document.addEventListener('theme', this.themeH);
    this.orbitCam = new THREE.PerspectiveCamera(48, 1, 0.05, 200);
    this.orbitCam.layers.enable(RIG_LAYER);
    this.orbitCam.position.set(3.2, 2.6, 4.2);
    this.controls = new OrbitControls(this.orbitCam, r.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0.9, 0); this.controls.maxDistance = 30; this.controls.minDistance = 0.4;
    this.vcam = new THREE.PerspectiveCamera(30, 16 / 9, 0.03, 200);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xcbbca6, this.opts.ambient * 1.7);
    this.scene.add(this.hemi);
    this.amb = new THREE.AmbientLight(0xfff6ec, this.opts.ambient * 0.5); this.scene.add(this.amb);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 0);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 4;
    this.windowLight = new THREE.RectAreaLight(0xeaf4ff, 0, 1.25, 1.15); this.scene.add(this.windowLight);
    this.natural = true;
    Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 40 });
    this.scene.add(this.sun); this.scene.add(this.sun.target);

    this.envGroup = new THREE.Group(); this.scene.add(this.envGroup);
    this.helpers = new THREE.Group(); this.scene.add(this.helpers);
    this.people = [];
    this.addPerson().setPose(this.opts.pose);
    this.labels = new THREE.Group(); this.scene.add(this.labels); this.showLabels = opts.labels ?? true; this._lblT = 1;
    this.micGroup = new THREE.Group(); this.scene.add(this.micGroup); this.mics = [];
    this.rig = new CameraRig(); this.scene.add(this.rig.group);
    this.rig.group.position.set(0, 0, 1.6);
    this.rig.cam = this.vcam; this.rig.id = 'A'; this.rig.aimIdx = -1; this.rig.color = '#2ec4b6';
    this.rigs = [this.rig]; this.multiView = true;
    this.lights = [];
    this.furniture = [];
    this.sensor = { w: 23.5 };
    this.aperture = 2.8;
    this.focusOffset = 0;
    this.main = this.opts.main;
    this.pipOn = this.opts.pip;
    this.subjectTarget = 'head';
    this.tweens = [];
    this.anims = [];
    this.sequence = null;
    this.extras = new THREE.Group(); this.scene.add(this.extras);
    this.selected = null;
    this.showDof = true; this.showFrustum = true;

    this.buildHelpers();
    this.setEnvironment(this.opts.env);
    this.bindPointer();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    this.clock = new THREE.Clock();
    this.running = true;
    this.visHandler = () => { this.running = !document.hidden; if (this.running) this.loop(); };
    document.addEventListener('visibilitychange', this.visHandler);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }
  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, data) { (this.listeners[evt] || []).forEach((f) => f(data)); }

  // ------------------------------------------------------------ environnement
  setEnvironment(id, dims = null) {
    const env = { ...ENVIRONMENTS.find((e) => e.id === id) };
    if (dims) Object.assign(env, dims);
    this.env = env; this.envId = id;
    this.envGroup.clear();
    this.furniture.forEach((f) => this.scene.remove(f)); this.furniture = [];
    this.windowLight.intensity = 0;
    this.practicals = []; this.strips = [];
    if (env.outdoor) {
      this.scene.background = skyTexture();
      this.scene.fog = new THREE.Fog(0xdfe9ef, 22, 60);
      this.streetLamps = []; this.buildingMats = [];
      if (env.street) this.buildStreet();
      else {
        const g = mesh(new THREE.PlaneGeometry(80, 80), texMat('grass', 20, 20, { roughness: 1 }), { cast: false }); g.rotation.x = -Math.PI / 2; this.envGroup.add(g); this.groundMesh = g;
        const path = mesh(new THREE.PlaneGeometry(2.4, 40), texMat('concrete', 1, 16, { color: 0xe8dcc8, roughness: 1 }), { cast: false }); path.rotation.x = -Math.PI / 2; path.position.y = 0.005; this.envGroup.add(path);
        for (const [x, z] of [[-1.8, -1.5], [1.8, 2.5]]) this.addLampPost(x, z);
      }
      this.sun.intensity = 2.6; this.sun.position.set(6, 10, 5); this.sun.target.position.set(0, 0, 0);
      Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); this.sun.shadow.camera.updateProjectionMatrix();
      this.hemi.intensity = 1.1; this.hemi.color.set(0xdcecff); this.scene.environmentIntensity = 0.5;
      this.setWeather(this.weather || 'soleil');
    } else {
      this.clearParticles();
      this.scene.background = this.bgColor; this.scene.fog = null; this.hemi.color.set(0xffffff);
      const { L, W, H } = env;
      const fk = env.floorTex || 'wood';
      const floor = mesh(new THREE.PlaneGeometry(L, W), texMat(fk, L / (fk === 'tile' ? 1.2 : 2.4), W / (fk === 'tile' ? 1.2 : 2.4), { color: env.floor ?? 0xffffff, roughness: fk === 'tile' ? 0.4 : 0.75 }), { cast: false }); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; this.envGroup.add(floor);
      const room = mesh(new THREE.BoxGeometry(L, H, W), texMat('plaster', L / 2, H / 2, { color: env.wall ?? 0xffffff, side: THREE.BackSide, roughness: 0.95 }), { cast: false }); room.position.y = H / 2; this.envGroup.add(room);
      // plinthes
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(L - 0.01, 0.08, W - 0.01), new THREE.MeshStandardMaterial({ color: 0xfaf8f4, side: THREE.BackSide })); skirt.position.y = 0.04; this.envGroup.add(skirt);
      if (env.door) this.addOpening('door', env.door);
      if (env.window2) this.addOpening('window2', env.window2);
      if (env.window) this.addOpening('window', env.window);
      if (env.back) this.addBackWall(env.back);
      for (const fx of env.fixtures || []) this.addFixture(fx);
      this.hemi.intensity = this.opts.ambient * 1.7; this.amb.intensity = this.opts.ambient * 0.35; this.scene.environmentIntensity = 0.32;
      this.setNaturalLight(this.natural);
    }
    for (const [t, x, z, ry] of env.furniture || []) this.addFurniture(t, x, z, ry);
    this.clampAll();
    this.emit('env', env);
  }
  addOpening(kind, { wall, pos }) {
    const { L, W } = this.env;
    const g = new THREE.Group();
    if (kind === 'window2') kind = 'win-deco';
    if (kind === 'door') {
      const fr = mesh(new THREE.PlaneGeometry(1.0, 2.12), mat(0xfaf8f4), { cast: false }); fr.position.y = 1.06; g.add(fr);
      const d = mesh(new THREE.PlaneGeometry(0.88, 2.04), mat(0xc9a57d), { cast: false }); d.position.set(0, 1.02, 0.003); g.add(d);
      const k = mesh(new THREE.SphereGeometry(0.03), mat(0xc0c0c0, { metalness: 0.8 })); k.position.set(0.35, 1.0, 0.02); g.add(k);
    } else {
      const fr = mesh(new THREE.PlaneGeometry(1.45, 1.4), mat(0xffffff), { cast: false }); fr.position.y = 1.45; g.add(fr);
      const gl = mesh(new THREE.PlaneGeometry(1.25, 1.2), new THREE.MeshBasicMaterial({ color: 0xe6f3ff }), { cast: false }); gl.position.set(0, 1.45, 0.005); g.add(gl);
      const mull = mesh(new THREE.PlaneGeometry(0.04, 1.2), mat(0xffffff), { cast: false }); mull.position.set(0, 1.45, 0.008); g.add(mull);
      const sill = mesh(new THREE.BoxGeometry(1.5, 0.04, 0.18), mat(0xffffff)); sill.position.set(0, 0.83, 0.08); g.add(sill);
      for (const sx of [-0.85, 0.85]) { const cur = mesh(new THREE.PlaneGeometry(0.32, 2.1), new THREE.MeshStandardMaterial({ color: 0xf5efe4, transparent: true, opacity: 0.92, side: THREE.DoubleSide, roughness: 1 }), { cast: false }); cur.position.set(sx, 1.25, 0.06); g.add(cur); }
    }
    const off = 0.01;
    if (wall === 'N') { g.position.set(pos, 0, -W / 2 + off); }
    else if (wall === 'S') { g.position.set(pos, 0, W / 2 - off); g.rotation.y = Math.PI; }
    else if (wall === 'E') { g.position.set(L / 2 - off, 0, pos); g.rotation.y = -Math.PI / 2; }
    else { g.position.set(-L / 2 + off, 0, pos); g.rotation.y = Math.PI / 2; }
    g.userData.kind = kind;
    this.envGroup.add(g);
    if (kind === 'window2') g.userData.kind = 'window';
    if (kind === 'window') {
      this.windowGroup = g;
      const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion);
      this.sun.position.copy(g.position).add(new THREE.Vector3(0.6, 2.6, 0)).sub(dir.clone().multiplyScalar(3.2));
      this.sun.target.position.copy(g.position).add(dir.clone().multiplyScalar(2.2));
      Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); this.sun.shadow.camera.updateProjectionMatrix();
      this.windowLight.position.copy(g.position).add(new THREE.Vector3(0, 1.45, 0)).add(dir.clone().multiplyScalar(0.03));
      this.windowLight.lookAt(this.windowLight.position.clone().add(dir));
    }
  }
  addLampPost(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), mat(0x3b4148, { metalness: 0.5 })); pole.position.y = 1.8; g.add(pole);
    const head = mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.22, 16), mat(0x2b2f33)); head.position.y = 3.65; g.add(head);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); bulb.position.y = 3.5; g.add(bulb);
    const pl = new THREE.PointLight(0xffc27a, 0, 12, 2); pl.position.y = 3.4; g.add(pl);
    this.envGroup.add(g); this.streetLamps.push({ pl, bulb });
  }
  buildStreet() {
    const road = mesh(new THREE.PlaneGeometry(80, 80), texMat('concrete', 18, 18, { color: 0x8f8b86, roughness: 0.95 }), { cast: false }); road.rotation.x = -Math.PI / 2; this.envGroup.add(road); this.groundMesh = road;
    const walk = mesh(new THREE.BoxGeometry(40, 0.12, 4), texMat('tile', 30, 3, { color: 0xd8d1c6 })); walk.position.set(0, 0.06, -3.2); this.envGroup.add(walk);
    const cols = [0xd9b48f, 0xc98f74, 0xe6dccb, 0xa9b8c2, 0xd7c27a, 0xb79c8a];
    for (let i = -4; i <= 4; i++) {
      const h = 7 + ((i * 37) % 5 + 5) % 5 * 1.6, w = 4.2;
      const m = new THREE.MeshStandardMaterial({ color: cols[(i + 8) % cols.length], roughness: 0.9 });
      const b = mesh(new THREE.BoxGeometry(w - 0.1, h, 5), m); b.position.set(i * w, h / 2, -7.8); this.envGroup.add(b);
      for (let fy = 1.4; fy < h - 0.8; fy += 2.2) for (let fx = -1.3; fx <= 1.3; fx += 1.3) {
        const wm = new THREE.MeshStandardMaterial({ color: 0x9fb6c8, emissive: 0xffd28a, emissiveIntensity: 0, roughness: 0.2 });
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.1), wm); win.position.set(i * w + fx, fy, -5.29); this.envGroup.add(win); this.buildingMats.push(wm);
      }
      if (i % 2 === 0) { const awn = mesh(new THREE.BoxGeometry(2.6, 0.08, 1), mat([0x2aa198, 0xd9705f, 0xe0a93b][(i + 8) % 3])); awn.position.set(i * w, 2.8, -4.9); awn.rotation.x = 0.25; this.envGroup.add(awn); }
    }
    for (const x of [-6, 0, 6]) this.addLampPost(x, -1.6);
    for (const x of [-4.5, 4.5]) { const t = buildFurniture('tree'); t.position.set(x, 0, -2.4); t.scale.setScalar(0.7); this.envGroup.add(t); }
  }
  clearParticles() { if (this.particles) { this.scene.remove(this.particles); this.particles.geometry.dispose(); this.particles = null; } }
  /** Météo de l'extérieur : soleil, golden hour, nuageux, ombre, pluie, neige, nuit, vent */
  setWeather(w) {
    this.weather = w;
    if (!this.env || !this.env.outdoor) return;
    this.clearParticles();
    const sky = (top, bot) => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const P = {
      soleil: { sun: 2.8, sc: 0xfff1dc, sp: [6, 10, 5], hemi: 1.3, hc: 0xdcecff, bg: sky('#7fb6e6', '#eef3f2'), fog: [0xdfe9ef, 22, 60], lamps: 0, win: 0 },
      golden: { sun: 2.0, sc: 0xffa860, sp: [9, 2.6, 3], hemi: 0.8, hc: 0xffd6b0, bg: sky('#6f8fc0', '#ffc38a'), fog: [0xffd2a8, 18, 55], lamps: 0, win: 0.15 },
      nuageux: { sun: 0.25, sc: 0xffffff, sp: [3, 10, 3], hemi: 1.7, hc: 0xe9eef2, bg: sky('#aab4bd', '#dde2e6'), fog: [0xd5dbe0, 14, 45], lamps: 0, win: 0 },
      ombre: { sun: 0.9, sc: 0xfff1dc, sp: [-6, 9, -6], hemi: 1.4, hc: 0xd6e6ff, bg: sky('#86b6e2', '#eef2f2'), fog: [0xdfe9ef, 22, 60], lamps: 0, win: 0 },
      pluie: { sun: 0, sc: 0xffffff, sp: [3, 10, 3], hemi: 1.1, hc: 0xc9d2da, bg: sky('#6f7a84', '#a9b2ba'), fog: [0x98a2ab, 8, 30], lamps: 0.6, win: 0.2, part: 'rain' },
      neige: { sun: 1.2, sc: 0xeef4ff, sp: [5, 9, 4], hemi: 1.7, hc: 0xf2f6ff, bg: sky('#b9c6d3', '#f2f4f6'), fog: [0xe9eef3, 10, 40], lamps: 0, win: 0, part: 'snow', ground: 0xf4f6f8 },
      nuit: { sun: 0, sc: 0x8ea8ff, sp: [3, 10, 3], hemi: 0.12, hc: 0x5470a0, bg: sky('#0c1424', '#22314a'), fog: [0x141e30, 12, 45], lamps: 9, win: 1.4 },
      vent: { sun: 2.2, sc: 0xfff1dc, sp: [6, 10, 5], hemi: 1.3, hc: 0xdcecff, bg: sky('#7fb6e6', '#eef3f2'), fog: [0xdfe9ef, 22, 60], lamps: 0, win: 0 },
    }[w] || {};
    this.sun.intensity = P.sun ?? 2.6; this.sun.color.set(P.sc ?? 0xfff1dc); this.sun.position.set(...(P.sp || [6, 10, 5]));
    this.hemi.intensity = P.hemi ?? 1.3; this.hemi.color.set(P.hc ?? 0xdcecff);
    this.scene.background = P.bg; this.scene.fog = new THREE.Fog(...(P.fog || [0xdfe9ef, 22, 60]));
    (this.streetLamps || []).forEach((l) => { l.pl.intensity = P.lamps || 0; l.bulb.material.color.set(P.lamps ? 0xffe3b0 : 0x9a9a9a); });
    (this.buildingMats || []).forEach((m, i) => { m.emissiveIntensity = (P.win || 0) * ((i * 7) % 3 === 0 ? 0.2 : 1); });
    if (this.groundMesh) this.groundMesh.material.color.set(P.ground ?? (this.env.street ? (w === 'pluie' ? 0x6f6c69 : 0x8f8b86) : 0xffffff));
    if (P.part) {
      const n = P.part === 'rain' ? 1400 : 900, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = (Math.random() - 0.5) * 14; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: P.part === 'rain' ? 0xc8d6e6 : 0xffffff, size: P.part === 'rain' ? 0.035 : 0.07, transparent: true, opacity: 0.8, depthWrite: false }));
      pts.userData.speed = P.part === 'rain' ? 9 : 1.1; this.particles = pts; this.scene.add(pts);
    }
  }
  wallFrame(wall) {
    const { L, W } = this.env; const g = new THREE.Group(); const off = 0.012;
    if (wall === 'N') g.position.set(0, 0, -W / 2 + off);
    else if (wall === 'S') { g.position.set(0, 0, W / 2 - off); g.rotation.y = Math.PI; }
    else if (wall === 'E') { g.position.set(L / 2 - off, 0, 0); g.rotation.y = -Math.PI / 2; }
    else { g.position.set(-L / 2 + off, 0, 0); g.rotation.y = Math.PI / 2; }
    this.envGroup.add(g); return g;
  }
  /** Mur du fond décoratif : peinture d'accent, brique ou bois */
  addBackWall({ tex, color }) {
    const { L, H } = this.env; const g = this.wallFrame('N');
    const m = tex === 'brick' ? texMat('brick', L / 2.2, H / 2.2, { roughness: 0.95, color: color ?? 0xffffff }) : tex === 'wood' ? texMat('wood', L / 2, 1, { color: color ?? 0xffffff }) : tex === 'concrete' || tex === 'tile' ? texMat(tex, L / 2, H / 2, { color: color ?? 0xffffff, roughness: 0.9 }) : texMat('plaster', L / 2, H / 2, { color, roughness: 0.95 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.02, H - 0.02), m); p.position.y = H / 2; p.receiveShadow = true; g.add(p);
  }
  /** Éléments fixes de décor : panneaux acoustiques, néon, ruban LED, étagères murales */
  addFixture([kind, wall, pos, a, b]) {
    const H = this.env.H, g = this.wallFrame(wall); g.position.add(new THREE.Vector3(wall === 'N' || wall === 'S' ? pos : 0, 0, wall === 'E' || wall === 'W' ? pos : 0));
    if (kind === 'acoustic') {
      const cols = (a || [0x2f6f73, 0xd9825b, 0xe8c07a]);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const m = mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), mat(cols[(i + j) % cols.length], { roughness: 1 })); m.position.set((i - 1) * 0.56, 1.25 + j * 0.56, 0.03); g.add(m); }
    } else if (kind === 'neon') {
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
      x.font = '700 110px Archivo, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = b || '#ff6f61'; x.shadowBlur = 28; x.fillStyle = '#fff'; x.fillText(a || 'ON AIR', 256, 84); x.fillText(a || 'ON AIR', 256, 84);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(b || '#ff6f61').lerp(new THREE.Color('#ffffff'), 0.35) })); p.position.set(0, Math.min(H - 0.5, 2.15), 0.03); g.add(p);
      const pl = new THREE.PointLight(b || '#ff6f61', 1.2, 3, 2); pl.position.set(0, 2.1, 0.4); g.add(pl); this.practicals.push(pl);
    } else if (kind === 'ledstrip') {
      const len = a || 3; const col = new THREE.Color(b || '#7b61ff');
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: col })); strip.position.set(0, Math.min(H - 0.15, 2.5), 0.02); g.add(strip);
      const wash = new THREE.RectAreaLight(col, 3, len, 0.4); wash.position.set(0, strip.position.y - 0.05, 0.08); wash.rotation.set(-1.27, 0, 0); g.add(wash);
      this.strips.push({ strip, wash, base: 3 });
    } else if (kind === 'slats') {
      // lattes de bois verticales (panneau acoustique décoratif)
      const w = a || 2.4, col = b ?? 0xb7865a, n = Math.round(w / 0.09);
      const back = mesh(new THREE.BoxGeometry(w, H - 0.3, 0.02), mat(0x1b1d21)); back.position.set(0, (H - 0.3) / 2, 0.01); g.add(back);
      for (let i = 0; i < n; i++) { const sl = mesh(new THREE.BoxGeometry(0.045, H - 0.3, 0.035), mat(col, { roughness: 0.7 })); sl.position.set(-w / 2 + 0.045 + i * 0.09, (H - 0.3) / 2, 0.035); g.add(sl); }
    } else if (kind === 'arch') {
      const w = b || 1.8, hh = Math.min(H - 0.3, 2.6), sh = new THREE.Shape();
      sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, hh - w / 2); sh.absarc(0, hh - w / 2, w / 2, Math.PI, 0, true); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 32), mat(a ?? 0xc8724f, { roughness: 0.95 })); m.position.z = 0.015; m.receiveShadow = true; g.add(m);
    } else if (kind === 'curtain') {
      const w = b || 3, col = a ?? 0x7a1f2b, n = Math.round(w / 0.16);
      for (let i = 0; i < n; i++) { const c = mesh(new THREE.CylinderGeometry(0.09, 0.09, H - 0.2, 10, 1, true, 0, Math.PI), mat(col, { roughness: 0.85, side: THREE.DoubleSide })); c.rotation.y = Math.PI; c.position.set(-w / 2 + 0.08 + i * 0.16, (H - 0.2) / 2, 0.06); g.add(c); }
      const rod = mesh(new THREE.CylinderGeometry(0.02, 0.02, w + 0.2, 8), mat(0x2b2b2b, { metalness: 0.6 })); rod.rotation.z = Math.PI / 2; rod.position.set(0, H - 0.15, 0.1); g.add(rod);
    } else if (kind === 'screen') {
      // grand écran / visuel lumineux. a = couleurs du dégradé « #haut,#bas », b = largeur
      const w = b || 2.2, hh = w * 9 / 16, [c1, c2] = (a || '#1e5bd8,#7b61ff').split(',');
      const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 256, 144); gr.addColorStop(0, c1); gr.addColorStop(1, c2 || c1); x.fillStyle = gr; x.fillRect(0, 0, 256, 144);
      x.globalAlpha = 0.18; x.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(30 + i * 36, 110 - (i % 3) * 25, 18 + (i % 2) * 14, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const frame = mesh(new THREE.BoxGeometry(w + 0.08, hh + 0.08, 0.05), mat(0x111214)); frame.position.set(0, 1.55, 0.03); g.add(frame);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: t })); p.position.set(0, 1.55, 0.06); g.add(p);
      const pl = new THREE.PointLight(new THREE.Color(c1), 0.8, 3.5, 2); pl.position.set(0, 1.5, 0.6); g.add(pl); this.practicals.push(pl);
    } else if (kind === 'vbars') {
      const n = a || 5, col = new THREE.Color(b || '#7b61ff'), sp = 0.55;
      for (let i = 0; i < n; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, Math.min(2.2, H - 0.6), 0.035), new THREE.MeshBasicMaterial({ color: col })); bar.position.set((i - (n - 1) / 2) * sp, 0.3 + Math.min(2.2, H - 0.6) / 2, 0.03); g.add(bar); }
      const wash = new THREE.RectAreaLight(col, 2.2, n * sp, 2); wash.position.set(0, 1.4, 0.12); g.add(wash); this.strips.push({ strip: new THREE.Mesh(), wash, base: 2.2 });
    } else if (kind === 'gallery') {
      const cols = [['#e07a5f', '#f2cc8f'], ['#3d5a80', '#98c1d9'], ['#81b29a', '#f4f1de'], ['#9b5de5', '#f15bb5']];
      for (let i = 0; i < 3; i++) {
        const c = document.createElement('canvas'); c.width = 96; c.height = 128; const x = c.getContext('2d'); const [k1, k2] = cols[(i + (a || 0)) % cols.length];
        x.fillStyle = k2; x.fillRect(0, 0, 96, 128); x.fillStyle = k1; x.beginPath(); x.arc(48 + (i - 1) * 14, 60, 30, 0, 7); x.fill(); x.fillRect(10, 96, 76, 14);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const fr = mesh(new THREE.BoxGeometry(0.56, 0.74, 0.03), mat(0xf4f1ec)); fr.position.set((i - 1) * 0.75, 1.6 + (i % 2) * 0.08, 0.02); g.add(fr);
        const art = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.62), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); art.position.set((i - 1) * 0.75, 1.6 + (i % 2) * 0.08, 0.04); g.add(art);
      }
    } else if (kind === 'plantwall') {
      const w = a || 3, hh = Math.min(H - 0.4, 2.4); const greens = [0x2f6b3a, 0x3f8a46, 0x24552e, 0x5aa05a];
      const back = mesh(new THREE.BoxGeometry(w, hh, 0.04), mat(0x1f3d24)); back.position.set(0, 0.2 + hh / 2, 0.02); g.add(back);
      for (let i = 0; i < w * hh * 26; i++) { const r = 0.06 + ((i * 37) % 7) / 100; const sp = mesh(new THREE.IcosahedronGeometry(r, 0), mat(greens[i % 4], { roughness: 1 }), { cast: false }); sp.position.set(-w / 2 + ((i * 0.618) % 1) * w, 0.2 + ((i * 0.381) % 1) * hh, 0.07); g.add(sp); }
    } else if (kind === 'city') {
      // baie vitrée sur une ville de nuit
      const w = a || 3.4, hh = Math.min(H - 0.5, 2.2);
      const c = document.createElement('canvas'); c.width = 512; c.height = 320; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, b === 'day' ? '#9cc7ec' : '#1a2a5c'); gr.addColorStop(1, b === 'day' ? '#e9f2f8' : '#5a3a7a'); x.fillStyle = gr; x.fillRect(0, 0, 512, 320);
      for (let i = 0; i < 26; i++) { const bw = 14 + (i * 13) % 30, bh = 80 + (i * 53) % 170, bx = (i * 23) % 512; x.fillStyle = b === 'day' ? '#8597a8' : '#1c2440'; x.fillRect(bx, 320 - bh, bw, bh); if (b !== 'day') { x.fillStyle = '#ffd98a'; for (let k = 0; k < 14; k++) if ((i + k) % 3) x.fillRect(bx + 3 + (k % 3) * 4, 320 - bh + 8 + Math.floor(k / 3) * 14, 2, 4); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: t })); p.position.set(0, 0.45 + hh / 2, 0.02); g.add(p);
      for (let i = 0; i <= 4; i++) { const m = mesh(new THREE.BoxGeometry(0.05, hh + 0.08, 0.06), mat(0x1a1c20)); m.position.set(-w / 2 + (i * w) / 4, 0.45 + hh / 2, 0.04); g.add(m); }
      for (const yy of [0.45, 0.45 + hh]) { const m = mesh(new THREE.BoxGeometry(w + 0.05, 0.06, 0.06), mat(0x1a1c20)); m.position.set(0, yy, 0.04); g.add(m); }
    } else if (kind === 'ring') {
      const col = new THREE.Color(a || '#ff9a76'), r = b || 0.75;
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: col })); t.position.set(0, 1.75, 0.05); g.add(t);
      const pl = new THREE.PointLight(col, 0.9, 3, 2); pl.position.set(0, 1.75, 0.4); g.add(pl); this.practicals.push(pl);
    } else if (kind === 'shelves') {
      for (let j = 0; j < 2; j++) { const sh = mesh(new THREE.BoxGeometry(1.2, 0.03, 0.22), mat(0xc79a6d)); sh.position.set(0, 1.4 + j * 0.45, 0.11); g.add(sh);
        for (let k = 0; k < 4; k++) { const o = mesh(k % 2 ? new THREE.CylinderGeometry(0.06, 0.05, 0.16, 12) : new THREE.BoxGeometry(0.14, 0.2, 0.14), mat([0xe8c07a, 0x2f6f73, 0xd9825b, 0xf2efe8][(k + j) % 4])); o.position.set(-0.45 + k * 0.3, 1.5 + j * 0.45, 0.11); g.add(o); } }
    }
  }
  /** Ambiance du décor : couleur et intensité des rubans LED, niveau des lampes pratiques */
  setAmbient({ stripColor, stripInt = 1, lampInt = 1 } = {}) {
    for (const s of this.strips || []) { if (stripColor) { s.strip.material.color.set(stripColor); s.wash.color.set(stripColor); } s.wash.intensity = s.base * stripInt; s.strip.material.color.multiplyScalar(1); s.strip.visible = stripInt > 0.02; }
    this.furniture.forEach((f) => f.traverse((o) => { if (o.isPointLight && o.userData.lamp) o.intensity = 0.9 * lampInt; }));
  }
  /** Cadre la vue orbite sur un objet (pédagogie : « montrer en 3D ») */
  focusOn(obj, dist = 1.8) {
    const p = obj.getWorldPosition ? obj.getWorldPosition(new THREE.Vector3()) : obj.clone();
    if (this.main !== 'orbit') { this.main = 'orbit'; this.emit('view', 'orbit'); }
    const dir = this.orbitCam.position.clone().sub(this.controls.target).normalize();
    this.tweenCam(p.clone().add(dir.multiplyScalar(dist)).add(new THREE.Vector3(0, 0.4, 0)), p, 0.8);
    if (obj.userData && obj.userData.draggable) this.select(obj);
  }
  /** Lumière naturelle : fenêtre (lumière surfacique douce) + rayon de soleil (ombres) */
  setNaturalLight(on, intensity = 1) {
    this.natural = on;
    if (this.env.outdoor) return;
    const has = !!this.env.window;
    this.sun.intensity = on && has ? 1.6 * intensity : 0;
    this.sun.color = kelvinToColor(5800);
    this.windowLight.intensity = on && has ? 9 * intensity : 0;
  }
  addFurniture(type, x = 0, z = 0, ry = 0, extra) {
    const f = buildFurniture(type, type === 'longtable' ? { len: Math.max(1.6, (extra || 3) * 0.85 + 0.5) } : {});
    f.position.set(x, 0, z); f.rotation.y = ry * D2R;
    f.userData.draggable = 'furniture'; f.userData.type = type;
    this.scene.add(f); this.furniture.push(f);
    return f;
  }
  removeFurniture(f) { this.scene.remove(f); this.furniture = this.furniture.filter((x) => x !== f); if (this.selected === f) this.select(null); }
  bounds() {
    if (this.env.outdoor) return { x: 7.5, z: 7.5 };
    return { x: this.env.L / 2 - 0.15, z: this.env.W / 2 - 0.15 };
  }
  clampObj(o) { const b = this.bounds(); o.position.x = THREE.MathUtils.clamp(o.position.x, -b.x, b.x); o.position.z = THREE.MathUtils.clamp(o.position.z, -b.z, b.z); }
  clampAll() {
    this.people.forEach((p) => this.clampObj(p.anchor)); this.clampObj(this.rig.group);
    for (const l of this.lights) { this.clampObj(l.group); l.params.x = l.group.position.x; l.params.z = l.group.position.z; }
  }

  // ------------------------------------------------------------ lumières
  addLight(type = 'softbox', role = 'key', params = {}) {
    const l = new StudioLight(type, role);
    Object.assign(l.params, params);
    this.scene.add(l.group); this.scene.add(l.target);
    l.target.removeFromParent(); l.group.add(l.target);
    this.lights.push(l); l.apply();
    return l;
  }
  removeLight(l) { this.scene.remove(l.group); this.lights = this.lights.filter((x) => x !== l); if (this.selected === l.group) this.select(null); }
  clearLights() { [...this.lights].forEach((l) => this.removeLight(l)); }
  get person() { return this.people[0]; }
  addPerson() {
    const p = new Person(this.people.length); this.people.push(p); this.scene.add(p.anchor); return p;
  }
  setPeopleCount(n) {
    while (this.people.length > n) { const p = this.people.pop(); this.scene.remove(p.anchor); if (this.selected === p.anchor) this.select(null); }
    while (this.people.length < n) this.addPerson().setPose(this.people[0].pose);
  }
  /** Disposition automatique : 'side' côte à côte, 'facing' face à face (de 3/4), 'arc' en arc de cercle */
  arrangePeople(n, arrangement = 'side', pose = null, center = null, spacing = 0.8) {
    this.setPeopleCount(n);
    const c = center || { x: this.people[0].anchor.position.x, z: this.people[0].anchor.position.z };
    const rot = (this.groupRot || 0);
    this.people.forEach((p, i) => {
      if (pose) p.setPose(pose);
      let x = 0, z = 0, ry = 0;
      const k = i - (n - 1) / 2;
      if (n > 1 && arrangement === 'side') { x = k * spacing; ry = -k * 0.18; }
      else if (n > 1 && arrangement === 'facing') { x = k * (spacing + 0.45); z = 0; ry = -Math.sign(k) * 1.0; }
      else if (n > 1 && arrangement === 'arc') { const a = k * 0.55; x = Math.sin(a) * 1.1; z = -Math.cos(a) * 1.1 + 1.1; ry = -a * 0.9; }
      p.anchor.position.set(c.x + x, 0, c.z + z); p.anchor.rotation.y = rot + ry;
    });
    this.clampAll();
  }
  groupHead(v = new THREE.Vector3()) {
    v.set(0, 0, 0); this.people.forEach((p) => v.add(p.headWorld())); return v.multiplyScalar(1 / this.people.length);
  }
  groupChest(v = new THREE.Vector3()) {
    v.set(0, 0, 0); this.people.forEach((p) => v.add(p.chestWorld())); return v.multiplyScalar(1 / this.people.length);
  }
  subjectFrame() {
    // repère du groupe filmé : origine sous les têtes, axe avant = direction moyenne des regards
    const head = this.groupHead();
    const fwd = new THREE.Vector3();
    this.people.forEach((p) => fwd.add(new THREE.Vector3(0, 0, 1).applyQuaternion(p.anchor.quaternion)));
    if (fwd.lengthSq() < 0.01) fwd.set(0, 0, 1);
    fwd.y = 0; fwd.normalize();
    if (this.facingOverride) fwd.copy(this.facingOverride);
    return { head, fwd, right: new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).negate() };
  }
  lightTarget(l) {
    const t = l.params.target;
    if (t >= 0 && this.people[t]) return this.people[t].headWorld();
    return this.groupHead();
  }
  /** az en degrés : 0 = face au sujet, négatif = côté droit du sujet (gauche image) */
  placeLightPolar(l, az, dist, h) {
    const { head, fwd } = this.subjectFrame();
    const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), az * D2R);
    l.params.x = head.x + dir.x * dist; l.params.z = head.z + dir.z * dist; l.params.h = h;
    l.apply();
  }
  lightPolar(l) {
    const { head, fwd } = this.subjectFrame();
    const v = new THREE.Vector3(l.params.x - head.x, 0, l.params.z - head.z);
    const dist = v.length();
    let az = (Math.atan2(v.x, v.z) - Math.atan2(fwd.x, fwd.z)) / D2R;
    az = ((az + 540) % 360) - 180;
    return { az, dist };
  }
  applyScheme(scheme, type = 'softbox') {
    this.clearLights();
    for (const s of scheme.lights) {
      const l = this.addLight(s.role === 'back' || s.role === 'rim' ? 'panel' : type, s.role, { int: s.int, k: s.k, diff: s.role === 'key' ? 0.7 : 0.6 });
      this.placeLightPolar(l, s.az, s.dist, s.h);
    }
    this.clampAll();
  }

  // ------------------------------------------------------------ caméra virtuelle
  setSensor(w) { this.sensor.w = w; this.updateVcam(); }
  setFocal(f) { this.rig.setFocal(f); this.updateVcam(); }
  setAperture(n) { this.aperture = n; }
  updateVcam() {
    const w = this.sensor.w;
    for (const r of this.rigs || [this.rig]) { const cam = r.cam || this.vcam; cam.fov = 2 * Math.atan((w * 9 / 16) / (2 * r.focal)) / D2R; cam.updateProjectionMatrix(); }
    if (!this.rig.cam) { this.vcam.fov = 2 * Math.atan((w * 9 / 16) / (2 * this.rig.focal)) / D2R; this.vcam.updateProjectionMatrix(); }
  }
  placeCamera(preset, dist = null) {
    const { head, fwd } = this.subjectFrame();
    const cur = new THREE.Vector3(this.rig.group.position.x - head.x, 0, this.rig.group.position.z - head.z).length();
    const d = dist ?? Math.max(0.6, cur || 1.6);
    let az = 0, h = THREE.MathUtils.clamp(head.y, 0.4, 2.2), dd = d;
    switch (preset) {
      case 'side': az = 90; break;
      case 'diag': az = 40; break;
      case 'low': h = Math.max(0.35, head.y - 0.7); break;
      case 'high': h = Math.min(2.4, head.y + 0.8); break;
      case 'top': h = Math.min(this.env.H ? this.env.H - 0.15 : 3, head.y + 1.6); dd = 0.35; break;
    }
    const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), az * D2R);
    this.rig.group.position.set(head.x + dir.x * dd, 0, head.z + dir.z * dd);
    this.rig.setHeight(h);
    this.rig.autoAim = true;
    this.clampObj(this.rig.group);
    this.emit('change');
  }
  subjectDistance() {
    const e = this.rig.eye(); const t = this.aimPoint(this.rig);
    return e.distanceTo(t);
  }
  aimPoint(rig = this.rig) {
    if (rig && rig.aimTarget) return rig.aimTarget.clone();
    if (rig && rig.aimIdx >= 0 && this.people[rig.aimIdx]) { const q = this.people[rig.aimIdx].headWorld(); q.y -= 0.06; return q; }
    if (this.aimHeight != null) { const q = this.groupHead(); q.y = this.aimHeight; return q; }
    const p = this.subjectTarget === 'chest' ? this.groupChest() : this.groupHead();
    if (this.people.length > 1 && this.subjectTarget === 'head') p.y -= 0.14;
    if (this.subjectTarget === 'head') p.y -= 0.02;
    return p;
  }

  // ------------------------------------------------------------ helpers visuels
  buildHelpers() {
    this.frustumGeo = new THREE.BufferGeometry();
    this.frustumGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3));
    this.frustum = new THREE.LineSegments(this.frustumGeo, new THREE.LineBasicMaterial({ color: 0x0e9f9a, transparent: true, opacity: 0.85 }));
    this.frustum.layers.set(RIG_LAYER); this.frustum.frustumCulled = false; this.helpers.add(this.frustum);
    this.dofMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.1, depthWrite: false }));
    this.dofMesh.layers.set(RIG_LAYER); this.helpers.add(this.dofMesh);
    this.focusPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0e9f9a, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    this.focusPlane.layers.set(RIG_LAYER); this.helpers.add(this.focusPlane);
    this.selRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 48), new THREE.MeshBasicMaterial({ color: 0x0e9f9a, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
    this.selRing.rotation.x = -Math.PI / 2; this.selRing.position.y = 0.01; this.selRing.visible = false; this.selRing.layers.set(RIG_LAYER); this.helpers.add(this.selRing);
  }
  updateHelpers() {
    const e = this.rig.eye();
    const q = this.vcam.quaternion;
    const d = this.subjectDistance();
    const hh = Math.tan(this.vcam.fov * D2R / 2) * d, hw = hh * 16 / 9;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const c = e.clone().add(fwd.clone().multiplyScalar(d));
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().add(rt.clone().multiplyScalar(a * hw)).add(up.clone().multiplyScalar(b * hh)));
    const pts = [];
    for (const k of corners) pts.push(e, k);
    for (let i = 0; i < 4; i++) pts.push(corners[i], corners[(i + 1) % 4]);
    const arr = this.frustumGeo.attributes.position.array;
    pts.forEach((p, i) => { arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z; });
    this.frustumGeo.attributes.position.needsUpdate = true;
    this.frustum.visible = this.showFrustum;
    // zone de netteté
    const coc = 0.03 * (this.sensor.w / 36);
    const z = dof(this.rig.focal, this.aperture, Math.max(0.2, d), coc);
    this.dofInfo = { ...z, d };
    const far = Math.min(z.far, d + 12);
    const depth = Math.max(0.01, far - z.near);
    this.dofMesh.position.copy(e).add(fwd.clone().multiplyScalar(z.near + depth / 2));
    this.dofMesh.quaternion.copy(q);
    const wAt = Math.tan(this.vcam.fov * D2R / 2) * (z.near + depth / 2);
    this.dofMesh.scale.set(wAt * 2 * 16 / 9, wAt * 2, depth);
    this.dofMesh.visible = this.showDof;
    this.focusPlane.position.copy(c); this.focusPlane.quaternion.copy(q); this.focusPlane.scale.set(hw * 2, hh * 2, 1);
    this.focusPlane.visible = this.showDof;
    if (this.selected) { this.selRing.visible = true; this.selRing.position.set(this.selected.position.x, 0.012, this.selected.position.z); }
    else this.selRing.visible = false;
  }

  // ------------------------------------------------------------ vues
  setView(v) {
    const b = this.env.outdoor ? 6 : Math.max(this.env.L, this.env.W);
    const head = this.groupHead();
    this.controls.autoRotate = false;
    if (v === 'camera') { this.main = 'camera'; this.emit('view', v); return; }
    if (v === 'quad') { this.main = 'quad'; this.emit('view', v); return; }
    this.main = 'orbit';
    const tgt = new THREE.Vector3(head.x, 0.8, head.z);
    let pos;
    if (v === 'top') pos = new THREE.Vector3(head.x, b * 1.35 + 1, head.z + 0.01);
    else if (v === 'side') pos = new THREE.Vector3(head.x + b * 0.9, 1.5, head.z + 0.3);
    else if (v === 'front') pos = new THREE.Vector3(head.x, 1.6, head.z + b * 0.95);
    else pos = this.env.outdoor ? new THREE.Vector3(head.x + 3.2, 2.6, head.z + 4.2) : new THREE.Vector3(head.x + b * 0.55, b * 1.1 + 1.5, head.z + b * 1.1);
    this.tweenCam(pos, tgt, 0.8);
    this.emit('view', v);
  }
  zoomBy(f) {
    const t = this.controls.target, p = this.orbitCam.position;
    const d = p.clone().sub(t); const len = THREE.MathUtils.clamp(d.length() * f, this.controls.minDistance, this.controls.maxDistance);
    this.tweenCam(t.clone().add(d.setLength(len)), t.clone(), 0.35);
  }
  setAutoRotate(on) { if (this.main !== 'orbit') this.setView('orbit'); this.controls.autoRotate = on; this.controls.autoRotateSpeed = 1.6; }
  tweenCam(pos, tgt, dur = 0.8) {
    const p0 = this.orbitCam.position.clone(), t0 = this.controls.target.clone();
    this.tween(dur, (k) => { this.orbitCam.position.lerpVectors(p0, pos, k); this.controls.target.lerpVectors(t0, tgt, k); });
  }
  tween(dur, fn, done) { this.tweens.push({ t: 0, dur, fn, done }); }

  // ------------------------------------------------------------ interaction
  bindPointer() {
    const el = this.renderer.domElement;
    const ray = new THREE.Raycaster(); ray.layers.enableAll();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ndc = new THREE.Vector2(); const hit = new THREE.Vector3();
    let drag = null, moved = false, downAt = null;
    const toNdc = (e) => {
      const r = el.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      return r;
    };
    const roots = () => [...this.people.map((p) => p.anchor), ...this.rigs.map((r) => r.group), ...this.lights.map((l) => l.group), ...this.furniture];
    const findRoot = (o) => { while (o && !o.userData.draggable) o = o.parent; return o; };
    this._down = (e) => {
      if (this.main !== 'orbit' || this.locked) return;
      const r = toNdc(e);
      if (this.thumbRects && this.thumbRects.length) {
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const t = this.thumbRects.find((q) => x > q.x && x < q.x + q.w && y > q.cssY && y < q.cssY + q.h);
        if (t) { this._thumbPick = t.i; return; }
      }
      if (this.pipOn && this.pipRect) {
        const x = e.clientX - r.left, y = e.clientY - r.top, p = this.pipRect;
        if (x > p.x && x < p.x + p.w && y > p.cssY && y < p.cssY + p.h) { this._pipClick = true; return; }
      }
      ray.setFromCamera(ndc, this.orbitCam);
      const hits = ray.intersectObjects(roots(), true);
      downAt = [e.clientX, e.clientY]; moved = false;
      if (hits.length) {
        const root = findRoot(hits[0].object);
        if (!root) return;
        this.controls.enabled = false;
        ray.ray.intersectPlane(plane, hit);
        drag = { root, off: hit.clone().sub(root.position) };
        el.setPointerCapture(e.pointerId);
        this.select(root);
      }
    };
    this._move = (e) => {
      if (!drag) return;
      toNdc(e); ray.setFromCamera(ndc, this.orbitCam);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      moved = true;
      drag.root.position.x = hit.x - drag.off.x; drag.root.position.z = hit.z - drag.off.z;
      this.clampObj(drag.root);
      if (drag.root.userData.draggable === 'light') { const l = drag.root.userData.ref; l.params.x = drag.root.position.x; l.params.z = drag.root.position.z; }
      this.emit('change');
    };
    this._up = (e) => {
      if (this._thumbPick != null) { const i = this._thumbPick; this._thumbPick = null; this.selectCam(i); return; }
      if (this._pipClick) { this._pipClick = false; this.emit('pipclick'); return; }
      if (!drag && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 5 && this.main === 'orbit') this.select(null);
      drag = null; downAt = null; this.controls.enabled = true;
    };
    el.addEventListener('pointerdown', this._down, { capture: true });
    el.addEventListener('pointermove', this._move);
    el.addEventListener('pointerup', this._up);
    el.addEventListener('pointercancel', this._up);
  }
  select(root) {
    if (root && root.userData.draggable === 'camera') { const i = this.rigs.findIndex((r) => r.group === root); if (i > 0 || (i === 0 && this.rig !== this.rigs[0])) this.selectCam(i); }
    this.selected = root;
    let info = null;
    if (root) {
      const k = root.userData.draggable;
      info = { kind: k, obj: root, light: k === 'light' ? root.userData.ref : null, person: k === 'person' ? root.userData.ref : null, type: root.userData.type };
    }
    this.emit('select', info);
  }

  // ------------------------------------------------------------ rendu
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    this.size = { w, h };
    this.orbitCam.aspect = w / h; this.orbitCam.updateProjectionMatrix();
  }
  frameRect(w, h) {
    let fw = w, fh = w * 9 / 16;
    if (fh > h) { fh = h; fw = h * 16 / 9; }
    return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh };
  }
  loop() {
    if (!this.running || this.disposed) return;
    requestAnimationFrame(this.loop);
    const raw = Math.min(0.25, this.clock.getDelta()), dt = Math.min(0.05, raw);
    for (const t of [...this.tweens]) { t.t += raw; const k = Math.min(1, t.t / t.dur); t.fn(ease(k)); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.done && t.done(); } }
    for (const a of this.anims) a(dt);
    if (this.sequence) this.sequence.tick(raw);
    this.people.forEach((p) => p.update(dt));
    if (this.particles) { const a = this.particles.geometry.attributes.position; const sp = this.particles.userData.speed; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - sp * dt; if (y < 0) y += 7; a.setY(i, y); if (sp < 3) a.setX(i, a.getX(i) + Math.sin(y * 2 + i) * 0.004); } a.needsUpdate = true; }
    // visée
    const aim = this.aimPoint(this.rig);
    if (this.rig.autoAim) this.rig.aim(aim); else this.rig.manual();
    for (const r of this.rigs) {
      if (r === this.rig) continue;
      if (r.autoAim) r.aim(this.aimPoint(r)); else r.manual();
      r.eye(r.cam.position);
      const ld = new THREE.Vector3(0, 0, 1).applyQuaternion(r.tilt.getWorldQuaternion(new THREE.Quaternion()));
      r.cam.lookAt(r.cam.position.clone().add(ld));
    }
    this.rig.eye(this.vcam.position);
    const lookDir = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rig.tilt.getWorldQuaternion(new THREE.Quaternion()));
    this.vcam.lookAt(this.vcam.position.clone().add(lookDir));
    for (const l of this.lights) l.aimAt(this.lightTarget(l));
    this._lblT += raw; if (this._lblT > 0.2) { this._lblT = 0; this.updateLabels(); }
    this.updateHelpers();
    this.controls.update();
    this.render();
    this.emit('frame', dt);
  }
  /** Ligne des 180° (axe des regards) dessinée au sol, avec le côté autorisé en vert. pts = [{x,z},{x,z}], side = point du côté des caméras */
  setAxisLine(pts, side = null) {
    if (this.axisG) { this.scene.remove(this.axisG); this.axisG = null; }
    if (!pts) return;
    const g = new THREE.Group(); const [p, q] = pts;
    const dir = new THREE.Vector3(q.x - p.x, 0, q.z - p.z).normalize(); const ext = 2.4;
    const A = new THREE.Vector3(p.x, 0.014, p.z).addScaledVector(dir, -ext), B = new THREE.Vector3(q.x, 0.014, q.z).addScaledVector(dir, ext);
    const len = A.distanceTo(B), n = Math.floor(len / 0.22), dashM = new THREE.MeshBasicMaterial({ color: 0xff4d4d, toneMapped: false });
    const ang = Math.atan2(dir.x, dir.z);
    for (let i = 0; i < n; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.13), dashM); d.rotation.set(-Math.PI / 2, 0, ang); d.position.copy(A).addScaledVector(dir, 0.11 + i * 0.22); g.add(d); }
    const nrm = new THREE.Vector3(dir.z, 0, -dir.x);
    let sg = 1; if (side) { const v = new THREE.Vector3(side.x - p.x, 0, side.z - p.z); sg = Math.sign(v.dot(nrm)) || 1; }
    const mid = A.clone().lerp(B, 0.5);
    for (const [c, k, op] of [[0x3ddc84, sg, 0.13], [0xff4d4d, -sg, 0.1]]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(3, len), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); pl.rotation.set(-Math.PI / 2, 0, ang); pl.position.copy(mid).addScaledVector(nrm, 1.5 * k); pl.position.y = 0.01; g.add(pl); }
    const lab = labelSprite('Ligne des 180°', '#ff4d4d'); lab.position.copy(B).setY(0.25); g.add(lab);
    setLayer(g, RIG_LAYER); this.axisG = g; this.scene.add(g);
  }
  /** Écran arrière de chaque caméra : affiche ce que la caméra filme (mis à jour quelques fois par seconde) */
  updateScreens() {
    if (this.noScreens) return;
    this._scrN = (this._scrN || 0) + 1; if (this._scrN % 6) return;
    const r = this.renderer;
    for (const rig of this.rigs) {
      if (!rig.screenMat || !rig.cam) continue;
      if (this.orbitCam.position.distanceTo(rig.group.position) > 7) continue;
      if (!rig.rt) { rig.rt = new THREE.WebGLRenderTarget(192, 108, { samples: 0 }); rig.rt.texture.colorSpace = THREE.LinearSRGBColorSpace; rig.screenMat.map = rig.rt.texture; rig.screenMat.needsUpdate = true; }
      r.setRenderTarget(rig.rt); r.setScissorTest(false); r.setViewport(0, 0, 192, 108); r.setClearColor(this.bgColor); r.clear(); r.render(this.scene, rig.cam);
    }
    r.setRenderTarget(null);
  }
  render() {
    const r = this.renderer, { w, h } = this.size;
    if (this.main === 'orbit' || this.main === 'quad') this.updateScreens();
    r.setScissorTest(true);
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h);
    r.setClearColor(this.bgColor); r.clear();
    let vf;
    if (this.main === 'quad') { this.renderQuad(w, h); r.setScissorTest(false); return; }
    if (this.main === 'camera') {
      vf = this.frameRect(w, h);
      r.setViewport(vf.x, vf.y, vf.w, vf.h); r.setScissor(vf.x, vf.y, vf.w, vf.h);
      r.render(this.scene, this.vcam);
      this.vfRect = { x: vf.x, y: h - vf.y - vf.h, w: vf.w, h: vf.h };
      if (this.pipOn) this.renderPip(this.orbitCam, w, h, this.orbitCam.aspect);
      else this.pipRect = null;
    } else {
      r.render(this.scene, this.orbitCam);
      if (this.pipOn) { this.renderPip(this.vcam, w, h, 16 / 9); this.vfRect = this.pipRect && { x: this.pipRect.x, y: this.pipRect.cssY, w: this.pipRect.w, h: this.pipRect.h }; }
      else { this.vfRect = null; this.pipRect = null; }
    }
    this.thumbRects = [];
    if (this.multiView && this.rigs.length > 1) this.renderThumbs(w, h);
    r.setScissorTest(false);
  }
  /** 4 vues en même temps : libre, dessus, côté, caméra choisie */
  renderQuad(w, h) {
    const r = this.renderer, hw = Math.floor(w / 2), hh = Math.floor(h / 2), g = 2;
    if (!this.qTop) { this.qTop = new THREE.PerspectiveCamera(45, 1, 0.05, 300); this.qSide = new THREE.PerspectiveCamera(42, 1, 0.05, 300); }
    const head = this.groupHead(), b = this.env.outdoor ? 7 : Math.max(this.env.L, this.env.W);
    this.qTop.position.set(head.x, b * 1.25 + 1, head.z + 0.6); this.qTop.lookAt(head.x, 0, head.z + 0.5);
    const lx = this.lights.reduce((acc, l) => acc + (l.group ? l.group.position.x : 0), 0);
    const sx = (lx > 0 ? -1 : 1) * (this.env.outdoor ? 5 : this.env.L / 2 - 0.25);
    this.qSide.position.set(head.x + sx, 1.7, head.z + 0.6); this.qSide.lookAt(head.x, 1.0, head.z + 0.4);
    const views = [
      { cam: this.orbitCam, x: 0, y: hh, w: hw, h: hh }, { cam: this.qTop, x: hw, y: hh, w: w - hw, h: hh },
      { cam: this.qSide, x: 0, y: 0, w: hw, h: hh }, { cam: this.vcam, x: hw, y: 0, w: w - hw, h: hh, letter: true },
    ];
    const keep = this.orbitCam.aspect;
    for (const v of views) {
      r.setViewport(v.x, v.y, v.w, v.h); r.setScissor(v.x, v.y, v.w, v.h); r.setClearColor(0x000000); r.clear();
      let x = v.x + g, y = v.y + g, vw = v.w - 2 * g, vh = v.h - 2 * g;
      if (v.letter) { const a = 16 / 9; if (vw / vh > a) { const nw = vh * a; x += (vw - nw) / 2; vw = nw; } else { const nh = vw / a; y += (vh - nh) / 2; vh = nh; } this.vfRect = { x, y: h - y - vh, w: vw, h: vh }; }
      r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.setClearColor(this.bgColor); r.clear();
      if (!v.letter) { v.cam.aspect = vw / vh; v.cam.updateProjectionMatrix(); }
      r.render(this.scene, v.cam);
    }
    this.orbitCam.aspect = keep; this.orbitCam.updateProjectionMatrix();
    this.pipRect = null; this.thumbRects = [];
  }
  /** Vignettes de toutes les caméras (régie multicam), en bas à gauche */
  renderThumbs(w, h) {
    const r = this.renderer, n = this.rigs.length;
    const tw = Math.round(Math.min(200, (w - 24 - (n - 1) * 8) / Math.max(n, 3.2), w * 0.2)), th = Math.round(tw * 9 / 16), m = 12;
    this.rigs.forEach((rig, i) => {
      const x = m + i * (tw + 8), y = m + (this.thumbBottom ?? 46);
      const col = new THREE.Color(rig.color || '#2ec4b6');
      r.setViewport(x - 3, y - 3, tw + 6, th + 6); r.setScissor(x - 3, y - 3, tw + 6, th + 6); r.setClearColor(rig === this.rig ? 0xffffff : col); r.clear();
      r.setViewport(x - 1, y - 1, tw + 2, th + 2); r.setScissor(x - 1, y - 1, tw + 2, th + 2); r.setClearColor(col); r.clear();
      r.setViewport(x, y, tw, th); r.setScissor(x, y, tw, th); r.setClearColor(this.bgColor); r.clear();
      r.render(this.scene, rig.cam);
      this.thumbRects.push({ i, x, y, w: tw, h: th, cssY: h - y - th, id: rig.id, color: rig.color });
    });
  }
  /** Plusieurs caméras : list = [{id,x,z,h,focal,aim,color}] (la première est la caméra A) */
  setCameras(list = []) {
    for (const r of this.rigs.slice(1)) { this.scene.remove(r.group); if (r.rt) r.rt.dispose(); }
    this.rigs = [this.rigs[0]];
    this.rig = this.rigs[0]; this.vcam = this.rig.cam;
    const a = list[0];
    const tgt = (c) => (c && c.target ? new THREE.Vector3(c.target.x, c.target.y, c.target.z) : null);
    this.rig.aimTarget = tgt(a); if (a && a.id) this.rig.id = a.id;
    if (a) { this.rig.aimIdx = a.aim ?? -1; this.rig.color = a.color || '#2ec4b6'; this.rig.ring.material.color.set(this.rig.color); this.rig.ring.material.emissive.set(this.rig.color); }
    for (const c of list.slice(1)) {
      const rig = new CameraRig(); rig.id = c.id; rig.aimIdx = c.aim ?? -1; rig.color = c.color || '#ff9a76'; rig.aimTarget = tgt(c);
      rig.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.03, 200);
      rig.group.position.set(c.x, 0, c.z); rig.setHeight(c.h); rig.setFocal(c.focal); rig.autoAim = true;
      rig.ring.material.color.set(rig.color); rig.ring.material.emissive.set(rig.color);
      const w = this.sensor.w; rig.cam.fov = 2 * Math.atan((w * 9 / 16) / (2 * c.focal)) / D2R; rig.cam.updateProjectionMatrix();
      this.scene.add(rig.group); this.rigs.push(rig);
    }
    this.emit('cams', this.rigs.length);
  }
  selectCam(i) {
    const r = this.rigs[i]; if (!r) return;
    this.rig = r; this.vcam = r.cam; this.updateVcam();
    this.emit('camselect', i); this.emit('change');
  }
  renderPip(cam, w, h, aspect) {
    const r = this.renderer;
    const pw = Math.round(Math.min(w * (w < 600 ? 0.46 : 0.34), 420)), ph = Math.round(pw / (16 / 9));
    const m = 12, x = w - pw - m, y = m + (this.pipBottom || 0);
    const prevAspect = cam.aspect;
    if (cam === this.orbitCam) { cam.aspect = 16 / 9; cam.updateProjectionMatrix(); }
    r.setViewport(x - 3, y - 3, pw + 6, ph + 6); r.setScissor(x - 3, y - 3, pw + 6, ph + 6); r.setClearColor(0xffffff); r.clear();
    r.setViewport(x - 1, y - 1, pw + 2, ph + 2); r.setScissor(x - 1, y - 1, pw + 2, ph + 2); r.setClearColor(0x0e9f9a); r.clear();
    r.setViewport(x, y, pw, ph); r.setScissor(x, y, pw, ph); r.setClearColor(this.bgColor); r.clear();
    r.render(this.scene, cam);
    if (cam === this.orbitCam) { cam.aspect = prevAspect; cam.updateProjectionMatrix(); }
    this.pipRect = { x, y, w: pw, h: ph, cssY: h - y - ph };
  }
  snapshot() { this.render(); return this.renderer.domElement.toDataURL('image/png'); }
  /** Image (JPEG) de ce que voit la caméra i */
  captureRig(i, w = 320, h = 180) {
    const rig = this.rigs[i]; if (!rig) return null;
    const r = this.renderer, cv = r.domElement, dpr = r.getPixelRatio();
    const W = Math.min(w, this.size.w), Hh = Math.round(W * 9 / 16);
    if (rig.autoAim) rig.aim(this.aimPoint(rig)); rig.eye(rig.cam.position);
    const ld = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.tilt.getWorldQuaternion(new THREE.Quaternion())); rig.cam.lookAt(rig.cam.position.clone().add(ld));
    r.setScissorTest(true); r.setViewport(0, 0, W, Hh); r.setScissor(0, 0, W, Hh); r.setClearColor(this.bgColor); r.clear(); r.render(this.scene, rig.cam); r.setScissorTest(false);
    const out = document.createElement('canvas'); out.width = Math.round(W * dpr); out.height = Math.round(Hh * dpr);
    out.getContext('2d').drawImage(cv, 0, cv.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    return out.toDataURL('image/jpeg', 0.85);
  }
  dispose() {
    this.disposed = true; this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.visHandler); document.removeEventListener('theme', this.themeH);
    this.controls.dispose();
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
    this.renderer.dispose(); this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }

  // ------------------------------------------------------------ étiquettes
  updateLabels() {
    this.labels.clear();
    if (!this.showLabels || this.main !== 'orbit') return;
    const add = (txt, pos, col) => { const s = labelSprite(txt, col); s.position.copy(pos); this.labels.add(s); };
    if (this.rigs.length > 1) this.rigs.forEach((r) => add(`Caméra ${r.id}`, r.group.position.clone().setY(r.height + 0.32), r.color || '#0a7773'));
    else add('Caméra', this.rig.group.position.clone().setY(this.rig.height + 0.32), '#0a7773');
    const roleName = { key: 'Key light', fill: 'Fill light', back: 'Backlight', rim: 'Rim light' };
    this.lights.forEach((l) => add(roleName[l.role] || 'Lumière', new THREE.Vector3(l.params.x, l.params.h + 0.55, l.params.z), '#b26b00'));
    if (this.people.length > 1) this.people.forEach((p, i) => add(`Personne ${i + 1}`, p.headWorld().add(new THREE.Vector3(0, 0.32, 0)), '#2f7de1'));
    this.mics.forEach((m) => m.label && add(m.label, m.obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, m.ly || 0.25, 0)), '#6b4fbf'));
  }

  // ------------------------------------------------------------ micros (placement 3D)
  /** list : [{ type: 'lav'|'wireless'|'dynamic'|'shotgun-boom'|'shotgun-cam'|'usb', person: index }] */
  setMics(list = []) {
    this.mics.forEach((m) => m.obj.removeFromParent()); this.mics = [];
    const black = mat(0x1a1c1e, { roughness: 0.4 });
    for (const it of list) {
      const p = this.people[it.person ?? 0] || this.people[0];
      let obj, label = null, ly = 0.25;
      if (it.type === 'lav' || it.type === 'wireless') {
        obj = new THREE.Group();
        const cap = mesh(new THREE.CapsuleGeometry(0.009, 0.02, 4, 8), black); obj.add(cap);
        if (it.type === 'wireless') { const tx = mesh(new THREE.BoxGeometry(0.045, 0.045, 0.018), mat(0x2b2f33)); tx.position.set(0.02, 0.03, 0.01); obj.add(tx); }
        obj.position.set(0.035, 0.39, 0.115); p.spine.add(obj); label = it.type === 'wireless' ? 'Émetteur sans fil' : 'Micro-cravate'; ly = 0.18;
      } else if (it.type === 'dynamic' || it.type === 'usb') {
        obj = new THREE.Group();
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(p.anchor.quaternion);
        const mouth = p.headWorld().add(new THREE.Vector3(0, -0.06, 0)).add(fwd.clone().multiplyScalar(0.17));
        const capsule = mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.15, 16), mat(it.type === 'usb' ? 0x3d4248 : 0x22262a, { metalness: 0.3 })); capsule.rotation.x = Math.PI / 2 - 0.3; obj.add(capsule);
        const arm = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6), mat(0x55595e)); arm.position.set(0, -0.3, 0.05); arm.rotation.x = 0.2; obj.add(arm);
        obj.position.copy(mouth); obj.lookAt(mouth.clone().sub(fwd)); this.micGroup.add(obj);
        label = it.type === 'usb' ? 'Micro USB' : 'Micro dynamique';
      } else if (it.type === 'shotgun-boom') {
        obj = new THREE.Group();
        const c = this.groupHead(); const fwd = this.subjectFrame().fwd;
        const sg = mesh(new THREE.CapsuleGeometry(0.032, 0.2, 4, 10), mat(0x8a8178, { roughness: 1 })); sg.rotation.x = Math.PI / 2; obj.add(sg);
        const pole = mesh(new THREE.CylinderGeometry(0.011, 0.011, 2.2), mat(0x9aa2aa, { metalness: 0.6 })); const pd = new THREE.Vector3(0.3, 0.6, -1).normalize(); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pd); pole.position.copy(pd.clone().multiplyScalar(1.2)); obj.add(pole);
        const pos = c.clone().add(new THREE.Vector3(0, 0.5, 0)).add(fwd.clone().multiplyScalar(0.35));
        obj.position.copy(pos); obj.lookAt(c.clone().add(new THREE.Vector3(0, -0.05, 0))); this.micGroup.add(obj); label = 'Micro canon (perche)';
      } else if (it.type === 'shotgun-cam') {
        obj = mesh(new THREE.CapsuleGeometry(0.018, 0.13, 4, 10), black); obj.rotation.x = Math.PI / 2; obj.position.set(0, 0.03, 0.04); this.rig.shoe.add(obj); setLayer(obj, 0); label = 'Micro sur caméra'; ly = 0.15;
      } else if (it.type === 'recorder') {
        obj = mesh(new THREE.BoxGeometry(0.08, 0.035, 0.14), mat(0x2b2f33)); const c = this.groupHead(); obj.position.set(c.x + 0.6, 0.76, c.z + 0.35); this.micGroup.add(obj); label = 'Enregistreur'; ly = 0.2;
      }
      if (obj) this.mics.push({ obj, label, ly, type: it.type });
    }
  }

  // ------------------------------------------------------------ configuration générée par l'assistant
  /** layout : { room:{L,W,H,window,floorTex}, env, people:[{x,z,ry,pose}], camera:{x,z,h,focal,N,sensorW}, lights:[...], mics:[...], decor:[...] } */
  applyPlan(layout) {
    const base = ENVIRONMENTS.find((e) => e.id === layout.env) || ENVIRONMENTS[0];
    if (layout.weather) this.weather = layout.weather;
    this.setEnvironment(base.id, { ...layout.room, furniture: [] });
    this.setPeopleCount(layout.people.length);
    layout.people.forEach((pp, i) => { const p = this.people[i]; p.setPose(pp.pose); p.anchor.position.set(pp.x, 0, pp.z); p.anchor.rotation.y = pp.ry || 0; });
    for (const d of layout.decor || []) this.addFurniture(d[0], d[1], d[2], d[3] || 0, d[4]);
    const c = layout.camera;
    this.setCameras(layout.cameras && layout.cameras.length ? layout.cameras : [{ ...c, id: 'A', aim: -1 }]);
    this.rig.group.rotation.y = 0; this.rig.group.position.set(c.x, 0, c.z); this.rig.setHeight(c.h); this.rig.autoAim = true; this.rig.setHandheld(!!c.handheld);
    if (layout.weather) this.setWeather(layout.weather);
    this.subjectTarget = c.target || 'head'; this.aimHeight = c.aimHeight ?? null;
    if (c.sensorW) this.setSensor(c.sensorW);
    this.setFocal(c.focal); this.setAperture(c.N);
    this.clearLights();
    for (const L of layout.lights) { const l = this.addLight(L.type, L.role, { x: L.x, z: L.z, h: L.h, int: L.int, k: L.k, diff: L.diff ?? 0.7, target: L.target ?? -1 }); l.build(); }
    if (!base.outdoor) this.setNaturalLight(layout.natural !== false);
    this.setMics(layout.mics || []);
    this.emit('change');
  }

  // ------------------------------------------------------------ séquences pédagogiques
  playSequence(steps, onStep) { this.sequence = new Sequence(this, steps, onStep); return this.sequence; }
}

// Séquenceur : lecture, pause, retour, étape suivante
export class Sequence {
  constructor(studio, steps, onStep) {
    this.s = studio; this.steps = steps; this.onStep = onStep; this.i = -1; this.t = 0; this.playing = true;
    this.goto(0);
  }
  goto(i) {
    this.i = Math.max(0, Math.min(this.steps.length - 1, i)); this.t = 0;
    const st = this.steps[this.i];
    st.enter && st.enter(this.s);
    this.onStep && this.onStep(this.i, st);
  }
  tick(dt) {
    if (!this.playing) return;
    const st = this.steps[this.i];
    this.t += dt;
    const k = Math.min(1, this.t / (st.dur || 3));
    st.update && st.update(this.s, ease(k), k);
    if (k >= 1) { if (this.i < this.steps.length - 1) this.goto(this.i + 1); else { this.playing = false; this.onStep && this.onStep(this.i, st, true); } }
  }
  play() { if (!this.playing && this.i === this.steps.length - 1 && this.t >= (this.steps[this.i].dur || 3)) this.goto(0); this.playing = true; }
  pause() { this.playing = false; }
  prev() { this.goto(this.i - 1); }
  next() { this.goto(this.i + 1); }
  restart() { this.goto(0); this.playing = true; }
}

// ---------------------------------------------------------------------------
// Accessoires audio (micro-cravate, émetteur, récepteur, perche, câbles)
// ---------------------------------------------------------------------------
export function buildAudioKit(studio) {
  const p = studio.person, g = studio.extras;
  g.clear();
  const black = mat(0x0c0d0f, { roughness: 0.4 });
  const kit = {};
  kit.lav = mesh(new THREE.CapsuleGeometry(0.008, 0.018, 4, 8), black); kit.lav.position.set(0.03, 0.4, 0.115); p.spine.add(kit.lav);
  kit.clip = mesh(new THREE.BoxGeometry(0.012, 0.03, 0.006), mat(0x444)); kit.clip.position.set(0.03, 0.38, 0.112); p.spine.add(kit.clip);
  kit.tx = mesh(new THREE.BoxGeometry(0.045, 0.06, 0.02), mat(0x1d2024)); kit.tx.position.set(0.08, 0.02, -0.13); p.pelvis.add(kit.tx);
  kit.rx = mesh(new THREE.BoxGeometry(0.045, 0.05, 0.03), mat(0x1d2024)); kit.rx.position.set(0, 0.03, 0); studio.rig.shoe.add(kit.rx);
  setLayer(kit.rx, 0);
  // perche + micro canon
  kit.boom = new THREE.Group();
  // repère local : +z = direction du micro (lookAt vers la bouche), perche vers l'arrière et le haut
  const poleDir = new THREE.Vector3(0.35, 0.55, -1).normalize();
  const pole = mesh(new THREE.CylinderGeometry(0.011, 0.011, 2.2), mat(0x777b80, { metalness: 0.6 }));
  pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), poleDir); pole.position.copy(poleDir.clone().multiplyScalar(1.2)); kit.boom.add(pole);
  const sg = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 12), black); sg.rotation.x = Math.PI / 2; kit.boom.add(sg);
  const fur = mesh(new THREE.CapsuleGeometry(0.032, 0.2, 4, 10), mat(0x6a6058, { roughness: 1 })); fur.rotation.x = Math.PI / 2; kit.boom.add(fur); kit.fur = fur;
  kit.boom.visible = false; g.add(kit.boom);
  // câbles (TubeGeometry dont on anime le drawRange)
  kit.cables = [];
  const mkCable = (color = 0x111) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat(color, { roughness: 0.5 })); g.add(m); kit.cables.push(m); return m; };
  kit.cableLav = mkCable(); kit.cableCam = mkCable(0x2ee6d6);
  kit.setCable = (m, pts, k = 1) => {
    m.geometry.dispose();
    if (pts.length < 2 || k <= 0) { m.geometry = new THREE.BufferGeometry(); return; }
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.005, 6, false);
    const total = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(total * k / 6) * 6);
  };
  kit.marker = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 8, 40), new THREE.MeshBasicMaterial({ color: 0x2ee6d6 }));
  kit.marker.layers.set(RIG_LAYER); g.add(kit.marker);
  kit.markAt = (obj) => { const v = obj.getWorldPosition(new THREE.Vector3()); kit.marker.position.copy(v); kit.marker.visible = true; };
  studio.anims.push((dt) => { kit.marker.rotation.y += dt * 2; kit.marker.lookAt(studio.orbitCam.position); const s = 1 + Math.sin(performance.now() / 200) * 0.15; kit.marker.scale.setScalar(s); });
  return kit;
}

// ---------------------------------------------------------------------------
// Diaphragme 3D (cours sur l'exposition et les ouvertures)
// ---------------------------------------------------------------------------
export class IrisScene {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); this.cam.position.set(0.35, 0.25, 2.3);
    this.controls = new OrbitControls(this.cam, r.domElement); this.controls.enableDamping = true; this.controls.enablePan = false; this.controls.minDistance = 1.2; this.controls.maxDistance = 5;
    this.scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x111111, 1.2));
    const dl = new THREE.DirectionalLight(0xffffff, 2.5); dl.position.set(2, 3, 4); this.scene.add(dl);
    const rim = new THREE.PointLight(0x2ee6d6, 4, 6); rim.position.set(-2, 0.5, -1); this.scene.add(rim);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }));
    barrel.rotation.x = Math.PI / 2; barrel.position.z = -0.25; this.scene.add(barrel);
    for (let i = 0; i < 6; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.012, 8, 64), new THREE.MeshStandardMaterial({ color: 0x23282d })); ring.position.z = -0.6 + i * 0.07; this.scene.add(ring); }
    const red = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.008, 8, 64), new THREE.MeshStandardMaterial({ color: 0x2ee6d6, emissive: 0x2ee6d6, emissiveIntensity: 0.6 })); red.position.z = 0.2; this.scene.add(red);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.MeshPhysicalMaterial({ color: 0x6fa8c8, transparent: true, opacity: 0.18, roughness: 0, metalness: 0.2, clearcoat: 1 }));
    glass.position.z = 0.19; glass.material.opacity = 0.07; this.scene.add(glass);
    // fond lumineux : on voit l'ouverture se dessiner
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64), new THREE.MeshBasicMaterial({ color: 0xbff7f2 })); back.position.z = -0.55; this.scene.add(back);
    const plate = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.8, 64), new THREE.MeshStandardMaterial({ color: 0x0e1114, roughness: 0.6, metalness: 0.3 })); plate.position.z = 0.06; this.scene.add(plate);
    this.blades = [];
    this.n = 9;
    const bmat = new THREE.MeshStandardMaterial({ color: 0x3b434c, roughness: 0.35, metalness: 0.75 });
    for (let i = 0; i < this.n; i++) {
      const pivot = new THREE.Group(); pivot.rotation.z = (i / this.n) * Math.PI * 2; this.scene.add(pivot);
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.006), bmat); b.position.z = -0.02 + i * 0.004; b.rotation.z = 0.12;
      pivot.add(b); this.blades.push(b);
    }
    this.setStop(2.8);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    const loop = () => { if (this.disposed) return; requestAnimationFrame(loop); this.controls.update(); r.render(this.scene, this.cam); };
    loop();
  }
  setStop(N) {
    // rayon d'ouverture relatif (f/1.2 = grand, f/16 = petit)
    const r = 0.56 * Math.sqrt(Math.min(1, 1.2 / N));
    for (const b of this.blades) b.position.set(0.22, r + 0.35, b.position.z);
  }
  resize() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  dispose() { this.disposed = true; this.ro.disconnect(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

// ---------------------------------------------------------------------------
// Boîtier 3D générique avec points interactifs (fiche caméra)
// ---------------------------------------------------------------------------
export class CameraViewer {
  constructor(el, camera, onHotspot) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50); this.cam.position.set(0.3, 0.17, 0.4);
    this.controls = new OrbitControls(this.cam, r.domElement); this.controls.enableDamping = true; this.controls.autoRotate = true; this.controls.autoRotateSpeed = 1.2; this.controls.enablePan = false; this.controls.minDistance = 0.3; this.controls.maxDistance = 1.6;
    this.controls.target.set(0, 0.02, 0.02);
    this.scene.add(new THREE.HemisphereLight(0xdfeeff, 0x0a0a0a, 1.4));
    const k = new THREE.DirectionalLight(0xffffff, 3); k.position.set(1, 2, 2); this.scene.add(k);
    const rim = new THREE.DirectionalLight(0x2ee6d6, 1.1); rim.position.set(-2, 1, -2); this.scene.add(rim);
    const fillL = new THREE.DirectionalLight(0xffffff, 1.2); fillL.position.set(-1.5, 0.5, 1.5); this.scene.add(fillL);
    const body = mat(0x141619, { roughness: 0.55 });
    const g = new THREE.Group(); this.scene.add(g);
    const fam = camera.family;
    const W = fam === 'cinema' ? 0.13 : 0.125, H = fam === 'cinema' ? 0.078 : 0.07, Dp = fam === 'cinema' ? 0.085 : 0.045;
    const rb = (w, h, d) => new THREE.BoxGeometry(w, h, d, 2, 2, 2);
    g.add(mesh(rb(W, H, Dp), body));
    const grip = mesh(rb(0.035, H * 0.98, Dp + 0.03), mat(0x0f1113, { roughness: 0.9 })); grip.position.set(W / 2 - 0.02, 0, 0.012); g.add(grip);
    if (fam === 'hybride') { const evf = mesh(rb(0.045, 0.028, Dp * 0.9), body); evf.position.set(-0.01, H / 2 + 0.012, -0.002); g.add(evf); }
    if (fam === 'cinema') { for (let i = 0; i < 6; i++) { const fin = mesh(new THREE.BoxGeometry(0.003, 0.05, Dp * 0.7), mat(0x0b0c0e)); fin.position.set(-W / 2 - 0.0015, 0, -0.01 + 0); fin.position.y = -0.02 + i * 0.008; fin.scale.y = 0.12; g.add(fin); } }
    const mountR = 0.029;
    const mount = mesh(new THREE.CylinderGeometry(mountR + 0.004, mountR + 0.004, 0.006, 48), mat(0x9aa3aa, { metalness: 0.9, roughness: 0.25 })); mount.rotation.x = Math.PI / 2; mount.position.set(-0.01, -0.002, Dp / 2 + 0.003); g.add(mount);
    const lens = mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.07, 48), mat(0x0e0f11, { roughness: 0.4 })); lens.rotation.x = Math.PI / 2; lens.position.set(-0.01, -0.002, Dp / 2 + 0.04); g.add(lens);
    for (let i = 0; i < 2; i++) { const ring = mesh(new THREE.CylinderGeometry(0.0335, 0.0335, 0.014, 48), mat(0x1c1f22, { roughness: 0.95 })); ring.rotation.x = Math.PI / 2; ring.position.set(-0.01, -0.002, Dp / 2 + 0.025 + i * 0.03); g.add(ring); }
    const glass = mesh(new THREE.CircleGeometry(0.026, 48), new THREE.MeshPhysicalMaterial({ color: 0x223a4a, roughness: 0, metalness: 0.5, clearcoat: 1 })); glass.position.set(-0.01, -0.002, Dp / 2 + 0.0755); g.add(glass);
    const screen = mesh(new THREE.PlaneGeometry(W * 0.62, H * 0.72), new THREE.MeshStandardMaterial({ color: 0x05080a, emissive: 0x0e3b40, emissiveIntensity: 0.6, roughness: 0.2 })); screen.position.set(-0.012, -0.003, -Dp / 2 - 0.001); screen.rotation.y = Math.PI; g.add(screen);
    // étiquette du modèle
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const cx = cv.getContext('2d');
    cx.fillStyle = '#ffffff'; cx.font = '600 54px Archivo, sans-serif'; cx.textAlign = 'center'; cx.fillText(`${camera.brand.toUpperCase()}`, 256, 64);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.011), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
    lab.position.set(-0.01, H / 2 - 0.009 + (fam === 'hybride' ? 0.026 : 0), Dp / 2 + 0.0005 + (fam === 'hybride' ? -0.001 : 0)); g.add(lab);
    // points interactifs
    this.hot = [];
    const spots = [
      ['mode', [-W / 2 + 0.025, H / 2 + 0.006, 0]], ['rec', [W / 2 - 0.028, H / 2 + 0.004, 0.012]], ['dialF', [W / 2 - 0.015, H / 2 + 0.004, 0.02]],
      ['fn', [0.025, 0.012, -Dp / 2 - 0.004]], ['menu', [-0.045, H / 2 - 0.012, -Dp / 2 - 0.004]], ['c', [W / 2 - 0.03, 0.022, -Dp / 2 - 0.004]], ['audio', [-W / 2 - 0.004, 0.01, 0.0]],
    ];
    for (const [key, pos] of spots) {
      if (key === 'mode' || key === 'dialF') { const d = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 24), mat(0x2a2e33, { metalness: 0.5 })); d.position.set(pos[0], H / 2 + 0.004, pos[2]); g.add(d); }
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 16, 12), new THREE.MeshBasicMaterial({ color: key === 'rec' ? 0xe0453f : 0x0e9f9a, depthTest: false, transparent: true, opacity: 0.95 })); s.renderOrder = 10;
      s.position.set(...pos); s.userData.key = key; g.add(s); this.hot.push(s);
    }
    this.group = g;
    const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
    r.domElement.addEventListener('pointerdown', (e) => {
      const b = r.domElement.getBoundingClientRect(); nd.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(nd, this.cam); const h = ray.intersectObjects(this.hot);
      this.controls.autoRotate = false;
      if (h.length) onHotspot && onHotspot(h[0].object.userData.key);
    });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    const loop = () => { if (this.disposed) return; requestAnimationFrame(loop); const t = performance.now() / 300; this.hot.forEach((h, i) => h.scale.setScalar(1 + Math.sin(t + i) * 0.25)); this.controls.update(); r.render(this.scene, this.cam); };
    loop();
  }
  highlight(key) { this.hot.forEach((h) => h.material.color.set(h.userData.key === key ? 0xffffff : h.userData.key === 'rec' ? 0xff3b3b : 0x2ee6d6)); }
  resize() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  dispose() { this.disposed = true; this.ro.disconnect(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

export { THREE };
