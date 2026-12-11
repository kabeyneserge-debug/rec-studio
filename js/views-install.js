// Installer l'application (téléphone, tablette, ordinateur) + QR code + mises à jour
import { h, $, esc, icon, toast, APP_VERSION } from './ui.js';

// Lien de la version hébergée dans Claude (toujours à jour à chaque publication)
export const ARTIFACT_URL = 'https://claude.ai/artifact/7C83ozyU35tHodckPFXquT';

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; document.dispatchEvent(new CustomEvent('installable')); });

const isStandaloneBuild = () => window.DRLI_BUILD === 'pwa';
const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
function platform() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh/.test(ua)) return /Safari/.test(ua) && !/Chrome|Edg/.test(ua) ? 'mac-safari' : 'desktop';
  return 'desktop';
}
export function appUrl() {
  if (isStandaloneBuild()) return window.DRLI_APP_URL || (location.origin + location.pathname);
  return ARTIFACT_URL;
}
function qrSvg(text, px = 220) {
  if (typeof window.qrcode !== 'function') return null;
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), cell = px / (n + 8);
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${((c + 4) * cell).toFixed(2)} ${((r + 4) * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`;
  return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" role="img" aria-label="QR code"><rect width="${px}" height="${px}" rx="14" fill="#fff"/><path d="${d}" fill="#14202b"/></svg>`;
}

export function viewInstall(root, ctx) {
  const url = appUrl(), pf = platform(), pwa = isStandaloneBuild();
  root.innerHTML = `<div class="page">
    <span class="eyebrow">Application</span>
    <h2 class="disp" style="font-size:clamp(26px,3.4vw,36px)">Installer REC STUDIO</h2>
    <p style="max-width:760px">Une seule application pour iPhone, Android, tablette, Windows, Mac et Linux. Elle s'ouvre en plein écran comme une application classique, avec son icône, et se met à jour toute seule à chaque nouvelle version.</p>
    <div class="install-grid">
      <div class="card qr-card"><h3>${icon('camera')} Scannez avec votre téléphone</h3><div class="qr" id="qr"></div><p class="mono" style="word-break:break-all;font-size:12px;margin:8px 0 0">${esc(url)}</p>
        <div class="row" style="margin-top:10px"><button class="btn sm" id="copy">${icon('list')}Copier le lien</button></div>
        ${pwa ? '' : `<p style="font-size:12.5px;margin-top:10px">${icon('info')} Ce lien ouvre la version hébergée dans Claude : elle est mise à jour à chaque nouvelle publication. Pour qu'une autre personne l'ouvre, partagez d'abord l'application depuis sa page sur claude.ai.</p>`}</div>
      <div class="card"><h3>${icon('download')} Sur cet appareil</h3><div id="here"></div></div>
    </div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>📱 iPhone et iPad</h3><ol class="howto"><li><b>Ouvrez le lien dans Safari</b><span>Scannez le QR code avec l'appareil photo.</span></li><li><b>Touchez « Partager »</b><span>Le carré avec une flèche vers le haut.</span></li><li><b>« Sur l'écran d'accueil »</b><span>L'icône de l'application apparaît avec vos autres apps.</span></li></ol></div>
      <div class="card"><h3>🤖 Android</h3><ol class="howto"><li><b>Ouvrez le lien dans Chrome</b><span>Scannez le QR code.</span></li><li><b>Touchez « Installer l'application »</b><span>Ou menu ⋮ › « Ajouter à l'écran d'accueil ».</span></li><li><b>Confirmez</b><span>L'application s'ouvre ensuite en plein écran.</span></li></ol></div>
      <div class="card"><h3>💻 Windows, Mac, Linux</h3><ol class="howto"><li><b>Ouvrez le lien dans Chrome ou Edge</b><span>Sur Mac, Safari fonctionne aussi.</span></li><li><b>Cliquez sur l'icône d'installation</b><span>À droite de la barre d'adresse (Safari : Fichier › « Ajouter au Dock »).</span></li><li><b>Lancez-la depuis le menu Démarrer ou le Dock</b><span>Comme un logiciel classique.</span></li></ol></div>
    </div>
    <div class="card" style="margin-top:14px"><h3>${icon('restart')} Mises à jour</h3>
      <p>Version installée : <b class="mono">${APP_VERSION}</b>. ${pwa ? 'À chaque ouverture, l\'application vérifie s\'il existe une nouvelle version, la télécharge en arrière-plan et vous propose de l\'appliquer en un geste. Elle fonctionne aussi hors connexion après la première ouverture.' : 'La version Claude est toujours la dernière publiée : rechargez la page pour l\'obtenir.'}</p>
      ${pwa ? `<button class="btn sm" id="upd">${icon('restart')}Rechercher une mise à jour</button>` : ''}
      <p style="font-size:12.5px;margin-top:10px">${icon('info')} L'assistant IA (compréhension de phrases, résumés) fonctionne dans la version hébergée par Claude. La version installée hors de Claude utilise le moteur de calcul intégré, qui produit les mêmes configurations.</p></div>
  </div>`;
  const svg = qrSvg(url);
  $('#qr', root).innerHTML = svg || '<p>QR code indisponible hors connexion.</p>';
  if (!svg) setTimeout(() => { const s2 = qrSvg(url); if (s2) $('#qr', root).innerHTML = s2; }, 1500);
  $('#copy', root).onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (e) { toast('Copie impossible : sélectionnez le lien ci-dessus.'); } };
  const here = $('#here', root);
  const renderHere = () => {
    if (isInstalled()) { here.innerHTML = `<div class="note">${icon('check')}<div>L'application est installée et ouverte en mode application.</div></div>`; return; }
    if (deferredPrompt) {
      here.innerHTML = `<p>Votre navigateur permet l'installation directe.</p><button class="btn pri" id="inst">${icon('download')}Installer l'application</button>`;
      $('#inst', here).onclick = async () => { deferredPrompt.prompt(); const r = await deferredPrompt.userChoice; deferredPrompt = null; toast(r.outcome === 'accepted' ? 'Installation lancée.' : 'Installation annulée.'); renderHere(); };
      return;
    }
    const tips = { ios: 'Dans Safari : Partager › « Sur l\'écran d\'accueil ».', android: 'Dans Chrome : menu ⋮ › « Installer l\'application ».', 'mac-safari': 'Dans Safari : Fichier › « Ajouter au Dock ».', desktop: 'Dans Chrome ou Edge : icône d\'installation dans la barre d\'adresse.' };
    here.innerHTML = pwa ? `<p>${esc(tips[pf])}</p>` : `<p>Vous êtes dans la version Claude. Ouvrez le lien du QR code sur votre téléphone, puis :</p><p><b>${esc(tips[pf])}</b></p><p style="font-size:12.5px">Le raccourci ouvre l'application hébergée par Claude, toujours à jour. Pour une application autonome qui fonctionne aussi hors connexion, utilisez le paquet d'installation fourni (dossier à héberger).</p>`;
  };
  renderHere();
  document.addEventListener('installable', renderHere);
  ctx.onCleanup(() => document.removeEventListener('installable', renderHere));
  const u = $('#upd', root);
  if (u) u.onclick = async () => { try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) { await reg.update(); toast(reg.installing || reg.waiting ? 'Nouvelle version en cours de téléchargement…' : 'Vous avez la dernière version.'); } else toast('Service de mise à jour indisponible.'); } catch (e) { toast('Vérification impossible hors connexion.'); } };
  ctx.setTitle('Installer l\'application', `Version ${APP_VERSION}`);
}

/** Enregistrement du service de mise à jour (version installable uniquement) */
export function registerUpdates() {
  if (!isStandaloneBuild() || !('serviceWorker' in navigator)) return;
  try {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      const ask = (w) => {
        const bar = h(`<div class="update-bar">${icon('restart')}<span>Une nouvelle version est disponible.</span><button class="btn sm pri">Mettre à jour</button></div>`);
        bar.querySelector('button').onclick = () => w.postMessage('skipWaiting');
        document.body.appendChild(bar);
      };
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  } catch (e) { /* navigateur sans service worker */ }
}
