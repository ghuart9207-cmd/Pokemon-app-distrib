import { ImageBackground, Pressable, Text, View } from 'react-native';

import { PokemonBoardCard } from '@/features/game/components/cards/pokemon-board-card';
import type { BoardState, PokemonInPlay } from '@/features/game/types';
import { styles } from './pokemon-board.styles';

const rows = ['A', 'B', 'C', 'D'];

const columns = [1, 2, 3, 4];

const rowPositions: Record<string, `${number}%`> = {
  A: '2.3%',
  B: '25.9%',
  C: '56.2%',
  D: '79.2%',
};

const columnPositions: Record<string, `${number}%`> = {
  '1': '10.5%',
  '2': '31.2%',
  '3': '51.5%',
  '4': '72.2%',
};

// Taille du plateau et des cases (voir pokemon-board.styles.ts) : sert à placer les flèches.
const BOARD_WIDTH = 900;
const BOARD_HEIGHT = 946;
const CELL_WIDTH = BOARD_WIDTH * 0.155;
const CELL_HEIGHT = BOARD_HEIGHT * 0.212;

// Flèche bleue de l'ordre d'attaque : taille et hauteur (au niveau de l'image de la carte).
const ARROW_WIDTH = 42;
const ARROW_HEIGHT = 30;
const ARROW_IMAGE_LEVEL = 0.3; // 0 = haut de la carte, 1 = bas
const ARROW_COLOR = '#1e88ff';

function percentToPixels(percent: string, size: number) {
  return (parseFloat(percent) / 100) * size;
}

type PokemonBoardProps = {
  board: BoardState;
  // Flèches bleues : case → côté d'où vient la flèche
  attackArrows?: Record<string, 'left' | 'right'>;
  selectedCell: string | null;
  onCellPress: (cellName: string) => void;
  onToolPress: (cellName: string, pokemon: PokemonInPlay) => void;
};

export function PokemonBoard({
  board,
  attackArrows,
  selectedCell,
  onCellPress,
  onToolPress,
}: PokemonBoardProps) {
  return (
    <ImageBackground
      source={require('../../../../../assets/images/plateau-pokemon.png')}
      style={styles.boardBackground}
      resizeMode="stretch"
    >
      {rows.map((row) =>
        columns.map((column) => {
          const cellName = `${row}${column}`;
          const pokemon = board[cellName];

          return (
            <Pressable
              key={cellName}
              onPress={() => onCellPress(cellName)}
              style={[
                styles.boardImageCell,
                {
                  top: rowPositions[row],
                  left: columnPositions[String(column)],
                },
                selectedCell === cellName && styles.selectedImageCell,
              ]}
            >
              {!pokemon && <Text style={styles.imageCellLabel}>{cellName}</Text>}
              {pokemon && (
                <PokemonBoardCard
                  pokemon={pokemon}
                  onToolPress={() => onToolPress(cellName, pokemon)}
                />
              )}
            </Pressable>
          );
        })
      )}

      {/* Ordre d'attaque : flèches bleues vers le ou les Pokémon qui doivent attaquer ensuite */}
      {Object.entries(attackArrows ?? {}).map(([cellName, side]) => {
        const cellLeft = percentToPixels(columnPositions[cellName.slice(1)], BOARD_WIDTH);
        const cellTop = percentToPixels(rowPositions[cellName[0]], BOARD_HEIGHT);
        const left = side === 'left' ? cellLeft - ARROW_WIDTH - 2 : cellLeft + CELL_WIDTH + 2;
        const top = cellTop + CELL_HEIGHT * ARROW_IMAGE_LEVEL - ARROW_HEIGHT / 2;

        return (
          <View
            key={`arrow-${cellName}`}
            pointerEvents="none"
            style={[arrowStyles.arrow, { left, top, flexDirection: side === 'left' ? 'row' : 'row-reverse' }]}
          >
            <View style={arrowStyles.shaft} />
            <View style={side === 'left' ? arrowStyles.headRight : arrowStyles.headLeft} />
          </View>
        );
      })}
    </ImageBackground>
  );
}

const arrowStyles = {
  arrow: {
    position: 'absolute' as const,
    width: ARROW_WIDTH,
    height: ARROW_HEIGHT,
    alignItems: 'center' as const,
    zIndex: 20,
  },
  shaft: {
    width: ARROW_WIDTH - 18,
    height: 10,
    backgroundColor: ARROW_COLOR,
  },
  // pointe vers la droite (flèche venant de la gauche)
  headRight: {
    width: 0,
    height: 0,
    borderTopWidth: ARROW_HEIGHT / 2,
    borderBottomWidth: ARROW_HEIGHT / 2,
    borderLeftWidth: 18,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: ARROW_COLOR,
  },
  // pointe vers la gauche (flèche venant de la droite)
  headLeft: {
    width: 0,
    height: 0,
    borderTopWidth: ARROW_HEIGHT / 2,
    borderBottomWidth: ARROW_HEIGHT / 2,
    borderRightWidth: 18,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: ARROW_COLOR,
  },
};
