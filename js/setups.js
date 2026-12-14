// =============================================================================
// DISPOSITIFS DE CAMÉRA — où placer 1 à 4 caméras selon la scène
// Coordonnées en mètres, vue de dessus : x vers la droite, z vers le public.
// Personnes : ry = orientation (0 = regarde vers +z, +π/2 = regarde vers +x).
// Focales données en équivalent plein format (24×36).
// =============================================================================
const H = Math.PI / 2;
const COL = { A: '#ff9a76', B: '#2ec4b6', C: '#a78bfa', D: '#79b6ff' };

export const SETUPS = [
  {
    id: 'croise', name: 'Champ / contre-champ croisé', tag: '2 personnes face à face · 3 caméras', n: 2, nc: 3, emoji: '🎙️',
    kid: 'Chaque caméra filme la personne d\'en face, en croisant. Les deux visages sont vus presque de face : on voit bien leurs yeux et leurs émotions.',
    use: 'Podcast, interview à deux, débat, dialogue de film.',
    people: [{ x: -0.62, z: 0, ry: H, pose: 'chair' }, { x: 0.62, z: 0, ry: -H, pose: 'chair' }],
    decor: [['podtable', 0, 0, 0]], axis: [0, 1],
    cams: [
      { id: 'A', x: -0.75, z: 1.1, h: 1.2, f: 85, aim: 1, role: 'Plan serré · personne 2', framing: 'Du haut de la poitrine au-dessus de la tête, vue de 3/4 face.' },
      { id: 'B', x: 0, z: 2.7, h: 1.15, f: 35, aim: -1, role: 'Plan large (master)', framing: 'Les deux personnes et la table, de profil.' },
      { id: 'C', x: 0.75, z: 1.1, h: 1.2, f: 85, aim: 0, role: 'Plan serré · personne 1', framing: 'Du haut de la poitrine au-dessus de la tête, vue de 3/4 face.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 1.35, z: 1.0, h: 1.95, int: 0.9, target: 0 }, { type: 'softbox', role: 'key', x: -1.35, z: 1.0, h: 1.95, int: 0.9, target: 1 }, { type: 'panel', role: 'back', x: 0, z: -1.7, h: 2.2, int: 0.6, target: -1 }],
    steps: ['Place la table au centre, les deux chaises face à face.', 'Trace (dans ta tête) la ligne entre les deux visages : toutes les caméras restent du même côté.', 'Caméra B au milieu, loin : elle voit les deux personnes.', 'Caméra A près de la personne 1, un peu en avant : elle filme la personne 2. Caméra C fait l\'inverse.', 'Les caméras A et C ont la même hauteur et la même focale : les deux visages auront la même taille.'],
    edit: ['Quand la personne 1 parle → caméra C. Quand la personne 2 parle → caméra A.', 'Pour montrer une réaction, prends le plan de celle qui écoute.', 'Le plan large B sert au début, à la fin et quand les deux parlent en même temps.'],
    mistakes: ['Mettre une caméra de l\'autre côté de la ligne : les deux personnes semblent regarder dans la même direction.', 'Focales différentes sur A et C : une tête paraît plus grosse que l\'autre.'],
  },
  {
    id: 'profils', name: 'Plans de profil', tag: '2 personnes face à face · 2 caméras (+1)', n: 2, nc: 3, emoji: '👥',
    kid: 'Chaque caméra est juste devant une personne et la filme de côté. C\'est plus « cinéma » et plus distant : on regarde la scène comme un témoin.',
    use: 'Scène de film, discussion sérieuse, face-à-face tendu.',
    people: [{ x: -0.62, z: 0, ry: H, pose: 'chair' }, { x: 0.62, z: 0, ry: -H, pose: 'chair' }],
    decor: [['podtable', 0, 0, 0]], axis: [0, 1],
    cams: [
      { id: 'A', x: -0.62, z: 1.55, h: 1.2, f: 70, aim: 0, role: 'Profil · personne 1', framing: 'La personne 1 de profil, avec de l\'espace devant son regard.' },
      { id: 'B', x: 0, z: 2.9, h: 1.15, f: 35, aim: -1, role: 'Plan large (master)', framing: 'Les deux personnes de profil, face à face.' },
      { id: 'C', x: 0.62, z: 1.55, h: 1.2, f: 70, aim: 1, role: 'Profil · personne 2', framing: 'La personne 2 de profil, avec de l\'espace devant son regard.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 0, z: 1.3, h: 2.0, int: 0.85, target: -1 }, { type: 'panel', role: 'back', x: -1.5, z: -1.2, h: 2.1, int: 0.5, target: 0 }, { type: 'panel', role: 'back', x: 1.5, z: -1.2, h: 2.1, int: 0.5, target: 1 }],
    steps: ['Table au centre, chaises face à face.', 'Caméra A exactement en face de la personne 1, à 1,5 m environ, à hauteur des yeux.', 'Caméra C pareil devant la personne 2.', 'Laisse de l\'espace devant le visage (le côté où la personne regarde).'],
    edit: ['Alterne A et C au rythme des répliques.', 'Garde le plan large B pour installer la scène.'],
    mistakes: ['Couper le nez au bord de l\'image : il faut de l\'air devant le regard.', 'Caméras trop hautes : le profil paraît écrasé.'],
  },
  {
    id: 'amorce', name: 'Champ / contre-champ avec amorce', tag: '2 personnes face à face · 3 caméras', n: 2, nc: 3, emoji: '🎬',
    kid: 'La caméra est derrière l\'épaule d\'une personne et filme l\'autre. On voit un bout de l\'épaule au bord de l\'image : on sent qu\'ils sont ensemble.',
    use: 'Dialogue de film, interview « cinéma », clip.',
    people: [{ x: -0.62, z: 0, ry: H, pose: 'chair' }, { x: 0.62, z: 0, ry: -H, pose: 'chair' }],
    decor: [['podtable', 0, 0, 0]], axis: [0, 1],
    cams: [
      { id: 'A', x: -1.4, z: 0.42, h: 1.28, f: 60, aim: 1, role: 'Amorce · on voit la personne 2', framing: 'L\'épaule de la personne 1 au bord gauche, le visage de la personne 2 au tiers droit.' },
      { id: 'B', x: 0, z: 2.7, h: 1.15, f: 35, aim: -1, role: 'Plan large (master)', framing: 'Les deux personnes et la table.' },
      { id: 'C', x: 1.4, z: 0.42, h: 1.28, f: 60, aim: 0, role: 'Amorce · on voit la personne 1', framing: 'L\'épaule de la personne 2 au bord droit, le visage de la personne 1 au tiers gauche.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 1.2, z: 1.3, h: 1.95, int: 0.9, target: 0 }, { type: 'softbox', role: 'key', x: -1.2, z: 1.3, h: 1.95, int: 0.9, target: 1 }, { type: 'panel', role: 'back', x: 0, z: -1.7, h: 2.2, int: 0.6, target: -1 }],
    steps: ['Caméra A derrière la personne 1, un peu sur le côté du public (jamais de l\'autre côté de la ligne).', 'Monte la caméra un peu au-dessus de l\'épaule.', 'Cadre l\'autre visage au tiers ; l\'épaule floue occupe le bord.', 'Caméra C fait la même chose derrière la personne 2.'],
    edit: ['Alterne A et C ; les amorces gardent les deux personnes « dans la même pièce ».'],
    mistakes: ['L\'amorce prend trop de place : elle ne doit pas dépasser un quart de l\'image.', 'Passer de l\'autre côté de la ligne en tournant autour de la table.'],
  },
  {
    id: 'face', name: 'Face caméra (YouTube, formation)', tag: '1 personne qui parle à l\'objectif · 2 caméras', n: 1, nc: 2, emoji: '📹',
    kid: 'La personne regarde la caméra A dans les yeux : elle parle au spectateur. La caméra B, sur le côté, donne un deuxième plan pour couper les longueurs.',
    use: 'YouTube, formation, tuto, message vidéo.',
    people: [{ x: 0, z: 0, ry: 0, pose: 'chair' }], decor: [['desk', 0, 0.45, 0]], axis: null,
    cams: [
      { id: 'A', x: 0, z: 1.7, h: 1.22, f: 50, aim: 0, role: 'Plan principal · regard caméra', framing: 'Plan poitrine, les yeux au tiers supérieur.' },
      { id: 'B', x: 1.15, z: 1.25, h: 1.25, f: 85, aim: 0, role: 'Plan de 3/4 serré', framing: 'Visage et épaules, vu de 3/4. La personne ne regarde PAS cette caméra.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: -1.0, z: 1.2, h: 1.9, int: 0.9, target: 0 }, { type: 'reflector', role: 'fill', x: 0.85, z: 0.75, h: 1.0, int: 0.6, target: 0 }, { type: 'panel', role: 'back', x: 0.8, z: -1.3, h: 2.1, int: 0.55, target: 0 }],
    steps: ['Caméra A droit devant, objectif à hauteur des yeux.', 'Caméra B à environ 35° sur le côté, avec une focale plus longue.', 'La key de l\'autre côté de la caméra B (pour qu\'elle voie le côté éclairé ou ombré, selon le style).'],
    edit: ['Plan A pour l\'essentiel ; plan B pour cacher une coupe ou souligner une phrase.'],
    mistakes: ['Regarder l\'écran au lieu de l\'objectif.', 'Mettre B juste à côté de A : le changement de plan saute.'],
  },
  {
    id: 'interview', name: 'Interview (regard hors champ)', tag: '1 invité + 1 intervieweur · 3 caméras', n: 2, nc: 3, emoji: '🗣️',
    kid: 'L\'invité regarde la personne qui pose les questions, juste à côté de la caméra. On sent qu\'il parle à quelqu\'un : c\'est naturel.',
    use: 'Interview, documentaire, témoignage.',
    people: [{ x: 0, z: 0, ry: 0.55, pose: 'chair' }, { x: 0.78, z: 1.25, ry: Math.PI + 0.55, pose: 'chair' }], decor: [], axis: [0, 1],
    cams: [
      { id: 'A', x: 0.3, z: 1.75, h: 1.2, f: 50, aim: 0, role: 'Plan principal (taille)', framing: 'Plan taille, de l\'air du côté où l\'invité regarde.' },
      { id: 'B', x: 0.18, z: 1.45, h: 1.2, f: 105, aim: 0, role: 'Plan serré (même axe)', framing: 'Visage serré : on change de taille de plan, pas d\'angle.' },
      { id: 'C', x: -1.35, z: 1.0, h: 1.3, f: 35, aim: 0, role: 'Plan de profil large', framing: 'L\'invité de profil avec le décor : pour respirer.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 1.0, z: 0.7, h: 1.9, int: 0.85, target: 0 }, { type: 'panel', role: 'back', x: -0.9, z: -1.2, h: 2.1, int: 0.55, target: 0 }],
    steps: ['L\'intervieweur s\'assoit juste à droite de la caméra A, à hauteur des yeux de l\'invité.', 'L\'invité regarde l\'intervieweur, jamais la caméra.', 'Caméra B dans le même axe que A, avec une focale plus longue (plan serré).', 'Caméra C sur le côté, du même côté de la ligne.'],
    edit: ['A pour les réponses, B pour les moments forts, C pour couper sans que ça se voie.'],
    mistakes: ['L\'intervieweur trop loin de la caméra : l\'invité semble regarder ailleurs.', 'La key du côté de la caméra : visage plat (éclairez le côté opposé, « short side »).'],
  },
  {
    id: 'canape', name: 'Côte à côte', tag: '2 personnes assises côte à côte · 3 caméras', n: 2, nc: 3, emoji: '🛋️',
    kid: 'Les deux personnes sont assises côte à côte, un peu tournées l\'une vers l\'autre. Une caméra au centre pour les deux, deux caméras qui se croisent pour les visages.',
    use: 'Talk-show, émission, vidéo à deux pour YouTube.',
    people: [{ x: -0.42, z: 0, ry: 0.35, pose: 'chair' }, { x: 0.42, z: 0, ry: -0.35, pose: 'chair' }], decor: [['table', 0, 0.75, 0]], axis: [0, 1],
    cams: [
      { id: 'A', x: -1.05, z: 1.7, h: 1.15, f: 85, aim: 1, role: 'Plan serré · personne 2', framing: 'Personne 2 de 3/4 face, chest-up.' },
      { id: 'B', x: 0, z: 2.5, h: 1.1, f: 35, aim: -1, role: 'Plan large', framing: 'Les deux personnes, le canapé, la table basse.' },
      { id: 'C', x: 1.05, z: 1.7, h: 1.15, f: 85, aim: 0, role: 'Plan serré · personne 1', framing: 'Personne 1 de 3/4 face, chest-up.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 0, z: 1.6, h: 2.1, int: 0.9, target: -1 }, { type: 'panel', role: 'back', x: -1.2, z: -1.2, h: 2.1, int: 0.5, target: 0 }, { type: 'panel', role: 'back', x: 1.2, z: -1.2, h: 2.1, int: 0.5, target: 1 }],
    steps: ['Tourne un peu les deux personnes l\'une vers l\'autre (20° environ).', 'Caméra B au centre, plus loin.', 'Caméras A et C de chaque côté, qui se croisent.'],
    edit: ['Même logique que le champ/contre-champ : on montre celle qui parle avec la caméra d\'en face.'],
    mistakes: ['Personnes trop tournées : la caméra centrale ne voit plus que des profils.'],
  },
  {
    id: 'table3', name: 'Table ronde à 3', tag: '3 personnes autour d\'une table · 3 caméras', n: 3, nc: 3, emoji: '🍵',
    kid: 'Trois personnes autour d\'une table ronde. Une caméra haute et large pour tout le monde, deux caméras qui se croisent pour les visages des personnes sur les côtés.',
    use: 'Podcast à 3, débat, réunion filmée.',
    people: [{ x: -0.78, z: -0.1, ry: 1.25, pose: 'chair' }, { x: 0, z: -0.78, ry: 0, pose: 'chair' }, { x: 0.78, z: -0.1, ry: -1.25, pose: 'chair' }],
    decor: [['roundtable', 0, -0.05, 0]], axis: [0, 2],
    cams: [
      { id: 'A', x: -1.25, z: 1.35, h: 1.25, f: 75, aim: 2, role: 'Plan serré · personne 3', framing: 'Personne 3 de 3/4 face.' },
      { id: 'B', x: 0, z: 2.6, h: 1.6, f: 32, aim: -1, role: 'Plan large en légère plongée', framing: 'Les trois personnes et la table.' },
      { id: 'C', x: 1.25, z: 1.35, h: 1.25, f: 75, aim: 0, role: 'Plan serré · personne 1', framing: 'Personne 1 de 3/4 face.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: 0, z: 1.6, h: 2.2, int: 0.95, target: -1 }, { type: 'panel', role: 'back', x: 0, z: -2.0, h: 2.3, int: 0.6, target: 1 }],
    steps: ['La personne du milieu est face au public : la caméra B la voit de face.', 'A et C se croisent pour les personnes des côtés.', 'Monte la caméra B un peu plus haut pour voir la table.'],
    edit: ['Personne du milieu → B (ou un 4e plan serré). Côtés → A ou C.'],
    mistakes: ['Une caméra derrière la table : elle « traverse » la ligne et inverse les regards.'],
  },
  {
    id: 'demo', name: 'Démonstration (cuisine, produit)', tag: '1 personne + les mains · 3 caméras', n: 1, nc: 3, emoji: '🍳',
    kid: 'Une caméra pour la personne, une caméra au-dessus qui regarde les mains, une caméra de côté pour les gestes en gros plan.',
    use: 'Recette, déballage, tuto bricolage, maquillage.',
    people: [{ x: 0, z: -0.35, ry: 0, pose: 'standing' }], decor: [['counter', 0, 0.05, 0]], axis: null,
    cams: [
      { id: 'A', x: 0, z: 2.2, h: 1.55, f: 35, aim: 0, role: 'Plan face (la personne)', framing: 'Plan taille avec le plan de travail.' },
      { id: 'B', x: 0, z: 0.38, h: 2.25, f: 28, aim: -1, target: { x: 0, y: 0.9, z: 0.15 }, role: 'Vue de dessus (les mains)', framing: 'Le plan de travail vu d\'en haut : on voit tout ce que font les mains.' },
      { id: 'C', x: 1.2, z: 1.05, h: 1.2, f: 85, aim: -1, target: { x: 0.05, y: 0.95, z: 0.15 }, role: 'Gros plan de côté', framing: 'Les gestes en gros plan, avec le fond flou.' },
    ],
    lights: [{ type: 'softbox', role: 'key', x: -1.1, z: 1.4, h: 2.1, int: 0.95, target: 0 }, { type: 'softbox', role: 'fill', x: 1.2, z: 1.5, h: 2.1, int: 0.55, target: 0 }],
    steps: ['Caméra A en face, assez haute pour voir le plan de travail.', 'Caméra B au-dessus (bras articulé ou pied avec barre) qui regarde droit vers le bas.', 'Caméra C sur le côté, focale longue, pour les détails.'],
    edit: ['Explications → A. Gestes précis → B ou C.'],
    mistakes: ['Ombre de la tête sur les mains : mets la lumière devant, un peu en hauteur.'],
  },
];
export const setupById = (id) => SETUPS.find((s) => s.id === id) || SETUPS[0];

/** Côté de la ligne d'axe (signe du produit vectoriel) */
export function sideOf(a, b, p) { return Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)); }
/** Symétrique d'un point par rapport à la ligne a-b */
export function mirror(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz; const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / L;
  const fx = a.x + t * dx, fz = a.z + t * dz; return { x: 2 * fx - p.x, z: 2 * fz - p.z };
}
/** Construit le layout pour Studio.applyPlan */
export function setupLayout(S, { env = 'studio-podcast', envDef = null, crossC = false } = {}) {
  const people = S.people.map((p) => ({ ...p }));
  const cams = S.cams.map((c) => ({ ...c }));
  if (crossC && S.axis) {
    const a = people[S.axis[0]], b = people[S.axis[1]]; const c = cams.find((x) => x.id === 'C');
    if (c) { const m = mirror(a, b, c); c.x = m.x; c.z = m.z; c.crossed = true; }
  }
  const decor = [...S.decor];
  if (envDef && !envDef.outdoor) for (const [t, x, z, ry, e] of envDef.furniture || []) { const inC = Math.abs(x) < 2.3 && z > -1.5 && z < 3.2; if (!inC) decor.push([t, x, z, ry || 0, e]); }
  return {
    env, room: {}, people, decor,
    camera: { ...cams[0], focal: cams[0].f, N: 2.8, sensorW: 36, target: 'head' },
    cameras: cams.map((c) => ({ id: c.id, x: c.x, z: c.z, h: c.h, focal: c.f, aim: c.aim, target: c.target || null, color: c.crossed ? '#ff4d4d' : COL[c.id] })),
    lights: S.lights.map((l) => ({ k: 5600, diff: 0.75, ...l })), mics: [], natural: true,
  };
}
export const camColor = (id) => COL[id] || '#ff9a76';
