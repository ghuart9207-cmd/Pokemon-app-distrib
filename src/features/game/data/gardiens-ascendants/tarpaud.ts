import type { PokemonCard } from '@/features/game/types';

export const tarpaud: PokemonCard = {
  id: 'tarpaud-001',
  name: 'Tarpaud',
  stage: 'niveau2',
  variant: 'normal',
  type: 'eau',
  maxHp: 130,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/tarpaud-card.png'),
  attacks: [
    {
      name: 'Liste d’Appel',
      damage: 0,
      energyCost: 1,

        requiredEnergies: { eau: 1,  },
         script: [
  {
    action: 'choose',
    amount: 2,
    options: [
      { label: 'Invoquer un Ptitard', script: [{ action: 'summon', pokemonName: 'Ptitard' }] },
      {
        label: 'Faire évoluer un Ptitard',
        script: [
          {
            action: 'evolve',
            pokemonName: 'Tetarte',
            target: { side: 'own', who: 'chosen', filter: { pokemonNames: ['Ptitard'] } },
          },
        ],
      },
    ],
  },
],
effectText: "Effectuez jusqu'à 2 actions : invoquez un Ptitard, ou faites évoluer un de vos Ptitard en Têtarte.",
  
    },
    
    {
      name: 'Hyper Saut',
      damage: 100,
      energyCost: 3,

        requiredEnergies: { eau: 1,  },
         effects: [
    { type: 'returnSelfToHand', amount: 0, returnToHandReplacement: 'normal' },
  ],
  effectText: 'Remettez ce Pokémon ainsi que les cartes Outils Pokémon lui étant attachées dans votre main, avec ses énergies.',
    },
      
    ],
};