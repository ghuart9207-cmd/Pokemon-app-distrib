import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { fetchAdminPlayers, updateAdminPlayer, type AdminPlayer } from '@/features/auth/admin';
import { useAuth } from '@/features/auth/auth-context';
import { AvatarImage } from '@/features/auth/components/avatar-image';
import { COLORS, FONTS } from '@/features/ui/theme';

// =====================================================================
// ADMINISTRATION : modifier l'ELO, les victoires et les défaites des joueurs.
// Réservé aux pseudos listés dans ADMIN_PSEUDOS (fichier server/.env).
// =====================================================================

type Draft = { elo: string; wins: string; losses: string };

const toDraft = (player: AdminPlayer): Draft => ({
  elo: String(player.elo),
  wins: String(player.wins),
  losses: String(player.losses),
});

/** Une ligne : joueur + 3 cases modifiables + bouton Enregistrer. */
function PlayerRow({ player, token, onSaved }: { player: AdminPlayer; token: string; onSaved: (p: AdminPlayer) => void }) {
  const [draft, setDraft] = useState<Draft>(toDraft(player));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const original = toDraft(player);
  const changed = draft.elo !== original.elo || draft.wins !== original.wins || draft.losses !== original.losses;

  async function save() {
    const numbers = { elo: Number(draft.elo), wins: Number(draft.wins), losses: Number(draft.losses) };
    if (Object.values(numbers).some((value) => !Number.isInteger(value) || value < 0)) {
      setStatus({ ok: false, text: 'Nombres entiers positifs uniquement.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const updated = await updateAdminPlayer(token, player.id, numbers);
      onSaved(updated);
      setDraft(toDraft(updated));
      setStatus({ ok: true, text: 'Enregistré ✓' });
    } catch (error) {
      setStatus({ ok: false, text: error instanceof Error ? error.message : 'Erreur.' });
    } finally {
      setSaving(false);
    }
  }

  const field = (key: keyof Draft, label: string) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={draft[key]}
        onChangeText={(text: string) => setDraft({ ...draft, [key]: text.replace(/[^0-9]/g, '') })}
        keyboardType="number-pad"
        style={styles.input}
        maxLength={6}
      />
    </View>
  );

  return (
    <View style={styles.row}>
      <View style={styles.identity}>
        <AvatarImage avatarUrl={player.avatarUrl} width={40} height={40} borderRadius={8} />
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.pseudo} numberOfLines={1}>
            {player.pseudo}
          </Text>
          <Text style={styles.muted}>{player.gamesPlayed} parties jouées</Text>
        </View>
      </View>

      <View style={styles.fields}>
        {field('elo', 'ELO')}
        {field('wins', 'Victoires')}
        {field('losses', 'Défaites')}
        <Pressable
          onPress={save}
          disabled={!changed || saving}
          style={[styles.saveButton, (!changed || saving) && styles.disabled]}
          accessibilityRole="button"
        >
          <Text style={styles.saveText}>{saving ? '…' : 'Enregistrer'}</Text>
        </Pressable>
      </View>

      {status && <Text style={status.ok ? styles.ok : styles.error}>{status.text}</Text>}
    </View>
  );
}

export default function AdminScreen() {
  const { token, player } = useAuth();
  const [players, setPlayers] = useState<AdminPlayer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!token || !player?.isAdmin) {
      setError('Réservé aux administrateurs.');
      return;
    }
    fetchAdminPlayers(token)
      .then(setPlayers)
      .catch((reason: Error) => setError(reason.message));
  }, [token, player?.isAdmin]);

  const shown = (players ?? []).filter((entry) =>
    entry.pseudo.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {error ? (
          <Text style={styles.message}>{error}</Text>
        ) : players === null ? (
          <ActivityIndicator color={COLORS.yellow} size="large" />
        ) : (
          <>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher un pseudo…"
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, styles.search]}
            />
            {shown.map((entry) => (
              <PlayerRow
                key={entry.id}
                player={entry}
                token={token!}
                onSaved={(updated) =>
                  setPlayers((list) => (list ?? []).map((p) => (p.id === updated.id ? updated : p)))
                }
              />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = {
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 12, alignItems: 'center' as const },
  message: { color: COLORS.textMuted, fontSize: 16, marginTop: 40, textAlign: 'center' as const },
  search: { width: '100%' as const, maxWidth: 820, textAlign: 'left' as const },
  row: {
    width: '100%' as const,
    maxWidth: 820,
    padding: 12,
    gap: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  identity: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 8 },
  avatarEmpty: { backgroundColor: COLORS.background },
  pseudo: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 17 },
  muted: { color: COLORS.textMuted, fontSize: 13 },
  fields: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignItems: 'flex-end' as const, gap: 10 },
  field: { gap: 2 },
  fieldLabel: { color: COLORS.textMuted, fontSize: 13 },
  input: {
    minWidth: 90,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    fontSize: 16,
    textAlign: 'center' as const,
  },
  saveButton: { backgroundColor: '#2e7d32', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8 },
  saveText: { color: 'white', fontWeight: 'bold' as const, fontSize: 15 },
  disabled: { opacity: 0.4 },
  ok: { color: '#4CD964', fontSize: 14 },
  error: { color: COLORS.error, fontSize: 14 },
};
