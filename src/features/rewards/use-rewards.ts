import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useSkins } from '@/features/shop/skins-context';

import { fetchRewards, type RewardResult, type RewardsState } from './api';

/**
 * État des récompenses (calendrier, quêtes, Classé) + une fonction pour en récupérer une.
 * `reveal` : ce que le joueur vient d'obtenir (affiché dans la fenêtre RewardReveal).
 */
export function useRewards() {
  const { token } = useAuth();
  const { setOwnedSkins } = useSkins();
  const [state, setState] = useState<RewardsState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState<RewardResult | null>(null);

  const load = useCallback(() => {
    if (!token) {
      setError('Connecte-toi pour voir tes récompenses.');
      return;
    }
    fetchRewards(token)
      .then((next) => {
        setState(next);
        setError(null);
      })
      .catch((reason: Error) => setError(reason.message));
  }, [token]);

  useEffect(load, [load]);

  // Nouvelle journée à 8 h : on recharge
  useEffect(() => {
    const timer = setInterval(() => {
      if (state && Date.now() >= state.nextResetAt) load();
    }, 30000);
    return () => clearInterval(timer);
  }, [state, load]);

  /** Récupère une récompense : `request` appelle le serveur avec le jeton. */
  async function claim(request: (token: string) => Promise<RewardsState>) {
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      const next = await request(token);
      setState(next);
      setOwnedSkins(next.skins ?? []); // nouvelle carte spéciale : visible tout de suite
      if (next.result) setReveal(next.result);
    } catch (reason) {
      setError((reason as Error).message);
      load();
    } finally {
      setBusy(false);
    }
  }

  return { token, state, error, busy, claim, reveal, closeReveal: () => setReveal(null) };
}

/** « 3 h 12 min », « 2 j 5 h » */
export function timeUntil(timestamp: number) {
  const minutes = Math.max(0, Math.ceil((timestamp - Date.now()) / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days} j ${hours} h`;
  return hours > 0 ? `${hours} h ${String(minutes % 60).padStart(2, '0')} min` : `${minutes} min`;
}
