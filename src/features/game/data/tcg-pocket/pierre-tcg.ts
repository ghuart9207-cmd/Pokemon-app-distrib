import type { TrainerCard } from '@/features/game/types';

export const pierretcg: TrainerCard = {
  id: 'pierretcg-001',
  name: 'Pierre',
  category: 'supporter',
   artwork: require('../../../../../assets/images/pierre-tcg.png'),

  description:
    "Attachez une Energie combat à l’un de vos Grolem.",

  effect: 'script',
  script: [
  
   { action: 'attachEnergy', amount: 1, energyType: 'combat',  target: { side: 'own', filter: { pokemonNames: ['Grolem'] },   },    
                
    
      
       },],
  
};