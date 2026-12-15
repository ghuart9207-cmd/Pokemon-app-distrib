import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { Coins } from '@/features/shop/coin';
import { BOOSTER_INFO, type BoosterType } from '@/features/shop/skins';
import { COLORS, FONTS } from '@/features/ui/theme';

import { claimQuest, type Quest } from './api';
import { RewardReveal, screenStyles } from './reward-ui';
import { timeUntil, useRewards } from './use-rewards';

// =====================================================================
// QUÊTES
// - du jour (renouvelées à 8 h) : 5 pièces chacune
// - sur 3 jours : participer à un combat en ligne → 20 pièces
// - du mois : gagner 5 combats en ligne → un booster au choix
// (Les quêtes sont réglées dans server/rewards.js.)
// =====================================================================

const BOOSTER_CHOICE_HEIGHT = 130;

export default function QuestsScreen() {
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

  const { daily, threeDay, monthly } = state.quests;

  function claimButton(quest: Quest) {
    if (quest.claimed) return <Text style={screenStyles.done}>✔ Récupéré</Text>;
    if (!quest.done) return <Text style={screenStyles.small}>À faire</Text>;
    return (
      <Pressable
        onPress={() => claim((token) => claimQuest(token, quest.id))}
        disabled={busy}
        style={[screenStyles.claimButton, busy && screenStyles.dimmed]}
      >
        <Text style={screenStyles.claimText}>{busy ? '…' : 'RÉCUPÉRER'}</Text>
      </Pressable>
    );
  }

  function questRow(quest: Quest, extra?: string) {
    return (
      <View key={quest.id} style={screenStyles.row}>
        <Text style={styles.check}>{quest.done ? '✅' : '⬜'}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={screenStyles.rowTitle}>{quest.title}</Text>
          {extra ? <Text style={screenStyles.small}>{extra}</Text> : null}
        </View>
        {quest.coins ? <Coins amount={quest.coins} size={22} /> : null}
        {claimButton(quest)}
      </View>
    );
  }

  return (
    <View style={screenStyles.container}>
      <ScrollView contentContainerStyle={screenStyles.content}>
        <View style={screenStyles.headerRow}>
          <Text style={screenStyles.title}>📜 Quêtes</Text>
          <Coins amount={state.coins} size={30} />
        </View>

        {error && <Text style={screenStyles.error}>{error}</Text>}

        {/* ---------------- DU JOUR ---------------- */}
        <View style={screenStyles.panel}>
          <View style={styles.titleRow}>
            <Text style={screenStyles.panelTitle}>Quêtes du jour</Text>
            <Text style={screenStyles.small}>Nouvelles quêtes dans {timeUntil(state.nextResetAt)}</Text>
          </View>
          {daily.map((quest: Quest) => questRow(quest))}
        </View>

        {/* ---------------- 3 JOURS ---------------- */}
        <View style={screenStyles.panel}>
          <View style={styles.titleRow}>
            <Text style={screenStyles.panelTitle}>Quête sur 3 jours</Text>
            {threeDay.endsAt ? (
              <Text style={screenStyles.small}>Se termine dans {timeUntil(threeDay.endsAt)}</Text>
            ) : null}
          </View>
          {questRow(threeDay, 'Classé ou amical')}
        </View>

        {/* ---------------- DU MOIS ---------------- */}
        <View style={screenStyles.panel}>
          <View style={styles.titleRow}>
            <Text style={screenStyles.panelTitle}>Quête du mois</Text>
            {monthly.endsAt ? (
              <Text style={screenStyles.small}>Se termine dans {timeUntil(monthly.endsAt)}</Text>
            ) : null}
          </View>
          <View style={screenStyles.row}>
            <Text style={styles.check}>{monthly.done ? '✅' : '⬜'}</Text>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={screenStyles.rowTitle}>{monthly.title}</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(100 * (monthly.progress ?? 0)) / (monthly.target ?? 1)}%` as `${number}%` },
                  ]}
                />
              </View>
              <Text style={screenStyles.small}>
                {monthly.progress ?? 0} / {monthly.target} victoires (classé ou amical)
              </Text>
            </View>
            {monthly.claimed && <Text style={screenStyles.done}>✔ Récupéré</Text>}
          </View>

          <Text style={[screenStyles.small, { textAlign: 'center' }]}>
            Récompense : un booster au choix (une carte full art que tu n'as pas encore).
          </Text>
          <View style={styles.boosterRow}>
            {(['sl', 'pocket'] as BoosterType[]).map((type) => {
              const info = BOOSTER_INFO[type];
              const canClaim = monthly.done && !monthly.claimed && !busy;
              return (
                <Pressable
                  key={type}
                  onPress={() => claim((token) => claimQuest(token, monthly.id, type))}
                  disabled={!canClaim}
                  style={[styles.boosterChoice, !canClaim && screenStyles.dimmed]}
                >
                  <Image
                    source={info.image as never}
                    style={{ height: BOOSTER_CHOICE_HEIGHT, width: BOOSTER_CHOICE_HEIGHT * 0.55 }}
                    resizeMode="contain"
                  />
                  <Text style={styles.boosterName}>{info.name}</Text>
                  {canClaim && <Text style={screenStyles.done}>Choisir</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <RewardReveal result={reveal} onClose={closeReveal} />
    </View>
  );
}

const styles = {
  titleRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  check: { fontSize: 20 },
  progressBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden' as const,
  },
  progressFill: { height: '100%' as const, backgroundColor: COLORS.yellow },
  boosterRow: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 24,
    flexWrap: 'wrap' as const,
  },
  boosterChoice: {
    alignItems: 'center' as const,
    gap: 6,
    padding: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  boosterName: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 14 },
};
