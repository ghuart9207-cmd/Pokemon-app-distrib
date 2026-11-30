import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useOnline } from '@/features/online/online-context';
import type { ChatMessage } from '@/features/online/protocol';

import { fetchConversations, fetchThread, sendChatMessage, type ChatPartner, type Conversation } from './api';

// =====================================================================
// MESSAGERIE : conversations, messages reçus en direct, fenêtre ouverte ou fermée.
// =====================================================================

type MessagesContextValue = {
  /** La fenêtre de messages est ouverte. */
  isOpen: boolean;
  /** Conversation affichée (null : liste des conversations). */
  partner: ChatPartner | null;
  conversations: Conversation[];
  /** Messages de la conversation affichée. */
  thread: ChatMessage[];
  unreadTotal: number;
  error: string | null;
  /** Ouvre la fenêtre (sur une conversation, ou sur la liste). */
  openChat: (partner?: ChatPartner | null) => void;
  closeChat: () => void;
  /** Revenir à la liste des conversations. */
  showList: () => void;
  send: (body: string) => Promise<boolean>;
  /** Une fenêtre « intégrée » est affichée (en partie) : la fenêtre flottante se cache. */
  registerDocked: () => () => void;
  isDocked: boolean;
};

const MessagesContext = createContext<MessagesContextValue | null>(null);

export function MessagesProvider({ children }: { children: ReactNode }) {
  const { token, player } = useAuth();
  const { subscribeChat } = useOnline();
  const [isOpen, setIsOpen] = useState(false);
  const [partner, setPartner] = useState<ChatPartner | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dockedCount, setDockedCount] = useState(0);

  const partnerRef = useRef(partner);
  partnerRef.current = partner;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const refreshConversations = useCallback(() => {
    if (!token) return;
    fetchConversations(token)
      .then(setConversations)
      .catch(() => {});
  }, [token]);

  // Au démarrage / à la connexion : la liste (pour les messages non lus)
  useEffect(() => {
    if (!token) {
      setConversations([]);
      setThread([]);
      setPartner(null);
      setIsOpen(false);
      return;
    }
    refreshConversations();
  }, [token, refreshConversations]);

  // Ouvrir une conversation : charger ses messages (et les marquer lus)
  useEffect(() => {
    if (!token || !partner) {
      setThread([]);
      return;
    }
    let cancelled = false;
    fetchThread(token, partner.id)
      .then((messages) => {
        if (cancelled) return;
        setThread(messages);
        refreshConversations();
      })
      .catch((reason: Error) => !cancelled && setError(reason.message));
    return () => {
      cancelled = true;
    };
  }, [token, partner?.id, refreshConversations]);

  // Messages reçus en direct
  useEffect(() => {
    if (!player) return;
    return subscribeChat((message) => {
      const current = partnerRef.current;
      const otherId = message.from === player.id ? message.to : message.from;
      if (current && current.id === otherId) {
        setThread((list) => (list.some((m) => m.id === message.id) ? list : [...list, message]));
        // conversation ouverte et visible : la marquer lue
        if (isOpenRef.current && message.from !== player.id && token) {
          fetchThread(token, otherId).then(() => refreshConversations()).catch(() => {});
          return;
        }
      }
      refreshConversations();
    });
  }, [player?.id, token, subscribeChat, refreshConversations]);

  const openChat = useCallback((next?: ChatPartner | null) => {
    setError(null);
    if (next !== undefined) setPartner(next);
    setIsOpen(true);
  }, []);

  const closeChat = useCallback(() => setIsOpen(false), []);
  const showList = useCallback(() => setPartner(null), []);

  const send = useCallback(
    async (body: string) => {
      if (!token || !partnerRef.current) return false;
      try {
        const message = await sendChatMessage(token, partnerRef.current.id, body);
        setThread((list) => (list.some((m) => m.id === message.id) ? list : [...list, message]));
        refreshConversations();
        setError(null);
        return true;
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Message non envoyé.');
        return false;
      }
    },
    [token, refreshConversations]
  );

  const registerDocked = useCallback(() => {
    setDockedCount((count) => count + 1);
    return () => setDockedCount((count) => count - 1);
  }, []);

  const unreadTotal = conversations.reduce((sum, conversation) => sum + conversation.unread, 0);

  return (
    <MessagesContext.Provider
      value={{
        isOpen,
        partner,
        conversations,
        thread,
        unreadTotal,
        error,
        openChat,
        closeChat,
        showList,
        send,
        registerDocked,
        isDocked: dockedCount > 0,
      }}
    >
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessages() {
  const value = useContext(MessagesContext);
  if (!value) throw new Error('useMessages doit être utilisé dans un <MessagesProvider>.');
  return value;
}
