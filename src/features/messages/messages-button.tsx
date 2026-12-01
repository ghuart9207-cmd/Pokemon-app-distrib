import { Pressable, Text } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { COLORS, FONTS } from '@/features/ui/theme';

import { useMessages } from './messages-context';

/** Petit onglet « 💬 Messagerie » qui ouvre la fenêtre de messages (seulement si connecté). */
export function MessagesButton() {
  const { player } = useAuth();
  const { openChat, unreadTotal } = useMessages();
  if (!player) return null;

  return (
    <Pressable
      onPress={() => openChat()}
      style={({ pressed }: { pressed: boolean }) => [styles.button, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
    >
      <Text style={styles.text}>💬 Messagerie{unreadTotal > 0 ? ` (${unreadTotal})` : ''}</Text>
    </Pressable>
  );
}

const styles = {
  button: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    backgroundColor: COLORS.surface,
    alignSelf: 'flex-end' as const,
  },
  text: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 15 },
};
