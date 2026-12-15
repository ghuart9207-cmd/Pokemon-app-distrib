/** Messages échangés avec le serveur temps réel (voir server/realtime.js). */

import type { CardSeries } from '@/features/game/types';

/** Place d'un joueur dans la partie : 1 = celui qui a créé le salon, 2 = celui qui l'a rejoint. */
export type Seat = 1 | 2;

/** Les actions de jeu qui circulent entre les deux joueurs. */
export type ActionName =
  | 'cell'
  | 'hand'
  | 'target'
  | 'tool'
  | 'koEnergy'
  | 'invocationSelect'
  | 'selectAttack'
  | 'attack'
  | 'retreat'
  | 'trainer'
  | 'invocationSupporter'
  | 'endTurn'
  | 'trainerCoin'
  | 'coinSide'
  | 'validateCoin'
  | 'victorious'
  | 'talent'
  | 'optionalDiscard'
  | 'discardAllChoice'
  | 'optionalBonusChoice'
  | 'ownBenchTarget'
  | 'optionalEffectChoice'
  | 'discardSummonSelect'
  | 'energyGatherDone'
  | 'energyGatherSelect'
  | 'forfeit'
  | 'undoTurn'
  | 'dragonEnergy'
  | 'setupSubmit'
  | 'scriptOptional'
  | 'scriptCard'
  // talent depuis la défausse (Darkrai GX : Renouveau)
  | 'discardTalent'
  // « Annuler l'effet » en cours
  | 'cancelEffect'
  | 'restart'
  | 'restartSame'
  // égalité acceptée (ajoutée par le serveur)
  | 'agreeDraw'
  | 'setupToggle'
  | 'setupConfirm'
  | 'invAdd'
  | 'invRemove'
  | 'invConfirm';

/** Une action telle que renvoyée par le serveur, numérotée dans l'ordre d'arrivée. */
export type OnlineAction = {
  seq: number;
  from: Seat;
  name: ActionName;
  payload: unknown[];
};

export type RoomPlayer = {
  seat: Seat;
  pseudo: string;
  avatarUrl: string;
  /** Cartes spéciales achetées en boutique (ex : margie-fullart) */
  skins?: string[];
  connected: boolean;
};

export type RoomState = {
  code: string;
  /** Série de cartes de la partie (la même pour les deux joueurs). */
  series: CardSeries;
  /** true : partie classée (ELO en jeu) ; false : amicale. */
  ranked: boolean;
  /** Ma place dans la partie. */
  you: Seat;
  /** Les deux places (null = personne). */
  players: [RoomPlayer | null, RoomPlayer | null];
};

export type ServerMessage =
  | { type: 'authed' }
  | {
      type: 'room_joined';
      code: string;
      series?: CardSeries;
      ranked?: boolean;
      you: Seat;
      players: [RoomPlayer | null, RoomPlayer | null];
      log: OnlineAction[];
    }
  | { type: 'room_update'; players: [RoomPlayer | null, RoomPlayer | null] }
  | ({ type: 'action' } & OnlineAction)
  | { type: 'match_recorded' }
  | ({ type: 'room_meta'; notice?: string } & RoomMeta)
  | { type: 'presence'; players: OnlinePlayer[] }
  | { type: 'chat_message'; message: ChatMessage }
  | { type: 'error'; code: string; message: string };

/** Demandes qu'un joueur peut faire à l'adversaire (qui accepte ou refuse). */
export type ProposalKind = 'draw' | 'pause' | 'restartSame' | 'restart';

/** Chrono, pause et demande en cours (envoyés par le serveur). */
export type RoomMeta = {
  /** La partie est finie (abandon, égalité, fin normale). */
  finished: boolean;
  /** Tour en cours : à qui, et temps restant (en ms) au moment de l'envoi. */
  turn: { player: Seat; remainingMs: number } | null;
  /** Pause en cours : temps restant (ms) et qui est prêt. */
  pause: { remainingMs: number; ready: { 1: boolean; 2: boolean } } | null;
  /** Demande qui attend une réponse. */
  proposal: { kind: ProposalKind; from: Seat } | null;
  /** Demandes déjà faites pendant ce tour, par joueur. */
  used: { 1: ProposalKind[]; 2: ProposalKind[] };
};

/** Message privé entre deux joueurs. */
export type ChatMessage = {
  id: number;
  from: number;
  to: number;
  body: string;
  createdAt: string;
  readAt: string | null;
  fromPseudo?: string;
  fromAvatarUrl?: string | null;
};

/** Joueur connecté au serveur (liste affichée dans le menu). */
export type OnlinePlayer = {
  id: number;
  pseudo: string;
  inGame: boolean;
};
