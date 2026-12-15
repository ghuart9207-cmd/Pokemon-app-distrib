import type { PokemonCard } from '@/features/game/types';

export const bamboisellegx: PokemonCard = {
  id: 'bamboisellegx-001',
  name: 'Bamboiselle GX',
  stage: 'base',
  variant: 'gx',
  ultraChimere: true,
  type: 'metal',
  maxHp: 200,
  retreatCost: 4,
  
  artwork: require('../../../../../assets/images/bamboisellegx-card.png'),
  attacks: [
    
    {
      
      name: 'Chute Propulsée',
      damage: 30,
      energyCost: 3,
      requiredEnergies: {
        metal: 1,
      },

      
      effects: [
  {
    type: 'bonusDamagePerTargetRetreatCost',
    amount: 30,
  },
],
effectText:
  'Cette attaque inflige 30 dégâts supplémentaires pour chaque Énergie dans le coût de retraite du Pokémon actif de votre adversaire.',
    },
    {
      
      name: 'Pression Lunaire',
      damage: 130,
      energyCost: 4,
      requiredEnergies: {
        metal: 1,
      },

      
    },
    
  ],
};