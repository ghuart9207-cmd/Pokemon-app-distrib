import type { TrainerCard } from '@/features/game/types';

export const morganetcg: TrainerCard = {
  id: 'morganetcg-001',
  name: 'Morgane',
  category: 'supporter',
   artwork: require('../../../../../assets/images/morgane-tcg.png'),

  description:
    "Votre adversaire échange l’un de ses Pokémons de Banc avec un autre.",

  effect: 'script',
  script: [
  
   { action: 'switch',
      target: { side: 'opponent', who: 'chosen', chooser: 'opponent' }, },    
                
    
      
       ],
  
};