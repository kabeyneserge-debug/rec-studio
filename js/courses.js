// Formations : chaque cours suit la même structure pédagogique en 7 étapes.
// scene : type d'animation 3D intégrée au cours (voir app.js → mountCourseScene)

export const COURSES = [
  {
    id: 'exposition', title: 'Le triangle d\'exposition', module: 'image', level: 'Débutant', minutes: 15, scene: 'iris',
    simple: 'Trois réglages décident de la luminosité de votre image : l\'ouverture (la taille du trou dans l\'objectif), la vitesse d\'obturation (le temps pendant lequel chaque image capte la lumière) et l\'ISO (l\'amplification du signal). En vidéo, on fixe d\'abord la vitesse, puis on règle l\'ouverture, et on ajuste l\'ISO en dernier.',
    technical: 'Chaque « diaphragme » (stop) double ou divise par deux la lumière. Les ouvertures suivent une progression en √2 : f/1.4, f/2, f/2.8, f/4, f/5.6, f/8. En vidéo, la règle des 180° fixe la vitesse à environ 1/(2 × cadence) : 1/50 s à 25 i/s, 1/60 s à 30 i/s, 1/100 s à 50 i/s. Elle donne un flou de mouvement naturel. L\'ISO amplifie le signal après le capteur : plus il est élevé, plus le bruit devient visible. Sur les boîtiers à double ISO de base (FX3, FX30), les deux valeurs natives offrent un bruit faible. En extérieur, un filtre ND permet de garder la vitesse et l\'ouverture voulues.',
    example: 'Face caméra à 25 i/s dans un salon : 1/50 s, f/2.8, puis ISO réglé jusqu\'à ce que le visage soit correctement exposé, entre 400 et 1 600 selon la lumière.',
    situation: 'Vous tournez en extérieur à midi à f/1.8 pour flouter le fond. L\'image est blanche, même à ISO 100. Que faire sans toucher à l\'ouverture ni à la vitesse ? → Ajouter un filtre ND (densité neutre) variable.',
    exercise: [
      { q: 'Vous filmez en 25 i/s. Quelle vitesse d\'obturation respecte la règle des 180° ?', options: ['1/25 s', '1/50 s', '1/200 s', '1/1000 s'], answer: 1, explain: '1/(2 × 25) = 1/50 s.' },
      { q: 'Passer de f/2.8 à f/4, c\'est…', options: ['Doubler la lumière', 'Diviser la lumière par deux', 'Ne rien changer'], answer: 1, explain: 'Un diaphragme de plus fermé = deux fois moins de lumière.' },
      { q: 'Quel réglage ajoute le plus de bruit numérique ?', options: ['Une grande ouverture', 'Une vitesse lente', 'Un ISO élevé'], answer: 2, explain: 'L\'ISO amplifie le signal, et le bruit avec lui.' },
    ],
    checklist: ['Cadence choisie (25 ou 50 i/s en Europe)', 'Vitesse = 1/(2 × cadence)', 'Ouverture choisie selon le flou voulu', 'ISO ajusté en dernier', 'Zébras activés à 95–100 % (70 % pour la peau en Standard)', 'Filtre ND prêt pour l\'extérieur'],
  },
  {
    id: 'focales', title: 'Choisir sa focale et comprendre le capteur', module: 'objectifs', level: 'Débutant', minutes: 18, scene: 'framing',
    simple: 'La focale (en mm) décide de ce que vous voyez : petite focale = large champ, grande focale = champ serré. Sur un petit capteur (APS-C), l\'image est plus serrée que sur un plein format avec le même objectif.',
    technical: 'Le champ horizontal vaut 2·arctan(largeur capteur / 2f). Sur APS-C Sony (23,5 mm), un 16 mm cadre comme un 24 mm plein format (facteur 1,5). Sur Canon APS-C, c\'est un facteur 1,6. Certains modes vidéo recadrent en plus : par exemple 4K 60p en Super 35 sur A7 IV (≈ 1,5×) ou 4K 120p sur A6700 (≈ 1,58×). La perspective, elle, ne dépend que de la distance caméra–sujet : une courte focale près du visage déforme le nez, une longue focale de loin aplatit les plans. La profondeur de champ dépend de la focale, de l\'ouverture, de la distance et de la taille du capteur.',
    example: 'Sony ZV-E10 en 4K 30p : le recadrage de 1,23× s\'ajoute à celui de l\'APS-C. Un 16 mm se comporte alors comme ≈ 29,5 mm plein format.',
    situation: 'Petite chambre, 1,2 m de recul, Canon R50. Le 18-45 mm du kit à 18 mm donne ≈ 29 mm éq. : le cadrage est serré. Un 10-18 mm réglé vers 14–16 mm (≈ 22–26 mm éq.) offre un plan poitrine confortable.',
    exercise: [
      { q: 'Un 35 mm sur APS-C Sony équivaut en champ à…', options: ['≈ 23 mm', '≈ 35 mm', '≈ 52 mm', '≈ 70 mm'], answer: 2, explain: '35 × 1,5 = 52,5 mm.' },
      { q: 'Qu\'est-ce qui déforme un visage filmé en gros plan ?', options: ['La focale en elle-même', 'La distance trop courte entre caméra et visage', 'Le capteur'], answer: 1, explain: 'La perspective dépend de la distance. On utilise une courte focale de près, d\'où la déformation.' },
      { q: 'Le mode 4K 60p d\'un A7 IV…', options: ['Élargit le champ', 'Recadre l\'image (Super 35)', 'Ne change rien'], answer: 1, explain: 'Il passe en mode Super 35, avec un recadrage d\'environ 1,5×.' },
    ],
    checklist: ['Je connais le facteur de recadrage de mon capteur', 'Je vérifie le recadrage du mode vidéo utilisé', 'Je mesure mon recul disponible', 'Je choisis la focale réelle d\'après l\'équivalent visé', 'Je teste le cadrage avant de lancer la prise'],
  },
  {
    id: 'trois-points', title: 'L\'éclairage trois points', module: 'eclairage', level: 'Intermédiaire', minutes: 20, scene: 'light',
    simple: 'Trois lampes, trois rôles. La key light éclaire le visage, la fill light adoucit les ombres et la backlight détache le sujet du fond.',
    technical: 'Key à 30–45° de l\'axe caméra, légèrement au-dessus des yeux (ombre du nez vers la commissure des lèvres). Rapport key/fill : 2:1 (1 stop) pour un rendu doux, 4:1 (2 stops) pour un rendu plus contrasté. Plus une source est grande par rapport au sujet et proche de lui, plus elle est douce : une softbox de 60 cm à 1 m est plus douce que la même à 3 m. L\'intensité suit la loi de l\'inverse du carré : doubler la distance divise la lumière par quatre. Températures : 5 600 K (jour) ou 3 200 K (tungstène). Ne mélangez pas les deux sans intention.',
    example: 'Podcast dans un bureau de 4 × 3,5 m : softbox de 60 cm à 45° et à 1,2 m, panneau LED en fill à 30 % de l\'autre côté, petit tube LED derrière à 2 m de haut.',
    situation: 'Les lunettes de votre invité reflètent la softbox. → Montez la key et décalez-la plus sur le côté, ou inclinez légèrement les branches des lunettes vers le haut.',
    exercise: [
      { q: 'Pour adoucir une source, il faut…', options: ['L\'éloigner', 'La rapprocher et/ou l\'agrandir', 'Monter la température de couleur'], answer: 1, explain: 'La douceur dépend de la taille apparente de la source vue par le sujet.' },
      { q: 'Doubler la distance d\'une lampe au sujet divise la lumière reçue par…', options: ['2', '4', '8'], answer: 1, explain: 'Loi de l\'inverse du carré : (2)² = 4.' },
      { q: 'Le rôle de la backlight est de…', options: ['Éclairer le fond', 'Détacher le sujet du fond', 'Remplacer la fill'], answer: 1, explain: 'Elle dessine un liseré sur la tête et les épaules.' },
    ],
    checklist: ['Key à 30–45° et au-dessus des yeux', 'Fill réglée (rapport 2:1 à 4:1)', 'Backlight hors champ, pas de flare dans l\'objectif', 'Toutes les sources à la même température', 'Balance des blancs réglée manuellement (pas en auto)', 'Vérification des reflets dans les lunettes'],
  },
  {
    id: 'son', title: 'Enregistrer un son propre', module: 'son', level: 'Débutant', minutes: 16, scene: 'audio',
    simple: 'Un bon son, c\'est un micro proche de la bouche, un niveau ni trop faible ni trop fort, et un contrôle au casque. Le spectateur pardonne une image moyenne, pas un son mauvais.',
    technical: 'Le niveau se mesure en dBFS (0 dBFS = maximum numérique). Visez des pics de voix entre −12 et −6 dBFS : au-delà de 0, la saturation est définitive (sauf enregistreur 32 bits flottants). Réglez le gain au préampli le plus propre : souvent celui du récepteur ou de l\'enregistreur, avec le niveau caméra assez bas. Un micro-cravate se place à 15–20 cm sous le menton, du côté où la personne tourne la tête. Le micro canon se place sur perche, 30–60 cm au-dessus et en avant de la bouche, juste hors cadre. Les bruits parasites classiques : frottement de vêtements, réfrigérateur, ventilation, réverbération des pièces vides.',
    example: 'Interview au DJI Mic 2 sur Sony A7 IV : émetteur clipsé au col, récepteur dans la griffe, câble jack 3,5 mm vers l\'entrée MIC, niveau d\'enregistrement caméra baissé, gain du récepteur ajusté, casque branché sur la caméra.',
    situation: 'Votre son « crache » sur les éclats de rire. → Baissez le gain jusqu\'à ce que les rires plafonnent vers −6 dBFS. Activez la piste de sécurité à −6 dB si le système en propose une, ou enregistrez en 32 bits flottants.',
    exercise: [
      { q: 'Quelle plage de niveau viser pour les pics de voix ?', options: ['−40 à −30 dBFS', '−12 à −6 dBFS', '0 à +3 dBFS'], answer: 1, explain: 'Assez fort pour éviter le bruit, assez de marge pour éviter la saturation.' },
      { q: 'Où placer un micro-cravate ?', options: ['Sur la ceinture', 'Sur le sternum, 15–20 cm sous le menton', 'Au col, collé au menton'], answer: 1, explain: 'Assez proche de la bouche, sans souffle ni frottement du menton.' },
      { q: 'Votre caméra n\'a pas de prise casque (ZV-E10). La meilleure solution :', options: ['Ne rien contrôler', 'Contrôler au casque sur le récepteur sans fil ou sur un enregistreur', 'Monter le gain au maximum'], answer: 1, explain: 'Beaucoup de récepteurs et d\'enregistreurs ont une sortie casque.' },
    ],
    checklist: ['Batteries des émetteurs/récepteurs chargées', 'Micro proche de la bouche', 'Bonnette en extérieur', 'Pics à −12 / −6 dBFS', 'Casque branché et écoute active', '10 s de « silence de la pièce » enregistrées', 'Clap de synchronisation si son séparé'],
  },
  {
    id: 'cadrage', title: 'Valeurs de plan et angles de prise de vue', module: 'cadrage', level: 'Débutant', minutes: 14, scene: 'framing',
    simple: 'Chaque taille de plan raconte quelque chose : le plan large montre le lieu, le plan américain l\'action, le gros plan l\'émotion. La hauteur de la caméra change la perception du personnage.',
    technical: 'Plan large : le décor domine. Plan moyen : personnage en pied. Plan américain : coupé à mi-cuisses. Plan taille / poitrine : face caméra classique. Gros plan : visage. Très gros plan : détail (yeux, mains). La règle des tiers place les yeux sur la ligne supérieure, et on laisse de l\'air dans la direction du regard. Plongée (caméra haute) : sujet diminué. Contre-plongée (caméra basse) : sujet valorisé, imposant. Caméra à hauteur des yeux : neutralité. Mouvements : travelling (déplacement de la caméra), panoramique (rotation sur l\'axe), dolly zoom (travelling + zoom inverse).',
    example: 'Vidéo YouTube : plan poitrine à hauteur des yeux pour le discours, gros plan pour l\'insistance, plan large d\'ouverture pour situer le décor.',
    situation: 'Votre face caméra semble « écrasé ». → La caméra est sans doute trop basse ou le cadrage trop serré au-dessus de la tête. Montez l\'objectif à hauteur des yeux et placez les yeux sur le tiers supérieur.',
    exercise: [
      { q: 'Un plan coupé à mi-cuisses s\'appelle…', options: ['Plan moyen', 'Plan américain', 'Gros plan'], answer: 1, explain: 'Hérité du western : on voyait l\'arme à la ceinture.' },
      { q: 'Une contre-plongée…', options: ['Rend le sujet imposant', 'Rend le sujet fragile', 'N\'a aucun effet'], answer: 0, explain: 'La caméra basse regarde vers le haut et grandit le sujet.' },
      { q: 'Où placer les yeux selon la règle des tiers ?', options: ['Au centre exact', 'Sur la ligne du tiers supérieur', 'En bas du cadre'], answer: 1, explain: 'La ligne haute donne un cadrage équilibré, avec un peu d\'air au-dessus de la tête.' },
    ],
    checklist: ['Grille des tiers activée', 'Yeux sur le tiers supérieur', 'Horizon droit (niveau électronique)', 'Air dans la direction du regard', 'Hauteur caméra choisie volontairement'],
  },
  {
    id: 'profils', title: 'Profils d\'image : Standard, Flat, Log', module: 'image', level: 'Avancé', minutes: 22, scene: 'profile',
    simple: 'Un profil Standard donne une image prête à publier. Un profil Log donne une image grise et peu saturée, qui conserve plus d\'informations et doit être étalonnée au montage.',
    technical: 'Le Log est une courbe de transfert logarithmique : il compresse une grande dynamique dans le signal. En 8 bits (256 niveaux par canal), cette compression laisse peu de niveaux par stop : risque de cassures de dégradé et de bruit. Préférez le Log en 10 bits (1 024 niveaux). L\'ISO minimal est relevé (ex. ISO 800 en S-Log3 sur la plupart des Sony). Une légère surexposition (+1 à +1,7 stop selon les recommandations) réduit le bruit dans les ombres. Une LUT de conversion (ex. S-Log3/S-Gamut3.Cine → Rec.709) ramène l\'image vers un rendu standard. 4:2:2 conserve deux fois plus d\'information de couleur que 4:2:0 : c\'est utile pour l\'incrustation et l\'étalonnage poussé. Le RAW enregistre les données du capteur avant le traitement de l\'image.',
    example: 'Sony FX30 en S-Log3, 10 bits 4:2:2, Cine EI à ISO 800, LUT d\'affichage activée pour juger l\'exposition, puis LUT officielle Sony appliquée dans DaVinci Resolve et ajustements fins.',
    situation: 'Vous avez un Canon R50 et voulez filmer en C-Log3. → Ce boîtier ne propose pas de Canon Log. Utilisez un style d\'image Neutre, contraste et netteté réduits, ou le HDR PQ si votre diffusion le permet.',
    exercise: [
      { q: 'Pourquoi le Log est-il risqué en 8 bits ?', options: ['Il est trop saturé', 'Trop peu de niveaux par stop : cassures et bruit à l\'étalonnage', 'Il ne fonctionne pas en 4K'], answer: 1, explain: '256 niveaux répartis sur beaucoup de stops, c\'est peu.' },
      { q: 'Une LUT de conversion sert à…', options: ['Augmenter la résolution', 'Transformer l\'image Log vers un espace d\'affichage (Rec.709)', 'Réduire le bruit'], answer: 1, explain: 'Elle applique une transformation de couleur et de contraste prédéfinie.' },
      { q: 'Quel boîtier ne propose PAS de S-Log2 ?', options: ['ZV-E10', 'A7 III', 'A7 IV'], answer: 2, explain: 'Les boîtiers Sony récents (A7 IV, A6700, FX30…) proposent S-Log3, pas S-Log2.' },
    ],
    checklist: ['Profil disponible sur MON boîtier (voir fiche)', '10 bits activé si disponible', 'ISO de base du profil respecté', 'LUT d\'affichage pour juger l\'image', 'Zébras réglés pour le Log', 'Balance des blancs manuelle', 'LUT de conversion prête au montage'],
  },
];
