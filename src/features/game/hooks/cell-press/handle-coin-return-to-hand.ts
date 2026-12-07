import { getPokemonCards } from '@/features/game/rules/pokemon-cards';
import {
  addFreeReplacementToken,
  getPokemonPlacementKey,
} from '@/features/game/rules';
import type { CellPressContext } from './cell-press-context';
import { getFreeReplacementMessage } from './trainer-effects/free-replacement-message';

/** Super Rappel (pile ou face) : choix du Pokémon à remettre dans la main. */
export function handleCoinReturnToHand(
  context: CellPressContext,
  cellName: string
): boolean {
  const {
    board,
    pendingCoinReturnToHand,
    round,
    setBoard,
    setMessage,
    setPendingCoinReturnToHand,
    setPlayer1Hand,
    setPlayer2Hand,
    setPokemonPlacementLocks,
    setFreeReplacementTokens,
    setSelectedAttackIndex,
    setSelectedPokemonCell,
  } = context;

  if (!pendingCoinReturnToHand) return false;

  const target = board[cellName];

  if (!target) {
    setMessage('Choisis un de tes Pokémon.');

    return true;
  }

  if (target.isInvocation) {
    setMessage(
      `${target.card.name} est une Invocation et ne peut pas être ciblé par Super Rappel.`
    );

    return true;
  }

  if (target.owner !== pendingCoinReturnToHand.player) {
    setMessage('Tu dois choisir un de tes propres Pokémon.');

    return true;
  }

  // Même blocage de repose que Margie.
  // (Correctif : on utilise la même clé « joueur-carte »
  // que celle vérifiée au moment de la pose.)
  const placementLockKey = getPokemonPlacementKey(target.owner, target.card.id);

  if (target.card.stage === 'niveau1') {
    setPokemonPlacementLocks((previous) => ({
      ...previous,

      [placementLockKey]: round,
    }));
  }

  if (target.card.stage === 'niveau2') {
    setPokemonPlacementLocks((previous) => ({
      ...previous,

      [placementLockKey]: round + 1,
    }));
  }

  // Mode de repose défini par la carte.
  const replacementMode =
    pendingCoinReturnToHand.returnToHandReplacement ?? 'normal';

  // Repose gratuite (en plus de la pose du tour), sans Énergie.
  if (replacementMode === 'free') {
    setFreeReplacementTokens((previous) =>
      addFreeReplacementToken(previous, target.owner, target.card.id)
    );
  }

  // Pokémon + Outil -> main
  if (target.owner === 1) {
    setPlayer1Hand((hand) => [
      ...hand,

      ...getPokemonCards(target),

      ...(target.attachedTool ? [target.attachedTool] : []),
    ]);
  } else {
    setPlayer2Hand((hand) => [
      ...hand,

      ...getPokemonCards(target),

      ...(target.attachedTool ? [target.attachedTool] : []),
    ]);
  }

  // IMPORTANT :
  // on ne met PAS les Énergies
  // dans la défausse.
  // Elles disparaissent simplement.

  setBoard((previousBoard) => ({
    ...previousBoard,

    [cellName]: null,
  }));

  setMessage(
    `${target.card.name} retourne dans la main.` +
      (target.attachedTool
        ? ` ${target.attachedTool.name} retourne également dans la main.`
        : '') +
      (target.energies.length > 0
        ? ` Ses ${target.energies.length} Énergie(s) disparaissent.`
        : '') +
      getFreeReplacementMessage(target.card.name, target.card.stage, replacementMode)
  );

  setPendingCoinReturnToHand(null);

  setSelectedPokemonCell(null);
  setSelectedAttackIndex(null);

  return true;
}
