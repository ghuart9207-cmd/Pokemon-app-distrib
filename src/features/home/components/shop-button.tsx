import { useRouter } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { COLORS, FONTS } from '@/features/ui/theme';

const POKEBALL_IMAGE = require('../../../../assets/images/boutique/pokeball.png');

/** Panneau « Boutique » (menu d'accueil, sous le journal de combat). */
export function ShopButton() {
  const router = useRouter();
  const { player } = useAuth();

  // Pas connecté à un compte : pas de boutique.
  if (!player) return null;

  return (
    <Pressable
      style={({ pressed }: { pressed: boolean }) => [styles.box, pressed && styles.pressed]}
      onPress={() => router.push('/boutique')}
      accessibilityRole="button"
    >
      <View style={styles.row}>
        <Image source={POKEBALL_IMAGE} style={styles.icon} />
        <Text style={styles.title}>Boutique</Text>
      </View>
      <Text style={styles.text}>Ta Pokéball du jour et tes Pokémon</Text>
    </Pressable>
  );
}

const styles = {
  box: {
    minWidth: 240,
    maxWidth: 360,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 4,
  },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  icon: { width: 20, height: 20 },
  title: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 16 },
  text: { color: COLORS.textMuted, fontSize: 14 },
};
