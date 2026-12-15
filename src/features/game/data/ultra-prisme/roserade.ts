import type { PokemonCard } from '@/features/game/types';

export const roserade: PokemonCard = {
  id: 'roserade-001',
  name: 'Roserade',
  stage: 'niveau1',
  variant: 'normal',
  type: 'plante',
  maxHp: 100,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/roserade-card.png'),
  attacks: [
    
    {
  name: 'Poison Tendant',
  damage: 0,
  energyCost: 1,
  requiredEnergies: {
    plante: 1,
  },
  script: [
    
    { action: 'switch', target: { side: 'opponent', who: 'active' } },
    
    { action: 'condition', conditions: ['poison'],  target: { side: 'opponent', who: 'active' } },
  ],
  effectText:
    "Échangez l'un des Pokémon de votre adversaire avec son Pokémon Actif. Le nouveau Pokémon Actif est maintenant Empoisonné.",
},
    {
      name: 'Floramixeur',
      damage: 100, 
      energyCost: 3,

      requiredEnergies: {
        plante: 2,
      },
    
 script: [
  { action: 'choose', amount: 99, options: [
    { label: 'Déplacer une Énergie Plante', script: [
      { action: 'moveEnergy', amount: 1, energyType: 'plante',
        target: { side: 'own', who: 'chosen' } },
    ] },
  ] },
],
  effectText:
    "Déplacez autant d'Énergies Plante que vous le souhaitez de vos Pokémon vers vos autres Pokémon de la manière que vous voulez.",
},
 

      
    ],
};