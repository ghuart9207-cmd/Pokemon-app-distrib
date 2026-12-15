import type { PokemonCard } from '@/features/game/types';

export const tetarte: PokemonCard = {
  id: 'tetarte-001',
  name: 'Tetarte',
  stage: 'base',
  variant: 'normal',
  type: 'eau',
  maxHp: 90,
  retreatCost: 2,
  
  artwork: require('../../../../../assets/images/tetarte-card.png'),
  attacks: [
    
    {
      
      name: 'Torgnoles',
      damage: 0,
      energyCost: 2,
      requiredEnergies: {
        eau: 1,
      },
coinCount: 2,

      damagePerFace: 30,

      effectText:
        'Lancez 2 pièces. Cette attaque inflige 30 dégâts pour chaque côté Face.',
      
    },
    {
      
      name: 'Grosse Vague',
      damage: 60,
      energyCost: 3,
      requiredEnergies: {
        eau: 1,
      },

     
        
    },
    
  ],
};