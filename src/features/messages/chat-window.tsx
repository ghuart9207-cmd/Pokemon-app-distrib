import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { AvatarImage } from '@/features/auth/components/avatar-image';
import { COLORS, FONTS } from '@/features/ui/theme';

import { useMessages } from './messages-context';

// =====================================================================
// FENÊTRE DE MESSAGES
//   - liste de toutes les personnes avec qui on a discuté (non lus en jaune)
//   - une conversation : messages + case pour écrire
// « floating » : fenêtre à droite de l'écran ; « docked » : à côté de la main en partie.
// =====================================================================

// ---------------------------------------------------------------------
// RÉGLAGES (à modifier ici)
// ---------------------------------------------------------------------
/** Largeur de la fenêtre flottante (à droite de l'écran). */
export const CHAT_FLOATING_WIDTH = 360;
/** Hauteur minimale de la fenêtre à côté de la main (en partie) ;
 *  elle prend sinon toute la place libre à droite de la main. */
export const CHAT_DOCKED_MIN_HEIGHT = 260;

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function ChatWindow({ variant }: { variant: 'floating' | 'docked' }) {
  const { player } = useAuth();
  const { partner, conversations, thread, error, showList, closeChat, send, openChat } = useMessages();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const scrollRef = useRef<{ scrollToEnd?: (options?: { animated: boolean }) => void } | null>(null);

  // descendre en bas à chaque nouveau message
  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 50);
    return () => clearTimeout(timer);
  }, [thread.length, partner?.id]);

  if (!player) {
    return (
      <View style={[styles.window, variant === 'docked' ? styles.docked : styles.floating]}>
        <Text style={styles.muted}>Connecte-toi pour envoyer des messages.</Text>
      </View>
    );
  }

  async function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    const ok = await send(body);
    setSending(false);
    if (ok) setDraft('');
  }

  const header = (
    <View style={styles.header}>
      {partner ? (
        <Pressable onPress={showList} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.headerButton}>←</Text>
        </Pressable>
      ) : null}
      <Text style={styles.title} numberOfLines={1}>
        {partner ? partner.pseudo : '💬 Messages'}
      </Text>
      {variant === 'docked' ? (
        <Pressable onPress={() => setCollapsed(!collapsed)} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.headerButton}>{collapsed ? '▴' : '▾'}</Text>
        </Pressable>
      ) : (
        <Pressable onPress={closeChat} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.headerButton}>✕</Text>
        </Pressable>
      )}
    </View>
  );

  if (variant === 'docked' && collapsed) {
    return <View style={[styles.window, styles.dockedCollapsed]}>{header}</View>;
  }

  return (
    <View style={[styles.window, variant === 'docked' ? styles.docked : styles.floating]}>
      {header}

      {!partner ? (
        // Liste des conversations
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 4 }}>
          {conversations.length === 0 ? (
            <Text style={styles.muted}>
              Aucune conversation. Pour écrire à quelqu'un, touche son nom dans le classement.
            </Text>
          ) : (
            conversations.map((conversation) => (
              <Pressable
                key={conversation.player.id}
                onPress={() => openChat(conversation.player)}
                style={({ pressed }: { pressed: boolean }) => [styles.conversation, pressed && styles.pressed]}
              >
                <AvatarImage avatarUrl={conversation.player.avatarUrl} width={34} height={34} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pseudo, conversation.unread > 0 && styles.unread]} numberOfLines={1}>
                    {conversation.player.pseudo}
                  </Text>
                  <Text style={styles.preview} numberOfLines={1}>
                    {conversation.lastMessage.fromMe ? 'Toi : ' : ''}
                    {conversation.lastMessage.body}
                  </Text>
                </View>
                {conversation.unread > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{conversation.unread}</Text>
                  </View>
                )}
              </Pressable>
            ))
          )}
        </ScrollView>
      ) : (
        // Une conversation
        <>
          <ScrollView ref={scrollRef as never} style={{ flex: 1 }} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
            {thread.length === 0 && <Text style={styles.muted}>Écris le premier message !</Text>}
            {thread.map((message) => {
              const mine = message.from === player.id;
              return (
                <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text style={styles.bubbleText}>{message.body}</Text>
                  <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Ton message…"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              maxLength={500}
              onSubmitEditing={submit}
              returnKeyType="send"
              blurOnSubmit={false}
            />
            <Pressable
              onPress={submit}
              disabled={!draft.trim() || sending}
              style={[styles.sendButton, (!draft.trim() || sending) && styles.disabled]}
              accessibilityRole="button"
            >
              <Text style={styles.sendText}>➤</Text>
            </Pressable>
          </View>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

/** Fenêtre flottante à droite de l'écran (cachée quand une fenêtre est déjà à côté de la main). */
export function FloatingChat() {
  const { isOpen, isDocked } = useMessages();
  if (!isOpen || isDocked) return null;
  return (
    <View style={styles.floatingWrapper} pointerEvents="box-none">
      <ChatWindow variant="floating" />
    </View>
  );
}

/** Fenêtre à côté de la main pendant une partie. */
export function DockedChat() {
  const { registerDocked } = useMessages();
  useEffect(() => registerDocked(), [registerDocked]);
  return <ChatWindow variant="docked" />;
}

const styles = {
  floatingWrapper: {
    position: 'absolute' as const,
    top: 90,
    right: 16,
    bottom: 16,
    width: CHAT_FLOATING_WIDTH,
    zIndex: 50,
  },
  window: {
    padding: 10,
    gap: 8,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  floating: { flex: 1 },
  docked: { flex: 1, minHeight: CHAT_DOCKED_MIN_HEIGHT },
  dockedCollapsed: { alignSelf: 'flex-start' as const, width: '100%' as const },
  header: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  headerButton: { color: COLORS.yellow, fontSize: 20, fontFamily: FONTS.button },
  title: { flex: 1, color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 17 },
  muted: { color: COLORS.textMuted, fontSize: 14 },
  error: { color: COLORS.error, fontSize: 13 },
  conversation: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    padding: 6,
    borderRadius: 10,
  },
  pressed: { backgroundColor: COLORS.border },
  pseudo: { color: COLORS.text, fontSize: 15 },
  unread: { color: COLORS.yellow, fontFamily: FONTS.button },
  preview: { color: COLORS.textMuted, fontSize: 13 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: COLORS.yellow,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  badgeText: { color: COLORS.background, fontWeight: 'bold' as const, fontSize: 12 },
  bubble: { maxWidth: '85%' as const, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12 },
  mine: { alignSelf: 'flex-end' as const, backgroundColor: '#2e7d32' },
  theirs: { alignSelf: 'flex-start' as const, backgroundColor: COLORS.border },
  bubbleText: { color: 'white', fontSize: 15 },
  time: { color: 'rgba(255,255,255,0.6)', fontSize: 11, alignSelf: 'flex-end' as const },
  inputRow: { flexDirection: 'row' as const, gap: 6, alignItems: 'center' as const },
  input: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    fontSize: 15,
  },
  sendButton: { backgroundColor: '#2e7d32', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
  sendText: { color: 'white', fontSize: 16, fontWeight: 'bold' as const },
  disabled: { opacity: 0.4 },
};
