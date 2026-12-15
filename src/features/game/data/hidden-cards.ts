import type { PokemonCard } from '@/features/game/types';

// =====================================================================
// CARTES CACHÉES : elles n'apparaissent JAMAIS dans le choix des cartes ni dans les decks.
// Elles ne viennent en jeu que par un effet (summon, evolve) qui les appelle par leur nom.
//
// Pour en ajouter une : importe la carte ici puis ajoute-la dans la liste, par exemple :
//   import { ptitard } from './pokemon/ptitard';
//   export const HIDDEN_POKEMON_CARDS: PokemonCard[] = [ptitard];
// Ne la mets PAS dans all-cards.ts ni dans l'index.ts d'une série.
// =====================================================================

export const HIDDEN_POKEMON_CARDS: PokemonCard[] = [];
