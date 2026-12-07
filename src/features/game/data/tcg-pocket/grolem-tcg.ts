import type { PokemonCard } from '@/features/game/types';

export const grolemtcg: PokemonCard = {
  id: 'grolemtcg-001',
  name: 'Grolem',
  stage: 'niveau2',
  variant: 'normal',
  type: 'combat',
  maxHp: 160,
  retreatCost: 4,
  artwork: require('../../../../../assets/images/grolem-tcg.png'),
   
  attacks: [
   {
      name: 'Damoclès',

      damage: 150,

      energyCost: 4,
      requiredEnergies: {
        combat: 1,
      },

      effects: [
        {
          type: 'recoil',
          amount: 50,
        },
      ],

      effectText:
        'Ce Pokémon s’inflige 50 dégâts.',
    },
    
  ],
};