import { View } from 'react-native';

import type { GameCard } from '@/features/game/types';
import { isPokemonCard } from '@/features/game/rules';

import { PokemonHandCard } from './pokemon-hand-card';
import { TrainerHandCard } from './trainer-hand-card';

/** Taille normale des cartes (celle de la main). */
const POKEMON_SIZE = { width: 140, height: 200 };
const TRAINER_SIZE = { width: 170, height: 240 };

/**
 * Carte complète (comme dans la main), affichée à la largeur demandée.
 * Elle est dessinée à sa taille normale puis réduite ou agrandie.
 */
export function ScaledCard({ card, width }: { card: GameCard; width: number }) {
  const base = isPokemonCard(card) ? POKEMON_SIZE : TRAINER_SIZE;
  const scale = width / base.width;
  return (
    <View style={{ width, height: base.height * scale, overflow: 'hidden', borderRadius: 10 * scale }}>
      <View
        style={{
          width: base.width,
          height: base.height,
          transform: [{ scale }],
          transformOrigin: 'top left',
        }}
        pointerEvents="none"
      >
        {isPokemonCard(card) ? (
          <PokemonHandCard card={card} />
        ) : (
          <TrainerHandCard card={card} disabled={false} isSelected={false} onPress={() => {}} />
        )}
      </View>
    </View>
  );
}

/** Rapport hauteur / largeur d'une carte (pour calculer la place disponible). */
export const CARD_RATIO = POKEMON_SIZE.height / POKEMON_SIZE.width;
