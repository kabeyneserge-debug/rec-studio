// Calculs optiques partagés (aucune dépendance)
import { SENSORS } from './data.js';

const DEG = 180 / Math.PI;

/** Largeur de capteur effective (mm) en vidéo 16:9 pour un boîtier, un mode et un objectif */
export function effectiveSensor(camera, modeCrop = 1, lens = null) {
  const s = SENSORS[camera.sensor];
  let w = s.w;
  let extra = 1;
  // Objectif APS-C sur boîtier plein format : recadrage APS-C automatique
  if (lens && lens.format === 'APS-C' && camera.sensor === 'FF') {
    extra = camera.mount === 'Canon RF' ? 1.6 : 1.5;
  }
  w = w / (modeCrop * extra);
  const crop = 36 / w; // facteur total par rapport au 24×36 (largeur 36 mm)
  return { w, h: w * 9 / 16, crop, apsMode: extra > 1 };
}

export const hfov = (w, f) => 2 * Math.atan(w / (2 * f)) * DEG;
export const vfov16x9 = (w, f) => 2 * Math.atan((w * 9 / 16) / (2 * f)) * DEG;

/** Profondeur de champ. f en mm, s en m, coc en mm. Retourne near/far en m. */
export function dof(fmm, N, s, cocmm) {
  const f = fmm / 1000, c = cocmm / 1000;
  const H = (f * f) / (N * c) + f;
  const near = (s * (H - f)) / (H + s - 2 * f);
  const far = s >= H ? Infinity : (s * (H - f)) / (H - s);
  return { near, far, H, total: far - near };
}

/** Diamètre du flou d'arrière-plan sur le capteur (mm) pour un fond à B m, sujet à s m */
export function blurDisk(fmm, N, s, B) {
  const f = fmm / 1000;
  return ((f * f) / (N * (s - f))) * (Math.abs(B - s) / B) * 1000;
}

/** Hauteur visible (m) à la distance d pour une hauteur de capteur h (mm) et focale f */
export const visibleHeight = (hmm, f, d) => (hmm / f) * d;
export const visibleWidth = (wmm, f, d) => (wmm / f) * d;

/** Taille de plan (conventions françaises) d'après la hauteur visible d'un sujet debout */
export function shotName(visH) {
  if (visH > 3.2) return 'Plan large / d\'ensemble';
  if (visH > 1.95) return 'Plan moyen (en pied)';
  if (visH > 1.25) return 'Plan américain (mi-cuisses)';
  if (visH > 0.75) return 'Plan taille / poitrine';
  if (visH > 0.34) return 'Gros plan (visage)';
  return 'Très gros plan (détail)';
}

export const fmt = (n, d = 1) => (Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '∞');
export const fmtM = (m) => (Number.isFinite(m) ? (m < 1 ? `${fmt(m * 100, 0)} cm` : `${fmt(m, 2)} m`) : '∞');

/** Lentilles compatibles avec la monture et couvrant (au moins partiellement) une plage de focales réelles */
export function compatibleLenses(LENSES, camera) {
  return LENSES.filter((l) => l.mount === camera.mount);
}

export function lensWarning(camera, lens) {
  if (lens.mount !== camera.mount) return 'Monture incompatible';
  if (lens.format === 'APS-C' && camera.sensor === 'FF') return 'Objectif APS-C : le boîtier passe en recadrage APS-C (moins de pixels, champ plus serré).';
  if (lens.format === 'APS-C' && camera.sensor === 'S35 C70') return 'Couverture du capteur Super 35 à vérifier (vignettage possible).';
  return null;
}
