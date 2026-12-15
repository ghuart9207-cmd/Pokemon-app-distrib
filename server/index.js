/**
 * API des comptes joueurs.
 *
 *   POST /api/register   { pseudo, password, email?, avatar? }  -> { token, player }
 *   POST /api/login      { pseudo, password }                   -> { token, player }
 *   GET  /api/me         (Authorization: Bearer <token>)        -> { player }
 *   POST /api/logout     (Authorization: Bearer <token>)        -> { ok: true }
 *   GET  /api/health                                            -> { ok: true }
 *   GET  /api/matches    (Authorization: Bearer <token>)        -> { matches } (journal de combat)
 *   GET  /api/leaderboard                                       -> { players } (classement par ELO)
 *   POST /api/profile    (Authorization) { avatar?, showcase?, scene? } -> { player }
 *        scene    : scène du profil `bg=<id>&trainer=<id>&pokemon=<id>`
 *        avatar   : image de profil `card:<id>` (+ réglage `?z=1.5&x=0.2&y=-0.3`)
 *        showcase : jusqu'à 15 identifiants de cartes affichées sur le profil
 *   GET  /api/decks      (Authorization)                        -> { decks, saved } (decks du compte)
 *   POST /api/decks      (Authorization) { decks }              -> { ok } (remplace tous les decks)
 *   GET  /api/players/:id/profile                               -> { profile } (profil public)
 *   GET  /api/messages            (Authorization)               -> { conversations }
 *   GET  /api/messages/:playerId  (Authorization)               -> { messages } (et les marque lus)
 *   POST /api/messages/:playerId  (Authorization) { body }      -> { message }
 *   GET  /api/admin/players       (admin)                       -> { players } (tous les joueurs)
 *   POST /api/admin/players/:id   (admin) { elo?, wins?, losses? } -> { player }
 *   GET/POST /api/rewards…  calendrier de l'Avent, quêtes, récompenses Classé (voir rewards.js)
 *        Admins : pseudos listés dans ADMIN_PSEUDOS (fichier server/.env), séparés par des virgules.
 *
 * + le serveur temps réel (WebSocket sur /ws) défini dans realtime.js.
 */
require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const express = require('express');
const rateLimit = require('express-rate-limit');
const mysql = require('mysql2/promise');
const { ensureShopTables, registerShopRoutes, ownsScenePokemon, getSkinIds } = require('./shop');
const { ensureRewardTables, registerRewardRoutes } = require('./rewards');
const { attachRealtime } = require('./realtime');
const { computeElo, STARTING_ELO, MAX_DAMAGE_DIFF } = require('./elo');

const PORT = Number(process.env.PORT) || 3001;
const SESSION_DAYS = 30;
const BCRYPT_ROUNDS = 10;

const PSEUDO_RE = /^[A-Za-z0-9_-]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// `card:<id>`, éventuellement suivi du réglage : zoom (z) et décalage (x, y entre -1 et 1)
const AVATAR_RE = /^card:[\p{L}\p{N} +_.~'-]{1,60}(\?z=\d(\.\d{1,2})?&x=-?[01](\.\d{1,2})?&y=-?[01](\.\d{1,2})?)?$/u;
const SHOWCASE_MAX = 15;
const SCENE_RE = /^bg=[a-z0-9-]{1,40}&trainer=[a-z0-9-]{1,40}&pokemon=[a-z0-9-]{1,40}$/;
const CARD_ID_RE = /^[\p{L}\p{N} +_.~'-]{1,80}$/u;

/**
 * Configuration de la base. Deux façons de la définir :
 *  - DATABASE_URL=mysql://utilisateur:motdepasse@hote:port/base   (ce que donnent les hébergeurs)
 *  - ou les variables séparées DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
 * Pour une base hébergée en ligne, la connexion doit être chiffrée : DB_SSL=true
 * (et DB_SSL_CA=ca.pem si l'hébergeur fournit un certificat à télécharger).
 */
function buildDatabaseConfig() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pokemon_tcg_plateau',
  };
  let useSsl = process.env.DB_SSL === 'true';

  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    config.host = url.hostname;
    config.port = Number(url.port) || 3306;
    config.user = decodeURIComponent(url.username);
    config.password = decodeURIComponent(url.password);
    config.database =
      decodeURIComponent(url.pathname.replace(/^\//, '')) || config.database;
    if (url.searchParams.has('ssl-mode') || url.searchParams.has('ssl')) useSsl = true;
  }

  if (useSsl) {
    config.ssl = {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(process.env.DB_SSL_CA ? { ca: fs.readFileSync(process.env.DB_SSL_CA) } : {}),
    };
  }

  return config;
}

const pool = mysql.createPool({
  ...buildDatabaseConfig(),
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
});

// Hash factice : permet de comparer un mot de passe même si le pseudo n'existe pas,
// pour que le temps de réponse ne révèle pas quels pseudos existent.
const DUMMY_HASH = bcrypt.hashSync('mot-de-passe-factice', BCRYPT_ROUNDS);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/** Ce que le serveur renvoie au jeu : jamais le hash du mot de passe. */
/** Pseudos des administrateurs (ADMIN_PSEUDOS dans server/.env, ex : ADMIN_PSEUDOS=oeildelynx). */
const ADMIN_PSEUDOS = new Set(
  (process.env.ADMIN_PSEUDOS || '')
    .split(',')
    .map((pseudo) => pseudo.trim().toLowerCase())
    .filter(Boolean)
);

function isAdmin(row) {
  return Boolean(row && ADMIN_PSEUDOS.has(String(row.pseudo).toLowerCase()));
}

/** Cartes affichées sur le profil (texte JSON en base). */
function parseShowcase(text) {
  try {
    const ids = JSON.parse(text || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string').slice(0, SHOWCASE_MAX) : [];
  } catch {
    return [];
  }
}

function toPublicPlayer(row, { withEmail = false } = {}) {
  const player = {
    id: row.id,
    pseudo: row.pseudo,
    avatarUrl: row.avatar_url,
    gamesPlayed: row.games_played,
    wins: row.wins,
    losses: row.losses,
    elo: row.elo,
    // meilleur ELO atteint (au moins l'ELO actuel)
    eloRecord: Math.max(row.elo_record ?? 0, row.elo ?? 0),
    showcase: parseShowcase(row.showcase_cards),
    profileScene: row.profile_scene ?? null,
    createdAt: row.created_at,
  };
  if (withEmail) {
    player.email = row.email;
    player.coins = row.coins ?? 0;
    // seulement pour le joueur lui-même : affiche le bouton d'administration
    player.isAdmin = isAdmin(row);
  }
  return player;
}

async function createSession(playerId) {
  const token = crypto.randomBytes(32).toString('hex');
  await pool.execute(
    'INSERT INTO sessions (player_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))',
    [playerId, sha256(token), SESSION_DAYS]
  );
  return token;
}

/** Joueur correspondant à un jeton de session valide, ou null. */
async function authenticateToken(token) {
  if (typeof token !== 'string' || !token) return null;

  const [rows] = await pool.execute(
    `SELECT p.* FROM sessions s
       JOIN players p ON p.id = s.player_id
      WHERE s.token_hash = ? AND s.expires_at > NOW() AND p.is_active = TRUE`,
    [sha256(token)]
  );
  return rows[0] || null;
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ error: 'Non connecté.' });

    const player = await authenticateToken(token);
    if (!player)
      return res.status(401).json({ error: 'Session expirée, reconnecte-toi.' });

    req.player = player;
    req.tokenHash = sha256(token);
    next();
  } catch (error) {
    next(error);
  }
}


/** Liste de cartes envoyée par le jeu : identifiants simples, 12 au plus. */
function cleanCardIds(value) {
  if (!Array.isArray(value)) return null;
  const ids = value
    .filter((id) => typeof id === 'string' && CARD_ID_RE.test(id))
    .slice(0, 12);
  return JSON.stringify(ids);
}

/** Score (dégâts infligés au joueur adverse) : nombre entier positif, ou null. */
function cleanScore(value) {
  return Number.isInteger(value) && value >= 0 && value < 100000 ? value : null;
}

/**
 * Enregistre une partie terminée : historique (matches) + statistiques et ELO des deux joueurs.
 * winnerSeat : 1 ou 2 pour le gagnant, 0 pour une égalité.
 * ranked : partie classée (ELO, victoires et défaites comptés) ; amicale sinon (rien ne change).
 * Le calcul de l'ELO est dans elo.js.
 */
async function recordMatch({ player1Id, player2Id, winnerSeat, startedAt, ranked = true, details = {} }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT id, elo FROM players WHERE id IN (?, ?) FOR UPDATE',
      [player1Id, player2Id]
    );
    const elo = Object.fromEntries(rows.map((row) => [row.id, row.elo]));

    const scores = Array.isArray(details.scores) ? details.scores : [];
    const cards = details.cards && typeof details.cards === 'object' ? details.cards : {};
    const score1 = cleanScore(scores[0]);
    const score2 = cleanScore(scores[1]);
    // écart de dégâts ; abandon (ou dégâts non envoyés) : 200, le maximum
    const damageDiff =
      details.forfeit === true || score1 === null || score2 === null
        ? MAX_DAMAGE_DIFF
        : Math.abs(score1 - score2);

    const { newElo1, newElo2 } = ranked
      ? computeElo({ elo1: elo[player1Id], elo2: elo[player2Id], winnerSeat, damageDiff })
      : { newElo1: elo[player1Id], newElo2: elo[player2Id] };

    const winnerId = winnerSeat === 1 ? player1Id : winnerSeat === 2 ? player2Id : null;
    await connection.execute(
      `INSERT INTO matches (player1_id, player2_id, winner_id, rounds_played, started_at, ended_at,
                            player1_score, player2_score,
                            player1_elo_before, player1_elo_after, player2_elo_before, player2_elo_after,
                            player1_cards, player2_cards, ranked)
       VALUES (?, ?, ?, 8, FROM_UNIXTIME(?), NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        player1Id,
        player2Id,
        winnerId,
        Math.floor(startedAt / 1000),
        score1,
        score2,
        elo[player1Id],
        newElo1,
        elo[player2Id],
        newElo2,
        cleanCardIds(cards[1]),
        cleanCardIds(cards[2]),
        ranked ? 1 : 0,
      ]
    );

    // Partie amicale : seulement dans le journal, rien d'autre ne change.
    if (!ranked) {
      await connection.commit();
      return;
    }

    const update = `UPDATE players
                       SET games_played = games_played + 1,
                           wins = wins + ?, losses = losses + ?, elo = ?,
                           elo_record = GREATEST(elo_record, ?)
                     WHERE id = ?`;
    await connection.execute(update, [
      winnerSeat === 1 ? 1 : 0,
      winnerSeat === 2 ? 1 : 0,
      newElo1,
      newElo1,
      player1Id,
    ]);
    await connection.execute(update, [
      winnerSeat === 2 ? 1 : 0,
      winnerSeat === 1 ? 1 : 0,
      newElo2,
      newElo2,
      player2Id,
    ]);

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ---------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------
const app = express();
app.use(cors()); // en développement : toutes les origines. À restreindre en production.
// Corps des requêtes : 10 ko au maximum, sauf pour l'enregistrement des decks (toute la liste)
const smallJson = express.json({ limit: '10kb' });
const decksJson = express.json({ limit: '600kb' });
app.use((req, res, next) => (req.path === '/api/decks' ? decksJson : smallJson)(req, res, next));

// Anti brute-force : 30 tentatives par quart d'heure et par adresse IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives, réessaie dans quelques minutes.' },
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/register', authLimiter, async (req, res, next) => {
  try {
    const { pseudo, password, email, avatar } = req.body || {};

    if (typeof pseudo !== 'string' || !PSEUDO_RE.test(pseudo)) {
      return res.status(400).json({
        error: 'Le pseudo doit faire 3 à 20 caractères (lettres, chiffres, _ ou -).',
      });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
      return res
        .status(400)
        .json({ error: 'Le mot de passe doit faire entre 8 et 72 caractères.' });
    }
    // Une adresse vide est enregistrée comme NULL (sinon deux comptes sans email entreraient en conflit).
    const cleanEmail = typeof email === 'string' && email.trim() ? email.trim() : null;
    if (cleanEmail && (cleanEmail.length > 255 || !EMAIL_RE.test(cleanEmail))) {
      return res.status(400).json({ error: "L'adresse email n'est pas valide." });
    }
    if (avatar !== undefined && avatar !== null && !AVATAR_RE.test(avatar)) {
      return res.status(400).json({ error: "L'image de profil n'est pas valide." });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    let playerId;
    try {
      const [result] = avatar
        ? await pool.execute(
            'INSERT INTO players (pseudo, email, password_hash, avatar_url) VALUES (?, ?, ?, ?)',
            [pseudo, cleanEmail, passwordHash, avatar]
          )
        : await pool.execute(
            'INSERT INTO players (pseudo, email, password_hash) VALUES (?, ?, ?)',
            [pseudo, cleanEmail, passwordHash]
          );
      playerId = result.insertId;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        const emailTaken = String(error.sqlMessage).includes('uq_players_email');
        return res.status(409).json({
          error: emailTaken ? 'Cet email est déjà utilisé.' : 'Ce pseudo est déjà pris.',
        });
      }
      throw error;
    }

    const [rows] = await pool.execute('SELECT * FROM players WHERE id = ?', [playerId]);
    const token = await createSession(playerId);
    res.status(201).json({ token, player: toPublicPlayer(rows[0], { withEmail: true }) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/login', authLimiter, async (req, res, next) => {
  try {
    const { pseudo, password } = req.body || {};
    if (typeof pseudo !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Pseudo et mot de passe requis.' });
    }

    const [rows] = await pool.execute('SELECT * FROM players WHERE pseudo = ?', [pseudo]);
    const player = rows[0];

    const passwordOk = await bcrypt.compare(
      password,
      player ? player.password_hash : DUMMY_HASH
    );
    if (!player || !passwordOk) {
      return res.status(401).json({ error: 'Pseudo ou mot de passe incorrect.' });
    }
    if (!player.is_active) {
      return res.status(403).json({ error: 'Ce compte est désactivé.' });
    }

    await pool.execute('UPDATE players SET last_login_at = NOW() WHERE id = ?', [
      player.id,
    ]);
    const token = await createSession(player.id);
    res.json({ token, player: toPublicPlayer(player, { withEmail: true }) });
  } catch (error) {
    next(error);
  }
});

/** Modifier son profil : image (avec réglage) et cartes affichées. */
app.post('/api/profile', requireAuth, async (req, res, next) => {
  try {
    const { avatar, showcase, scene } = req.body || {};
    const columns = [];
    const values = [];

    if (avatar !== undefined) {
      if (typeof avatar !== 'string' || !AVATAR_RE.test(avatar)) {
        return res.status(400).json({ error: "L'image de profil n'est pas valide." });
      }
      columns.push('avatar_url = ?');
      values.push(avatar);
    }
    if (showcase !== undefined) {
      if (
        !Array.isArray(showcase) ||
        showcase.length > SHOWCASE_MAX ||
        showcase.some((id) => typeof id !== 'string' || !CARD_ID_RE.test(id))
      ) {
        return res.status(400).json({ error: `${SHOWCASE_MAX} cartes au maximum.` });
      }
      columns.push('showcase_cards = ?');
      values.push(JSON.stringify(showcase));
    }
    if (scene !== undefined) {
      if (typeof scene !== 'string' || !SCENE_RE.test(scene)) {
        return res.status(400).json({ error: "La scène du profil n'est pas valide." });
      }
      // Pokémon de la boutique : il faut l'avoir débloqué
      const scenePokemon = /&pokemon=([a-z0-9-]+)$/.exec(scene)?.[1];
      if (scenePokemon && !(await ownsScenePokemon(pool, req.player.id, scenePokemon))) {
        return res.status(400).json({ error: "Tu n'as pas encore débloqué ce Pokémon." });
      }
      columns.push('profile_scene = ?');
      values.push(scene);
    }
    if (columns.length === 0) return res.status(400).json({ error: 'Rien à modifier.' });

    await pool.execute(`UPDATE players SET ${columns.join(', ')} WHERE id = ?`, [
      ...values,
      req.player.id,
    ]);
    const [rows] = await pool.execute('SELECT * FROM players WHERE id = ?', [req.player.id]);
    res.json({ player: toPublicPlayer(rows[0], { withEmail: true }) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ player: toPublicPlayer(req.player, { withEmail: true }) });
});

/**
 * Journal de combat : les dernières parties en ligne du joueur connecté.
 * Chaque partie est renvoyée de son point de vue : `me` (lui) et `opponent` (l'adversaire).
 */
const MATCH_HISTORY_LIMIT = 30;

function parseCards(text) {
  try {
    const ids = JSON.parse(text || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

app.get('/api/matches', requireAuth, async (req, res, next) => {
  try {
    const myId = req.player.id;
    const [rows] = await pool.query(
      `SELECT m.*,
              p1.pseudo AS p1_pseudo, p1.avatar_url AS p1_avatar, p1.elo AS p1_elo,
              p2.pseudo AS p2_pseudo, p2.avatar_url AS p2_avatar, p2.elo AS p2_elo
         FROM matches m
         LEFT JOIN players p1 ON p1.id = m.player1_id
         LEFT JOIN players p2 ON p2.id = m.player2_id
        WHERE m.player1_id = ? OR m.player2_id = ?
        ORDER BY m.ended_at DESC, m.id DESC
        LIMIT ${MATCH_HISTORY_LIMIT}`,
      [myId, myId]
    );

    const side = (row, seat) => ({
      id: row[`player${seat}_id`],
      pseudo: row[`p${seat}_pseudo`] ?? 'Joueur supprimé',
      avatarUrl: row[`p${seat}_avatar`] ?? null,
      score: row[`player${seat}_score`],
      eloBefore: row[`player${seat}_elo_before`],
      // anciennes parties (sans ELO enregistré) : ELO actuel
      eloAfter: row[`player${seat}_elo_after`] ?? row[`p${seat}_elo`] ?? null,
      cards: parseCards(row[`player${seat}_cards`]),
    });

    const matches = rows.map((row) => {
      const mySeat = row.player1_id === myId ? 1 : 2;
      const me = side(row, mySeat);
      const opponent = side(row, mySeat === 1 ? 2 : 1);
      const result = row.winner_id === null ? 'draw' : row.winner_id === myId ? 'win' : 'loss';
      return { id: row.id, endedAt: row.ended_at, ranked: row.ranked !== 0, result, me, opponent };
    });

    res.json({ matches });
  } catch (error) {
    next(error);
  }
});

/** Classement : les meilleurs joueurs par ELO (puis par victoires, puis par ancienneté). */
const LEADERBOARD_LIMIT = 50;

app.get('/api/leaderboard', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, pseudo, avatar_url, elo, wins, losses
         FROM players
        ORDER BY elo DESC, wins DESC, id ASC
        LIMIT ${LEADERBOARD_LIMIT}`
    );
    res.json({
      players: rows.map((row, index) => ({
        rank: index + 1,
        id: row.id,
        pseudo: row.pseudo,
        avatarUrl: row.avatar_url ?? null,
        elo: row.elo,
        wins: row.wins,
        losses: row.losses,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------
// ADMINISTRATION (réservée aux pseudos de ADMIN_PSEUDOS)
// ---------------------------------------------------------------------
function requireAdmin(req, res, next) {
  if (!isAdmin(req.player)) return res.status(403).json({ error: 'Réservé aux administrateurs.' });
  next();
}

app.get('/api/admin/players', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, pseudo, avatar_url, elo, wins, losses, games_played, coins FROM players ORDER BY elo DESC, pseudo ASC'
    );
    res.json({
      players: rows.map((row) => ({
        id: row.id,
        pseudo: row.pseudo,
        avatarUrl: row.avatar_url ?? null,
        elo: row.elo,
        wins: row.wins,
        losses: row.losses,
        gamesPlayed: row.games_played,
        coins: row.coins ?? 0,
      })),
    });
  } catch (error) {
    next(error);
  }
});

/** Nombre entier entre 0 et 100 000, ou undefined si absent. Lève une erreur sinon. */
function adminNumber(value, label) {
  if (value === undefined) return undefined;
  if (!Number.isInteger(value) || value < 0 || value > 100000) {
    throw Object.assign(new Error(`${label} : nombre entier entre 0 et 100000.`), { status: 400 });
  }
  return value;
}

app.post('/api/admin/players/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Joueur inconnu.' });
    const body = req.body || {};
    let changes;
    try {
      changes = {
        elo: adminNumber(body.elo, 'ELO'),
        wins: adminNumber(body.wins, 'Victoires'),
        losses: adminNumber(body.losses, 'Défaites'),
        coins: adminNumber(body.coins, 'Pièces'),
      };
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message });
    }
    const columns = Object.entries(changes).filter(([, value]) => value !== undefined);
    if (columns.length === 0) return res.status(400).json({ error: 'Rien à modifier.' });

    const [result] = await pool.execute(
      `UPDATE players SET ${columns.map(([name]) => `${name} = ?`).join(', ')} WHERE id = ?`,
      [...columns.map(([, value]) => value), id]
    );
    // le record d'ELO suit si l'ELO dépasse l'ancien record
    if (changes.elo !== undefined) {
      await pool.execute('UPDATE players SET elo_record = GREATEST(elo_record, elo) WHERE id = ?', [id]);
    }
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Joueur inconnu.' });

    const [rows] = await pool.execute(
      'SELECT id, pseudo, avatar_url, elo, wins, losses, games_played, coins FROM players WHERE id = ?',
      [id]
    );
    const row = rows[0];
    console.log(`Admin ${req.player.pseudo} : ${row.pseudo} → ELO ${row.elo}, ${row.wins} V, ${row.losses} D`);
    res.json({
      player: {
        id: row.id,
        pseudo: row.pseudo,
        avatarUrl: row.avatar_url ?? null,
        elo: row.elo,
        wins: row.wins,
        losses: row.losses,
        gamesPlayed: row.games_played,
        coins: row.coins ?? 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------
// DECKS ENREGISTRÉS (liés au compte, retrouvés sur tous les appareils)
// Toute la liste est gardée en un seul bloc JSON par joueur (table player_decks).
// ---------------------------------------------------------------------
const DECKS_MAX = 100;
const DECKS_MAX_BYTES = 500 * 1024;
const DECK_ID_RE = /^[A-Za-z0-9-]{1,60}$/;
const DECK_CARD_RE = /^[\p{L}\p{N} +_.~'-]{1,80}$/u;

/** Vérifie la liste envoyée par le jeu ; renvoie un message d'erreur, ou null. */
function validateDecks(decks) {
  if (!Array.isArray(decks) || decks.length > DECKS_MAX) return `${DECKS_MAX} decks au maximum.`;
  const ids = (value, max) =>
    Array.isArray(value) && value.length <= max && value.every((id) => typeof id === 'string' && DECK_CARD_RE.test(id));
  for (const deck of decks) {
    if (!deck || typeof deck !== 'object') return 'Deck invalide.';
    if (typeof deck.id !== 'string' || !DECK_ID_RE.test(deck.id)) return 'Deck invalide (id).';
    if (typeof deck.name !== 'string' || !deck.name.trim() || deck.name.length > 30) return 'Deck invalide (nom).';
    if (typeof deck.series !== 'string' || deck.series.length > 30) return 'Deck invalide (série).';
    if (!ids(deck.cardIds, 60) || !ids(deck.invocationCardIds, 30)) return 'Deck invalide (cartes).';
    const choices = deck.summonChoiceIds;
    if (!choices || typeof choices !== 'object' || Array.isArray(choices)) return 'Deck invalide (invocations).';
    if (Object.keys(choices).length > 30) return 'Deck invalide (invocations).';
    for (const [key, value] of Object.entries(choices)) {
      if (!DECK_CARD_RE.test(key) || !ids(value, 20)) return 'Deck invalide (invocations).';
    }
    if (!Number.isFinite(deck.updatedAt)) return 'Deck invalide (date).';
  }
  return null;
}

app.get('/api/decks', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT decks_json FROM player_decks WHERE player_id = ?', [req.player.id]);
    if (rows.length === 0) return res.json({ decks: [], saved: false });
    let decks = [];
    try {
      decks = JSON.parse(rows[0].decks_json);
    } catch {
      decks = [];
    }
    res.json({ decks: Array.isArray(decks) ? decks : [], saved: true });
  } catch (error) {
    next(error);
  }
});

app.post('/api/decks', requireAuth, async (req, res, next) => {
  try {
    const decks = req.body?.decks;
    const problem = validateDecks(decks);
    if (problem) return res.status(400).json({ error: problem });
    const clean = decks.map((deck) => ({
      id: deck.id,
      name: deck.name.trim(),
      series: deck.series,
      cardIds: deck.cardIds,
      invocationCardIds: deck.invocationCardIds,
      summonChoiceIds: deck.summonChoiceIds,
      updatedAt: deck.updatedAt,
    }));
    const json = JSON.stringify(clean);
    if (Buffer.byteLength(json) > DECKS_MAX_BYTES) return res.status(400).json({ error: 'Trop de decks.' });
    await pool.execute(
      `INSERT INTO player_decks (player_id, decks_json) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE decks_json = VALUES(decks_json)`,
      [req.player.id, json]
    );
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------
// PROFIL PUBLIC
// ---------------------------------------------------------------------
app.get('/api/players/:id/profile', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(404).json({ error: 'Joueur inconnu.' });
    const [rows] = await pool.execute('SELECT * FROM players WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Joueur inconnu.' });
    // sans email ni réglages privés
    const { email: _email, isAdmin: _admin, ...profile } = toPublicPlayer(rows[0]);
    // cartes spéciales (boutique) : affichées sur ses cartes du profil
    profile.skins = await getSkinIds(pool, id);
    res.json({ profile });
  } catch (error) {
    next(error);
  }
});

// ---------------------------------------------------------------------
// MESSAGERIE (messages privés entre joueurs)
// ---------------------------------------------------------------------
const MESSAGE_MAX_LENGTH = 500;
const MESSAGE_HISTORY = 100;
/** Anti-spam : au plus 20 messages par minute et par joueur. */
const MESSAGE_RATE = { windowMs: 60 * 1000, max: 20 };
const messageRate = new Map();
let realtime = null; // branché au démarrage (attachRealtime)

function toMessage(row) {
  return {
    id: row.id,
    from: row.sender_id,
    to: row.recipient_id,
    body: row.body,
    createdAt: row.created_at,
    readAt: row.read_at ?? null,
  };
}

app.get('/api/messages', requireAuth, async (req, res, next) => {
  try {
    const me = req.player.id;
    // une ligne par personne : dernier message échangé + nombre de non lus
    const [rows] = await pool.query(
      `SELECT p.id, p.pseudo, p.avatar_url, last.body, last.created_at, last.sender_id,
              (SELECT COUNT(*) FROM messages u
                WHERE u.sender_id = p.id AND u.recipient_id = ? AND u.read_at IS NULL) AS unread
         FROM (
               SELECT CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS partner_id,
                      MAX(id) AS last_id
                 FROM messages
                WHERE sender_id = ? OR recipient_id = ?
                GROUP BY partner_id
              ) conv
         JOIN messages last ON last.id = conv.last_id
         JOIN players p ON p.id = conv.partner_id
        ORDER BY last.id DESC`,
      [me, me, me, me]
    );
    res.json({
      conversations: rows.map((row) => ({
        player: { id: row.id, pseudo: row.pseudo, avatarUrl: row.avatar_url ?? null },
        lastMessage: { body: row.body, createdAt: row.created_at, fromMe: row.sender_id === me },
        unread: Number(row.unread) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/messages/:playerId', requireAuth, async (req, res, next) => {
  try {
    const me = req.player.id;
    const other = Number(req.params.playerId);
    if (!Number.isInteger(other)) return res.status(404).json({ error: 'Joueur inconnu.' });
    const [rows] = await pool.query(
      `SELECT * FROM (
         SELECT * FROM messages
          WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
          ORDER BY id DESC LIMIT ${MESSAGE_HISTORY}
       ) recent ORDER BY id ASC`,
      [me, other, other, me]
    );
    await pool.execute(
      'UPDATE messages SET read_at = NOW() WHERE sender_id = ? AND recipient_id = ? AND read_at IS NULL',
      [other, me]
    );
    res.json({ messages: rows.map(toMessage) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/messages/:playerId', requireAuth, async (req, res, next) => {
  try {
    const me = req.player.id;
    const other = Number(req.params.playerId);
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!Number.isInteger(other) || other === me) return res.status(400).json({ error: 'Destinataire invalide.' });
    if (!body) return res.status(400).json({ error: 'Message vide.' });
    if (body.length > MESSAGE_MAX_LENGTH) {
      return res.status(400).json({ error: `${MESSAGE_MAX_LENGTH} caractères au maximum.` });
    }

    const now = Date.now();
    const rate = messageRate.get(me);
    if (!rate || now - rate.start > MESSAGE_RATE.windowMs) {
      messageRate.set(me, { start: now, count: 1 });
    } else if (++rate.count > MESSAGE_RATE.max) {
      return res.status(429).json({ error: 'Trop de messages : attends un peu.' });
    }

    const [exists] = await pool.execute('SELECT id FROM players WHERE id = ?', [other]);
    if (exists.length === 0) return res.status(404).json({ error: 'Joueur inconnu.' });

    const [result] = await pool.execute(
      'INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)',
      [me, other, body]
    );
    const [rows] = await pool.execute('SELECT * FROM messages WHERE id = ?', [result.insertId]);
    const message = toMessage(rows[0]);
    // en direct : au destinataire et aux autres écrans de l'expéditeur
    const push = {
      type: 'chat_message',
      message: { ...message, fromPseudo: req.player.pseudo, fromAvatarUrl: req.player.avatar_url ?? null },
    };
    realtime?.notifyPlayer(other, push);
    realtime?.notifyPlayer(me, push);
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
});

app.post('/api/logout', requireAuth, async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM sessions WHERE token_hash = ?', [req.tokenHash]);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Boutique (Pokéball du jour, évolutions) : voir shop.js
registerShopRoutes(app, pool, requireAuth);
// Calendrier de l'Avent, quêtes, récompenses Classé, boosters : voir rewards.js
registerRewardRoutes(app, pool, requireAuth);

app.use((req, res) => res.status(404).json({ error: 'Route introuvable.' }));

// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Requête invalide.' });
  }
  console.error(error);
  res.status(500).json({ error: 'Erreur du serveur.' });
});

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
async function purgeExpiredSessions() {
  try {
    await pool.execute('DELETE FROM sessions WHERE expires_at < NOW()');
  } catch (error) {
    console.error('Purge des sessions impossible :', error.message);
  }
}

/**
 * Ajoute à la table `matches` les colonnes du journal de combat si elles manquent
 * (bases créées avant le journal). Sans danger : rien n'est supprimé.
 */
const MATCH_EXTRA_COLUMNS = {
  player1_score: 'INT UNSIGNED NULL',
  player2_score: 'INT UNSIGNED NULL',
  player1_elo_before: 'INT NULL',
  player1_elo_after: 'INT NULL',
  player2_elo_before: 'INT NULL',
  player2_elo_after: 'INT NULL',
  player1_cards: 'TEXT NULL',
  player2_cards: 'TEXT NULL',
  ranked: 'TINYINT(1) NOT NULL DEFAULT 1',
};

/**
 * Mises à jour qui ne doivent se faire qu'UNE fois (notées dans la table server_migrations).
 * - elo_v2_reset : nouveau système d'ELO, tout le monde repart à 100.
 */
/** Colonnes ajoutées à `players` (profil). */
const PLAYER_EXTRA_COLUMNS = {
  elo_record: 'INT UNSIGNED NOT NULL DEFAULT 0',
  showcase_cards: 'TEXT NULL',
  profile_scene: 'VARCHAR(160) NULL',
};

async function ensurePlayerColumns() {
  const [rows] = await pool.query(
    `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'players'`
  );
  const existing = new Set(rows.map((row) => row.name));
  for (const [name, type] of Object.entries(PLAYER_EXTRA_COLUMNS)) {
    if (!existing.has(name)) {
      await pool.query(`ALTER TABLE players ADD COLUMN ${name} ${type}`);
      console.log(`Table players : colonne ${name} ajoutée.`);
    }
  }
}

/** Decks des joueurs (créée si elle n'existe pas). */
async function ensureDecksTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS player_decks (
       player_id   INT UNSIGNED NOT NULL,
       decks_json  MEDIUMTEXT   NOT NULL,
       updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
       PRIMARY KEY (player_id),
       CONSTRAINT fk_player_decks_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
}

/** Table des messages privés (créée si elle n'existe pas). */
async function ensureMessagesTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS messages (
       id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
       sender_id     INT UNSIGNED NOT NULL,
       recipient_id  INT UNSIGNED NOT NULL,
       body          VARCHAR(500) NOT NULL,
       created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
       read_at       TIMESTAMP    NULL,
       PRIMARY KEY (id),
       KEY idx_messages_pair (sender_id, recipient_id),
       KEY idx_messages_recipient (recipient_id, read_at),
       CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES players (id) ON DELETE CASCADE,
       CONSTRAINT fk_messages_recipient FOREIGN KEY (recipient_id) REFERENCES players (id) ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
}

async function runOneTimeMigrations() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS server_migrations (
       name VARCHAR(64) PRIMARY KEY,
       applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     )`
  );
  const [done] = await pool.query('SELECT name FROM server_migrations');
  const applied = new Set(done.map((row) => row.name));

  if (!applied.has('elo_v2_reset')) {
    await pool.query(`ALTER TABLE players ALTER COLUMN elo SET DEFAULT ${STARTING_ELO}`);
    await pool.query('UPDATE players SET elo = ?', [STARTING_ELO]);
    await pool.query("INSERT INTO server_migrations (name) VALUES ('elo_v2_reset')");
    console.log(`Nouveau système d'ELO : tous les joueurs repartent à ${STARTING_ELO}.`);
  }

  if (!applied.has('elo_record_init')) {
    // Record d'ELO : le meilleur ELO depuis le nouveau système (parties classées), ou l'ELO actuel
    await pool.query(
      `UPDATE players p
          SET p.elo_record = GREATEST(
                p.elo,
                COALESCE((
                  SELECT MAX(CASE WHEN m.player1_id = p.id THEN m.player1_elo_after ELSE m.player2_elo_after END)
                    FROM matches m
                   WHERE (m.player1_id = p.id OR m.player2_id = p.id)
                     AND m.ranked = 1
                     AND m.ended_at >= (SELECT applied_at FROM server_migrations WHERE name = 'elo_v2_reset')
                ), 0)
              )`
    );
    await pool.query("INSERT INTO server_migrations (name) VALUES ('elo_record_init')");
    console.log("Record d'ELO calculé pour tous les joueurs.");
  }
}

async function ensureMatchColumns() {
  const [rows] = await pool.query(
    `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'matches'`
  );
  const existing = new Set(rows.map((row) => row.name));
  for (const [name, type] of Object.entries(MATCH_EXTRA_COLUMNS)) {
    if (!existing.has(name)) {
      await pool.query(`ALTER TABLE matches ADD COLUMN ${name} ${type}`);
      console.log(`Table matches : colonne ${name} ajoutée.`);
    }
  }
}

async function start() {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    console.error(
      `\nImpossible de se connecter à MySQL (${error.code || error.message}).\n` +
        '  - Le serveur MySQL est-il démarré ?\n' +
        '  - Le fichier database.sql a-t-il été importé ?\n' +
        '  - Les identifiants du fichier .env sont-ils corrects ?\n'
    );
    process.exit(1);
  }

  try {
    await ensureMatchColumns();
    await ensurePlayerColumns();
    await ensureMessagesTable();
    await ensureDecksTable();
    await ensureShopTables(pool);
    await ensureRewardTables(pool);
    await runOneTimeMigrations();
  } catch (error) {
    console.error('Mise à jour de la base impossible :', error.message);
  }

  await purgeExpiredSessions();
  setInterval(purgeExpiredSessions, 60 * 60 * 1000).unref();

  const server = app.listen(PORT, () => {
    console.log(`API des comptes prête sur http://localhost:${PORT}`);
    console.log(`Parties en ligne (WebSocket) sur ws://localhost:${PORT}/ws`);
  });
  realtime = attachRealtime(server, {
    authenticate: authenticateToken,
    recordMatch,
    getSkins: (playerId) => getSkinIds(pool, playerId),
  });
}

start();
