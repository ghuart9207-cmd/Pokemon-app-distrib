import type { PokemonCard } from '@/features/game/types';

export const noeunoeuf: PokemonCard = {
  id: 'noeunoeuf-001',
  name: 'noeunoeuf',
  stage: 'base',
  variant: 'normal',
  type: 'plante',
  maxHp: 50,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/noeunoeuf-card.png'),
  attacks: [
    
    {
      name: 'Lancez Chanceux',
      damage: 0,
      energyCost: 1,

      requiredEnergies: {
        plante: 1,
      },

      coinCount: 1,

      coinDamageEffects: [
        {
          side: 'face',
          condition: 'any',
          damage: 20,
        },
      ],

      effectText:
        'Lancez une pièce. Si c’est Face, cette attaque inflige 20 dégâts supplémentaires.',
    },
  ],
};