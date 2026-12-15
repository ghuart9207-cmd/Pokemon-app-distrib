import type { PokemonCard, PokemonInPlay } from '@/features/game/types';

/**
 * Toutes les cartes Pokémon d'un Pokémon en jeu : la carte actuelle,
 * plus celles d'où il a évolué (action 'evolve' du code des cartes).
 * Quand il est mis K.O. (ou repris en main), elles partent toutes ensemble.
 */
export function getPokemonCards(pokemon: PokemonInPlay): PokemonCard[] {
  return [...(pokemon.evolvedFrom ?? []), pokemon.card];
}
