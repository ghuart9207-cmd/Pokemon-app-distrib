import type { PokemonCard } from '@/features/game/types';

export const gardevoirtcg: PokemonCard = {
  id: 'gardevoirtcg-001',
  name: 'Gardevoir',
  stage: 'niveau2',
  variant: 'normal',
  type: 'psy',
  maxHp: 110,
  retreatCost: 2,
  artwork: require('../../../../../assets/images/gardevoir-tcg.png'),
   talent: {
  name: 'Ombre Psy',
  type: 'activated',
  effect: 'script', description: 'Une fois pendant votre tour, vous pouvez attacher une Energie psy à l’un de vos Pokémon Psy.', script: [
  
     { action: 'attachEnergy', amount: 1, energyType: 'psy', target: { side: 'own', who: 'chosen', filter: { pokemonTypes: ['psy'],} } },],
  
  
},
  attacks: [
   {
      name: 'Piqure Psy',
      damage: 60,
      energyCost: 3,
      requiredEnergies: {
        psy: 2,
      },
      
    },
    
  ],
};