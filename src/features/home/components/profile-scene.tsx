import { useState } from 'react';
import { Image, View } from 'react-native';

import { COLORS } from '@/features/ui/theme';

import {
  SCENE_BACKGROUNDS,
  SCENE_POKEMON,
  SCENE_TRAINERS,
  findSceneItem,
  type SceneChoice,
} from '../data/profile-scene';

// ---------------------------------------------------------------------
// RÉGLAGES DE LA SCÈNE (à modifier ici)
// ---------------------------------------------------------------------
/** Hauteur du dresseur (part de la hauteur de la scène). */
const TRAINER_HEIGHT = 0.92;
/** Position du centre du dresseur (0 = bord gauche, 1 = bord droit). */
const TRAINER_CENTER_X = 0.3;
/** Hauteur du Pokémon (part de la hauteur de la scène). */
const POKEMON_HEIGHT = 0.42;
/** Position du centre du Pokémon. */
const POKEMON_CENTER_X = 0.62;
/** Le Pokémon est un peu au-dessus du bas de la scène. */
const POKEMON_BOTTOM = 0.04;

/** Fond + dresseur à gauche + Pokémon à droite, à la taille du cadre. */
export function ProfileScene({ scene, borderRadius = 12 }: { scene: SceneChoice; borderRadius?: number }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const background = findSceneItem(SCENE_BACKGROUNDS, scene.background);
  const trainer = findSceneItem(SCENE_TRAINERS, scene.trainer);
  const pokemon = findSceneItem(SCENE_POKEMON, scene.pokemon);

  const { width, height } = size;
  const trainerHeight = height * TRAINER_HEIGHT;
  const trainerWidth = trainerHeight * (trainer?.ratio ?? 0.5);
  const pokemonHeight = height * POKEMON_HEIGHT;
  const pokemonWidth = pokemonHeight * (pokemon?.ratio ?? 1);

  return (
    <View
      style={{ flex: 1, borderRadius, overflow: 'hidden', backgroundColor: COLORS.background }}
      onLayout={(event: { nativeEvent: { layout: { width: number; height: number } } }) =>
        setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })
      }
    >
      {background && (
        <Image
          source={background.image as never}
          style={{ position: 'absolute', left: 0, top: 0, width, height }}
          resizeMode="cover"
        />
      )}
      {trainer && width > 0 && (
        <Image
          source={trainer.image as never}
          style={{
            position: 'absolute',
            bottom: 0,
            left: width * TRAINER_CENTER_X - trainerWidth / 2,
            width: trainerWidth,
            height: trainerHeight,
          }}
          resizeMode="contain"
        />
      )}
      {!!pokemon?.image && width > 0 && (
        <Image
          source={pokemon.image as never}
          style={{
            position: 'absolute',
            bottom: height * POKEMON_BOTTOM,
            left: width * POKEMON_CENTER_X - pokemonWidth / 2,
            width: pokemonWidth,
            height: pokemonHeight,
          }}
          resizeMode="contain"
        />
      )}
    </View>
  );
}
