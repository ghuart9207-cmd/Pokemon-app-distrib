import type { PokemonCard } from '@/features/game/types';

export const mewtwoextcg: PokemonCard = {
  id: 'mewtwoextcg-001',
  name: 'Mewtwo EX',
  stage: 'base',
  variant: 'ex',
  type: 'psy',
  maxHp: 150,
  retreatCost: 2,
  artwork: require('../../../../../assets/images/mewtwoex-tcg.png'),
  
  attacks: [
   {
      name: 'Sphère Psy',
      damage: 50,
      energyCost: 2,
      requiredEnergies: {
        psy: 1,
      },
      
    },
    {
      name: 'Psykoforce',
      damage: 150,
      energyCost: 4,
      requiredEnergies: {
        psy: 2,
      },
      effects: [{      type: 'discardTypedEnergy',      amount: 2,      energyType: 'eau',    },  ],
      effectText:        'Défaussez 2 Energies Psy de ce Pokémon.',
    },
    
  ],
};