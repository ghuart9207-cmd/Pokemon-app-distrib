/**
 * EFFET EN COURS
 *
 * Tant qu'un effet attend un choix du joueur (cible d'une attaque, Pokémon à soigner,
 * pièce à lancer, Invocation à poser…), le joueur ne peut rien faire d'autre :
 * il termine l'effet ou appuie sur « Annuler l'effet ».
 *
 * Pour ajouter un nouvel état « en attente » au jeu : ajoute-le dans la liste ci-dessous.
 */

type LockSource = Record<string, unknown>;

/** États « en attente » : s'ils ne sont pas vides, un effet est en cours. */
const PENDING_KEYS = [
  'pendingScript',
  'pendingCoinFlip',
  'pendingAttackAfterCoin',
  'readyCoinAttack',
  'pendingBenchEnergyAttachment',
  'pendingBothPlayersSwitch',
  'pendingCoinReturnToHand',
  'pendingTrainerEffect',
  'pendingGeneratedBenchEnergy',
  'pendingEnergyTransferToBench',
  'pendingAttackSummonPlacement',
  'pendingTalentEnergyAttachment',
  'pendingTalentHeal',
  'pendingTalentToolReturn',
  'pendingDamageCounterMove',
  'pendingDiscardSummon',
  'pendingOwnBenchDamage',
  'pendingEnergyGather',
  'pendingCountersToActive',
  'pendingInvocationPlacement',
  'pendingKOEnergyMove',
  'pendingKOSurvival',
  'pendingOpponentActiveSwitch',
  'pendingOpponentTarget',
  'pendingPokemonSwitch',
  'pendingSleepResolution',
  'pendingDiscardTalentPlacement',
  // Questions posées pendant une attaque (OUI / NON, bonus, défausse…)
  'pendingDiscardAllEnergyChoice',
  'pendingOptionalBonusDamageChoice',
  'pendingOptionalAttackEffect',
  'pendingOptionalDiscardChoice',
] as const;

function isFilled(value: unknown) {
  if (value === null || value === undefined || value === false) return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Vrai si un effet attend encore un choix du joueur. */
export function isEffectInProgress(source: LockSource): boolean {
  if (source.setupPhase !== undefined && source.setupPhase !== 'battle') return false;
  if (source.gameOver) return false;

  if (PENDING_KEYS.some((key) => isFilled(source[key]))) return true;

  // Énergies Dragon à choisir (liste)
  if (isFilled(source.pendingDragonEnergyChoices)) return true;

  // Carte Dresseur activée (ex : Erika, Potion) : il reste à choisir le Pokémon.
  if (source.trainerEffectActivated && source.selectedTrainerCard) return true;

  return false;
}

/** Vrai si l'effet en cours est une attaque prête après un lancer de pièce (il faut appuyer sur Attaquer). */
export function isOnlyAttackAfterCoinPending(source: LockSource): boolean {
  if (!source.readyCoinAttack) return false;
  return !isEffectInProgress({ ...source, readyCoinAttack: null });
}

export const EFFECT_LOCK_MESSAGE =
  "⏳ Termine d'abord l'effet en cours (ou appuie sur « Annuler l'effet »).";
