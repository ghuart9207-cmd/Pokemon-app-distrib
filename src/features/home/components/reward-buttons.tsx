import { useRouter, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { COLORS, FONTS } from '@/features/ui/theme';

/** Le calendrier de l'Avent disparaît de l'accueil le 1er janvier 2027 à 8 h (heure de Paris). */
const CALENDAR_END = Date.UTC(2027, 0, 1, 7);

function PanelButton({ icon, title, text, route }: { icon: string; title: string; text: string; route: Href }) {
  const router = useRouter();
  const { player } = useAuth();
  // Pas connecté à un compte : pas de récompenses.
  if (!player) return null;

  return (
    <Pressable
      style={({ pressed }: { pressed: boolean }) => [styles.box, pressed && styles.pressed]}
      onPress={() => router.push(route)}
      accessibilityRole="button"
    >
      <View style={styles.row}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.text}>{text}</Text>
    </Pressable>
  );
}

/** Panneau « Calendrier de l'Avent » (jusqu'au 1er janvier 8 h). */
export function CalendarButton() {
  if (Date.now() >= CALENDAR_END) return null;
  return (
    <PanelButton
      icon="🎄"
      title="Calendrier de l'Avent"
      text="Une surprise par jour du 19 au 25 décembre"
      route={'/calendrier' as Href}
    />
  );
}

/** Panneau « Quêtes ». */
export function QuestsButton() {
  return <PanelButton icon="📜" title="Quêtes" text="Quêtes du jour, sur 3 jours et du mois" route={'/quetes' as Href} />;
}

/** Panneau « Classé » : récompenses selon l'ELO. */
export function RankedButton() {
  return <PanelButton icon="🏆" title="Classé" text="Des pièces à chaque palier d'ELO" route={'/classe' as Href} />;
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
  icon: { fontSize: 18 },
  title: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 16 },
  text: { color: COLORS.textMuted, fontSize: 14 },
};
