import { Image, View } from 'react-native';

import { COLORS } from '@/features/ui/theme';

import { getAvatarSource, parseAvatar, type AvatarCrop } from '../avatars';

type AvatarImageProps = {
  avatarUrl: string | null | undefined;
  width: number;
  height: number;
  borderRadius?: number;
  /** Réglage à utiliser à la place de celui enregistré (aperçu pendant le réglage). */
  crop?: AvatarCrop;
};

/**
 * Image de profil avec son réglage (zoom et décalage).
 * Zoom ×1 : l'illustration entière, comme sur la carte en jeu.
 * Au-delà, l'image est agrandie puis décalée à l'intérieur du cadre, qui coupe ce qui dépasse.
 */
export function AvatarImage({ avatarUrl, width, height, borderRadius = 6, crop }: AvatarImageProps) {
  const source = getAvatarSource(avatarUrl);
  const settings = crop ?? parseAvatar(avatarUrl)?.crop ?? { zoom: 1, x: 0, y: 0 };

  if (!source) {
    return (
      <View
        style={{
          width,
          height,
          borderRadius,
          backgroundColor: COLORS.surface,
          borderWidth: 2,
          borderColor: COLORS.border,
        }}
      />
    );
  }

  const innerWidth = width * settings.zoom;
  const innerHeight = height * settings.zoom;
  // x = -1 : on voit le bord gauche de l'image ; x = 1 : le bord droit (pareil pour y)
  const left = (width - innerWidth) * (0.5 + settings.x / 2);
  const top = (height - innerHeight) * (0.5 + settings.y / 2);

  return (
    <View style={{ width, height, borderRadius, overflow: 'hidden', backgroundColor: COLORS.surface }}>
      <Image
        source={source as never}
        style={{ position: 'absolute', left, top, width: innerWidth, height: innerHeight }}
        resizeMode="contain"
      />
    </View>
  );
}
