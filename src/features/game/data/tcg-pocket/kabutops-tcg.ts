import type { PokemonCard } from '@/features/game/types';

export const kabutopstcg: PokemonCard = {
  id: 'kabutopstcg-001',
  name: 'Kabutops',
  stage: 'niveau2',
  variant: 'normal',
  type: 'combat',
  maxHp: 140,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/kabutops-tcg.png'),
   
  attacks: [
   {
      name: 'Vampirisme',

      damage: 50,

      energyCost: 1,
      requiredEnergies: {
        combat: 1,
      },

      effects: [
        {
          type: 'healSelfByDamageDealt',
          amount: 0,
        },
      ],

      effectText:
        'Soignez à ce Pokémon la même quantité de dégâts que cette attaque a infligée au Pokémon actif de votre adversaire.',
    },
    
  ],
};