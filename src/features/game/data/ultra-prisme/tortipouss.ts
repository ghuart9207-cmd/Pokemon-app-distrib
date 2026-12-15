import type { PokemonCard } from '@/features/game/types';

export const tortipouss: PokemonCard = {
  id: 'tortipouss-001',
  name: 'Tortipouss',
  stage: 'base',
  variant: 'normal',
  type: 'plante',
  maxHp: 70,
  retreatCost: 2,
  artwork: require('../../../../../assets/images/tortipouss-card.png'),
  attacks: [
    
    {
      name: 'Synthèse',
      damage: 0,
      energyCost: 1,
      requiredEnergies: {
        plante: 1,
      },

      script: [
     { action: 'attachEnergy', amount: 1, energyType: 'plante', target: { side: 'own', who: 'chosen', filter: { pokemonTypes: ['plante'] }  } },],
  effectText:
    'Attachez une Energie plante à l’un de vos Pokémon Plante.',
    },
    {
      name: 'Culbute Surprise',
      damage: 30,
      energyCost: 2,
      requiredEnergies: {
        plante: 1,
      },
    },
  ],
};