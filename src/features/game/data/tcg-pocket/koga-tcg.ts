import type { TrainerCard } from '@/features/game/types';

export const kogatcg: TrainerCard = {
  id: 'kogatcg-001',
  name: 'Koga',
  category: 'supporter',
   artwork: require('../../../../../assets/images/koga-tcg.png'),

  description:
    "Ajoutez un de vos Smogogo à votre main (Vous pourrez le reposer au prochain tour en plus d'un autre Pokémon mais il apparaitras sans Energies).",

  effect: 'script',
    script: [
    {
      action: 'returnToHand',
      replacement: 'free',
      target: { side: 'own', who: 'chosen', filter: { pokemonNames: ['Smogogo'] } },
    },
  ],
  
};