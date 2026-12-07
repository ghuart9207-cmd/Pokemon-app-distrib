import type { PokemonCard } from '@/features/game/types';

export const tadmorvtcg: PokemonCard = {
  id: 'tadmorvtcg-001',
  name: 'Tadmorv',
  stage: 'base',
  variant: 'normal',
  type: 'obscurite',
  maxHp: 70,
  retreatCost: 3,
  artwork: require('../../../../../assets/images/tadmorv-tcg.png'),
  attacks: [
    {
      name: 'Gaz Toxique',
      damage: 10,
      energyCost: 1,
      
      requiredEnergies: {
        obscurite: 1,
      },
effects: [
          {
            type: 'poison',
            amount: 1,
          },
        ],
      effectText: 'Le pokémon actif de votre adversaire est maintenant empoisonné.',
    },
  ],
};