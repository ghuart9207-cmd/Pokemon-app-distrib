import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { AvatarImage } from '@/features/auth/components/avatar-image';
import { fetchLeaderboard, type LeaderboardEntry } from '@/features/auth/leaderboard';
import { useMessages } from '@/features/messages/messages-context';
import { COLORS, FONTS } from '@/features/ui/theme';

// ---------------------------------------------------------------------
// RÉGLAGES (à modifier ici)
// ---------------------------------------------------------------------
/** Hauteur maximale de la liste (au-delà, on fait défiler). */
const LIST_MAX_HEIGHT = 360;
/** Taille de l'image de profil. */
const AVATAR_SIZE = 26;
/** Le classement se met à jour tout seul toutes les X secondes. */
const REFRESH_SECONDS = 60;

const MEDALS = ['🥇', '🥈', '🥉'];

/** Classement des joueurs par ELO (menu d'accueil, à droite). */
export function Leaderboard() {
  const router = useRouter();
  const { player } = useAuth();
  const { openChat } = useMessages();
  const [players, setPlayers] = useState<LeaderboardEntry[] | null>(null);
  // joueur touché : on propose « Consulter le profil » / « Envoyer un message »
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetchLeaderboard()
        .then((list) => {
          if (cancelled) return;
          setPlayers(list);
          setError(false);
        })
        .catch(() => {
          if (!cancelled) setError(true);
        });
    load();
    const timer = setInterval(load, REFRESH_SECONDS * 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // le classement change aussi quand on se connecte / termine une partie
  }, [player?.id, player?.elo]);

  return (
    <View style={styles.box}>
      <Text style={styles.title}>🏆 Classement</Text>

      {error && players === null ? (
        <Text style={styles.muted}>Serveur injoignable.</Text>
      ) : players === null ? (
        <Text style={styles.muted}>Chargement…</Text>
      ) : players.length === 0 ? (
        <Text style={styles.muted}>Aucun joueur pour l'instant.</Text>
      ) : (
        <ScrollView style={{ maxHeight: LIST_MAX_HEIGHT }}>
          {players.map((entry) => {
            const isMe = player?.id === entry.id;
            const menuOpen = menuFor === entry.id;
            return (
              <View key={entry.id}>
                <Pressable
                  onPress={() =>
                    // soi-même : directement son profil
                    isMe ? router.push('/profil') : setMenuFor(menuOpen ? null : entry.id)
                  }
                  style={({ pressed }: { pressed: boolean }) => [
                    styles.row,
                    isMe && styles.rowMe,
                    (pressed || menuOpen) && styles.rowPressed,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={styles.rank}>{MEDALS[entry.rank - 1] ?? `${entry.rank}.`}</Text>
                  <AvatarImage avatarUrl={entry.avatarUrl} width={AVATAR_SIZE} height={AVATAR_SIZE} />
                  <Text style={[styles.pseudo, isMe && styles.pseudoMe]} numberOfLines={1}>
                    {entry.pseudo}
                  </Text>
                  <Text style={styles.elo}>{entry.elo}</Text>
                </Pressable>

                {menuOpen && (
                  <View style={styles.menu}>
                    <Pressable
                      onPress={() => {
                        setMenuFor(null);
                        router.push({ pathname: '/joueur', params: { id: String(entry.id) } });
                      }}
                      style={styles.menuButton}
                      accessibilityRole="button"
                    >
                      <Text style={styles.menuText}>👤 Consulter le profil</Text>
                    </Pressable>
                    {player ? (
                      <Pressable
                        onPress={() => {
                          setMenuFor(null);
                          openChat({ id: entry.id, pseudo: entry.pseudo, avatarUrl: entry.avatarUrl });
                        }}
                        style={styles.menuButton}
                        accessibilityRole="button"
                      >
                        <Text style={styles.menuText}>💬 Envoyer un message</Text>
                      </Pressable>
                    ) : (
                      <Text style={styles.muted}>Connecte-toi pour envoyer un message.</Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = {
  box: {
    width: 280,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 6,
  },
  title: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 16, marginBottom: 2 },
  muted: { color: COLORS.textMuted, fontSize: 14 },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  rowMe: { backgroundColor: COLORS.border },
  rowPressed: { opacity: 0.8, backgroundColor: COLORS.border },
  menu: { gap: 6, paddingVertical: 6, paddingHorizontal: 8 },
  menuButton: { backgroundColor: '#444444', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  menuText: { color: 'white', fontWeight: 'bold' as const, fontSize: 14 },
  rank: { width: 30, color: COLORS.textMuted, fontFamily: FONTS.button, fontSize: 14, textAlign: 'center' as const },
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: 6 },
  avatarEmpty: { backgroundColor: COLORS.background },
  pseudo: { flex: 1, color: COLORS.text, fontSize: 15 },
  pseudoMe: { color: COLORS.yellow, fontFamily: FONTS.button },
  elo: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 15 },
};
