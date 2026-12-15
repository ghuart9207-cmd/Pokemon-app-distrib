import type { PokemonCard } from '@/features/game/types';

export const noadkokodalola: PokemonCard = {
  id: 'noadkokodalola-001',
  name: 'Noadkoko d\'Alola',
  stage: 'niveau1',
  variant: 'normal',
  type: 'dragon',
  dragonEnergyTypes: ['plante', 'plante'],
  maxHp: 130,
  retreatCost: 3,
  artwork: require('../../../../../assets/images/noadkokodalola-card.png'),
  attacks: [
    {
      name: 'Paradis Noadkoko',
      damage: 0,
      energyCost: 1,

       
         script: [
  {
    action: 'choose',
    amount: 2,
    options: [
      
      {
        label: 'Faire évoluer un Noeunoeuf',
        script: [
          {
            action: 'evolve',
            pokemonName: 'Noadkoko d\'Alola',
            target: { side: 'own', who: 'chosen', filter: { pokemonNames: ['Noeunoeuf'] } },
          },
        ],
      },
    ],
  },
],
effectText: "Vous pouvez faire évoluer 2 Noeunoeuf en Noadkoko d\'Alola .",
  
    },
    
    {
      name: 'Barrage de Draco Météore',
      damage: 0,
      energyCost: 3,

        requiredEnergies: { plante: 1,  },
         coinCountPerAttachedEnergy: 'plante',
  damagePerFace: 80,
  effectText:
    'Lancez une pièce pour chaque Énergie Plante attachée à ce Pokémon. Cette attaque inflige 80 dégâts pour chaque côté face.',
    },
      
    ],
};