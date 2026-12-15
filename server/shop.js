/**
 * BOUTIQUE : Pokéball du jour + évolutions avec les pièces.
 *
 * - Une Pokéball par jour, renouvelée à 8 h (heure de Paris).
 * - Elle donne un Pokémon de BASE de Kanto que le joueur n'a pas encore (jamais de double).
 *   Les rares (Pikachu, Évoli, Mew, Mewtwo, Sulfura, Artikodin, Électhor) ont 2 fois moins de chances.
 * - Quand le joueur a tous les Pokémon de base, la Pokéball ne s'ouvre plus.
 * - Évoluer : 10 pièces pour un niveau 1, 20 pièces pour un niveau 2 (il faut posséder la forme précédente).
 * - Pack de départ (une seule fois) : Bulbizarre, Salamèche ou Carapuce au choix + 30 pièces.
 * - Cartes spéciales (skins, voir skins.js) : achetées une fois avec des pièces
 *   (sauf celles des boosters Pocket, qu'on ne trouve que dans les boosters : voir rewards.js).
 *
 * Tout est décidé ici, sur le serveur : le joueur ne peut pas tricher depuis l'app.
 */
const crypto = require('crypto');
const { SKINS, SKIN_PREFIX } = require('./skins');
const { RARE, EVOLVE_PRICE, byNumber, stageOf, kantoId, numberFromId, BASE_NUMBERS, KANTO } = require('./kanto');

/** Pack de départ : les 3 starters au choix + pièces offertes. */
const STARTERS = [1, 4, 7];
const STARTER_COINS = 30;

/** Heure de renouvellement de la Pokéball (heure de Paris). */
const POKEBALL_HOUR = 8;
const TIME_ZONE = 'Europe/Paris';

const dayFormat = new Intl.DateTimeFormat('fr-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** « Jour de Pokéball » : la date (heure de Paris) en reculant de 8 h. Ex : 2026-12-14 */
function pokeballDay(date = new Date()) {
  return dayFormat.format(new Date(date.getTime() - POKEBALL_HOUR * 60 * 60 * 1000));
}

/** Prochaine heure de renouvellement (en millisecondes). */
function nextPokeballAt(now = new Date()) {
  const today = pokeballDay(now);
  // on avance minute par minute jusqu'au changement de jour (au plus 24 h)
  const start = Math.floor(now.getTime() / 60000) * 60000;
  for (let minutes = 1; minutes <= 25 * 60; minutes += 1) {
    const candidate = new Date(start + minutes * 60000);
    if (pokeballDay(candidate) !== today) return candidate.getTime();
  }
  return start + 24 * 60 * 60 * 1000;
}

async function ensureShopTables(pool) {
  const [rows] = await pool.query(
    `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'players'`
  );
  const existing = new Set(rows.map((row) => row.name));
  if (!existing.has('coins')) {
    await pool.query('ALTER TABLE players ADD COLUMN coins INT UNSIGNED NOT NULL DEFAULT 0');
    console.log('Table players : colonne coins ajoutée.');
  }
  if (!existing.has('starter_claimed')) {
    await pool.query('ALTER TABLE players ADD COLUMN starter_claimed TINYINT(1) NOT NULL DEFAULT 0');
    console.log('Table players : colonne starter_claimed ajoutée.');
  }
  if (!existing.has('last_pokeball_day')) {
    await pool.query('ALTER TABLE players ADD COLUMN last_pokeball_day VARCHAR(10) NULL');
    console.log('Table players : colonne last_pokeball_day ajoutée.');
  }
  await pool.query(
    `CREATE TABLE IF NOT EXISTS player_collection (
       player_id   INT UNSIGNED NOT NULL,
       pokemon_id  VARCHAR(60)  NOT NULL,
       unlocked_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (player_id, pokemon_id),
       CONSTRAINT fk_collection_player FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
  // place pour les cartes spéciales (« skin:… »)
  const [columns] = await pool.query(
    `SELECT CHARACTER_MAXIMUM_LENGTH AS size FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'player_collection' AND COLUMN_NAME = 'pokemon_id'`
  );
  if ((columns[0]?.size ?? 60) < 60) {
    await pool.query('ALTER TABLE player_collection MODIFY pokemon_id VARCHAR(60) NOT NULL');
    console.log('Table player_collection : pokemon_id agrandie.');
  }
}

async function getCollection(pool, playerId) {
  const [rows] = await pool.execute(
    'SELECT pokemon_id FROM player_collection WHERE player_id = ? ORDER BY pokemon_id',
    [playerId]
  );
  return rows.map((row) => row.pokemon_id);
}

/** Cartes spéciales achetées par ce joueur (ex : ['margie-fullart']). */
async function getSkinIds(pool, playerId) {
  const [rows] = await pool.execute(
    "SELECT pokemon_id FROM player_collection WHERE player_id = ? AND pokemon_id LIKE 'skin:%'",
    [playerId]
  );
  return rows.map((row) => row.pokemon_id.slice(SKIN_PREFIX.length));
}

/** Le joueur possède-t-il ce Pokémon de la scène ? (les images de base restent libres) */
async function ownsScenePokemon(pool, playerId, sceneId) {
  if (numberFromId(sceneId) === null) return true;
  const [rows] = await pool.execute(
    'SELECT 1 FROM player_collection WHERE player_id = ? AND pokemon_id = ?',
    [playerId, sceneId]
  );
  return rows.length > 0;
}

async function shopState(pool, playerId) {
  const [players] = await pool.execute('SELECT coins, last_pokeball_day, starter_claimed FROM players WHERE id = ?', [
    playerId,
  ]);
  const row = players[0] || {};
  const all = await getCollection(pool, playerId);
  // la table garde aussi les cartes spéciales (« skin:… ») : on les sépare
  const collection = all.filter((id) => !id.startsWith(SKIN_PREFIX));
  const skins = all.filter((id) => id.startsWith(SKIN_PREFIX)).map((id) => id.slice(SKIN_PREFIX.length));
  const owned = new Set(collection);
  const remainingBase = BASE_NUMBERS.filter((number) => !owned.has(kantoId(number))).length;
  const openedToday = row.last_pokeball_day === pokeballDay();
  return {
    coins: row.coins ?? 0,
    collection,
    canOpenPokeball: !openedToday && remainingBase > 0,
    openedToday,
    remainingBase,
    nextPokeballAt: nextPokeballAt(),
    // Pack de départ pas encore pris : les starters proposés
    starterAvailable: !row.starter_claimed,
    starterChoices: STARTERS.map(kantoId),
    starterCoins: STARTER_COINS,
    // cartes spéciales achetées (ex : margie-fullart)
    skins,
  };
}

/** Tirage pondéré : les rares comptent 1, les autres 2. */
function drawBase(owned) {
  const pool = BASE_NUMBERS.filter((number) => !owned.has(kantoId(number)));
  if (pool.length === 0) return null;
  const weights = pool.map((number) => (RARE.has(number) ? 1 : 2));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = crypto.randomInt(total);
  for (let index = 0; index < pool.length; index += 1) {
    roll -= weights[index];
    if (roll < 0) return pool[index];
  }
  return pool[pool.length - 1];
}

function registerShopRoutes(app, pool, requireAuth) {
  // État de la boutique : pièces, collection, Pokéball disponible ?
  app.get('/api/shop', requireAuth, async (req, res, next) => {
    try {
      res.json(await shopState(pool, req.player.id));
    } catch (error) {
      next(error);
    }
  });

  // Ouvrir la Pokéball du jour
  app.post('/api/shop/pokeball', requireAuth, async (req, res, next) => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [players] = await connection.execute(
        'SELECT last_pokeball_day FROM players WHERE id = ? FOR UPDATE',
        [req.player.id]
      );
      const today = pokeballDay();
      if (players[0]?.last_pokeball_day === today) {
        await connection.rollback();
        return res.status(400).json({ error: 'Tu as déjà ouvert la Pokéball du jour. Reviens demain à 8 h !' });
      }

      const [rows] = await connection.execute(
        'SELECT pokemon_id FROM player_collection WHERE player_id = ?',
        [req.player.id]
      );
      const owned = new Set(rows.map((row) => row.pokemon_id));
      const number = drawBase(owned);
      if (number === null) {
        await connection.rollback();
        return res.status(400).json({ error: 'Tu as déjà tous les Pokémon de base !' });
      }

      await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
        req.player.id,
        kantoId(number),
      ]);
      await connection.execute('UPDATE players SET last_pokeball_day = ? WHERE id = ?', [
        today,
        req.player.id,
      ]);
      await connection.commit();

      console.log(`Boutique : ${req.player.pseudo} obtient ${byNumber.get(number).name}`);
      res.json({ pokemonId: kantoId(number), ...(await shopState(pool, req.player.id)) });
    } catch (error) {
      await connection.rollback().catch(() => {});
      next(error);
    } finally {
      connection.release();
    }
  });

  // Pack de départ : un starter au choix + 30 pièces (une seule fois par compte)
  app.post('/api/shop/starter', requireAuth, async (req, res, next) => {
    const choice = numberFromId(req.body?.pokemonId);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [players] = await connection.execute(
        'SELECT starter_claimed FROM players WHERE id = ? FOR UPDATE',
        [req.player.id]
      );
      if (players[0]?.starter_claimed) {
        await connection.rollback();
        return res.status(400).json({ error: 'Tu as déjà pris ton pack de départ.' });
      }
      const [rows] = await connection.execute(
        'SELECT pokemon_id FROM player_collection WHERE player_id = ?',
        [req.player.id]
      );
      const owned = new Set(rows.map((row) => row.pokemon_id));
      const available = STARTERS.filter((number) => !owned.has(kantoId(number)));

      // S'il a déjà les 3 starters, il reçoit seulement les pièces.
      if (available.length > 0) {
        if (!available.includes(choice)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Choisis Bulbizarre, Salamèche ou Carapuce.' });
        }
        await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
          req.player.id,
          kantoId(choice),
        ]);
      }
      await connection.execute(
        'UPDATE players SET starter_claimed = 1, coins = coins + ? WHERE id = ?',
        [STARTER_COINS, req.player.id]
      );
      await connection.commit();

      const gotPokemon = available.length > 0 ? kantoId(choice) : null;
      console.log(`Boutique : ${req.player.pseudo} prend le pack de départ (${gotPokemon ?? 'pièces seules'})`);
      res.json({ pokemonId: gotPokemon, ...(await shopState(pool, req.player.id)) });
    } catch (error) {
      await connection.rollback().catch(() => {});
      next(error);
    } finally {
      connection.release();
    }
  });

  // Acheter une carte spéciale (skin)
  app.post('/api/shop/skin', requireAuth, async (req, res, next) => {
    const skin = SKINS.find((candidate) => candidate.id === req.body?.skinId);
    if (!skin) return res.status(400).json({ error: 'Carte spéciale inconnue.' });
    if (typeof skin.price !== 'number') {
      return res.status(400).json({ error: 'Cette carte ne se trouve que dans les boosters.' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [players] = await connection.execute('SELECT coins FROM players WHERE id = ? FOR UPDATE', [
        req.player.id,
      ]);
      const [rows] = await connection.execute(
        'SELECT 1 FROM player_collection WHERE player_id = ? AND pokemon_id = ?',
        [req.player.id, SKIN_PREFIX + skin.id]
      );
      let error = null;
      if (rows.length > 0) error = `Tu as déjà ${skin.name}.`;
      else if ((players[0]?.coins ?? 0) < skin.price) error = `Il te faut ${skin.price} pièces.`;
      if (error) {
        await connection.rollback();
        return res.status(400).json({ error });
      }

      await connection.execute('UPDATE players SET coins = coins - ? WHERE id = ?', [skin.price, req.player.id]);
      await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
        req.player.id,
        SKIN_PREFIX + skin.id,
      ]);
      await connection.commit();

      console.log(`Boutique : ${req.player.pseudo} achète ${skin.name} (${skin.price} pièces)`);
      res.json(await shopState(pool, req.player.id));
    } catch (error) {
      await connection.rollback().catch(() => {});
      next(error);
    } finally {
      connection.release();
    }
  });

  // Faire évoluer : débloque l'évolution (la forme précédente reste dans la collection)
  app.post('/api/shop/evolve', requireAuth, async (req, res, next) => {
    const target = numberFromId(req.body?.pokemonId);
    const info = target ? byNumber.get(target) : null;
    if (!info || !info.from) return res.status(400).json({ error: 'Évolution inconnue.' });

    const price = EVOLVE_PRICE[stageOf(target)];
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [players] = await connection.execute('SELECT coins FROM players WHERE id = ? FOR UPDATE', [
        req.player.id,
      ]);
      const [rows] = await connection.execute(
        'SELECT pokemon_id FROM player_collection WHERE player_id = ?',
        [req.player.id]
      );
      const owned = new Set(rows.map((row) => row.pokemon_id));

      let error = null;
      if (owned.has(kantoId(target))) error = `Tu as déjà ${info.name}.`;
      else if (!owned.has(kantoId(info.from)))
        error = `Il te faut d'abord ${byNumber.get(info.from).name}.`;
      else if ((players[0]?.coins ?? 0) < price) error = `Il te faut ${price} pièces.`;
      if (error) {
        await connection.rollback();
        return res.status(400).json({ error });
      }

      await connection.execute('UPDATE players SET coins = coins - ? WHERE id = ?', [price, req.player.id]);
      await connection.execute('INSERT INTO player_collection (player_id, pokemon_id) VALUES (?, ?)', [
        req.player.id,
        kantoId(target),
      ]);
      await connection.commit();

      console.log(`Boutique : ${req.player.pseudo} fait évoluer en ${info.name} (${price} pièces)`);
      res.json({ pokemonId: kantoId(target), ...(await shopState(pool, req.player.id)) });
    } catch (error) {
      await connection.rollback().catch(() => {});
      next(error);
    } finally {
      connection.release();
    }
  });
}

module.exports = {
  ensureShopTables,
  registerShopRoutes,
  ownsScenePokemon,
  getSkinIds,
  shopState,
  drawBase,
  pokeballDay,
  nextPokeballAt,
  KANTO,
};
