# REC STUDIO — application installable

Ce dossier est l'application complète, prête à être mise en ligne. Une fois hébergée, elle s'installe comme une vraie application sur :

- **iPhone / iPad** (Safari › Partager › « Sur l'écran d'accueil »)
- **Android** (Chrome › « Installer l'application »)
- **Windows, Mac, Linux** (Chrome ou Edge › icône d'installation dans la barre d'adresse ; Mac Safari › Fichier › « Ajouter au Dock »)

Elle s'ouvre en plein écran avec son icône, fonctionne hors connexion après la première ouverture et **se met à jour toute seule** quand vous publiez une nouvelle version.

## 1. Mettre l'application en ligne (une seule fois, gratuit)

L'application doit être servie en **https** pour être installable. Trois solutions gratuites, au choix :

### Option A — GitHub Pages (recommandée, adresse stable)
1. Créez un compte sur github.com si besoin, puis un dépôt nommé par exemple `realite-image`.
2. Dans le dépôt : **Add file › Upload files**, glissez **tout le contenu** de ce dossier (pas le dossier lui-même), puis **Commit changes**.
3. **Settings › Pages** : Source = « Deploy from a branch », Branch = `main` / `(root)`, **Save**.
4. Après une minute, l'adresse s'affiche : `https://VOTRE-NOM.github.io/realite-image/`.

### Option B — Netlify
1. Créez un compte gratuit sur netlify.com.
2. Ouvrez **app.netlify.com/drop** et glissez ce dossier.
3. Netlify donne une adresse `https://….netlify.app` (modifiable dans les réglages du site).

### Option C — Cloudflare Pages
**Workers & Pages › Create › Pages › Upload assets**, glissez ce dossier, publiez.

## 2. Le QR code

Ouvrez l'application en ligne, menu **Installer l'application** : le QR code de votre adresse s'affiche automatiquement. Imprimez-le ou partagez-le : chaque personne qui le scanne peut installer l'application.

## 3. Publier une mise à jour

1. Remplacez les fichiers en ligne par ceux de la nouvelle version (GitHub : re-téléversez les fichiers ; Netlify / Cloudflare : nouveau dépôt du dossier).
2. Le fichier `sw.js` contient un numéro de version qui change à chaque construction. À leur prochaine ouverture, les applications installées téléchargent la nouvelle version en arrière-plan et affichent « Une nouvelle version est disponible › Mettre à jour ».

## 4. Bon à savoir

- **Assistant IA** : la compréhension de phrases libres et les résumés rédigés par l'IA fonctionnent dans la version hébergée par Claude. Hors de Claude, l'assistant utilise son moteur de calcul intégré (mêmes objectifs, réglages, lumières et micros calculés).
- **Données** : la progression et les réglages sont enregistrés sur l'appareil (pas de compte pour l'instant).
- **Stores (App Store / Google Play)** : cette application web installable n'a pas besoin des stores. Une publication sur les stores est possible plus tard en l'enveloppant (Capacitor pour iOS/Android, Trusted Web Activity pour Google Play) ; elle demande des comptes développeur Apple (99 $/an) et Google (25 $ une fois).
- **Tester sur votre ordinateur** : dans ce dossier, lancez `python3 -m http.server 8080` puis ouvrez `http://localhost:8080`.
