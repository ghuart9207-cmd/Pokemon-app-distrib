// =====================================================================
// DIDACTICIEL : le parcours
//
// Tu peux modifier ce fichier toi-même : les textes, l'ordre des étapes,
// ce que le joueur a le droit de faire et ce que joue l'adversaire.
//
// Une étape :
//   text      : le texte affiché entre la main et le plateau
//   allow     : ce que le joueur a le droit de faire (tout le reste est bloqué)
//   done      : ce qui doit être fait pour que OK passe à l'étape suivante
//   opponent  : ce que l'adversaire joue tout seul au début de l'étape
//
// Sans `done`, OK passe tout de suite à la suite (étape d'explication).
// Les noms de cartes s'écrivent comme dans le jeu (« Tortank EX », « Lances-Flammes »…).
// =====================================================================

/** Ce que le joueur a le droit de faire pendant l'étape. */
export type TutorialAllow = {
  // cartes de SA main sur lesquelles il peut appuyer
  hand?: string[];
  // cases du plateau sur lesquelles il peut appuyer
  cells?: string[];
  // choisir une attaque et appuyer sur Attaquer
  attack?: boolean;
  // appuyer sur Fin du tour (seulement quand le reste de l'étape est fait)
  endTurn?: boolean;
  // appuyer sur Activer (carte Dresseur)
  trainer?: boolean;
  // lancer de pièce : true = libre, 'face' / 'pile' = seulement ce côté
    coin?: boolean | 'face' | 'pile';
  // avec coin: true, nombre exact de côtés Face à choisir (ex : 2 sur 3 pièces)
  coinFaces?: number;
  // bouton « Utiliser le talent »
  talent?: boolean;
  // bouton « Annuler le tour »
  undo?: boolean;
  // appuyer sur le joueur adverse
  player?: boolean;
  retreat?: boolean;
};

/** Ce qui doit être fait pour passer à la suite (tout doit être vrai). */
export type TutorialCheck =
  // la carte est sélectionnée dans la main
  | { selectedHand: string }
  // ce Pokémon est sur cette case
    | { pokemonAt: string | string[]; name: string }
  // le Pokémon de cette case est sélectionné (ses infos sont à droite)
  | { selected: string }
  // le Pokémon de cette case a attaqué
  | { attacked: string }
  // c'est le tour de ce joueur (2 = le joueur a fini son tour)
  | { turnOf: 1 | 2 }
  // le Pokémon de cette case a au moins ce nombre d'Énergies
  | { energiesAtLeast: number; cell: string }
  // le talent du Pokémon de cette case a été utilisé ce tour
  | { talentUsed: string }
  // cette carte Dresseur a été jouée (elle est dans la défausse)
  | { played: string }
  // un effet attend que le joueur clique sur un Pokémon (après une pièce, par exemple)
  | { waitingForTarget: true }
  // le joueur a appuyé sur « Annuler le tour »
  | { undone: true };

/** Ce que l'adversaire joue tout seul. */
export type TutorialOpponentAction =
  // poser un Pokémon de sa main sur une case
  | { place: string; cell: string }
    // attaquer avec le Pokémon de cette case ;
  // `target` : la case choisie ensuite (cible de l'attaque, Pokémon qui reçoit l'Énergie…),
  // `targets` : plusieurs cases choisies l'une après l'autre
  | { attack: string; with: string; target?: string; targets?: string[] }
  // finir son tour
  | { endTurn: true };

export type TutorialStep = {
  text: string;
  allow?: TutorialAllow;
  done?: TutorialCheck[];
  opponent?: TutorialOpponentAction[];
};

/** Un didacticiel complet : la série, les deux decks et les étapes. */
export type TutorialCourse = {
  title: string;
  series: 'tcg-pocket' | 'soleil-lune';
  playerDeck: string[];
  opponentDeck: string[];
  playerSummons?: Record<string, string[]>;
  opponentSummons?: Record<string, string[]>;
  opponentStarts?: boolean;
  steps: TutorialStep[];
};

// ---------------------------------------------------------------------
// LES DECKS (série TCG Pocket ; aucune restriction de deck ni de pose)
// ---------------------------------------------------------------------

const TRAINERS = ['Potion', 'Vitesse+', 'Pokeball', 'Erika', 'Ondine'];

export const TUTORIAL_PLAYER_DECK = [
  
  'Tartard',
  'Fragilady',
  'Papilusion',
  
  'Feunard',
  
  ...TRAINERS,
];

export const TUTORIAL_OPPONENT_DECK = [
  'Herbizarre',
  
  'Fragilady',
  'Tortank EX',
  'Feunard',
  
  ...TRAINERS,
];

// ---------------------------------------------------------------------
// LES ÉTAPES
// ---------------------------------------------------------------------

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    text: "Bienvenue dans l'arène ! Une partie dur 8 tours et le joueurs qui a subit le moins de dégâts gagne la partie. Les joueurs sont les cartes blanches situés à gauche de la main des joueurs",
  },
  {
    text: "Pour infliger des dégâts au joueur adverse, tu dois d'abord poser un Pokémon sur le plateau.",
  },
  {
    text: "Le plateau est composé de 2 parties : Les cases A et B pour le joueur 1 (toi) et C et D pour l'adversaire.",
  },
  {
    text: 'Pose ton Feunard sur une des cases B1 à B4, puis appuie dessus pour visualiser ses infos. Lorsqu’un Pokémon est posé sur le plateau, il apparaît avec 2 Énergies et en récupère 1 entre chaque tour.',
    allow: { hand: ['Feunard'], cells: ['B1', 'B2', 'B3', 'B4'] },
    done: [{ pokemonAt: ['B1', 'B2', 'B3', 'B4'], name: 'Feunard' }],
  },
  {
    text: 'Maintenant sélectionne son attaque Lance-Flammes et appuie sur le bouton Attaquer. Comme aucun Pokémon adverse n’est sur la colonne en face de Feunard, l’attaque cible le joueur adverse qui subit 90 dégâts. Feunard se défausse une Énergie.',
    
  },
  {
    text: 'Quand tu as finit de jouer appuie sur Fin du tour, tout en bas.',
    allow: { endTurn: true },
    done: [{ turnOf: 2 }],
  },
  {
    text: "L'adversaire pose Herbizarre en C3.",
    opponent: [{ place: 'Herbizarre', cell: 'C3' }],
  },
  {
    text: "Herbizarre apparaît avec 2 Énergies : il ne peut donc pas utiliser Tranche'Herbe.",
  },
  {
    text: "L'adversaire a fini de jouer : Feunard récupère 1 Énergie.",
    opponent: [{ endTurn: true }],
  },
  {
    text: 'Pose Tartard devant herbizarre pour protéger ton  joueur. Tartard possède un talent qui si il est attaqué, le pokémon attaquant subit 20 dégâts.',
    
  },
  
  {
    text: 'Pour utiliser l’attaque Ultimapoing il faut 1 Énergie de plus. Appuie donc sur Ondine, puis sur activer et choisit Tartard. Attaque maintenant avec tes Pokémons et met fin à ton tour.',
    allow: { endTurn: true },
    done: [{ turnOf: 2 }],

  },
  {
    text: "L'adversaire pose Tortank EX en C2 : il récupère 2 Énergies.",
    opponent: [{ place: 'Tortank EX', cell: 'C2' }],
  },
  {
    text: 'Tortank EX attaque avec Surf et inflige 40 dégâts.',
    opponent: [{ attack: 'Surf', with: 'C2' }],
  },
  {
    text: 'Utilise la retraite de Tartard ou de Feunard, l’Energie indiqués sur le cout de retraite et l’Energie que le Pokémon va se défausser pour passez sur les cases de derrières.',
  },
  {
    text: "Pose Maintenant un de tes Pokémon sur le plateau. Les flèches bleus indiquent l'ordre dans lequel attaquer, attaques en suivant les flèches et met fin à ton tour.",
  },
  {
    text: "Bravo, tu as gagné ! Tu peux maintenant passez à l'étape suivante ou tu affronteras un bot.",
  },
];

/** Étape 1 du didacticiel : les bases du jeu. */
export const BASE_COURSE: TutorialCourse = {
  title: 'Base du jeu',
  series: 'tcg-pocket',
  playerDeck: TUTORIAL_PLAYER_DECK,
  opponentDeck: TUTORIAL_OPPONENT_DECK,
  steps: TUTORIAL_STEPS,
};
