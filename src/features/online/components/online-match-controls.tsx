import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { COLORS, FONTS } from '@/features/ui/theme';

import { useOnline } from '../online-context';
import type { ProposalKind } from '../protocol';

// =====================================================================
// PARTIE EN LIGNE : chrono, demandes à l'adversaire (égalité, pause, recommencer)
// et écran de pause. Les règles sont appliquées par le serveur (server/match-control.js).
// =====================================================================

const PROPOSAL_TEXT: Record<ProposalKind, string> = {
  draw: 'propose une égalité',
  pause: 'propose une pause (1 heure au maximum)',
  restartSame: 'propose de recommencer avec les mêmes cartes',
  restart: 'propose de revenir au choix des cartes',
};

/** « 19:32 » (ou « 1:02:05 » au-delà d'une heure). */
export function formatDuration(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const two = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** Temps restant (ms) d'un décompte envoyé par le serveur, mis à jour chaque seconde. */
export function useCountdown(remainingMs: number | null, running: boolean) {
  const { metaReceivedAt } = useOnline();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (remainingMs === null || !running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [remainingMs, running]);

  if (remainingMs === null) return null;
  return running ? Math.max(0, remainingMs - (now - metaReceivedAt)) : remainingMs;
}

/** Boutons « Égalité » et « Pause » (affichés avec « Abandonner »). */
export function OnlineExtraButtons() {
  const { room, meta, propose } = useOnline();
  if (!room || !meta || meta.finished || !meta.turn) return null;

  const used = meta.used[room.you] ?? [];
  const waiting = meta.proposal !== null;

  const button = (kind: ProposalKind, label: string) => {
    const disabled = waiting || used.includes(kind) || (kind === 'pause' && meta.pause !== null);
    return (
      <Pressable
        key={kind}
        onPress={() => propose(kind)}
        disabled={disabled}
        style={[styles.button, disabled && styles.disabled]}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {button('draw', '🤝 PROPOSER UNE ÉGALITÉ')}
      {button('pause', '⏸️ PROPOSER UNE PAUSE')}
    </View>
  );
}

/** Demande de l'adversaire (accepter / refuser), ou attente de sa réponse. */
export function ProposalDialog() {
  const { room, meta, respondToProposal } = useOnline();
  if (!room || !meta?.proposal) return null;

  const { kind, from } = meta.proposal;
  const fromMe = from === room.you;
  const other = room.players[from - 1]?.pseudo ?? `Joueur ${from}`;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <View style={styles.dialog}>
        {fromMe ? (
          <Text style={styles.dialogText}>
            Ta demande a été envoyée : en attente de la réponse de ton adversaire…
          </Text>
        ) : (
          <>
            <Text style={styles.dialogText}>
              <Text style={styles.strong}>{other}</Text> {PROPOSAL_TEXT[kind]}.
            </Text>
            <View style={styles.row}>
              <Pressable
                onPress={() => respondToProposal(true)}
                style={[styles.button, styles.accept]}
                accessibilityRole="button"
              >
                <Text style={styles.buttonText}>ACCEPTER</Text>
              </Pressable>
              <Pressable
                onPress={() => respondToProposal(false)}
                style={[styles.button, styles.refuse]}
                accessibilityRole="button"
              >
                <Text style={styles.buttonText}>REFUSER</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/** Écran de pause : temps restant, qui est prêt, bouton « Prêt ». */
export function PauseOverlay() {
  const { room, meta, setReady } = useOnline();
  const remaining = useCountdown(meta?.pause ? meta.pause.remainingMs : null, true);
  if (!room || !meta?.pause) return null;

  const meReady = meta.pause.ready[room.you];
  const name = (seat: 1 | 2) => room.players[seat - 1]?.pseudo ?? `Joueur ${seat}`;

  return (
    <View style={[styles.overlay, styles.pauseBackground]}>
      <View style={styles.dialog}>
        <Text style={styles.pauseTitle}>⏸️ PARTIE EN PAUSE</Text>
        <Text style={styles.dialogText}>
          Reprise automatique dans <Text style={styles.strong}>{formatDuration(remaining ?? 0)}</Text>,
          ou dès que les deux joueurs sont prêts.
        </Text>
        {([1, 2] as const).map((seat) => (
          <Text key={seat} style={styles.dialogText}>
            {meta.pause!.ready[seat] ? '✅' : '⏳'} {name(seat)}
          </Text>
        ))}
        <Pressable
          onPress={setReady}
          disabled={meReady}
          style={[styles.button, styles.accept, meReady && styles.disabled]}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{meReady ? 'EN ATTENTE DE L’ADVERSAIRE' : 'PRÊT'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = {
  row: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 10, justifyContent: 'center' as const },
  button: {
    marginTop: 15,
    backgroundColor: '#444444',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
    alignItems: 'center' as const,
  },
  disabled: { opacity: 0.4 },
  buttonText: { color: 'white', fontSize: 15, fontWeight: 'bold' as const },
  accept: { backgroundColor: '#2e7d32' },
  refuse: { backgroundColor: '#b71c2b' },
  overlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 20,
    zIndex: 100,
  },
  pauseBackground: { backgroundColor: 'rgba(0, 0, 0, 0.75)' },
  dialog: {
    maxWidth: 460,
    padding: 20,
    gap: 8,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    alignItems: 'center' as const,
  },
  dialogText: { color: COLORS.text, fontSize: 16, textAlign: 'center' as const },
  strong: { fontFamily: FONTS.button, color: COLORS.yellow },
  pauseTitle: { fontFamily: FONTS.title, fontSize: 30, color: COLORS.yellow },
};
