import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Coins } from '@/features/shop/coin';
import { COLORS, FONTS } from '@/features/ui/theme';

import { claimCalendarDay, type CalendarDay } from './api';
import { RewardLabel, RewardReveal, screenStyles } from './reward-ui';
import { timeUntil, useRewards } from './use-rewards';

// =====================================================================
// CALENDRIER DE L'AVENT
// 7 cases, une nouvelle chaque jour à 8 h à partir du samedi 19/12.
// Une case ratée peut être ouverte plus tard, jusqu'au 1er janvier 8 h.
// (Les récompenses sont réglées dans server/rewards.js.)
// =====================================================================

const BOX_WIDTH = 150;
const WEEKDAYS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];

function formatDate(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export default function CalendarScreen() {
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

  const { calendar } = state;
  const now = Date.now();
  const notStarted = now < calendar.startsAt;
  const finished = now >= calendar.endsAt;

  return (
    <View style={screenStyles.container}>
      <ScrollView contentContainerStyle={screenStyles.content}>
        <View style={screenStyles.headerRow}>
          <Text style={screenStyles.title}>🎄 Calendrier de l'Avent</Text>
          <Coins amount={state.coins} size={30} />
        </View>

        {error && <Text style={screenStyles.error}>{error}</Text>}

        <View style={screenStyles.panel}>
          {notStarted ? (
            <Text style={styles.info}>
              Le calendrier commence le samedi 19 décembre à 8 h (dans {timeUntil(calendar.startsAt)}).
            </Text>
          ) : finished ? (
            <Text style={styles.info}>Le calendrier est terminé. À l'année prochaine !</Text>
          ) : (
            <Text style={styles.info}>
              Une nouvelle case chaque jour à 8 h. Tu as jusqu'au 1er janvier 8 h pour ouvrir les cases
              (dans {timeUntil(calendar.endsAt)}).
            </Text>
          )}

          <View style={styles.grid}>
            {calendar.days.map((day: CalendarDay) => (
              <View
                key={day.day}
                style={[
                  styles.box,
                  day.unlocked && !day.claimed && styles.boxReady,
                  day.claimed && styles.boxClaimed,
                ]}
              >
                <Text style={styles.dayTitle}>Jour {day.day}</Text>
                <Text style={screenStyles.small}>{formatDate(day.date)}</Text>
                <View style={styles.reward}>
                  <RewardLabel reward={day.reward} size={26} />
                </View>
                {day.claimed ? (
                  <Text style={screenStyles.done}>✔ Ouvert</Text>
                ) : day.unlocked ? (
                  <Pressable
                    onPress={() => claim((token) => claimCalendarDay(token, day.day))}
                    disabled={busy}
                    style={[screenStyles.claimButton, busy && screenStyles.dimmed]}
                  >
                    <Text style={screenStyles.claimText}>{busy ? '…' : 'OUVRIR'}</Text>
                  </Pressable>
                ) : finished ? (
                  <Text style={screenStyles.small}>Terminé</Text>
                ) : (
                  <Text style={screenStyles.small}>🔒 dans {timeUntil(day.unlocksAt)}</Text>
                )}
              </View>
            ))}
          </View>

          <Text style={[screenStyles.small, { textAlign: 'center' }]}>
            Booster : une carte full art au hasard que tu n'as pas encore (50 pièces si tu les as toutes).
          </Text>
        </View>
      </ScrollView>

      <RewardReveal result={reveal} onClose={closeReveal} />
    </View>
  );
}

const styles = {
  info: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 15, textAlign: 'center' as const },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: 12,
  },
  box: {
    width: BOX_WIDTH,
    minHeight: 190,
    padding: 10,
    gap: 6,
    borderRadius: 14,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  boxReady: { borderColor: COLORS.yellow, backgroundColor: 'rgba(255,203,5,0.12)' },
  boxClaimed: { opacity: 0.6 },
  dayTitle: { color: COLORS.yellow, fontFamily: FONTS.title, fontSize: 24 },
  reward: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
};
