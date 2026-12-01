import { apiRequest } from '@/features/auth/api';
import type { Player } from '@/features/auth/types';
import type { ChatMessage } from '@/features/online/protocol';

/** Personne avec qui on discute. */
export type ChatPartner = { id: number; pseudo: string; avatarUrl: string | null };

export type Conversation = {
  player: ChatPartner;
  lastMessage: { body: string; createdAt: string; fromMe: boolean };
  unread: number;
};

export async function fetchConversations(token: string) {
  const data = await apiRequest<{ conversations: Conversation[] }>('/messages', { token });
  return data.conversations;
}

export async function fetchThread(token: string, partnerId: number) {
  const data = await apiRequest<{ messages: ChatMessage[] }>(`/messages/${partnerId}`, { token });
  return data.messages;
}

export async function sendChatMessage(token: string, partnerId: number, body: string) {
  const data = await apiRequest<{ message: ChatMessage }>(`/messages/${partnerId}`, {
    method: 'POST',
    body: { body },
    token,
  });
  return data.message;
}

/** Profil public d'un joueur (sans email). */
export async function fetchPublicProfile(playerId: number) {
  const data = await apiRequest<{ profile: Player }>(`/players/${playerId}/profile`);
  return data.profile;
}
