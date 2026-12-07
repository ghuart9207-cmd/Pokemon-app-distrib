import type { PokemonCard } from '@/features/game/types';

export const dracolossetcg: PokemonCard = {
  id: 'dracolossetcg-001',
  name: 'Dracolosse',
  stage: 'niveau2',
  variant: 'normal',
  type: 'dragon',
  dragonEnergyTypes: ['eau', 'electrique'],
  maxHp: 160,
  retreatCost: 3,
  artwork: require('../../../../../assets/images/dracolosse-tcg.png'),
   
  attacks: [
    {
      name: 'Draco-Météore',
      damage: 0, 
      energyCost: 4,

      requiredEnergies: {
        eau: 1,
        electrique: 1,
      },
    
 script: [
  { action: 'choose', amount: 3, options: [
    { label: 'Infligez 50 dégâts', script: [
      { action: 'counters', amount: 5,
        target: { side: 'opponent', who: 'chosen' } },
    ] },
   
  ] },
],
  effectText:
    "Choisissez un des pokémon de votre adversaire 3 fois, pour chaque fois ou un pokémon est choisi, il subit 50 dégâts.",
},
    
  ],
};