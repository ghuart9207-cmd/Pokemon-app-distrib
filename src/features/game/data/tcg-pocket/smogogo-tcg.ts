import type { PokemonCard } from '@/features/game/types';

export const smogogotcg: PokemonCard = {
  id: 'smogogotcg-001',
  name: 'Smogogo',
  stage: 'niveau1',
  variant: 'normal',
  type: 'obscurite',
  maxHp: 110,
  retreatCost: 3,
  artwork: require('../../../../../assets/images/smogogo-tcg.png'),
  talent: {
  name: 'Fuite de Gaz',
  type: 'activated',
  effect: 'script',
  description: 'Une fois pendant votre tour, vous pouvez laissez le pokémon actif de votre adversaire Empoisonné.',
 
  script: [
 
  { action: 'condition', conditions: ['poison'], target: { side: 'opponent', who: 'active',  } },
] },


  attacks: [
    {
      name: 'Charge',
      damage: 30,
      energyCost: 1,
      
      requiredEnergies: {
        obscurite: 1,
      },

    },
  ],
};