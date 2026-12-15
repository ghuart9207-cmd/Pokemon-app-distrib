import type { PokemonCard } from '@/features/game/types';

export const ptitard: PokemonCard = {
  id: 'ptitard-001',
  name: 'Ptitard',
  stage: 'base',
  variant: 'normal',
  type: 'eau',
  maxHp: 60,
  retreatCost: 1,
  
  artwork: require('../../../../../assets/images/ptitard-card.png'),
  attacks: [
    
    {
      
      name: 'Pistolet à O',
      damage: 10,
      energyCost: 1,
      requiredEnergies: {
        eau: 1,
      },

      
    },
    {
      
      name: 'Hydrocanon',
      damage: 30,
      energyCost: 3,
      

      effects: [{      type: 'damagePerAttachedEnergy',   energyType: 'eau',   amount: 10,    },],
     effectText:
    'Cette attaque inflige 10 dégâts supplémentaires pour chaque Énergie Eau attachée à ce Pokémon .',
        
    },
    
  ],
};