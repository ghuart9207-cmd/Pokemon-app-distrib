import { Image, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/features/ui/theme';

export const COIN_IMAGE = require('../../../assets/images/boutique/piece.png');

/** Nombre de pièces avec l'image de la pièce. */
export function Coins({ amount, size = 22 }: { amount: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Image source={COIN_IMAGE} style={{ width: size, height: size }} />
      <Text style={{ color: COLORS.yellow, fontFamily: FONTS.button, fontSize: size * 0.8 }}>{amount}</Text>
    </View>
  );
}
