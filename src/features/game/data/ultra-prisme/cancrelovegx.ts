import type { PokemonCard } from '@/features/game/types';

export const cancrelovegx: PokemonCard = {
  id: 'cancrelovegx-001',
  name: 'Cancrelove GX',
  stage: 'base',
  variant: 'gx',
  ultraChimere: true,
  type: 'plante',
  maxHp: 170,
  retreatCost: 1,
  
  artwork: require('../../../../../assets/images/cancrelovegx-card.png'),
  attacks: [
    
    {
  name: 'Raid Éclair',
  damage: 30,
  energyCost: 1,
  requiredEnergies: {
    plante: 1,
  },
  script: [
    {
      action: 'attackAgain',
      
      if: { count: 'round', max: 1 },
      target: { side: 'own', who: 'self' },
    },
  ],
  effectText:
    'Si vous jouez en premier, vous pouvez attaquer une deuxième fois après cette attaque lors de votre premier tour.',
},
    {
      
      name: 'Piquant Cruel',
      damage: 60,
      energyCost: 2,
      requiredEnergies: {
        plante: 2,
      },

      effects: [ { type: 'confuse',      amount: 1, },],
      effectText:
        'Le pokémon Actif de votre adversaire est maintenant Confus.',
    },
    
  ],
};