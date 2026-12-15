import { getPokemonCards } from './pokemon-cards';
import { getScriptModifierTotal } from './script-modifiers';
import type {
  CardVariant,
  EnergyType,
  GameCard,
  PokemonInPlay,
  Stage,
} from '@/features/game/types';

export function getKOPenalty(stage: Stage, variant: CardVariant) {
  if (variant === 'ex' || variant === 'gx') {
    return 50;
  }

  switch (stage) {
    case 'base':
      return 10;
    case 'niveau1':
      return 20;
    case 'niveau2':
      return 30;
    case 'mega_ex':
      return 100;
    default:
      return 0;
  }
}

/** Dégâts mortels d'un Pokémon en jeu : ceux de son stade + les effets `koPenalty` en cours. */
export function getPokemonKOPenalty(pokemon: PokemonInPlay) {
  return Math.max(0, getKOPenalty(pokemon.card.stage, pokemon.card.variant) + getScriptModifierTotal(pokemon, 'koPenalty'));
}

export function getKnockoutConsequences(pokemon: PokemonInPlay[]): {
  penalty: number;
  discardedCards: GameCard[];
  discardedEnergies: EnergyType[];
} {
  return {
    penalty: pokemon.reduce(
      (total, knockedOut) =>
        total + getPokemonKOPenalty(knockedOut),
      0
    ),
    discardedCards: pokemon.flatMap((knockedOut) => [
      ...getPokemonCards(knockedOut),
      ...(knockedOut.attachedTool ? [knockedOut.attachedTool] : []),
    ]),
    discardedEnergies: pokemon.flatMap((knockedOut) => knockedOut.energies),
  };
}
