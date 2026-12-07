import type { PokemonCard } from '@/features/game/types';

export const guerilande: PokemonCard = {
  id: 'guerilande-001',
  name: 'Guerilande',
  stage: 'base',
  variant: 'normal',
  type: 'fee',
  maxHp: 70,
  retreatCost: 1,
  
  artwork: require('../../../../../assets/images/farfaduvet-card.png'),
  talent: {
  name: 'Oeuf Frais',
  type: 'passive',
  effect: 'script',
  description: 'Aucun de vos Pokémon de type Fée ne peut etre affecté par un état spécial.',
  
  script: [
 
  { action: 'immunity', against: ['sleep', 'paralyze', 'burn', 'confuse', 'poison'], target: { side: 'own', who: 'all', filter: { pokemonTypes: ['fee'] } } },
] },



  attacks: [
    

    
    {
      name: 'Doux Baiser',
      damage: 30,
      energyCost: 2,
      requiredEnergies: {
       
        fee: 1,
      },
    },
  ],
};