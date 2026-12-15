import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Coins } from '@/features/shop/coin';
import { COLORS, FONTS } from '@/features/ui/theme';

import { claimRankedTier, type RankedTier } from './api';
import { RewardReveal, screenStyles } from './reward-ui';
import { useRewards } from './use-rewards';

// =====================================================================
// CLASSÉ : une récompense chaque fois que le joueur passe un palier d'ELO.
// Chaque palier se récupère une seule fois (même si l'ELO redescend ensuite).
// (Les paliers sont réglés dans server/rewards.js.)
// =====================================================================

export default function RankedScreen() {
  const { state, error, busy, claim, reveal, closeReveal } = useRewards();

  if (!state) {
    return (
      <View style={screenStyles.container}>
        {error ? (
          <Text style={screenStyles.message}>{error}</Text>
        ) : (
          <ActivityIndicator color={COLORS.yellow} size="large" style={{ marginTop: 40 }} />
        )}
      </View>
    );
  }

  const { ranked } = state;

  return (
    <View style={screenStyles.container}>
      <ScrollView contentContainerStyle={screenStyles.content}>
        <View style={screenStyles.headerRow}>
          <Text style={screenStyles.title}>🏆 Classé</Text>
          <Coins amount={state.coins} size={30} />
        </View>

        {error && <Text style={screenStyles.error}>{error}</Text>}

        <View style={screenStyles.panel}>
          <View style={styles.eloRow}>
            <View style={styles.eloBox}>
              <Text style={screenStyles.small}>ELO actuel</Text>
              <Text style={styles.eloValue}>{ranked.elo}</Text>
            </View>
            <View style={styles.eloBox}>
              <Text style={screenStyles.small}>Meilleur ELO</Text>
              <Text style={styles.eloValue}>{ranked.best}</Text>
            </View>
          </View>
          <Text style={[screenStyles.small, { textAlign: 'center' }]}>
            Passe un palier en partie classée pour gagner des pièces. Chaque palier se récupère une fois.
          </Text>

          {ranked.tiers.map((tier: RankedTier) => (
            <View key={tier.elo} style={[screenStyles.row, tier.reached && !tier.claimed && styles.rowReady]}>
              <Text style={styles.tierElo}>{tier.elo} ELO</Text>
              <View style={{ flex: 1 }}>
                <Coins amount={tier.coins} size={24} />
              </View>
              {tier.claimed ? (
                <Text style={screenStyles.done}>✔ Récupéré</Text>
              ) : tier.reached ? (
                <Pressable
                  onPress={() => claim((token) => claimRankedTier(token, tier.elo))}
                  disabled={busy}
                  style={[screenStyles.claimButton, busy && screenStyles.dimmed]}
                >
                  <Text style={screenStyles.claimText}>{busy ? '…' : 'RÉCUPÉRER'}</Text>
                </Pressable>
              ) : (
                <Text style={screenStyles.small}>🔒 encore {tier.elo - ranked.best} ELO</Text>
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      <RewardReveal result={reveal} onClose={closeReveal} />
    </View>
  );
}

const styles = {
  eloRow: { flexDirection: 'row' as const, justifyContent: 'center' as const, gap: 20 },
  eloBox: {
    alignItems: 'center' as const,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  eloValue: { color: COLORS.yellow, fontFamily: FONTS.title, fontSize: 34 },
  rowReady: { borderWidth: 2, borderColor: COLORS.yellow },
  tierElo: { color: COLORS.text, fontFamily: FONTS.title, fontSize: 24, width: 110 },
};
