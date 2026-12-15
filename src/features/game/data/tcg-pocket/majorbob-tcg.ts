import type { TrainerCard } from '@/features/game/types';

export const majorbobtcg: TrainerCard = {
  id: 'majorbobtcg-001',
  name: 'Major Bob',
  category: 'supporter',
   artwork: require('../../../../../assets/images/majorbob-tcg.png'),

  description:
    "Déplacez toutes les Energies électrique de vos Pokémon de Banc vers Raichu.",

  effect: 'script',
    script: [
    {
      action: 'moveEnergy',
      amount: 99,
      energyType: 'electrique',
      target: { side: 'own', who: 'all' },
      to: { side: 'own', who: 'chosen', filter: { pokemonNames: ['Raichu'] } },
    },
  ],
  
};