/**
 * CONTRÔLE DES PARTIES EN LIGNE (côté serveur)
 *
 * - Chrono de tour : 20 minutes pour finir son tour, sinon abandon.
 * - Quitter une partie en cours (bouton « Quitter ») = abandon tout de suite.
 *   Page fermée ou connexion coupée : rien de spécial, le chrono du tour continue de tourner
 *   (abandon si c'est son tour et que ses 20 minutes passent).
 * - Demandes à l'adversaire, qui accepte ou refuse : égalité, pause (1 heure),
 *   recommencer avec les mêmes cartes, revenir au choix des cartes.
 *   Chaque demande : une seule fois par tour et par joueur.
 * - Pause : le chrono s'arrête ; la partie reprend quand les deux sont « prêts »,
 *   ou toute seule au bout d'une heure.
 *
 * Le serveur ne connaît pas les règles du jeu : les clients lui envoient l'état utile
 * (phase, joueur dont c'est le tour, manche, dégâts, Pokémon) avec 'game_state'.
 * Les fins de partie décidées ici (abandon, égalité) sont ajoutées au journal des actions,
 * pour que les deux écrans (et un joueur qui revient) les voient.
 */

const TURN_LIMIT_MS = 20 * 60 * 1000;
const PAUSE_MS = 60 * 60 * 1000;

const PROPOSAL_KINDS = ['draw', 'pause', 'restartSame', 'restart'];
// égalité et pause : seulement pendant le combat
const BATTLE_ONLY = new Set(['draw', 'pause']);

const PROPOSAL_LABELS = {
  draw: 'une égalité',
  pause: 'une pause',
  restartSame: 'de recommencer avec les mêmes cartes',
  restart: 'de revenir au choix des cartes',
};

function createMatchControl({ manager, broadcast, recordMatch }) {
  // ------------------------------------------------------------------
  // État de contrôle d'un salon (créé à la demande)
  // ------------------------------------------------------------------
  function control(room) {
    if (!room.control) {
      room.control = {
        finished: false,
        state: null, // dernier 'game_state' reçu
        turn: null, // { key, player, deadline }
        turnTimer: null,
        pause: null, // { until, ready: {1, 2}, remainingTurnMs }
        pauseTimer: null,
        proposal: null, // { kind, from }
        used: { 1: new Set(), 2: new Set() },
      };
    }
    return room.control;
  }

  /** La partie a commencé (au moins une action) et n'est pas finie. */
  function inGame(room) {
    const c = control(room);
    return room.log.length > 0 && !c.finished && room.seats[1] && room.seats[2];
  }

  function meta(room) {
    const c = control(room);
    const now = Date.now();
    return {
      type: 'room_meta',
      finished: c.finished,
      turn:
        c.turn && !c.finished
          ? {
              player: c.turn.player,
              remainingMs: c.pause ? c.pause.remainingTurnMs : Math.max(0, c.turn.deadline - now),
            }
          : null,
      pause: c.pause
        ? { remainingMs: Math.max(0, c.pause.until - now), ready: { ...c.pause.ready } }
        : null,
      proposal: c.proposal,
      used: { 1: [...c.used[1]], 2: [...c.used[2]] },
    };
  }

  function sendMeta(room, notice) {
    broadcast(room, notice ? { ...meta(room), notice } : meta(room));
  }

  function clearTurnTimer(c) {
    if (c.turnTimer) clearTimeout(c.turnTimer);
    c.turnTimer = null;
  }

  function clearPause(c) {
    if (c.pauseTimer) clearTimeout(c.pauseTimer);
    c.pauseTimer = null;
    c.pause = null;
  }

  function startTurnTimer(room, remainingMs) {
    const c = control(room);
    clearTurnTimer(c);
    if (!c.turn || c.finished) return;
    c.turn.deadline = Date.now() + remainingMs;
    c.turnTimer = setTimeout(() => {
      if (!c.turn || c.finished || c.pause) return;
      forfeit(room, c.turn.player, 'temps écoulé (20 minutes)');
    }, remainingMs);
    c.turnTimer.unref?.();
  }

  // ------------------------------------------------------------------
  // Fin de partie décidée par le serveur
  // ------------------------------------------------------------------
  async function finish(room, winnerSeat, { forfeit: isForfeit = false } = {}) {
    const c = control(room);
    c.finished = true;
    clearTurnTimer(c);
    clearPause(c);
    c.proposal = null;

    if (room.recorded || !room.seats[1] || !room.seats[2]) return;
    room.recorded = true;
    const state = c.state || {};
    try {
      await recordMatch({
        player1Id: room.seats[1].playerId,
        player2Id: room.seats[2].playerId,
        winnerSeat,
        startedAt: room.createdAt,
        ranked: room.ranked,
        details: { scores: state.scores, cards: state.cards, forfeit: isForfeit },
      });
      broadcast(room, { type: 'match_recorded' });
    } catch (error) {
      room.recorded = false;
      console.error('Enregistrement de la partie impossible :', error.message);
    }
  }

  /** Abandon du joueur `loserSeat` (ajouté au journal pour que les écrans l'affichent). */
  function forfeit(room, loserSeat, reason) {
    if (!inGame(room)) return;
    const entry = manager.appendAction(room, loserSeat, 'forfeit', [loserSeat]);
    broadcast(room, { type: 'action', ...entry });
    const pseudo = room.seats[loserSeat]?.pseudo ?? `Joueur ${loserSeat}`;
    finish(room, loserSeat === 1 ? 2 : 1, { forfeit: true });
    sendMeta(room, `🏳️ ${pseudo} abandonne : ${reason}.`);
  }

  /** Remet à zéro le contrôle pour une nouvelle partie dans le même salon. */
  function resetForNewGame(room) {
    const c = control(room);
    clearTurnTimer(c);
    clearPause(c);
    Object.assign(c, {
      finished: false,
      state: null,
      turn: null,
      proposal: null,
      used: { 1: new Set(), 2: new Set() },
    });
    room.recorded = false;
    room.reports = {};
    room.details = null;
    room.createdAt = Date.now();
  }

  // ------------------------------------------------------------------
  // Messages des clients
  // ------------------------------------------------------------------

  /** État envoyé par un client après chaque changement (les deux envoient le même). */
  function onGameState(room, msg) {
    const c = control(room);
    const phase = ['setup', 'battle', 'over'].includes(msg.phase) ? msg.phase : null;
    if (!phase) return;
    c.state = {
      phase,
      scores: Array.isArray(msg.scores) ? msg.scores : undefined,
      cards: msg.cards && typeof msg.cards === 'object' ? msg.cards : undefined,
    };

    if (phase === 'over') {
      c.finished = true;
      clearTurnTimer(c);
      clearPause(c);
      c.turn = null;
      c.proposal = null;
      sendMeta(room);
      return;
    }
    if (phase !== 'battle' || c.finished) return;

    const player = msg.currentPlayer === 2 ? 2 : 1;
    const key = `${Number(msg.round) || 0}-${player}`;
    if (c.turn && c.turn.key === key) return; // même tour

    // nouveau tour : chrono de 20 minutes, demandes de nouveau possibles
    c.turn = { key, player, deadline: 0 };
    c.used = { 1: new Set(), 2: new Set() };
    if (c.pause) {
      c.pause.remainingTurnMs = TURN_LIMIT_MS;
    } else {
      startTurnTimer(room, TURN_LIMIT_MS);
    }
    sendMeta(room);
  }

  /** Une demande à l'adversaire. Renvoie un message d'erreur, ou null. */
  function onPropose(room, seat, kind) {
    const c = control(room);
    if (!PROPOSAL_KINDS.includes(kind)) return 'Demande inconnue.';
    if (!room.seats[1] || !room.seats[2]) return "L'adversaire n'est pas encore arrivé.";
    if (c.proposal) return 'Une demande attend déjà une réponse.';
    if (c.used[seat].has(kind)) return 'Tu as déjà fait cette demande pendant ce tour.';
    if (BATTLE_ONLY.has(kind) && (!c.state || c.state.phase !== 'battle' || c.finished)) {
      return "Possible seulement pendant le combat.";
    }
    if (kind === 'pause' && c.pause) return 'La partie est déjà en pause.';

    c.used[seat].add(kind);
    c.proposal = { kind, from: seat };
    const pseudo = room.seats[seat].pseudo;
    sendMeta(room, `${pseudo} propose ${PROPOSAL_LABELS[kind]}.`);
    return null;
  }

  /** Réponse de l'adversaire à la demande en cours. */
  function onRespond(room, seat, accept) {
    const c = control(room);
    const proposal = c.proposal;
    if (!proposal || proposal.from === seat) return;
    c.proposal = null;
    const pseudo = room.seats[seat]?.pseudo ?? 'L’adversaire';

    if (!accept) {
      sendMeta(room, `${pseudo} refuse ${PROPOSAL_LABELS[proposal.kind]}.`);
      return;
    }

    switch (proposal.kind) {
      case 'draw': {
        if (!inGame(room)) return sendMeta(room);
        const entry = manager.appendAction(room, proposal.from, 'agreeDraw', []);
        broadcast(room, { type: 'action', ...entry });
        finish(room, 0);
        sendMeta(room, '🤝 Égalité acceptée.');
        return;
      }
      case 'pause': {
        if (!inGame(room) || c.pause) return sendMeta(room);
        const remainingTurnMs = c.turn ? Math.max(0, c.turn.deadline - Date.now()) : TURN_LIMIT_MS;
        clearTurnTimer(c);
        c.pause = { until: Date.now() + PAUSE_MS, ready: { 1: false, 2: false }, remainingTurnMs };
        c.pauseTimer = setTimeout(() => resume(room, 'fin de l’heure de pause'), PAUSE_MS);
        c.pauseTimer.unref?.();
        sendMeta(room, '⏸️ Partie en pause (1 heure au maximum).');
        return;
      }
      case 'restartSame':
      case 'restart': {
        const entry = manager.appendAction(room, proposal.from, proposal.kind, []);
        broadcast(room, { type: 'action', ...entry });
        resetForNewGame(room);
        sendMeta(room, '🔄 Nouvelle partie !');
        return;
      }
      default:
        sendMeta(room);
    }
  }

  function resume(room, reason) {
    const c = control(room);
    if (!c.pause) return;
    const remaining = c.pause.remainingTurnMs;
    clearPause(c);
    if (c.turn && !c.finished) startTurnTimer(room, remaining);
    sendMeta(room, `▶️ La partie reprend (${reason}).`);
  }

  function onReady(room, seat) {
    const c = control(room);
    if (!c.pause) return;
    c.pause.ready[seat] = true;
    if (c.pause.ready[1] && c.pause.ready[2]) resume(room, 'les deux joueurs sont prêts');
    else sendMeta(room);
  }

  /** Vrai si les actions de jeu sont bloquées (pause). */
  function isPaused(room) {
    return Boolean(control(room).pause);
  }

  // ------------------------------------------------------------------
  // Départs et retours
  // ------------------------------------------------------------------

  /** Le joueur quitte volontairement : abandon tout de suite si la partie est en cours. */
  function onLeave(room, seat) {
    if (inGame(room)) forfeit(room, seat, 'a quitté la partie');
  }

  /**
   * Connexion coupée (page fermée, réseau…) : pas d'abandon immédiat.
   * Le chrono du tour continue : si c'est son tour, il perd quand ses 20 minutes sont passées.
   */
  function onDisconnect() {}

  function onReconnect() {}

  /** Une action 'forfeit' envoyée par un joueur (bouton Abandonner) : enregistrée tout de suite. */
  function onForfeitAction(room, seat) {
    if (!inGame(room)) return;
    finish(room, seat === 1 ? 2 : 1, { forfeit: true });
    sendMeta(room);
  }

  /** Une fin de partie signalée par les clients (dégâts, K.O.…). */
  function onClientFinished(room) {
    const c = control(room);
    c.finished = true;
    clearTurnTimer(c);
    clearPause(c);
    c.proposal = null;
  }

  return {
    meta,
    sendMeta,
    onGameState,
    onPropose,
    onRespond,
    onReady,
    isPaused,
    onLeave,
    onDisconnect,
    onReconnect,
    onForfeitAction,
    onClientFinished,
    inGame,
  };
}

module.exports = { createMatchControl };
