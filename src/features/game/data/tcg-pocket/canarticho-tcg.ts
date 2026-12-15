import type { PokemonCard } from '@/features/game/types';

export const canartichotcg: PokemonCard = {
  id: 'canarticho-tcg-001',
  name: 'Canarticho',
  stage: 'base',
  variant: 'normal',
  type: 'normal',
  maxHp: 60,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/canarticho-tcg.png'),
  attacks: [
    {
      name: 'Coup d’Oignon',
      damage: 40,
      energyCost: 1,
      
      

    },
  ],
};