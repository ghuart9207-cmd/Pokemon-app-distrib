import type { PokemonCard } from '@/features/game/types';

export const cabliferegx: PokemonCard = {
  id: 'cabliferegx-001',
  name: 'Cablifère GX',
  stage: 'base',
  variant: 'gx',
  ultraChimere: true,
  type: 'electrique',
  maxHp: 180,
  retreatCost: 2,
  
  artwork: require('../../../../../assets/images/cabliferegx-card.png'),
  talent: {
  name: 'Système Géotechnique',
  type: 'passive',
  effect: 'script',
  description: "Évitez tous les dégâts d'attaques infligés à ce Pokémon par les Pokémon de votre adversaire auxquels est attachée une carte Outil.",
  script: [
    { action: 'immunity', from: { hasTool: true }, target: {  who: 'self', } },

],
},
  attacks: [
    
    {
      
      name: 'Cables Grondants',
      damage: 100,
      energyCost: 3,
      requiredEnergies: {
        electrique: 2,
      },

      
      
    },
   
    
  ],
};