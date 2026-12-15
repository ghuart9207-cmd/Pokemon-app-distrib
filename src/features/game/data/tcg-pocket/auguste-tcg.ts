import type { TrainerCard } from '@/features/game/types';

export const augustetcg: TrainerCard = {
  id: 'augustetcg-001',
  name: 'Auguste',
  category: 'supporter',
   artwork: require('../../../../../assets/images/auguste-tcg.png'),

  description:
    "Pendant ce tour, les attaques de vos Feunards infligent 30 dégâts supplémentaires au pokémon actif de votre adversaire.",

  effect: 'script',
  script: [
  {
   action: 'boost', amount: 30,       
                
    duration: 'thisTurn',
      vs: { position: 'active' },
      target: { side: 'own', who: 'all', filter: { pokemonNames: ['Feunard'] },}, },],
  
};