import { apiRequest } from '@/features/auth/api';

/** État de la boutique du joueur connecté (décidé par le serveur). */
export type ShopState = {
  coins: number;
  /** Pokémon débloqués : kanto-001 … */
  collection: string[];
  canOpenPokeball: boolean;
  openedToday: boolean;
  /** Pokémon de base qu'il reste à débloquer */
  remainingBase: number;
  /** Prochaine Pokéball (en millisecondes) */
  nextPokeballAt: number;
  /** Pack de départ pas encore pris */
  starterAvailable: boolean;
  /** Starters proposés (kanto-001, kanto-004, kanto-007) */
  starterChoices: string[];
  /** Pièces offertes avec le pack de départ */
  starterCoins: number;
  /** Cartes spéciales achetées (ex : margie-fullart) */
  skins: string[];
};

export function fetchShop(token: string) {
  return apiRequest<ShopState>('/shop', { token });
}

/** Ouvre la Pokéball du jour : renvoie le Pokémon obtenu. */
export function openPokeball(token: string) {
  return apiRequest<ShopState & { pokemonId: string }>('/shop/pokeball', { method: 'POST', token });
}

/** Pack de départ : un starter au choix + des pièces (une seule fois). */
export function claimStarter(token: string, pokemonId: string) {
  return apiRequest<ShopState & { pokemonId: string | null }>('/shop/starter', {
    method: 'POST',
    token,
    body: { pokemonId },
  });
}

/** Achète une carte spéciale (skin). */
export function buySkin(token: string, skinId: string) {
  return apiRequest<ShopState>('/shop/skin', { method: 'POST', token, body: { skinId } });
}

/** Fait évoluer : débloque l'image de l'évolution (contre des pièces). */
export function evolvePokemon(token: string, pokemonId: string) {
  return apiRequest<ShopState & { pokemonId: string }>('/shop/evolve', {
    method: 'POST',
    token,
    body: { pokemonId },
  });
}
