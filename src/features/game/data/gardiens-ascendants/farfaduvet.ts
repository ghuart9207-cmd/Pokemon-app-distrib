import type { PokemonCard } from '@/features/game/types';

export const farfaduvet: PokemonCard = {
  id: 'farfaduvet-001',
  name: 'Farfaduvet',
  stage: 'niveau1',
  variant: 'normal',
  type: 'fee',
  maxHp: 80,
  retreatCost: 0,
  
  artwork: require('../../../../../assets/images/farfaduvet-card.png'),
  attacks: [
    

    {
      name: 'Prix de la Douceur',
      damage: 0,
      energyCost: 1,
      script: [
  { action: 'koPenalty', amount: 150, duration: 'ownNextTurn',
    target: { side: 'opponent', who: 'active' } },
],
effectText:
  'Si le Pokémon Défenseur est mis KO lors de votre prochain tour, ses dégats mortels sont augmentés de 150.',
    },
    {
      name: 'Vent Féérique',
      damage: 30,
      energyCost: 1,
      requiredEnergies: {
       
        fee: 1,
      },
    },
  ],
};