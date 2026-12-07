import type { PokemonCard } from '@/features/game/types';

export const meltmetaltcg: PokemonCard = {
  id: 'meltmetaltcg-001',
  name: 'Melmetal',
  stage: 'niveau1',
  variant: 'normal',
  type: 'metal',
  maxHp: 130,
  retreatCost: 3,
  artwork: require('../../../../../assets/images/melmetal-tcg.png'),
   talent: {
  name: 'Strate Dure',
  type: 'passive',
  effect: 'reduceAllAttackDamage',
  amount: 20,
  description: 'Ce Pokémon subit 20 dégâts de moins provenant des attaques.',
},
  attacks: [
    {
      name: 'Gros Impact',
      damage: 120,
      energyCost: 4,
      
      requiredEnergies: {
        metal: 3,
      },

    },
  ],
};