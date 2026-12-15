import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useOnline } from '@/features/online/online-context';

import { fetchShop } from './api';
import { CARD_SKINS } from './skins';

type SkinsContextValue = {
  /** cartes spéciales achetées (ids) */
  ownedSkins: string[];
  setOwnedSkins: (skins: string[]) => void;
  refreshSkins: () => void;
};

const SkinsContext = createContext<SkinsContextValue>({
  ownedSkins: [],
  setOwnedSkins: () => {},
  refreshSkins: () => {},
});

/** Garde en mémoire les cartes spéciales du joueur connecté (chargées depuis la boutique). */
export function SkinsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [ownedSkins, setOwnedSkins] = useState<string[]>([]);

  const refreshSkins = useCallback(() => {
    if (!token) {
      setOwnedSkins([]);
      return;
    }
    fetchShop(token)
      .then((shop) => setOwnedSkins(shop.skins ?? []))
      .catch(() => {});
  }, [token]);

  useEffect(refreshSkins, [refreshSkins]);

  const value = useMemo(
    () => ({ ownedSkins, setOwnedSkins, refreshSkins }),
    [ownedSkins, refreshSkins]
  );
  return <SkinsContext.Provider value={value}>{children}</SkinsContext.Provider>;
}

export function useSkins() {
  return useContext(SkinsContext);
}

/**
 * À qui appartient la carte affichée :
 * - 'me' : au joueur connecté (choix des cartes, decks) ;
 * - 1 ou 2 : au joueur 1 ou 2 de la partie. En ligne, on utilise les cartes spéciales de ce joueur
 *   (envoyées par le serveur) ; hors ligne, seul le joueur 1 (toi) a les tiennes.
 */
export type SkinOwner = 'me' | 1 | 2 | string[];

/** Image spéciale de cette carte si son propriétaire l'a achetée (sinon null). */
export function useCardSkinImage(cardId: string, owner: SkinOwner | undefined): unknown | null {
  const { ownedSkins } = useSkins();
  const { room } = useOnline();
  if (owner === undefined) return null;

  let skins: string[] = [];
  if (Array.isArray(owner)) skins = owner; // liste donnée directement (profil d'un autre joueur)
  else if (owner === 'me') skins = ownedSkins;
  else if (room) skins = room.players[owner - 1]?.skins ?? [];
  else if (owner === 1) skins = ownedSkins;

  const skin = CARD_SKINS.find((candidate) => candidate.cardId === cardId && skins.includes(candidate.id));
  return skin?.image ?? null;
}
