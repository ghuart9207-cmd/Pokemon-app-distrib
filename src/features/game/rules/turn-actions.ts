/**
 * CE QUE LE JOUEUR PEUT ENCORE FAIRE PENDANT SON TOUR
 *
 * - Les flèches bleues de l'ordre d'attaque (quel Pokémon doit attaquer ensuite).
 * - L'avertissement « tu peux encore utiliser une attaque ou une carte Dresseur »
 *   quand le joueur appuie sur Fin du tour.
 */
import type {
  AttackPath,
  BoardState,
  GameCard,
  Player,
  PlayerStatusState,
  PokemonInPlay,
  TrainerCard,
} from '@/features/game/types';
import { getAvailablePokemonAttacks } from '@/features/game/utils/available-pokemon-attacks';
import { hasValidTrainerTarget } from '@/features/game/hooks/cell-press/trainer-effects/generic-trainer-effect';

import { canPayAttackCost } from './attack-rules';
import { getPokemonMaxHp, isPokemonCard } from './board-rules';
import { isPlayerScriptPrevented, isScriptAttackPrevented, isScriptPrevented } from './script-modifiers';
import { isTalentNegated } from './talent-negation';

/** D'où vient la flèche : de la gauche (on attaque de gauche à droite) ou de la droite. */
export type AttackArrowSide = 'left' | 'right';

export type TurnActionsContext = {
  board: BoardState;
  currentPlayer: Player;
  turnId: number;
  remainingAttackPaths: AttackPath[];
  player1Discard: GameCard[];
  player2Discard: GameCard[];
  hasAttackedThisTurn: boolean;
  hasUsedSupporterThisTurn: boolean;
  player1Status: PlayerStatusState;
  player2Status: PlayerStatusState;
  player1Hand: GameCard[];
  player2Hand: GameCard[];
  getBaseAttackBlocker: (cellName: string) => PokemonInPlay | null;
  playerCanSwitchHorizontally: (board: BoardState, player: Player) => boolean;
  scriptTrainerHasTarget: (card: TrainerCard, player: Player) => boolean;
};

/** Cases du joueur dans l'ordre d'attaque de gauche à droite (devant puis derrière dans chaque colonne). */
function attackOrderCells(player: Player): string[] {
  const front = player === 1 ? 'B' : 'C';
  const back = player === 1 ? 'A' : 'D';
  return [1, 2, 3, 4].flatMap((column) => [`${front}${column}`, `${back}${column}`]);
}

function canAttackInOrder(context: TurnActionsContext, cellName: string): boolean {
  const paths = context.remainingAttackPaths;
  return paths.length === 0 || paths.some((path) => path.includes(cellName));
}

/** Ce Pokémon peut-il attaquer maintenant (Énergies, états spéciaux, effets, ordre d'attaque) ? */
export function canPokemonAttackNow(context: TurnActionsContext, cellName: string): boolean {
  const pokemon = context.board[cellName];
  if (!pokemon || pokemon.owner !== context.currentPlayer) return false;
  if (pokemon.hasAttacked || pokemon.asleep || pokemon.paralyzed) return false;
  if (isScriptPrevented(pokemon, 'attack')) return false;
  if (pokemon.blockedAllAttacksTurnId === context.turnId) return false;
  if (context.getBaseAttackBlocker(cellName)) return false;
  if (!canAttackInOrder(context, cellName)) return false;

  const discard = pokemon.owner === 1 ? context.player1Discard : context.player2Discard;
  const attacks = getAvailablePokemonAttacks(
    pokemon,
    discard,
    isTalentNegated(pokemon, context.board, cellName)
  );

  return attacks.some(({ attack }) => {
    if (!canPayAttackCost(pokemon.energies, attack)) return false;
    if (isScriptAttackPrevented(pokemon, attack.name)) return false;
    if (pokemon.blockedAttackName === attack.name && pokemon.blockedAttackTurnId === context.turnId) {
      return false;
    }
    return true;
  });
}

/**
 * Flèches bleues : quels Pokémon doivent attaquer ensuite, et de quel côté vient la flèche.
 * Même s'il ne reste qu'un seul Pokémon capable d'attaquer, il a sa flèche.
 */
export function getAttackOrderArrows(context: TurnActionsContext): Record<string, AttackArrowSide> {
  const order = attackOrderCells(context.currentPlayer);
  const able = order.filter((cell) => canPokemonAttackNow(context, cell));
  if (able.length === 0) return {};
  if (able.length === 1 && context.remainingAttackPaths.length === 0) return { [able[0]]: 'left' };

  const columnOf = (cell: string) => Number(cell.slice(1));

  // Aucune attaque encore : les deux bouts (le plus à gauche et le plus à droite).
  if (context.remainingAttackPaths.length === 0) {
    const rightToLeft = [4, 3, 2, 1].flatMap((column) =>
      able.filter((cell) => columnOf(cell) === column)
    );
    return { [able[0]]: 'left', [rightToLeft[0]]: 'right' };
  }

  // Attaques déjà faites : le prochain Pokémon capable d'attaquer sur chaque chemin restant.
  const arrows: Record<string, AttackArrowSide> = {};
  for (const path of context.remainingAttackPaths) {
    const next = path.find((cell) => able.includes(cell));
    if (!next || arrows[next]) continue;
    // Sens du chemin : vers la gauche → la flèche vient de la droite (et inversement).
    const firstColumn = columnOf(path[0]);
    const lastColumn = columnOf(path[path.length - 1]);
    const goesLeft =
      lastColumn !== firstColumn
        ? lastColumn < firstColumn
        : able.some((cell) => cell !== next && columnOf(cell) < columnOf(next));
    arrows[next] = goesLeft ? 'right' : 'left';
  }
  return arrows;
}

/** Un Pokémon du joueur (hors Invocations) qui correspond au test. */
function ownPokemon(
  context: TurnActionsContext,
  test: (pokemon: PokemonInPlay) => boolean
): boolean {
  return Object.values(context.board).some(
    (pokemon) =>
      !!pokemon && pokemon.owner === context.currentPlayer && !pokemon.isInvocation && test(pokemon)
  );
}

const isDamaged = (pokemon: PokemonInPlay) => pokemon.currentHp < getPokemonMaxHp(pokemon);

/** Cette carte Dresseur de la main peut-elle être jouée maintenant (avec au moins une cible) ? */
export function canPlayTrainerCard(context: TurnActionsContext, card: TrainerCard): boolean {
  const player = context.currentPlayer;
  const status = player === 1 ? context.player1Status : context.player2Status;

  if (context.hasAttackedThisTurn) return false;
  if (card.category === 'supporter' && context.hasUsedSupporterThisTurn) return false;
  if (card.category === 'objet' && status.itemsBlockedThisTurn) return false;
  if (
    isPlayerScriptPrevented(status, context.board, player, card.category === 'objet' ? 'items' : 'supporters')
  ) {
    return false;
  }

  // Outils : il faut un Pokémon sans Outil.
  if (card.subtype === 'outil') {
    if (isPlayerScriptPrevented(status, context.board, player, 'tools')) return false;
    return ownPokemon(
      context,
      (pokemon) =>
        !pokemon.attachedTool && (card.effect !== 'toolHp40' || pokemon.card.stage === 'niveau1')
    );
  }

  switch (card.effect) {
    case 'script':
      return context.scriptTrainerHasTarget(card, player);
    case 'heal20':
    case 'heal30':
      return ownPokemon(context, isDamaged);
    case 'healWaterEnergy50':
      return ownPokemon(context, (pokemon) => isDamaged(pokemon) && pokemon.energies.includes('eau'));
    case 'healPokemonWithEnergyType':
      return ownPokemon(
        context,
        (pokemon) =>
          isDamaged(pokemon) && (!card.healEnergyType || pokemon.energies.includes(card.healEnergyType))
      );
    case 'attach2FireEndTurn':
      return ownPokemon(context, (pokemon) => pokemon.card.type === 'feu');
    case 'forceOpponentThenSelfSwitch':
    case 'bothPlayersSwitch':
      return (
        context.playerCanSwitchHorizontally(context.board, player) ||
        context.playerCanSwitchHorizontally(context.board, player === 1 ? 2 : 1)
      );
    case 'returnPokemonToHand':
      return ownPokemon(context, isDamaged);
    case 'coinReturnPokemonToHand':
      return ownPokemon(context, () => true);
    case 'healPokemon':
    case 'attachEnergy':
      return hasValidTrainerTarget(card, context.board, player);
    default:
      return true;
  }
}

/** Ce que le joueur peut encore faire avant de finir son tour. */
export function getRemainingTurnActions(context: TurnActionsContext): {
  canAttack: boolean;
  canPlayTrainer: boolean;
} {
  const canAttack = attackOrderCells(context.currentPlayer).some((cell) =>
    canPokemonAttackNow(context, cell)
  );
  const hand = context.currentPlayer === 1 ? context.player1Hand : context.player2Hand;
  const canPlayTrainer = hand.some(
    (card) => !isPokemonCard(card) && canPlayTrainerCard(context, card as TrainerCard)
  );
  return { canAttack, canPlayTrainer };
}
