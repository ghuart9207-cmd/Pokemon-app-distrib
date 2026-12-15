/**
 * CARTES SPÉCIALES (skins) vendues dans la boutique.
 * Une fois achetée, la carte s'affiche avec cette image à la place de la carte normale.
 *
 * ⚠️ La même liste existe côté app : src/features/shop/skins.ts (avec l'image)
 *
 * booster : 'sl' = peut sortir du booster Soleil et Lune, 'pocket' = du booster Pocket.
 * price : null = pas en vente (seulement dans les boosters).
 */
const SKINS = [
  { id: 'margie-fullart', cardId: 'margie-001', name: 'Margie (Full Art)', price: 200, booster: 'sl' },
  { id: 'kiawe-fullart', cardId: 'kiawe-001', name: 'Kiawe (Full Art)', price: 200, booster: 'sl' },
  { id: 'nephie-fullart', cardId: 'nephie-001', name: 'Néphie (Full Art)', price: 200, booster: 'sl' },
  { id: 'flo-fullart', cardId: 'flo-001', name: 'Flo (Full Art)', price: 200, booster: 'sl' },
  { id: 'cynthia-fullart', cardId: 'cynthia-upr-001', name: 'Cynthia (Full Art)', price: 200, booster: 'sl' },
  { id: 'fanclub-fullart', cardId: 'fanclubpokemon-001', name: 'Fan Club Pokémon (Full Art)', price: 200, booster: 'sl' },
  { id: 'guzma-fullart', cardId: 'guzma-001', name: 'Guzma (Full Art)', price: 200, booster: 'sl' },
  { id: 'tokotoro-gx-fullart', cardId: 'tokotorogx-001', name: 'Tokotoro GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'hooh-gx-fullart', cardId: 'hoohgx-001', name: 'Ho-Oh GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'tokopisco-gx-fullart', cardId: 'tokopiscogx-001', name: 'Tokopisco GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'mackogneur-gx-fullart', cardId: 'mackogneur-gx-001', name: 'Mackogneur GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'lougaroc-diurne-gx-fullart', cardId: 'lougarocgx-001', name: 'Lougaroc GX Diurne (Full Art)', price: 200, booster: 'sl' },
  { id: 'marshadow-gx-fullart', cardId: 'marshadowgx-001', name: 'Marshadow GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'grotadmorv-gx-fullart', cardId: 'grotadmorvdalolagx-001', name: 'Grotadmorv d\'Alola GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'darkrai-gx-fullart', cardId: 'darkraigx-001', name: 'Darkrai GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'boumata-gx-fullart', cardId: 'boumatagx-001', name: 'Boumata GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'feunard-alola-gx-fullart', cardId: 'feunarddalolagx-001', name: 'Feunard d\'Alola GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'lucanon-gx-fullart', cardId: 'lucanongx-001', name: 'Lucanon GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'tokorico-gx-fullart', cardId: 'tokoricogx-001', name: 'Tokorico GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'predasterie-gx-fullart', cardId: 'predasteriegx-001', name: 'Prédastérie GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'lougaroc-crepu-gx-fullart', cardId: 'lougarocgx-002', name: 'Lougaroc GX Crépusculaire (Full Art)', price: 200, booster: 'sl' },
  { id: 'metalosse-gx-fullart', cardId: 'metalossegx-001', name: 'Métalosse GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'ekaiser-gx-fullart', cardId: 'ekaisergx-001', name: 'Ékaïser GX (Full Art)', price: 200, booster: 'sl' },
  { id: 'halteres-fullart', cardId: 'haltère-001', name: 'Haltères de Culturisme (Gold)', price: 200, booster: 'sl' },
  { id: 'bandeauchoix-fullart', cardId: 'bandeauchoix-001', name: 'Bandeau Choix (Gold)', price: 200, booster: 'sl' },
  { id: 'cordesortie-fullart', cardId: 'corde_sortie-001', name: 'Corde Sortie (Gold)', price: 200, booster: 'sl' },
  { id: 'superrappel-fullart', cardId: 'rappel-002', name: 'Super Rappel (Gold)', price: 200, booster: 'sl' },
  { id: 'skateboard-fullart', cardId: 'skateboard-001', name: 'Skateboard Évasion (Gold)', price: 200, booster: 'sl' },
  // ---- Booster Pocket : seulement dans les boosters (pas en vente) ----
  { id: 'giovanni-pocket', cardId: 'giovannitcg-001', name: 'Giovanni (Pocket)', price: null, booster: 'pocket' },
  { id: 'morgane-pocket', cardId: 'morganetcg-001', name: 'Morgane (Pocket)', price: null, booster: 'pocket' },
  { id: 'erika-pocket', cardId: 'erikatcg-001', name: 'Erika (Pocket)', price: null, booster: 'pocket' },
  { id: 'artikodin-pocket', cardId: 'artikodinextcg-001', name: 'Artikodin ex (Pocket)', price: null, booster: 'pocket' },
  { id: 'electhor-pocket', cardId: 'electhorextcg-001', name: 'Électhor ex (Pocket)', price: null, booster: 'pocket' },
  { id: 'sulfura-pocket', cardId: 'sulfuraex-001', name: 'Sulfura ex (Pocket)', price: null, booster: 'pocket' },
];

const SKIN_PREFIX = 'skin:';

module.exports = { SKINS, SKIN_PREFIX };
