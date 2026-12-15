import { useEffect, useRef } from 'react';

import { useGameState } from './state/use-game-state';
import { useGameScripts } from './use-game-scripts';
import { useGameAttackResolution } from './use-game-attack-resolution';
import { useGameAttackSelection } from './use-game-attack-selection';
import { useGameCellInteractions } from './use-game-cell-interactions';
import { useGameCoinFlow } from './use-game-coin-flow';
import { useGameCombatSupport } from './use-game-combat-support';
import { useGameInvocation } from './use-game-invocation';
import { useGameMovement } from './use-game-movement';
import { useGameRestart } from './use-game-restart';
import { useGameRetreat } from './use-game-retreat';
import { useGameScreenActions } from './use-game-screen-actions';
import { useGameSelection } from './use-game-selection';
import { useGameSetup } from './use-game-setup';
import { useGameTargeting } from './use-game-targeting';
import { useGameTrainerActions } from './use-game-trainer-actions';
import { useGameTurn } from './use-game-turn';
import {getPassiveEnergyLimit,canAttachEnergyFromSource,} from '@/features/game/rules';
import type { CardSeries, EnergyType, Player } from '@/features/game/types';
import { CARD_SERIES, DEFAULT_CARD_SERIES } from '@/features/game/data';
import {
  EFFECT_LOCK_MESSAGE,
  isEffectInProgress,
  isOnlyAttackAfterCoinPending,
} from '@/features/game/rules/effect-lock';


/**
 * Assemble tous les hooks de la partie.
 *
 * Chaque hook reçoit l'état partagé (`state`) plus les fonctions produites par les hooks
 * précédents ; l'ordre des appels suit donc les dépendances entre eux.
 */
export function useGame(series: CardSeries = DEFAULT_CARD_SERIES) {
  const state = useGameState();

  // Série de cartes de la partie : les deux joueurs choisissent
  // uniquement parmi les cartes de cette série.
  const cardSeries = CARD_SERIES[series];

function chooseDragonEnergy(energyType: EnergyType) {
  const pending = state.pendingDragonEnergyChoices[0];

  if (!pending) return;

  const pokemon = state.board[pending.cellName];

  // Si le Pokémon a disparu, abandonner ce choix.
  if (!pokemon || pokemon.owner !== pending.player) {
    state.setPendingDragonEnergyChoices(
      (previous) => previous.slice(1)
    );
    return;
  }

  // Vérifie si le Pokémon Dragon peut recevoir
  // une énergie considérée comme venant de la main.
  if (!canAttachEnergyFromSource(pokemon, 'hand')) {
    state.setMessage(
      `${pokemon.card.name} ne peut pas recevoir d'Énergie à cause de l'attaque adverse.`
    );

    // Supprime ce choix devenu interdit.
    state.setPendingDragonEnergyChoices(
      (previous) => previous.slice(1)
    );

    return;
  }

  const allowedTypes = pokemon.card.dragonEnergyTypes;

  // Vérifier que l'énergie choisie fait partie
  // des deux types autorisés pour ce Dragon.
  if (!allowedTypes?.includes(energyType)) {
    return;
  }

  const passiveEnergyLimit =
    getPassiveEnergyLimit(pokemon.card);

  if (pokemon.energies.length < passiveEnergyLimit) {
    state.setBoard((previousBoard) => {
      const currentPokemon = previousBoard[pending.cellName];

      
if (
  !currentPokemon ||
  currentPokemon.owner !== pending.player ||
  !canAttachEnergyFromSource(currentPokemon, 'hand') ||
  currentPokemon.energies.length >=
    getPassiveEnergyLimit(currentPokemon.card)
) {
  return previousBoard;
}


      return {
        ...previousBoard,
        [pending.cellName]: {
          ...currentPokemon,
          energies: [
            ...currentPokemon.energies,
            energyType,
          ],
        },
      };
    });

    state.setMessage(
      `${pokemon.card.name} reçoit une Énergie ${energyType}.`
    );
  }

  // Passer au choix suivant ou terminer.
  state.setPendingDragonEnergyChoices((previous) => {
    const [current, ...rest] = previous;

    if (!current) return previous;

    return current.remaining > 1
      ? [
          { ...current, remaining: current.remaining - 1 },
          ...rest,
        ]
      : rest;
  });
}

  // Préparation de la partie
  const setup = useGameSetup({ ...state, cardSeries });

  // Règles de déplacement, de ciblage et de sélection
  const movement = useGameMovement(state);
  const targeting = useGameTargeting(state);
  const selection = useGameSelection(state);

  // Pile ou face, cartes Dresseur et invocations
  const coinFlow = useGameCoinFlow(state);
  const trainerActions = useGameTrainerActions({ ...state, ...movement });
  const invocation = useGameInvocation({ ...state, ...setup });

  // Combat
  const combat = useGameCombatSupport({ ...state, ...coinFlow });
  const attackResolution = useGameAttackResolution({
    ...state,
    ...movement,
    ...targeting,
    ...coinFlow,
    ...combat,
  });
  const attackSelection = useGameAttackSelection({
    ...state,
    ...movement,
    ...coinFlow,
    ...attackResolution,
  });
  const retreat = useGameRetreat(state);

  // Tour, redémarrage et clics sur le plateau
  const turn = useGameTurn({ ...state, ...combat });
  const restart = useGameRestart({ ...state, ...setup });
  // Code des cartes (scripts des attaques, talents et Dresseurs)
  // « Annuler le tour » remet un ancien plateau : il ne doit pas relancer les déclencheurs.
  const ignoreTriggerBoardRef = useRef<unknown>(null);
  const scripts = useGameScripts({
    ...state,
    ...coinFlow,
    ...combat,
    cardSeries,
    endTurn: turn.endTurn,
    ignoreTriggerBoardRef,
    triggersActive: setup.setupPhase === 'battle',
  });

  // EFFET EN COURS : tant qu'un effet attend un choix, le joueur ne peut rien faire d'autre.
  const lockSource = {
    ...state,
    ...attackResolution,
    setupPhase: setup.setupPhase,
  } as unknown as Record<string, unknown>;
  const effectInProgress = isEffectInProgress(lockSource);

  const cellPress = useGameCellInteractions({
    effectInProgress,
    ...state,
    ...movement,
    ...combat,
    ...turn,
    handleScriptCellPress: scripts.handleScriptCellPress,
  });

  // Handlers de l'écran de jeu
  const screenActions = useGameScreenActions({
    ...state,
    ...turn,
    setupPhase: setup.setupPhase,
  });

  // -----------------------------------------
  // ANNULER LE TOUR
  // Au début de chaque tour, on garde une copie de tout l'état de la partie.
  // « Annuler le tour » remet cette copie : toutes les actions du tour
  // (celles du joueur ET de son adversaire pendant ce tour) sont effacées.
  // -----------------------------------------
  const turnSnapshotRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (setup.setupPhase !== 'battle') {
      turnSnapshotRef.current = null;
      return;
    }

    turnSnapshotRef.current = captureStateSnapshot(state);
    // Une copie par tour : seulement quand le tour change (ou au début du combat).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.turnId, setup.setupPhase]);

  function undoTurn() {
    if (setup.setupPhase !== 'battle' || state.gameOver) return;

    const snapshot = turnSnapshotRef.current;

    if (!snapshot || snapshot.turnId !== state.turnId) {
      state.setMessage("Impossible d'annuler ce tour.");
      return;
    }

    ignoreTriggerBoardRef.current = snapshot.board;
    restoreStateSnapshot(state, snapshot);
    attackResolution.clearAttackPrompts();
    state.setMessage(
      `↩️ Joueur ${state.currentPlayer} annule son tour : tout revient comme au début du tour.`
    );
  }

  // -----------------------------------------
  // ANNULER L'EFFET
  // Copie de la partie juste avant le début de l'effet en cours :
  // tant qu'aucun effet n'est en cours, on garde une copie à jour.
  // -----------------------------------------
  const effectSnapshotRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (setup.setupPhase !== 'battle' || effectInProgress) return;
    effectSnapshotRef.current = captureStateSnapshot(state);
  });

  /** Vrai si l'effet en cours peut être annulé (il a commencé pendant ce tour). */
  const canCancelEffect =
    effectInProgress &&
    !!effectSnapshotRef.current &&
    effectSnapshotRef.current.turnId === state.turnId;

  function cancelEffect() {
    if (!effectInProgress) return;

    const snapshot = effectSnapshotRef.current;

    if (!snapshot || snapshot.turnId !== state.turnId) {
      state.setMessage("Cet effet ne peut pas être annulé : termine-le.");
      return;
    }

    ignoreTriggerBoardRef.current = snapshot.board;
    restoreStateSnapshot(state, snapshot);
    attackResolution.clearAttackPrompts();
    state.setMessage("✖ Effet annulé : tout revient comme avant.");
  }

  /** Bloque une action tant qu'un effet est en cours. */
  function locked<Args extends unknown[], R>(action: (...args: Args) => R) {
    return (...args: Args): R | undefined => {
      if (effectInProgress) {
        state.setMessage(EFFECT_LOCK_MESSAGE);
        return undefined;
      }
      return action(...args);
    };
  }

  const effectGuards = {
    handleHandCardPress: locked(selection.handleHandCardPress),
    handleEndTurn: locked(screenActions.handleEndTurn),
    handleSelectAttack: locked(screenActions.handleSelectAttack),
    handleActivateTalent: locked(screenActions.handleActivateTalent),
    handleDiscardCardPress: locked(screenActions.handleDiscardCardPress),
    retreatSelectedPokemon: locked(retreat.retreatSelectedPokemon),
    activateSelectedTrainerCard: locked(trainerActions.activateSelectedTrainerCard),
    activateInvocationSupporter: locked(invocation.activateInvocationSupporter),
    startTrainerCoinFlip: locked(coinFlow.startTrainerCoinFlip),
    // Attaquer reste possible si l'effet en cours est justement « appuie de nouveau sur Attaquer ».
    tryAttackSelectedPokemon: () => {
      if (effectInProgress && !isOnlyAttackAfterCoinPending(lockSource)) {
        state.setMessage(EFFECT_LOCK_MESSAGE);
        return;
      }
      return attackSelection.tryAttackSelectedPokemon();
    },
  };

  return {
    ...state,
    ...setup,
    ...targeting,
    ...selection,
    ...coinFlow,
    ...trainerActions,
    ...invocation,
    ...attackSelection,
    ...attackResolution,
    ...retreat,
    ...turn,
    ...restart,
    ...cellPress,
    ...screenActions,
    chooseDragonEnergy,
    undoTurn,
    // Effet en cours : actions bloquées + annulation
    ...effectGuards,
    effectInProgress,
    canCancelEffect,
    cancelEffect,
    // Code des cartes : clic sur un joueur pendant un choix de cible.
    handlePlayerTargetPress: (player: Player) => {
      if (scripts.handleScriptPlayerPress(player)) return;
      targeting.handlePlayerTargetPress(player);
    },
    canSelectPlayerTarget: (player: Player) =>
      scripts.canScriptSelectPlayer(player) || targeting.canSelectPlayerTarget(player),
    answerScriptOptional: scripts.answerScriptOptional,
    answerScriptCard: scripts.answerScriptCard,
    scriptCardChoices: scripts.scriptCardChoices,
    scriptAttackChoices: scripts.scriptAttackChoices,
    cardSeries,
  };
}

/** Tout ce que renvoie `useGame` : l'état de la partie et les actions du joueur. */
export type GameApi = ReturnType<typeof useGame>;

/**
 * Copie de tout l'état de `useGameState` : chaque valeur qui a son setter
 * (`board` / `setBoard`, `round` / `setRound`, …).
 */
function captureStateSnapshot(state: Record<string, unknown>): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};

  for (const key of Object.keys(state)) {
    if (key.startsWith('set')) continue;

    const setterName = `set${key[0].toUpperCase()}${key.slice(1)}`;
    if (typeof state[setterName] === 'function') {
      snapshot[key] = state[key];
    }
  }

  return snapshot;
}

/** Remet l'état copié par `captureStateSnapshot`. */
function restoreStateSnapshot(state: Record<string, unknown>, snapshot: Record<string, unknown>) {
  for (const [key, value] of Object.entries(snapshot)) {
    const setter = state[`set${key[0].toUpperCase()}${key.slice(1)}`];
    if (typeof setter === 'function') {
      // La fonction est passée telle quelle si la valeur en est une (cas improbable).
      (setter as (next: unknown) => void)(typeof value === 'function' ? () => value : value);
    }
  }
}
