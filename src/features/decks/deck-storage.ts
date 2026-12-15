import { Platform } from 'react-native';

import { apiRequest } from '@/features/auth/api';

import type { CardSeries } from '@/features/game/types';

/**
 * Deck enregistré : les cartes choisies, et les Invocations choisies
 * (Fan Club, Pokémon qui invoquent), comme à la préparation d'une partie.
 */
export type SavedDeck = {
  id: string;
  name: string;
  series: CardSeries;
  cardIds: string[];
  invocationCardIds: string[];
  // Pokémon qui invoque -> ids des Pokémon choisis.
  summonChoiceIds: Record<string, string[]>;
  updatedAt: number;
};

// =====================================================================
// DECKS : enregistrés sur le serveur avec le compte (on les retrouve sur tous les appareils).
// Une copie reste dans ce navigateur pour un affichage immédiat ; le serveur fait foi.
// La première fois sur ce navigateur, les decks déjà présents ici sont ajoutés à ceux du compte.
// =====================================================================

const STORAGE_PREFIX = 'pokemon-version-vincent-decks-';
const MIGRATED_PREFIX = 'pokemon-version-vincent-decks-envoyes-';
// Copie de secours des decks de ce navigateur, faite avant chaque remplacement par ceux du serveur.
const BACKUP_PREFIX = 'pokemon-version-vincent-decks-secours-';

// Sur mobile, les decks ne sont gardés qu'en mémoire (comme le jeton de connexion).
const memoryDecks: Record<string, SavedDeck[]> = {};

/** Decks enregistrés sur cet appareil pour ce compte. */
export function loadDecks(playerId: number): SavedDeck[] {
  const key = `${STORAGE_PREFIX}${playerId}`;

  if (Platform.OS === 'web') {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as SavedDeck[]) : [];
    } catch {
      return memoryDecks[key] ?? [];
    }
  }

  return memoryDecks[key] ?? [];
}

/** Copie locale (ce navigateur / cet appareil). */
function writeLocal(playerId: number, decks: SavedDeck[]) {
  const key = `${STORAGE_PREFIX}${playerId}`;
  memoryDecks[key] = decks;

  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(key, JSON.stringify(decks));
    } catch {
      // stockage indisponible (navigation privée…) : gardé en mémoire seulement
    }
  }

  for (const listener of listeners) listener();
}

// ---------------------------------------------------------------------
// Synchronisation avec le serveur
// ---------------------------------------------------------------------
let syncToken: string | null = null;
let syncPlayerId: number | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let syncError: string | null = null;
// tant que les decks du serveur ne sont pas arrivés, on n'envoie rien (sinon on les écraserait)
let syncReady = false;
let changedBeforeReady = false;

export function getDeckSyncError() {
  return syncError;
}

/** Garde une copie de secours des decks locaux (si la liste n'est pas vide). */
function backupLocal(playerId: number) {
  if (Platform.OS !== 'web') return;
  const local = loadDecks(playerId);
  if (local.length === 0) return;
  try {
    window.localStorage.setItem(`${BACKUP_PREFIX}${playerId}`, JSON.stringify(local));
  } catch {
    // tant pis
  }
}

/** Decks de la copie de secours de ce navigateur (pour les récupérer). */
export function loadBackupDecks(playerId: number): SavedDeck[] {
  if (Platform.OS !== 'web') return [];
  try {
    const raw = window.localStorage.getItem(`${BACKUP_PREFIX}${playerId}`);
    return raw ? (JSON.parse(raw) as SavedDeck[]) : [];
  } catch {
    return [];
  }
}

function pushToServer(playerId: number, onSuccess?: () => void) {
  if (!syncToken || syncPlayerId !== playerId) return;
  if (!syncReady) {
    changedBeforeReady = true;
    return;
  }
  const token = syncToken;
  if (pushTimer) clearTimeout(pushTimer);
  // on regroupe les changements rapprochés (renommage lettre par lettre…)
  pushTimer = setTimeout(() => {
    apiRequest('/decks', { method: 'POST', body: { decks: loadDecks(playerId) }, token })
      .then(() => {
        syncError = null;
        onSuccess?.();
      })
      .catch((error: Error) => {
        syncError = `Decks non enregistrés sur le serveur : ${error.message}`;
      })
      .finally(() => {
        for (const listener of listeners) listener();
      });
  }, 600);
}

function wasMigrated(playerId: number) {
  if (Platform.OS !== 'web') return true; // sur mobile, rien n'était gardé
  try {
    return window.localStorage.getItem(`${MIGRATED_PREFIX}${playerId}`) === '1';
  } catch {
    return true;
  }
}

function markMigrated(playerId: number) {
  if (Platform.OS !== 'web') return;
  try {
    window.localStorage.setItem(`${MIGRATED_PREFIX}${playerId}`, '1');
  } catch {
    // tant pis
  }
}

/**
 * À la connexion : récupère les decks du compte sur le serveur.
 * La première fois sur ce navigateur, les decks qui n'y étaient gardés qu'en local
 * sont ajoutés à ceux du compte (rien n'est perdu).
 */
export async function syncDecksWithServer(playerId: number, token: string) {
  syncToken = token;
  syncPlayerId = playerId;
  syncReady = false;
  try {
    const { decks: serverDecks, saved } = await apiRequest<{ decks: SavedDeck[]; saved: boolean }>('/decks', {
      token,
    });
    if (syncPlayerId !== playerId) return;

    syncReady = true;
    // Ajouter les decks de ce navigateur à ceux du compte :
    // la 1re fois ici, si on a modifié pendant le chargement,
    // ou si le serveur n'a encore RIEN enregistré pour ce compte (jamais on n'efface alors).
    if (!wasMigrated(playerId) || changedBeforeReady || !saved) {
      changedBeforeReady = false;
      const local = loadDecks(playerId);
      const merged = [...serverDecks];
      for (const deck of local) {
        if (!merged.some((existing) => existing.id === deck.id)) merged.push(deck);
      }
      writeLocal(playerId, merged);
      if (merged.length !== serverDecks.length || !saved) {
        // « envoyé » seulement une fois que le serveur a bien reçu les decks
        pushToServer(playerId, () => markMigrated(playerId));
      } else {
        markMigrated(playerId);
      }
      return;
    }

    backupLocal(playerId);
    writeLocal(playerId, serverDecks);
    syncError = null;
  } catch (error) {
    syncReady = false;
    // serveur injoignable : on garde la copie locale
    syncError = `Decks du serveur indisponibles : ${(error as Error).message}`;
    for (const listener of listeners) listener();
  }
}

/** À la déconnexion : plus d'envoi au serveur. */
export function stopDeckSync() {
  syncToken = null;
  syncPlayerId = null;
  syncReady = false;
  changedBeforeReady = false;
}

/** Enregistre tous les decks de ce compte (sur cet appareil, puis sur le serveur). */
export function saveDecks(playerId: number, decks: SavedDeck[]): void {
  writeLocal(playerId, decks);
  pushToServer(playerId);
}

// Prévient les écrans ouverts quand les decks changent.
const listeners = new Set<() => void>();

export function subscribeToDecks(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Prochain nom libre : « Deck 1 », « Deck 2 »… */
export function getNextDeckName(decks: SavedDeck[]): string {
  const numbers = decks
    .map((deck) => /^Deck (\d+)$/.exec(deck.name)?.[1])
    .filter((value): value is string => value !== undefined)
    .map(Number);

  let next = decks.length + 1;
  while (numbers.includes(next)) next += 1;

  return `Deck ${next}`;
}
