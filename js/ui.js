// Utilitaires d'interface, état global et icônes
import { CAMERAS, LENSES } from './data.js';

const KEY = 'drli-state-v1';
const defaults = { level: 'Débutant', camId: 'sony-a6700', lensId: 'sig-1850e', progress: {}, recent: [], checks: {} };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
export const state = { ...defaults, ...saved };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* stockage indisponible : l'état reste en mémoire */ } }

export const currentCamera = () => CAMERAS.find((c) => c.id === state.camId) || CAMERAS[0];
export const currentLens = () => {
  const cam = currentCamera();
  let l = LENSES.find((x) => x.id === state.lensId);
  if (!l || l.mount !== cam.mount) { l = LENSES.find((x) => x.mount === cam.mount && x.fmin <= 24 && x.fmax >= 35) || LENSES.find((x) => x.mount === cam.mount); state.lensId = l.id; }
  return l;
};
export function setCamera(id) { state.camId = id; currentLens(); save(); document.dispatchEvent(new CustomEvent('gear')); }
export function setLens(id) { state.lensId = id; save(); document.dispatchEvent(new CustomEvent('gear')); }

export function pushRecent(item) {
  state.recent = [item, ...state.recent.filter((r) => r.href !== item.href)].slice(0, 6); save();
}

export const APP_VERSION = '1.0.0';
export const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
export const THEMES = [
  { id: 'couleurs', name: 'Couleurs', desc: 'Vif et chaleureux (par défaut)', sw: ['#20224a', '#ff7f7f', '#c58cff'] },
  { id: 'ardoise', name: 'Ardoise', desc: 'Bleu ardoise doux, contrasté', sw: ['#223040', '#2b3b4d', '#45d6c5'] },
  { id: 'sable', name: 'Sable', desc: 'Beige chaleureux', sw: ['#e8ddcc', '#f4ece0', '#0f8f8a'] },
  { id: 'nuit', name: 'Nuit', desc: 'Sombre, style studio', sw: ['#0b0f13', '#141b21', '#2ee6d6'] },
  { id: 'clair', name: 'Clair', desc: 'Blanc lumineux', sw: ['#f6f3ee', '#ffffff', '#0e9f9a'] },
];
export function applyTheme(id) {
  state.theme = id; save();
  document.documentElement.dataset.theme = id;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssVar('--bg2');
  document.dispatchEvent(new CustomEvent('theme'));
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function toast(msg) {
  let t = $('#toast'); if (!t) { t = h('<div id="toast" class="toast"></div>'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
}

/** Curseur avec libellé et valeur formatée */
export function slider({ label, min, max, step = 1, value, fmt = (v) => v, onInput, hint = '' }) {
  const el = h(`<label class="field slider"><span class="fl"><span>${esc(label)}</span><b></b></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}">${hint ? `<small>${esc(hint)}</small>` : ''}</label>`);
  const inp = el.querySelector('input'), out = el.querySelector('b');
  const upd = () => { out.textContent = fmt(+inp.value); };
  inp.addEventListener('input', () => { upd(); onInput && onInput(+inp.value); });
  upd();
  el.set = (v) => { inp.value = v; upd(); };
  el.input = inp;
  return el;
}
/** Groupe de boutons à choix unique */
export function segmented(options, value, onChange, cls = '') {
  const el = h(`<div class="seg ${cls}" role="group"></div>`);
  for (const o of options) {
    const b = h(`<button type="button" class="${o.id === value ? 'on' : ''}" ${o.disabled ? 'disabled' : ''} title="${esc(o.title || '')}">${o.icon ? icon(o.icon) : ''}<span>${esc(o.label)}</span></button>`);
    b.addEventListener('click', () => { $$('button', el).forEach((x) => x.classList.remove('on')); b.classList.add('on'); onChange(o.id); });
    el.appendChild(b);
  }
  el.set = (v) => $$('button', el).forEach((x, i) => x.classList.toggle('on', options[i].id === v));
  return el;
}
export function selectEl(label, options, value, onChange) {
  const el = h(`<label class="field"><span class="fl"><span>${esc(label)}</span></span><select></select></label>`);
  const s = el.querySelector('select');
  for (const o of options) {
    if (o.group) { const g = document.createElement('optgroup'); g.label = o.group; for (const x of o.items) g.appendChild(new Option(x.label, x.id, false, x.id === value)); s.appendChild(g); }
    else s.appendChild(new Option(o.label, o.id, false, o.id === value));
  }
  s.addEventListener('change', () => onChange(s.value));
  el.select = s;
  return el;
}
export function toggle(label, value, onChange) {
  const el = h(`<label class="tog"><input type="checkbox" ${value ? 'checked' : ''}><i></i><span>${esc(label)}</span></label>`);
  el.querySelector('input').addEventListener('change', (e) => onChange(e.target.checked));
  return el;
}

export const soon = (txt = 'À venir') => `<span class="badge soon">${esc(txt)}</span>`;

// ------------------------------------------------------------------ icônes (traits 1.6)
const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  learn: '<path d="M2 8l10-5 10 5-10 5z"/><path d="M6 10v5c3 3 9 3 12 0v-5"/>',
  camera: '<rect x="2" y="7" width="20" height="13" rx="2"/><path d="M8 7l2-3h4l2 3"/><circle cx="12" cy="13.5" r="4"/>',
  lens: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M20.5 9.5l-4.8 1.3M17 19.5l-3-4M7 19.5l3-4M3.5 9.5l4.8 1.3"/>',
  light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/>',
  frame: '<path d="M3 8V4h4M21 8V4h-4M3 16v4h4M21 16v4h-4"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18" opacity=".45"/>',
  edit: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M7 5v5M12 5v5M17 5v5M6 14h5M6 16.5h9"/>',
  clap: '<path d="M3 10h18v10H3z"/><path d="M3 10l2-6 16 2-1.5 4"/><path d="M8 4.6l-1 5M13 5.2l-1 4.8M18 5.8l-1 4.2"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  prev: '<path d="M6 4v16M19 4l-10 8 10 8z"/>', next: '<path d="M18 4v16M5 4l10 8-10 8z"/>', restart: '<path d="M4 4v6h6"/><path d="M4.5 15a8 8 0 1 0 1.5-8.5L4 10"/>',
  top: '<rect x="4" y="4" width="16" height="16" rx="1"/><circle cx="12" cy="12" r="2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/>',
  side: '<path d="M3 20h18"/><rect x="6" y="9" width="5" height="11"/><circle cx="16" cy="11" r="2"/><path d="M16 13v7"/>',
  orbit: '<ellipse cx="12" cy="12" rx="10" ry="4"/><circle cx="12" cy="12" r="3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/>', minus: '<path d="M5 12h14"/>', rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>', wand: '<path d="M4 20L15 9M14 4v3M19 9h-3M17.5 5.5l-2 2M7 4l.7 1.6L9.3 6.3 7.7 7 7 8.6 6.3 7 4.7 6.3l1.6-.7z"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  dof: '<path d="M2 12h20"/><path d="M8 7v10M16 7v10" /><circle cx="12" cy="12" r="2"/>',
  pip: '<rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="12" width="8" height="6" rx="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  wave: '<path d="M2 12h3l2-6 3 12 3-15 3 18 2-9h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 12a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 17v2M19 17v2"/>',
  person: '<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 11h8M12 15l-3 6M12 15l3 6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.5M4 12h.5M4 18h.5"/>',
  spark: '<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2m1-5 2 2m1-5 2 2"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
};
export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

export const LOGO = `<svg class="logo-mark" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#0b0b0c"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#ffffff" stroke-opacity=".14"/>
<g transform="translate(3.6 4) scale(.2)" fill="#ffffff"><rect x="40" y="52" width="88" height="22"/><rect x="40" y="52" width="22" height="96"/><rect x="40" y="126" width="88" height="22"/><path d="M134 80L174 60V140L134 120Z"/></g><rect class="rec" x="19.8" y="22.2" width="3.6" height="3.6" fill="#ff3b30"/></svg>`;
export const MARK = (fg = '#ffffff', dot = '#ff3b30') => `<svg class="cmark" viewBox="36 48 142 104" aria-hidden="true"><g fill="${fg}"><rect x="40" y="52" width="88" height="22"/><rect x="40" y="52" width="22" height="96"/><rect x="40" y="126" width="88" height="22"/><path d="M134 80L174 60V140L134 120Z"/></g><rect x="81" y="91" width="18" height="18" fill="${dot}"/></svg>`;
