import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { WS_URL } from '@/features/auth/config';

import { toCardSeries } from '@/features/game/data';
import type { CardSeries } from '@/features/game/types';

import type {
  ActionName,
  OnlineAction,
  OnlinePlayer,
  ChatMessage,
  ProposalKind,
  RoomMeta,
  RoomState,
  ServerMessage,
} from './protocol';

/** Détails envoyés en fin de partie pour le journal de combat. */
export type GameOverDetails = {
  /** [dégâts infligés par le joueur 1, dégâts infligés par le joueur 2] */
  scores: [number, number];
  /** identifiants des Pokémon du deck de chaque joueur */
  cards: { 1: string[]; 2: string[] };
  /** true : la partie s'est finie par un abandon (ELO calculé avec 200 dégâts d'écart) */
  forfeit: boolean;
};

type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting';

type OnlineContextValue = {
  status: ConnectionStatus;
  /** Salon dans lequel on se trouve, ou null. */
  room: RoomState | null;
  /** Journal de toutes les actions de la partie, dans l'ordre du serveur. */
  log: OnlineAction[];
  /** Dernière erreur à afficher au joueur. */
  error: string | null;
  /** Vrai entre l'envoi d'une action et le moment où le serveur la renvoie. */
  isAwaitingEcho: boolean;
  /** Crée un salon pour la série choisie. */
  createRoom: (series: CardSeries, ranked: boolean) => Promise<void>;
  /** Rejoint un salon : la série doit être la même que celle de l'hôte. */
  joinRoom: (code: string, series: CardSeries, ranked: boolean) => Promise<void>;
  leaveRoom: () => void;
  /** Envoie une action de jeu. Renvoie false si elle n'a pas pu partir. */
  sendAction: (name: ActionName, payload: unknown[]) => boolean;
  /** Annonce la fin de la partie (winner : 1, 2 ou 0 pour une égalité). */
  reportGameOver: (winner: 0 | 1 | 2, details?: GameOverDetails) => void;
  clearError: () => void;
  /** Chrono, pause et demande en cours (null : rien reçu, ou ancien serveur). */
  meta: RoomMeta | null;
  /** Moment (Date.now()) où `meta` a été reçu : pour décompter le chrono. */
  metaReceivedAt: number;
  /** Dernière annonce du serveur (demande, refus, pause, abandon…). */
  metaNotice: string | null;
  /** Demande à l'adversaire : égalité, pause, recommencer. */
  propose: (kind: ProposalKind) => void;
  /** Réponse à la demande de l'adversaire. */
  respondToProposal: (accept: boolean) => void;
  /** Prêt à reprendre après une pause. */
  setReady: () => void;
  /** S'abonner aux messages privés reçus en direct (renvoie la fonction pour se désabonner). */
  subscribeChat: (listener: (message: ChatMessage) => void) => () => void;
  /** Envoie l'état utile au chrono (phase, tour, dégâts, Pokémon). */
  sendGameState: (state: object) => void;
  /** Joueurs connectés au serveur (null : pas encore reçu, ou ancien serveur). */
  onlinePlayers: OnlinePlayer[] | null;
  /**
   * État de la liste des joueurs :
   * connecting (connexion en cours), unreachable (serveur injoignable),
   * unsupported (serveur pas à jour : il n'envoie pas la liste), ok.
   */
  presenceStatus: PresenceStatus;
};

export type PresenceStatus = 'connecting' | 'unreachable' | 'unsupported' | 'ok';

const OnlineContext = createContext<OnlineContextValue | null>(null);

const CONNECT_TIMEOUT_MS = 8000;
const ECHO_TIMEOUT_MS = 3000;
const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 5000, 5000, 5000];
// Hors partie : on reste connecté pour voir les joueurs en ligne (nouvel essai toutes les 15 s).
const PRESENCE_RETRY_MS = 15000;

type PendingRequest = { resolve: () => void; reject: (error: Error) => void };

/**
 * Connexion temps réel : salons, envoi des actions et réception du journal de la partie.
 * Si la connexion se coupe pendant une partie, elle est rétablie automatiquement
 * et le journal est renvoyé par le serveur.
 */
export function OnlineProvider({ children }: { children: ReactNode }) {
  const { token, refreshPlayer } = useAuth();

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [log, setLog] = useState<OnlineAction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAwaitingEcho, setIsAwaitingEcho] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[] | null>(null);
  const [meta, setMeta] = useState<RoomMeta | null>(null);
  const chatListenersRef = useRef(new Set<(message: ChatMessage) => void>());
  const [metaReceivedAt, setMetaReceivedAt] = useState(0);
  const [metaNotice, setMetaNotice] = useState<string | null>(null);
  const [presenceStatus, setPresenceStatus] = useState<PresenceStatus>('connecting');
  const presenceCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenRef = useRef(token);

  const socketRef = useRef<WebSocket | null>(null);
  const logRef = useRef<OnlineAction[]>([]);
  const roomRef = useRef<RoomState | null>(null);
  const roomCodeRef = useRef<string | null>(null);
  const requestRef = useRef<PendingRequest | null>(null);
  const authWaiterRef = useRef<PendingRequest | null>(null);
  const echoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentionalCloseRef = useRef(false);
  const refreshPlayerRef = useRef(refreshPlayer);

  useEffect(() => {
    refreshPlayerRef.current = refreshPlayer;
    tokenRef.current = token;
  });

  /** Connexion « présence » : pour voir les joueurs connectés depuis le menu. */
  function connectForPresence() {
    if (presenceTimerRef.current) clearTimeout(presenceTimerRef.current);
    presenceTimerRef.current = null;
    if (!tokenRef.current) return;

    openSocket().catch(() => {
      // serveur injoignable : on réessaie plus tard, sans message d'erreur
      setPresenceStatus('unreachable');
      schedulePresenceRetry();
    });
  }

  function schedulePresenceRetry() {
    if (presenceTimerRef.current) clearTimeout(presenceTimerRef.current);
    presenceTimerRef.current = setTimeout(connectForPresence, PRESENCE_RETRY_MS);
  }

  function clearEchoWait() {
    if (echoTimerRef.current) clearTimeout(echoTimerRef.current);
    echoTimerRef.current = null;
    setIsAwaitingEcho(false);
  }

  function sendRaw(message: object): boolean {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  }

  function resetRoom() {
    roomCodeRef.current = null;
    roomRef.current = null;
    logRef.current = [];
    setRoom(null);
    setLog([]);
    setMeta(null);
    setMetaNotice(null);
    clearEchoWait();
  }

  function handleMessage(message: ServerMessage) {
    switch (message.type) {
      case 'authed':
        authWaiterRef.current?.resolve();
        authWaiterRef.current = null;
        // Un serveur à jour envoie la liste des joueurs juste après : sinon, il est ancien.
        if (presenceCheckTimerRef.current) clearTimeout(presenceCheckTimerRef.current);
        presenceCheckTimerRef.current = setTimeout(() => {
          setPresenceStatus((current) => (current === 'ok' ? current : 'unsupported'));
        }, 3000);
        break;

      case 'room_joined': {
        const joined: RoomState = {
          code: message.code,
          // ancien serveur sans série : Soleil et Lune par défaut
          series: toCardSeries(message.series),
          // ancien serveur sans mode : classée
          ranked: message.ranked !== false,
          you: message.you,
          players: message.players,
        };
        roomCodeRef.current = message.code;
        roomRef.current = joined;
        logRef.current = message.log;
        setRoom(joined);
        setLog(message.log);
        requestRef.current?.resolve();
        requestRef.current = null;
        break;
      }

      case 'presence':
        setOnlinePlayers(message.players);
        setPresenceStatus('ok');
        break;

      case 'chat_message':
        chatListenersRef.current.forEach((listener) => listener(message.message));
        break;

      case 'room_update':
        if (roomRef.current) {
          roomRef.current = { ...roomRef.current, players: message.players };
          setRoom(roomRef.current);
        }
        break;

      case 'action': {
        const expected = logRef.current.length + 1;
        if (message.seq === expected) {
          const { seq, from, name, payload } = message;
          logRef.current = [...logRef.current, { seq, from, name, payload }];
          setLog(logRef.current);
        } else if (message.seq > expected && roomCodeRef.current) {
          // une action a été manquée : on redemande tout le journal
          sendRaw({ type: 'join_room', code: roomCodeRef.current });
        }
        if (roomRef.current && message.from === roomRef.current.you) clearEchoWait();
        break;
      }

      case 'match_recorded':
        refreshPlayerRef.current();
        break;

      case 'room_meta': {
        const { type: _type, notice, ...rest } = message;
        setMeta(rest);
        setMetaReceivedAt(Date.now());
        if (notice) setMetaNotice(notice);
        break;
      }

      case 'error':
        if (message.code === 'ROOM_CLOSED') resetRoom();
        // Demande refusée par le serveur (déjà faite ce tour…) ou partie en pause
        if (message.code === 'PROPOSAL' || message.code === 'PAUSED') {
          clearEchoWait();
          setMetaNotice(message.message);
          break;
        }
        // Action refusée par le serveur (souvent : serveur pas à jour).
        if (message.code === 'BAD_ACTION') {
          clearEchoWait();
          setError(
            "Le serveur ne connaît pas cette action : remplace server/realtime.js par la dernière version et redémarre le serveur (npm start)."
          );
          break;
        }
        if (requestRef.current) {
          requestRef.current.reject(new Error(message.message));
          requestRef.current = null;
        } else if (authWaiterRef.current) {
          authWaiterRef.current.reject(new Error(message.message));
          authWaiterRef.current = null;
        } else {
          setError(message.message);
        }
        break;
    }
  }

  /** Ouvre la connexion et s'identifie avec le jeton de la session. */
  function openSocket(): Promise<void> {
    const existing = socketRef.current;
    if (existing && existing.readyState === WebSocket.OPEN) return Promise.resolve();

    if (!token) return Promise.reject(new Error('Connecte-toi pour jouer en ligne.'));

    intentionalCloseRef.current = false;
    setStatus((previous) => (previous === 'reconnecting' ? previous : 'connecting'));

    return new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;

      const timer = setTimeout(() => {
        authWaiterRef.current = null;
        socket.close();
        reject(
          new Error(
            'Serveur injoignable. Vérifie que le serveur est lancé (npm start dans le dossier server).'
          )
        );
      }, CONNECT_TIMEOUT_MS);

      authWaiterRef.current = {
        resolve: () => {
          clearTimeout(timer);
          setStatus('open');
          resolve();
        },
        reject: (authError) => {
          clearTimeout(timer);
          reject(authError);
        },
      };

      socket.onopen = () => socket.send(JSON.stringify({ type: 'auth', token }));
      socket.onmessage = (event) => {
        try {
          handleMessage(JSON.parse(String(event.data)) as ServerMessage);
        } catch {
          // message illisible : ignoré
        }
      };
      socket.onerror = () => {
        // le détail arrive dans onclose
      };
      socket.onclose = () => {
        clearTimeout(timer);
        if (socketRef.current === socket) socketRef.current = null;
        if (authWaiterRef.current) {
          authWaiterRef.current.reject(
            new Error(
              'Serveur injoignable. Vérifie que le serveur est lancé (npm start dans le dossier server).'
            )
          );
          authWaiterRef.current = null;
        }
        clearEchoWait();

        if (intentionalCloseRef.current || !roomCodeRef.current) {
          setStatus('idle');
          setOnlinePlayers(null);
          setPresenceStatus((current) => (current === 'unsupported' ? current : 'unreachable'));
          // hors partie : on se reconnecte un peu plus tard pour la liste des joueurs
          if (!intentionalCloseRef.current && tokenRef.current) schedulePresenceRetry();
          return;
        }
        scheduleReconnect(0);
      };
    });
  }

  /** Coupure en pleine partie : on retente quelques fois de rejoindre le même salon. */
  function scheduleReconnect(attempt: number) {
    if (attempt >= RECONNECT_DELAYS_MS.length) {
      setStatus('idle');
      setError('Connexion perdue. Retourne au salon et rejoins la partie avec son code.');
      return;
    }

    setStatus('reconnecting');
    reconnectTimerRef.current = setTimeout(async () => {
      try {
        await openSocket();
        await request({ type: 'join_room', code: roomCodeRef.current });
      } catch (reconnectError) {
        const stillThere = roomCodeRef.current !== null;
        if (
          stillThere &&
          reconnectError instanceof Error &&
          /inconnu/i.test(reconnectError.message)
        ) {
          resetRoom();
          setStatus('idle');
          setError("La partie n'existe plus sur le serveur.");
        } else if (stillThere) {
          scheduleReconnect(attempt + 1);
        }
      }
    }, RECONNECT_DELAYS_MS[attempt]);
  }

  /** Envoie une demande qui attend la réponse `room_joined` (ou une erreur). */
  function request(message: object): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      requestRef.current = { resolve, reject };
      if (!sendRaw(message)) {
        requestRef.current = null;
        reject(new Error('Connexion au serveur perdue.'));
      }
    });
  }

  async function createRoom(series: CardSeries, ranked: boolean) {
    setError(null);
    await openSocket();
    await request({ type: 'create_room', series, ranked });
  }

  async function joinRoom(code: string, series: CardSeries, ranked: boolean) {
    setError(null);
    await openSocket();
    await request({ type: 'join_room', code: code.trim().toUpperCase(), series, ranked });
  }

  function leaveRoom() {
    sendRaw({ type: 'leave_room' });
    resetRoom();
  }

  function sendAction(name: ActionName, payload: unknown[]): boolean {
    if (!sendRaw({ type: 'action', name, payload })) {
      setError('Connexion perdue, reconnexion en cours…');
      return false;
    }

    setIsAwaitingEcho(true);
    if (echoTimerRef.current) clearTimeout(echoTimerRef.current);
    // si le serveur ne répond pas, on ne bloque pas le joueur indéfiniment
    echoTimerRef.current = setTimeout(() => setIsAwaitingEcho(false), ECHO_TIMEOUT_MS);
    return true;
  }

  function reportGameOver(winner: 0 | 1 | 2, details?: GameOverDetails) {
    sendRaw({ type: 'game_over', winner, ...details });
  }

  function propose(kind: ProposalKind) {
    if (!sendRaw({ type: 'propose', kind })) setError('Connexion perdue, reconnexion en cours…');
  }

  function respondToProposal(accept: boolean) {
    sendRaw({ type: 'respond', accept });
  }

  function setReady() {
    sendRaw({ type: 'ready' });
  }

  function subscribeChat(listener: (message: ChatMessage) => void) {
    chatListenersRef.current.add(listener);
    return () => {
      chatListenersRef.current.delete(listener);
    };
  }

  function sendGameState(state: object) {
    sendRaw({ type: 'game_state', ...state });
  }

  // Connecté à un compte : on ouvre la connexion tout de suite (liste des joueurs en ligne).
  useEffect(() => {
    if (token) connectForPresence();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Déconnexion du compte ou fermeture de l'application : on coupe la connexion temps réel.
  useEffect(() => {
    return () => {
      if (presenceTimerRef.current) clearTimeout(presenceTimerRef.current);
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (echoTimerRef.current) clearTimeout(echoTimerRef.current);
      socketRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (token) return;

    intentionalCloseRef.current = true;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (presenceTimerRef.current) clearTimeout(presenceTimerRef.current);
    setOnlinePlayers(null);
    socketRef.current?.close();
    socketRef.current = null;
    roomCodeRef.current = null;
    roomRef.current = null;
    logRef.current = [];
    setRoom(null);
    setLog([]);
    setStatus('idle');
  }, [token]);

  return (
    <OnlineContext.Provider
      value={{
        status,
        room,
        log,
        error,
        isAwaitingEcho,
        createRoom,
        joinRoom,
        leaveRoom,
        sendAction,
        reportGameOver,
        meta,
        metaReceivedAt,
        metaNotice,
        propose,
        respondToProposal,
        setReady,
        sendGameState,
        subscribeChat,
        clearError: () => setError(null),
        onlinePlayers,
        presenceStatus,
      }}
    >
      {children}
    </OnlineContext.Provider>
  );
}

export function useOnline(): OnlineContextValue {
  const context = useContext(OnlineContext);

  if (!context) {
    throw new Error('useOnline doit être utilisé dans un <OnlineProvider>.');
  }

  return context;
}
