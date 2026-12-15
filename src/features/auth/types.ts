/** Joueur tel que renvoyé par le serveur (jamais de mot de passe). */
export type Player = {
  id: number;
  pseudo: string;
  /** Image de profil, au format `card:<id de la carte>` (ou une valeur par défaut). */
  avatarUrl: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  elo: number;
  /** Meilleur ELO atteint. */
  eloRecord?: number;
  /** Cartes affichées sur le profil (identifiants, 15 au maximum). */
  showcase?: string[];
  /** Cartes spéciales achetées en boutique (profil public) */
  skins?: string[];
  /** Scène du profil : `bg=…&trainer=…&pokemon=…`. */
  profileScene?: string | null;
  createdAt: string;
  email?: string | null;
  /** Administrateur (pseudo listé dans ADMIN_PSEUDOS du serveur). */
  isAdmin?: boolean;
};

export type RegisterInput = {
  pseudo: string;
  password: string;
  email?: string;
  avatar?: string;
};
