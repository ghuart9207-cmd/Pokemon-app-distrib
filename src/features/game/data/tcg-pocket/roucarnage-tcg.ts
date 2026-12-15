import type { PokemonCard } from '@/features/game/types';

export const roucarnagetcg: PokemonCard = {
  id: 'roucarnagetcg-001',
  name: 'Roucarnage',
  stage: 'niveau2',
  variant: 'normal',
  type: 'normal',
  maxHp: 130,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/roucarnage-tcg.png'),
   talent: {
  name: 'Déroute',
  type: 'activated',
  effect: 'script',
  description: 'Une fois pendant votre tour, votre adversaire peut échanger l’un de ses Pokémons de Banc avec son Pokémon actif.',
 script: [
    { action: 'switch',
      target: { side: 'opponent', who: 'chosen', chooser: 'opponent' } },
  ],
},
  attacks: [
   {
      name: 'Cru-Ailes',

      damage: 70,

      energyCost:2,
      

     
    },
    
  ],
};