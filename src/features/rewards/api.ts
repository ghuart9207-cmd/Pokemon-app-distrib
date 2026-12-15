import { apiRequest } from '@/features/auth/api';
import type { BoosterType } from '@/features/shop/skins';

/** Une récompense : des pièces, une Pokéball ou un booster. */
export type Reward = { coins?: number; pokeball?: boolean; booster?: BoosterType };

/** Ce que le joueur vient d'obtenir (renvoyé par le serveur). */
export type RewardResult = {
  coins?: number;
  pokeball?: boolean;
  /** Pokémon obtenu avec la Pokéball (kanto-025…) */
  pokemonId?: string;
  booster?: BoosterType;
  /** carte spéciale sortie du booster */
  skinId?: string;
};

export type CalendarDay = {
  day: number;
  date: string;
  unlocksAt: number;
  reward: Reward;
  unlocked: boolean;
  claimed: boolean;
};

export type Quest = {
  id: string;
  title: string;
  coins?: number;
  done: boolean;
  claimed: boolean;
  endsAt?: number;
  progress?: number;
  target?: number;
};

export type RankedTier = { elo: number; coins: number; reached: boolean; claimed: boolean };

export type RewardsState = {
  now: number;
  nextResetAt: number;
  coins: number;
  skins: string[];
  calendar: {
    firstDay: string;
    startsAt: number;
    endsAt: number;
    open: boolean;
    days: CalendarDay[];
  };
  quests: { daily: Quest[]; threeDay: Quest; monthly: Quest };
  ranked: { elo: number; best: number; tiers: RankedTier[] };
  result?: RewardResult;
};

export function fetchRewards(token: string) {
  return apiRequest<RewardsState>('/rewards', { token });
}

export function claimCalendarDay(token: string, day: number) {
  return apiRequest<RewardsState>('/rewards/calendar', { method: 'POST', token, body: { day } });
}

export function claimQuest(token: string, questId: string, booster?: BoosterType) {
  return apiRequest<RewardsState>('/rewards/quest', { method: 'POST', token, body: { questId, booster } });
}

export function claimRankedTier(token: string, elo: number) {
  return apiRequest<RewardsState>('/rewards/ranked', { method: 'POST', token, body: { elo } });
}
