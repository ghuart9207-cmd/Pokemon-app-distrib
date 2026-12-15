import type { TrainerCard } from '@/features/game/types';

export const giovannitcg: TrainerCard = {
  id: 'giovannitcg-001',
  name: 'Giovanni',
  category: 'supporter',
   artwork: require('../../../../../assets/images/giovanni-tcg.png'),

  description:
    "Pendant ce tour, les attaques de vos Pokémons infligent 10 dégâts supplémentaires au pokémon actif de votre adversaire.",

  effect: 'script',
  script: [
  {
   action: 'boost', amount: 10,      
                
    duration: 'thisTurn',
      vs: { position: 'active' },
      target: { side: 'own', who: 'all',}, },],
  
};