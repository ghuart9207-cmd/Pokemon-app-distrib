import {
  ALL_POKEMON_CARDS,
  ALL_SERIES_POKEMON_CARDS,
  ALL_SERIES_TRAINER_CARDS,
  ALL_TRAINER_CARDS,
} from '@/features/game/data';

/**
 * Une image de profil = l'illustration d'une carte du jeu (Pokémon ou Dresseur),
 * avec un réglage facultatif : zoom et décalage.
 * Valeur enregistrée en base : `card:<id>` ou `card:<id>?z=1.5&x=0.2&y=-0.3`.
 */
const AVATAR_PREFIX = 'card:';

/** Zoom de 1 (image entière) à 4. */
export const AVATAR_MIN_ZOOM = 1;
export const AVATAR_MAX_ZOOM = 4;

export type AvatarChoice = {
  /** Valeur enregistrée en base (sans réglage), par ex. `card:pikachu-001`. */
  key: string;
  name: string;
  source: unknown;
};

/** Réglage de l'image : zoom (1 à 4) et décalage horizontal / vertical (-1 à 1). */
export type AvatarCrop = { zoom: number; x: number; y: number };

export const DEFAULT_CROP: AvatarCrop = { zoom: 1, x: 0, y: 0 };

/** Toutes les cartes du jeu (liste générale + cartes de chaque série), une seule fois chacune. */
export function getAllGameCards() {
  const seen = new Set<string>();
  return [
    ...ALL_POKEMON_CARDS,
    ...ALL_SERIES_POKEMON_CARDS,
    ...ALL_TRAINER_CARDS,
    ...ALL_SERIES_TRAINER_CARDS,
  ].filter((card) => {
    if (!card || seen.has(card.id)) return false;
    seen.add(card.id);
    return true;
  });
}

const ALL_CARDS_WITH_ART = () => getAllGameCards().filter((card) => card.artwork);

/** Texte sans accents ni majuscules, pour les recherches (« lévi » = « levi »). */
export function normalizeSearch(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Toutes les images proposées : chaque nouvelle carte ajoutée au jeu apparaît automatiquement. */
export function getAvatarChoices(): AvatarChoice[] {
  const seen = new Set<unknown>();
  const choices: AvatarChoice[] = [];
  for (const card of ALL_CARDS_WITH_ART()) {
    if (seen.has(card.artwork)) continue; // même image utilisée par deux cartes
    seen.add(card.artwork);
    choices.push({ key: `${AVATAR_PREFIX}${card.id}`, name: card.name, source: card.artwork });
  }
  return choices;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Découpe la valeur enregistrée : carte + réglage. */
export function parseAvatar(avatarUrl: string | null | undefined): { key: string; crop: AvatarCrop } | null {
  if (!avatarUrl?.startsWith(AVATAR_PREFIX)) return null;
  const [key, query = ''] = avatarUrl.split('?');
  const params = new Map(
    query
      .split('&')
      .filter(Boolean)
      .map((part) => part.split('=') as [string, string])
  );
  const read = (name: string, fallback: number) => {
    const value = Number(params.get(name));
    return Number.isFinite(value) ? value : fallback;
  };
  return {
    key,
    crop: {
      zoom: clamp(read('z', 1), AVATAR_MIN_ZOOM, AVATAR_MAX_ZOOM),
      x: clamp(read('x', 0), -1, 1),
      y: clamp(read('y', 0), -1, 1),
    },
  };
}

/** Valeur à enregistrer pour une carte et un réglage. */
export function buildAvatar(key: string, crop: AvatarCrop): string {
  const zoom = round2(clamp(crop.zoom, AVATAR_MIN_ZOOM, AVATAR_MAX_ZOOM));
  const x = round2(clamp(crop.x, -1, 1));
  const y = round2(clamp(crop.y, -1, 1));
  if (zoom === 1 && x === 0 && y === 0) return key;
  return `${key}?z=${zoom}&x=${x}&y=${y}`;
}

/** Image correspondant à la valeur enregistrée en base, ou null si elle est inconnue. */
export function getAvatarSource(avatarUrl: string | null | undefined) {
  const parsed = parseAvatar(avatarUrl);
  if (!parsed) return null;
  const cardId = parsed.key.slice(AVATAR_PREFIX.length);
  return ALL_CARDS_WITH_ART().find((card) => card.id === cardId)?.artwork ?? null;
}
