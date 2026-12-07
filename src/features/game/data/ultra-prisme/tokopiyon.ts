import type { PokemonCard } from '@/features/game/types';

export const tokopiyon: PokemonCard = {
  id: 'tokopiyon-001',
  name: 'Tokopiyon',
  stage: 'base',
  variant: 'normal',
  type: 'fee',
  maxHp: 110,
  retreatCost: 1,
  artwork: require('../../../../../assets/images/tokopiyon-card.png'),
  attacks: [
    
    {
  name: 'Vague Psy',
  damage: 0,
  energyCost: 1,
  requiredEnergies: {
    fee: 1,
  },
  effects: [
  { type: 'damagePerOpponentActiveEnergy', amount: 20 },],
  effectText:
    'Cette attaque inflige 20 dégâts pour chaque Énergie attachée au Pokémon Actifs de votre adversaire.',
},
    {
      name: 'Permutation Magique',
      damage: 0, 
      energyCost: 2,

      requiredEnergies: {
        fee: 1,
      },
    
 script: [
  { action: 'choose', amount: 999, options: [
    { label: 'Déplacer un marqueur de dégâts', script: [
      { action: 'moveDamage', amount: 10,
        target: { side: 'opponent', who: 'chosen' } },
    ] },
    { label: 'Déplacer 2 marqueur de dégâts', script: [
      { action: 'moveDamage', amount: 20,
        target: { side: 'opponent', who: 'chosen' } },
    ] },
    { label: 'Déplacer 5 marqueur de dégâts', script: [
      { action: 'moveDamage', amount: 50,
        target: { side: 'opponent', who: 'chosen' } },
    ] },
    { label: 'Déplacer 10 marqueur de dégâts', script: [
      { action: 'moveDamage', amount: 100,
        target: { side: 'opponent', who: 'chosen' } },
    ] },
  ] },
],
  effectText:
    "Déplacez autant de marqueurs de dégâts que vous le souhaitez des Pokémon de votre adversaire vers ses autres Pokémon de la manière que vous voulez.",
},
 

      
    ],
};