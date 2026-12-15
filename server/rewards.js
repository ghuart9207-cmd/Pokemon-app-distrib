/**
 * RÉCOMPENSES : calendrier de l'Avent, quêtes, récompenses Classé et boosters.
 *
 *   GET  /api/rewards                       -> état (calendrier, quêtes, paliers ELO)
 *   POST /api/rewards/calendar  { day }     -> ouvre la case `day` (1 à 7) du calendrier
 *   POST /api/rewards/quest     { questId, booster? } -> récupère la récompense d'une quête terminée
 *   POST /api/rewards/ranked    { elo }     -> récupère la récompense d'un palier d'ELO atteint
 *
 * Toutes les journées se renouvellent à 8 h (heure de Paris), comme la Pokéball du jour.
 * Les récompenses déjà prises sont notées dans la table `player_rewards` (une ligne par récompense).
 * Tout est vérifié ici, sur le serveur.
 */
const crypto = require('crypto');
const { SKINS, SKIN_PREFIX } = require('./skins');
const { shopState, drawBase, pokeballDay, nextPokeballAt } = require('./shop');
const { kantoId } = require('./kanto');

const TIME_ZONE = 'Europe/Paris';
const RESET_HOUR = 8;

// ---------------------------------------------------------------------------
// RÉGLAGES (à modifier ici)
// ---------------------------------------------------------------------------

/**
 * Calendrier de l'Avent : 7 cases, une par jour à partir du 19/12 (8 h).
 * Une case ratée peut être ouverte plus tard, jusqu'au 1er janvier 8 h.
 */
const CALENDAR = {
  key: 'avent2026',
  firstDay: '2026-12-19',
  // dernier « jour » où l'on peut encore ouvrir : le 31/12 (il se termine le 1er janvier à 8 h)
  lastDay: '2026-12-31',
  rewards: [
    { coins: 30 },
    { pokeball: true },
    { coins: 30 },
    { pokeball: true },
    { coins: 30 },
    { booster: 'pocket' },
    { booster: 'sl' },
  ],
};

/** Quêtes : du jour (5 pièces chacune), sur 3 jours, du mois. */
const DAILY_QUESTS = [
  { id: 'daily-login', title: 'Se connecter', coins: 5 },
  { id: 'daily-pokeball', title: 'Récupérer la Pokéball du jour', coins: 5 },
  { id: 'daily-message', title: 'Envoyer un message', coins: 5 },
];
const THREE_DAY_QUEST = { id: 'three-day-battle', title: 'Participer à un combat en ligne', coins: 20 };
const MONTHLY_QUEST = { id: 'monthly-wins', title: 'Gagner 5 combats en ligne', target: 5 };

/** Classé : récompense quand le joueur passe un palier d'ELO (une seule fois par palier). */
const RANKED_TIERS = [
  { elo: 200, coins: 100 },
  { elo: 300, coins: 100 },
  { elo: 400, coins: 200 },
  { elo: 500, coins: 200 },
  { elo: 600, coins: 250 },
  { elo: 700, coins: 300 },
  { elo: 800, coins: 350 },
  { elo: 900, coins: 400 },
  { elo: 1000, coins: 500 },
];

/** Pièces données à la place quand il n'y a plus rien à gagner. */
const BOOSTER_EMPTY_COINS = 50;
const POKEBALL_EMPTY_COINS = 20;

// ---------------------------------------------------------------------------
// Dates (heure de Paris, journées qui commencent à 8 h)
// ---------------------------------------------------------------------------
const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Décalage de Paris par rapport à UTC à cet instant (en millisecondes). */
function parisOffset(timestamp) {
  const parts = Object.fromEntries(partsFormat.formatToParts(new Date(timestamp)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - Math.floor(timestamp / 1000) * 1000;
}

/** Instant (ms) où commence ce « jour » : 'AAAA-MM-JJ' à 8 h, heure de Paris. */
function dayStart(day) {
  const [y, m, d] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, RESET_HOUR);
  let result = guess - parisOffset(guess);
  result = guess - parisOffset(result);
  return result;
}

/** 'AAAA-MM-JJ' décalé de `count` jours. */
function addDays(day, count) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + count)).toISOString().slice(0, 10);
}

function dayNumber(day) {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** Période de 3 jours qui contient ce jour : premier jour de la période. */
function threeDayStart(day) {
  const offset = ((dayNumber(day) % 3) + 3) % 3;
  return addDays(day, -offset);
}

function monthStartDay(day) {
  return `${day.slice(0, 7)}-01`;
}

function nextMonthStartDay(day) {
  const [y, m] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Base
// ---------------------------------------------------------------------------
async function ensureRewardTables(pool) {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS player_rewards (
       player_id   INT UNSIGNED NOT NULL,
       reward_key  VARCHAR(80)  NOT NULL,
       claimed_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (player_id, reward_key),
       CONSTRAINT fk_rewards_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
}

async function claimedKeys(db, playerId) {
  const [rows] = await db.execute('SELECT reward_key FROM player_rewards WHERE player_id = ?', [playerId]);
  return new Set(rows.map((row) => row.reward_key));
}

/** Combien de lignes de `sql` depuis `since` (ms) ? */
async function countSince(db, sql, params, since) {
  const [rows] = await db.execute(sql, [...params, Math.floor(since / 1000)]);
  return Number(rows[0]?.total ?? 0);
}

// ---------------------------------------------------------------------------
// Récompenses : pièces, Pokéball, booster
// ---------------------------------------------------------------------------

/** Tire une carte du booster que le joueur n'a pas (null s'il les a toutes). */
function drawBoosterCard(type, ownedSkins) {
  const pool = SKINS.filter((skin) => skin.booster === type && !ownedSkins.has(skin.id));
  if (pool.length === 0) return null;
  return pool[crypto.randomInt(pool.length)];
}

/**
 * Donne une récompense (dans une transaction). Renvoie ce que le joueur a obtenu :
 * { coins } | { pokemonId } | { booster, skinId } (+ coins si plus rien à gagner).
 */
async function giveReward(connection, playerId, reward) {
  if (reward.coins) {
    await connection.execute('UPDATE players SET coins = coins + ? WHERE id = ?', [reward.coins, playerId]);
    return { coins: reward.coins };
  }

  const [rows] = await connection.execute('SELECT pokemon_id FROM player_collection WHERE player_id = ?', [
    playerId,
  ]);
  const owned = new Set(rows.map((row) => row.pokemon_id));

  if (reward.pokeball) {
    const number = drawBase(owned);
    if (number === null) {
      await connection.execute('UPDATE players SET coins = coins + ? WHERE id = ?', [POKEBALL_EMPTY_COINS, playerId]);
      return { pokeball: true, coins: POKEBALL_EMPTY_COINS };
    }
    await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
      playerId,
      kantoId(number),
    ]);
    return { pokeball: true, pokemonId: kantoId(number) };
  }

  if (reward.booster) {
    const ownedSkins = new Set(
      [...owned].filter((id) => id.startsWith(SKIN_PREFIX)).map((id) => id.slice(SKIN_PREFIX.length))
    );
    const skin = drawBoosterCard(reward.booster, ownedSkins);
    if (!skin) {
      await connection.execute('UPDATE players SET coins = coins + ? WHERE id = ?', [BOOSTER_EMPTY_COINS, playerId]);
      return { booster: reward.booster, coins: BOOSTER_EMPTY_COINS };
    }
    await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
      playerId,
      SKIN_PREFIX + skin.id,
    ]);
    return { booster: reward.booster, skinId: skin.id };
  }

  return {};
}

// ---------------------------------------------------------------------------
// État
// ---------------------------------------------------------------------------
async function rewardsState(pool, playerId) {
  const now = Date.now();
  const today = pokeballDay();
  const claimed = await claimedKeys(pool, playerId);
  const [players] = await pool.execute(
    'SELECT elo, elo_record, last_pokeball_day FROM players WHERE id = ?',
    [playerId]
  );
  const player = players[0] || {};

  // --- Calendrier ---
  const calendarOpen = today >= CALENDAR.firstDay && today <= CALENDAR.lastDay;
  const calendar = {
    firstDay: CALENDAR.firstDay,
    endsAt: dayStart(addDays(CALENDAR.lastDay, 1)),
    startsAt: dayStart(CALENDAR.firstDay),
    open: calendarOpen,
    days: CALENDAR.rewards.map((reward, index) => {
      const date = addDays(CALENDAR.firstDay, index);
      const key = `${CALENDAR.key}:d${index + 1}`;
      return {
        day: index + 1,
        date,
        unlocksAt: dayStart(date),
        reward,
        unlocked: calendarOpen && today >= date,
        claimed: claimed.has(key),
      };
    }),
  };

  // --- Quêtes du jour ---
  const todayStart = dayStart(today);
  const messagesToday = await countSince(
    pool,
    'SELECT COUNT(*) AS total FROM messages WHERE sender_id = ? AND UNIX_TIMESTAMP(created_at) >= ?',
    [playerId],
    todayStart
  );
  const dailyDone = {
    'daily-login': true,
    'daily-pokeball': player.last_pokeball_day === today,
    'daily-message': messagesToday > 0,
  };
  const daily = DAILY_QUESTS.map((quest) => ({
    ...quest,
    done: dailyDone[quest.id],
    claimed: claimed.has(`q:${quest.id}:${today}`),
  }));

  // --- Quête sur 3 jours ---
  const periodDay = threeDayStart(today);
  const battles = await countSince(
    pool,
    `SELECT COUNT(*) AS total FROM matches
      WHERE (player1_id = ? OR player2_id = ?) AND UNIX_TIMESTAMP(ended_at) >= ?`,
    [playerId, playerId],
    dayStart(periodDay)
  );
  const threeDay = {
    ...THREE_DAY_QUEST,
    done: battles > 0,
    claimed: claimed.has(`q:${THREE_DAY_QUEST.id}:${periodDay}`),
    endsAt: dayStart(addDays(periodDay, 3)),
  };

  // --- Quête du mois ---
  const monthDay = monthStartDay(today);
  const wins = await countSince(
    pool,
    'SELECT COUNT(*) AS total FROM matches WHERE winner_id = ? AND UNIX_TIMESTAMP(ended_at) >= ?',
    [playerId],
    dayStart(monthDay)
  );
  const monthly = {
    ...MONTHLY_QUEST,
    progress: Math.min(wins, MONTHLY_QUEST.target),
    done: wins >= MONTHLY_QUEST.target,
    claimed: claimed.has(`q:${MONTHLY_QUEST.id}:${monthDay.slice(0, 7)}`),
    endsAt: dayStart(nextMonthStartDay(today)),
  };

  // --- Classé ---
  const best = Math.max(player.elo ?? 0, player.elo_record ?? 0);
  const ranked = {
    elo: player.elo ?? 0,
    best,
    tiers: RANKED_TIERS.map((tier) => ({
      ...tier,
      reached: best >= tier.elo,
      claimed: claimed.has(`elo:${tier.elo}`),
    })),
  };

  return {
    now,
    nextResetAt: nextPokeballAt(),
    calendar,
    quests: { daily, threeDay, monthly },
    ranked,
  };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
function registerRewardRoutes(app, pool, requireAuth) {
  async function sendState(res, playerId, result) {
    const [state, shop] = await Promise.all([rewardsState(pool, playerId), shopState(pool, playerId)]);
    res.json({ ...state, coins: shop.coins, skins: shop.skins, ...(result ? { result } : {}) });
  }

  /**
   * Vérifie et donne une récompense une seule fois (clé `key`).
   * `check` renvoie un message d'erreur, ou null si c'est bon.
   */
  async function claim(req, res, next, key, reward, check) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      // verrou sur le joueur : deux clics rapides ne donnent pas deux fois la récompense
      await connection.execute('SELECT id FROM players WHERE id = ? FOR UPDATE', [req.player.id]);
      const [already] = await connection.execute(
        'SELECT 1 FROM player_rewards WHERE player_id = ? AND reward_key = ?',
        [req.player.id, key]
      );
      const error = already.length > 0 ? 'Récompense déjà récupérée.' : await check();
      if (error) {
        await connection.rollback();
        return res.status(400).json({ error });
      }
      const result = await giveReward(connection, req.player.id, reward);
      await connection.execute('INSERT INTO player_rewards (player_id, reward_key) VALUES (?, ?)', [
        req.player.id,
        key,
      ]);
      await connection.commit();
      console.log(`Récompense : ${req.player.pseudo} ${key} -> ${JSON.stringify(result)}`);
      await sendState(res, req.player.id, result);
    } catch (error) {
      await connection.rollback().catch(() => {});
      next(error);
    } finally {
      connection.release();
    }
  }

  app.get('/api/rewards', requireAuth, async (req, res, next) => {
    try {
      await sendState(res, req.player.id);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/rewards/calendar', requireAuth, async (req, res, next) => {
    const day = Number(req.body?.day);
    if (!Number.isInteger(day) || day < 1 || day > CALENDAR.rewards.length) {
      return res.status(400).json({ error: 'Case inconnue.' });
    }
    const date = addDays(CALENDAR.firstDay, day - 1);
    await claim(req, res, next, `${CALENDAR.key}:d${day}`, CALENDAR.rewards[day - 1], async () => {
      const today = pokeballDay();
      if (today > CALENDAR.lastDay) return 'Le calendrier est terminé.';
      if (today < date) return 'Cette case n\'est pas encore ouverte.';
      return null;
    });
  });

  app.post('/api/rewards/quest', requireAuth, async (req, res, next) => {
    const questId = req.body?.questId;
    try {
      const state = await rewardsState(pool, req.player.id);
      const today = pokeballDay();

      const daily = state.quests.daily.find((quest) => quest.id === questId);
      if (daily) {
        return claim(req, res, next, `q:${daily.id}:${today}`, { coins: daily.coins }, async () =>
          daily.done ? null : 'Quête pas encore terminée.'
        );
      }
      if (questId === THREE_DAY_QUEST.id) {
        const quest = state.quests.threeDay;
        return claim(req, res, next, `q:${quest.id}:${threeDayStart(today)}`, { coins: quest.coins }, async () =>
          quest.done ? null : 'Quête pas encore terminée.'
        );
      }
      if (questId === MONTHLY_QUEST.id) {
        const booster = req.body?.booster;
        if (booster !== 'sl' && booster !== 'pocket') {
          return res.status(400).json({ error: 'Choisis un booster.' });
        }
        const quest = state.quests.monthly;
        return claim(req, res, next, `q:${quest.id}:${today.slice(0, 7)}`, { booster }, async () =>
          quest.done ? null : 'Quête pas encore terminée.'
        );
      }
      res.status(400).json({ error: 'Quête inconnue.' });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/rewards/ranked', requireAuth, async (req, res, next) => {
    const tier = RANKED_TIERS.find((candidate) => candidate.elo === Number(req.body?.elo));
    if (!tier) return res.status(400).json({ error: 'Palier inconnu.' });
    await claim(req, res, next, `elo:${tier.elo}`, { coins: tier.coins }, async () => {
      const [rows] = await pool.execute('SELECT elo, elo_record FROM players WHERE id = ?', [req.player.id]);
      const best = Math.max(rows[0]?.elo ?? 0, rows[0]?.elo_record ?? 0);
      return best >= tier.elo ? null : `Il faut atteindre ${tier.elo} d'ELO.`;
    });
  });
}

module.exports = { ensureRewardTables, registerRewardRoutes, dayStart, threeDayStart, addDays };
