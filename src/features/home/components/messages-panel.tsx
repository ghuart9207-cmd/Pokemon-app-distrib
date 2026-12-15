import { Pressable, Text } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { useMessages } from '@/features/messages/messages-context';
import { COLORS, FONTS } from '@/features/ui/theme';

/** Panneau « Messagerie » (menu d'accueil, à gauche avec les joueurs connectés). */
export function MessagesPanel() {
  const { player } = useAuth();
  const { openChat, unreadTotal } = useMessages();

  // Pas connecté à un compte : pas de messagerie.
  if (!player) return null;

  return (
    <Pressable
      style={({ pressed }: { pressed: boolean }) => [styles.box, pressed && styles.pressed]}
      onPress={() => openChat()}
      accessibilityRole="button"
    >
      <Text style={styles.title}>💬 Messagerie</Text>
      <Text style={unreadTotal > 0 ? styles.unread : styles.text}>
        {unreadTotal > 0
          ? `${unreadTotal} message${unreadTotal > 1 ? 's' : ''} non lu${unreadTotal > 1 ? 's' : ''}`
          : 'Tes conversations'}
      </Text>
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
  title: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 16 },
  text: { color: COLORS.textMuted, fontSize: 14 },
  unread: { color: COLORS.yellow, fontSize: 14, fontFamily: FONTS.button },
};
