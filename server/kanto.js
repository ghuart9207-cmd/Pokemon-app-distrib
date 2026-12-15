/**
 * LES 151 POKÉMON DE KANTO (1re génération) pour la boutique.
 *
 * [numéro, nom, numéro de la forme précédente (0 = Pokémon de base)]
 * - Stade : base (pas de forme précédente), niveau 1, niveau 2.
 * - Les Pokémon « recréés » à partir d'un fossile (Amonita, Kabuto, Ptéra) sont des bases.
 * - RARES : 2 fois moins de chances de sortir de la Pokéball.
 *
 * ⚠️ La même liste existe côté app : src/features/home/data/kanto-pokemon.ts
 */
const KANTO = [
  [1, 'Bulbizarre', 0], [2, 'Herbizarre', 1], [3, 'Florizarre', 2],
  [4, 'Salamèche', 0], [5, 'Reptincel', 4], [6, 'Dracaufeu', 5],
  [7, 'Carapuce', 0], [8, 'Carabaffe', 7], [9, 'Tortank', 8],
  [10, 'Chenipan', 0], [11, 'Chrysacier', 10], [12, 'Papilusion', 11],
  [13, 'Aspicot', 0], [14, 'Coconfort', 13], [15, 'Dardargnan', 14],
  [16, 'Roucool', 0], [17, 'Roucoups', 16], [18, 'Roucarnage', 17],
  [19, 'Rattata', 0], [20, 'Rattatac', 19],
  [21, 'Piafabec', 0], [22, 'Rapasdepic', 21],
  [23, 'Abo', 0], [24, 'Arbok', 23],
  [25, 'Pikachu', 0], [26, 'Raichu', 25],
  [27, 'Sabelette', 0], [28, 'Sablaireau', 27],
  [29, 'Nidoran♀', 0], [30, 'Nidorina', 29], [31, 'Nidoqueen', 30],
  [32, 'Nidoran♂', 0], [33, 'Nidorino', 32], [34, 'Nidoking', 33],
  [35, 'Mélofée', 0], [36, 'Mélodelfe', 35],
  [37, 'Goupix', 0], [38, 'Feunard', 37],
  [39, 'Rondoudou', 0], [40, 'Grodoudou', 39],
  [41, 'Nosferapti', 0], [42, 'Nosferalto', 41],
  [43, 'Mystherbe', 0], [44, 'Ortide', 43], [45, 'Rafflesia', 44],
  [46, 'Paras', 0], [47, 'Parasect', 46],
  [48, 'Mimitoss', 0], [49, 'Aéromite', 48],
  [50, 'Taupiqueur', 0], [51, 'Triopikeur', 50],
  [52, 'Miaouss', 0], [53, 'Persian', 52],
  [54, 'Psykokwak', 0], [55, 'Akwakwak', 54],
  [56, 'Férosinge', 0], [57, 'Colossinge', 56],
  [58, 'Caninos', 0], [59, 'Arcanin', 58],
  [60, 'Ptitard', 0], [61, 'Têtarte', 60], [62, 'Tartard', 61],
  [63, 'Abra', 0], [64, 'Kadabra', 63], [65, 'Alakazam', 64],
  [66, 'Machoc', 0], [67, 'Machopeur', 66], [68, 'Mackogneur', 67],
  [69, 'Chétiflor', 0], [70, 'Boustiflor', 69], [71, 'Empiflor', 70],
  [72, 'Tentacool', 0], [73, 'Tentacruel', 72],
  [74, 'Racaillou', 0], [75, 'Gravalanch', 74], [76, 'Grolem', 75],
  [77, 'Ponyta', 0], [78, 'Galopa', 77],
  [79, 'Ramoloss', 0], [80, 'Flagadoss', 79],
  [81, 'Magnéti', 0], [82, 'Magnéton', 81],
  [83, 'Canarticho', 0],
  [84, 'Doduo', 0], [85, 'Dodrio', 84],
  [86, 'Otaria', 0], [87, 'Lamantine', 86],
  [88, 'Tadmorv', 0], [89, 'Grotadmorv', 88],
  [90, 'Kokiyas', 0], [91, 'Crustabri', 90],
  [92, 'Fantominus', 0], [93, 'Spectrum', 92], [94, 'Ectoplasma', 93],
  [95, 'Onix', 0],
  [96, 'Soporifik', 0], [97, 'Hypnomade', 96],
  [98, 'Krabby', 0], [99, 'Krabboss', 98],
  [100, 'Voltorbe', 0], [101, 'Électrode', 100],
  [102, 'Noeunoeuf', 0], [103, 'Noadkoko', 102],
  [104, 'Osselait', 0], [105, 'Ossatueur', 104],
  [106, 'Kicklee', 0], [107, 'Tygnon', 0],
  [108, 'Excelangue', 0],
  [109, 'Smogo', 0], [110, 'Smogogo', 109],
  [111, 'Rhinocorne', 0], [112, 'Rhinoféros', 111],
  [113, 'Leveinard', 0], [114, 'Saquedeneu', 0], [115, 'Kangourex', 0],
  [116, 'Hypotrempe', 0], [117, 'Hypocéan', 116],
  [118, 'Poissirène', 0], [119, 'Poissoroy', 118],
  [120, 'Stari', 0], [121, 'Staross', 120],
  [122, 'M. Mime', 0], [123, 'Insécateur', 0], [124, 'Lippoutou', 0],
  [125, 'Élektek', 0], [126, 'Magmar', 0], [127, 'Scarabrute', 0], [128, 'Tauros', 0],
  [129, 'Magicarpe', 0], [130, 'Léviator', 129],
  [131, 'Lokhlass', 0], [132, 'Métamorph', 0],
  [133, 'Évoli', 0], [134, 'Aquali', 133], [135, 'Voltali', 133], [136, 'Pyroli', 133],
  [137, 'Porygon', 0],
  [138, 'Amonita', 0], [139, 'Amonistar', 138],
  [140, 'Kabuto', 0], [141, 'Kabutops', 140],
  [142, 'Ptéra', 0],
  [143, 'Ronflex', 0],
  [144, 'Artikodin', 0], [145, 'Électhor', 0], [146, 'Sulfura', 0],
  [147, 'Minidraco', 0], [148, 'Draco', 147], [149, 'Dracolosse', 148],
  [150, 'Mewtwo', 0], [151, 'Mew', 0],
];

/** Pokémon rares : 2 fois moins de chances de sortir de la Pokéball. */
const RARE = new Set([25, 133, 144, 145, 146, 150, 151]);

/** Prix d'une évolution (en pièces) selon le stade obtenu. */
const EVOLVE_PRICE = { 1: 10, 2: 20 };

const byNumber = new Map(KANTO.map(([number, name, from]) => [number, { number, name, from }]));

function stageOf(number) {
  let stage = 0;
  let current = byNumber.get(number);
  while (current && current.from) {
    stage += 1;
    current = byNumber.get(current.from);
  }
  return stage;
}

/** Identifiant enregistré (scène, collection) : kanto-001 … kanto-151 */
const kantoId = (number) => `kanto-${String(number).padStart(3, '0')}`;
const numberFromId = (id) => {
  const match = /^kanto-(\d{3})$/.exec(String(id));
  return match ? Number(match[1]) : null;
};

const BASE_NUMBERS = KANTO.filter(([, , from]) => from === 0).map(([number]) => number);

module.exports = { KANTO, RARE, EVOLVE_PRICE, byNumber, stageOf, kantoId, numberFromId, BASE_NUMBERS };
