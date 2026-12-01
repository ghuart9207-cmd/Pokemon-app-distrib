import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/features/ui/theme';

import { getAvatarSource } from '../avatars';
import { AvatarImage } from './avatar-image';

type PlayerAvatarProps = {
  avatarUrl: string | null | undefined;
  /** Taille en px (image carrée). */
  width?: number;
};

/** Image de profil carrée, ou un point d'interrogation si elle est introuvable. */
export function PlayerAvatar({ avatarUrl, width = 48 }: PlayerAvatarProps) {
  const source = getAvatarSource(avatarUrl);
  const size = { width, height: width };

  if (!source) {
    return (
      <View style={[styles.placeholder, size]}>
        <Text style={[styles.placeholderText, { fontSize: width * 0.5 }]}>?</Text>
      </View>
    );
  }

  // avec le réglage choisi par le joueur (zoom, décalage)
  return <AvatarImage avatarUrl={avatarUrl} width={size.width} height={size.height} />;
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  placeholderText: {
    color: COLORS.textMuted,
    fontWeight: '700',
  },
});
