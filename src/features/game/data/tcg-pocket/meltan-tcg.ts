import type { PokemonCard } from '@/features/game/types';

export const meltantcg: PokemonCard = {
  id: 'meltantcg-001',
  name: 'Meltan',
  stage: 'base',
  variant: 'normal',
  type: 'metal',
  maxHp: 60,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/meltan-tcg.png'),
  attacks: [
    {
      name: 'Amas',
      damage: 0,
      energyCost: 1,
      
      requiredEnergies: {
        metal: 1,
      },
script: [
     { action: 'attachEnergy', amount: 1, energyType: 'metal', target: { side: 'own', who: 'chosen', filter: {pokemonNames: ['Melmetal']} } },],
  effectText:
    'Attachez une Energie metal à l’un de vos Melmetal.',
      
    },
  ],
};