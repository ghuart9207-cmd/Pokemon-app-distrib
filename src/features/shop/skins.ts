// =====================================================================
// CARTES SPÉCIALES (skins) de la boutique.
// Une fois achetée, la carte s'affiche avec cette image à la place de la carte normale
// (dans ta main, sur ton écran).
//
// ⚠️ La même liste existe côté serveur : server/skins.js (prix vérifié par le serveur).
// Pour en ajouter une : une ligne ici + une ligne dans server/skins.js + l'image dans assets/images/skins/.
// price: null = pas en vente (seulement dans les boosters, voir server/rewards.js).
// =====================================================================

export type CardSkin = {
  id: string;
  /** id de la carte du jeu remplacée (ex : 'margie-001') */
  cardId: string;
  name: string;
  /** prix en pièces ; null = pas en vente (seulement dans les boosters) */
  price: number | null;
  /** booster où la carte peut sortir : 'sl' (Soleil et Lune) ou 'pocket' */
  booster: BoosterType;
  image: unknown;
};

export type BoosterType = 'sl' | 'pocket';

export const CARD_SKINS: CardSkin[] = [
  {
    id: 'margie-fullart',
    cardId: 'margie-001',
    name: 'Margie (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/margie-fullart.png'),
  },
  {
    id: 'kiawe-fullart',
    cardId: 'kiawe-001',
    name: 'Kiawe (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/kiawe-fullart.png'),
  },
  {
    id: 'nephie-fullart',
    cardId: 'nephie-001',
    name: 'Néphie (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/nephie-fullart.png'),
  },
  {
    id: 'flo-fullart',
    cardId: 'flo-001',
    name: 'Flo (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/flo-fullart.png'),
  },
  {
    id: 'cynthia-fullart',
    cardId: 'cynthia-upr-001',
    name: 'Cynthia (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/cynthia-fullart.png'),
  },
  {
    id: 'fanclub-fullart',
    cardId: 'fanclubpokemon-001',
    name: 'Fan Club Pokémon (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/fanclub-fullart.png'),
  },
  {
    id: 'guzma-fullart',
    cardId: 'guzma-001',
    name: 'Guzma (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/guzma-fullart.png'),
  },
  {
    id: 'tokotoro-gx-fullart',
    cardId: 'tokotorogx-001',
    name: 'Tokotoro GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/tokotoro-gx-fullart.png'),
  },
  {
    id: 'hooh-gx-fullart',
    cardId: 'hoohgx-001',
    name: 'Ho-Oh GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/ho-oh-gx-fullart.png'),
  },
  {
    id: 'tokopisco-gx-fullart',
    cardId: 'tokopiscogx-001',
    name: 'Tokopisco GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/tokopisco-gx-fullart.png'),
  },
  {
    id: 'mackogneur-gx-fullart',
    cardId: 'mackogneur-gx-001',
    name: 'Mackogneur GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/mackogneur-gx-fullart.png'),
  },
  {
    id: 'lougaroc-diurne-gx-fullart',
    cardId: 'lougarocgx-001',
    name: 'Lougaroc GX Diurne (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/lougaroc-diurne-gx-fullart.png'),
  },
  {
    id: 'marshadow-gx-fullart',
    cardId: 'marshadowgx-001',
    name: 'Marshadow GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/marshadow-gx-fullart.png'),
  },
  {
    id: 'grotadmorv-gx-fullart',
    cardId: 'grotadmorvdalolagx-001',
    name: 'Grotadmorv d\'Alola GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/grotadmorv-alola-gx-fullart.png'),
  },
  {
    id: 'darkrai-gx-fullart',
    cardId: 'darkraigx-001',
    name: 'Darkrai GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/darkrai-gx-fullart.png'),
  },
  {
    id: 'boumata-gx-fullart',
    cardId: 'boumatagx-001',
    name: 'Boumata GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/boumata-gx-fullart.png'),
  },
  {
    id: 'feunard-alola-gx-fullart',
    cardId: 'feunarddalolagx-001',
    name: 'Feunard d\'Alola GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/feunard-alola-gx-fullart.png'),
  },
  {
    id: 'lucanon-gx-fullart',
    cardId: 'lucanongx-001',
    name: 'Lucanon GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/lucanon-gx-fullart.png'),
  },
  {
    id: 'tokorico-gx-fullart',
    cardId: 'tokoricogx-001',
    name: 'Tokorico GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/tokorico-gx-fullart.png'),
  },
  {
    id: 'predasterie-gx-fullart',
    cardId: 'predasteriegx-001',
    name: 'Prédastérie GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/predasterie-gx-fullart.png'),
  },
  {
    id: 'lougaroc-crepu-gx-fullart',
    cardId: 'lougarocgx-002',
    name: 'Lougaroc GX Crépusculaire (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/lougaroc-crepusculaire-gx-fullart.png'),
  },
  {
    id: 'metalosse-gx-fullart',
    cardId: 'metalossegx-001',
    name: 'Métalosse GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/metalosse-gx-fullart.png'),
  },
  {
    id: 'ekaiser-gx-fullart',
    cardId: 'ekaisergx-001',
    name: 'Ékaïser GX (Full Art)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/ekaiser-gx-fullart.png'),
  },
  {
    id: 'halteres-fullart',
    cardId: 'haltère-001',
    name: 'Haltères de Culturisme (Gold)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/halteres-fullart.png'),
  },
  {
    id: 'bandeauchoix-fullart',
    cardId: 'bandeauchoix-001',
    name: 'Bandeau Choix (Gold)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/bandeau-choix-fullart.png'),
  },
  {
    id: 'cordesortie-fullart',
    cardId: 'corde_sortie-001',
    name: 'Corde Sortie (Gold)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/corde-sortie-fullart.png'),
  },
  {
    id: 'superrappel-fullart',
    cardId: 'rappel-002',
    name: 'Super Rappel (Gold)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/super-rappel-fullart.png'),
  },
  {
    id: 'skateboard-fullart',
    cardId: 'skateboard-001',
    name: 'Skateboard Évasion (Gold)',
    price: 200,
    booster: 'sl',
    image: require('../../../assets/images/skins/skateboard-evasion-fullart.png'),
  },
  // ---- Booster Pocket : seulement dans les boosters (pas en vente) ----
  {
    id: 'giovanni-pocket',
    cardId: 'giovannitcg-001',
    name: 'Giovanni (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/giovanni-pocket-fullart.png'),
  },
  {
    id: 'morgane-pocket',
    cardId: 'morganetcg-001',
    name: 'Morgane (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/morgane-pocket-fullart.png'),
  },
  {
    id: 'erika-pocket',
    cardId: 'erikatcg-001',
    name: 'Erika (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/erika-pocket-fullart.png'),
  },
  {
    id: 'artikodin-pocket',
    cardId: 'artikodinextcg-001',
    name: 'Artikodin ex (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/artikodin-pocket-fullart.png'),
  },
  {
    id: 'electhor-pocket',
    cardId: 'electhorextcg-001',
    name: 'Électhor ex (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/electhor-pocket-fullart.png'),
  },
  {
    id: 'sulfura-pocket',
    cardId: 'sulfuraex-001',
    name: 'Sulfura ex (Pocket)',
    price: null,
    booster: 'pocket',
    image: require('../../../assets/images/skins/sulfura-pocket-fullart.png'),
  },
];

export const CARD_SKIN_BY_ID = new Map(CARD_SKINS.map((skin) => [skin.id, skin]));

/** Images des boosters. */
export const BOOSTER_INFO: Record<BoosterType, { name: string; image: unknown }> = {
  sl: { name: 'Booster Soleil et Lune', image: require('../../../assets/images/boutique/booster-soleil-lune.png') },
  pocket: { name: 'Booster Pocket', image: require('../../../assets/images/boutique/booster-pocket.png') },
};
