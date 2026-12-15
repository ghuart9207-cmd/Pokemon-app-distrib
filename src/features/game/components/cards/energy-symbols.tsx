import { Fragment } from 'react';
import { Text } from 'react-native';

import type { Attack, EnergyType } from '@/features/game/types';
import { COLORLESS_ENERGY_SYMBOL, getAttackCostTypes, getTypeIcon } from '@/features/game/utils/card-labels';

// =====================================================================
// SYMBOLES D'ÉNERGIE dans les cartes (à placer à l'intérieur d'un <Text>)
//   - Énergie incolore : rond blanc
//   - Énergie Fée : cœur rose 🩷 (un emoji, de la même taille que les autres Énergies)
// =====================================================================

/** Une Énergie (ou un type). */
export function EnergySymbol({ type }: { type: EnergyType | 'incolore' }) {
  if (type === 'incolore') return <Text>{COLORLESS_ENERGY_SYMBOL}</Text>;
  return <Text>{getTypeIcon(type)}</Text>;
}

/** Le coût d'une attaque. */
export function AttackCost({ attack }: { attack: Attack }) {
  return (
    <Text>
      {getAttackCostTypes(attack).map((type, index) => (
        <Fragment key={index}>
          {index > 0 ? ' ' : ''}
          <EnergySymbol type={type} />
        </Fragment>
      ))}
    </Text>
  );
}

/** Une liste d'Énergies attachées (« Aucune » si vide). */
export function EnergyList({ energies, empty = 'Aucune' }: { energies: EnergyType[]; empty?: string }) {
  if (energies.length === 0) return <Text>{empty}</Text>;
  return (
    <Text>
      {energies.map((type, index) => (
        <Fragment key={index}>
          {index > 0 ? ' ' : ''}
          <EnergySymbol type={type} />
        </Fragment>
      ))}
    </Text>
  );
}
