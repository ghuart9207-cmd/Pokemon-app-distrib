import type { TrainerCard } from '@/features/game/types';

export const pokeball: TrainerCard = {
  id: 'pokeball-001',
  name: 'Pokeball',
  category: 'objet',
  artwork: require('../../../../../assets/images/pokeball-card.png'),
  description: 'Invoquez un Pokémon de base de 80 pv ou moins.',
  effect: 'script',
script: [ { action: 'summon', pokemon: { maxHp: 80 },
            target: { side: 'own', count: 1 } } ],

    

};