// =====================================================================
// LES 151 POKÉMON DE KANTO : images de la scène du profil, débloquées dans la boutique.
//
// Les images sont dans assets/images/profil/kanto/ (001.png … 151.png), recadrées au plus près.
// ⚠️ La même liste existe côté serveur : server/kanto.js (stades, évolutions, rares).
// =====================================================================

export type KantoPokemon = {
  /** kanto-001 … kanto-151 (enregistré en base) */
  id: string;
  number: number;
  name: string;
  /** numéro de la forme précédente (0 = Pokémon de base) */
  from: number;
  /** 0 = base, 1 = niveau 1, 2 = niveau 2 */
  stage: 0 | 1 | 2;
  /** 2 fois plus rare dans la Pokéball */
  rare: boolean;
  image: unknown;
  /** largeur ÷ hauteur de l'image */
  ratio: number;
};

/** Prix d'une évolution (en pièces) selon le stade obtenu. */
export const EVOLVE_PRICE = { 1: 10, 2: 20 } as const;

const P = (number: number, name: string, from: number, image: unknown, ratio = 1): Omit<KantoPokemon, 'id' | 'stage' | 'rare'> => ({
  number,
  name,
  from,
  image,
  ratio,
});

const RAW = [
  P(1, 'Bulbizarre', 0, require('../../../../assets/images/profil/kanto/001.png'), 1.071),
  P(2, 'Herbizarre', 1, require('../../../../assets/images/profil/kanto/002.png'), 1.071),
  P(3, 'Florizarre', 2, require('../../../../assets/images/profil/kanto/003.png'), 1.288),
  P(4, 'Salamèche', 0, require('../../../../assets/images/profil/kanto/004.png'), 0.887),
  P(5, 'Reptincel', 4, require('../../../../assets/images/profil/kanto/005.png'), 0.853),
  P(6, 'Dracaufeu', 5, require('../../../../assets/images/profil/kanto/006.png'), 1.277),
  P(7, 'Carapuce', 0, require('../../../../assets/images/profil/kanto/007.png'), 0.967),
  P(8, 'Carabaffe', 7, require('../../../../assets/images/profil/kanto/008.png'), 0.987),
  P(9, 'Tortank', 8, require('../../../../assets/images/profil/kanto/009.png'), 0.923),
  P(10, 'Chenipan', 0, require('../../../../assets/images/profil/kanto/010.png'), 1.0),
  P(11, 'Chrysacier', 10, require('../../../../assets/images/profil/kanto/011.png'), 0.88),
  P(12, 'Papilusion', 11, require('../../../../assets/images/profil/kanto/012.png'), 1.095),
  P(13, 'Aspicot', 0, require('../../../../assets/images/profil/kanto/013.png'), 0.787),
  P(14, 'Coconfort', 13, require('../../../../assets/images/profil/kanto/014.png'), 0.54),
  P(15, 'Dardargnan', 14, require('../../../../assets/images/profil/kanto/015.png'), 0.827),
  P(16, 'Roucool', 0, require('../../../../assets/images/profil/kanto/016.png'), 0.933),
  P(17, 'Roucoups', 16, require('../../../../assets/images/profil/kanto/017.png'), 0.867),
  P(18, 'Roucarnage', 17, require('../../../../assets/images/profil/kanto/018.png'), 0.957),
  P(19, 'Rattata', 0, require('../../../../assets/images/profil/kanto/019.png'), 1.132),
  P(20, 'Rattatac', 19, require('../../../../assets/images/profil/kanto/020.png'), 1.02),
  P(21, 'Piafabec', 0, require('../../../../assets/images/profil/kanto/021.png'), 0.973),
  P(22, 'Rapasdepic', 21, require('../../../../assets/images/profil/kanto/022.png'), 1.079),
  P(23, 'Abo', 0, require('../../../../assets/images/profil/kanto/023.png'), 1.01),
  P(24, 'Arbok', 23, require('../../../../assets/images/profil/kanto/024.png'), 0.897),
  P(25, 'Pikachu', 0, require('../../../../assets/images/profil/kanto/025.png'), 1.064),
  P(26, 'Raichu', 25, require('../../../../assets/images/profil/kanto/026.png'), 1.124),
  P(27, 'Sabelette', 0, require('../../../../assets/images/profil/kanto/027.png'), 0.913),
  P(28, 'Sablaireau', 27, require('../../../../assets/images/profil/kanto/028.png'), 1.045),
  P(29, 'Nidoran♀', 0, require('../../../../assets/images/profil/kanto/029.png'), 1.045),
  P(30, 'Nidorina', 29, require('../../../../assets/images/profil/kanto/030.png'), 0.883),
  P(31, 'Nidoqueen', 30, require('../../../../assets/images/profil/kanto/031.png'), 0.97),
  P(32, 'Nidoran♂', 0, require('../../../../assets/images/profil/kanto/032.png'), 0.903),
  P(33, 'Nidorino', 32, require('../../../../assets/images/profil/kanto/033.png'), 0.9),
  P(34, 'Nidoking', 33, require('../../../../assets/images/profil/kanto/034.png'), 1.299),
  P(35, 'Mélofée', 0, require('../../../../assets/images/profil/kanto/035.png'), 0.997),
  P(36, 'Mélodelfe', 35, require('../../../../assets/images/profil/kanto/036.png'), 1.01),
  P(37, 'Goupix', 0, require('../../../../assets/images/profil/kanto/037.png'), 1.128),
  P(38, 'Feunard', 37, require('../../../../assets/images/profil/kanto/038.png'), 1.038),
  P(39, 'Rondoudou', 0, require('../../../../assets/images/profil/kanto/039.png'), 1.056),
  P(40, 'Grodoudou', 39, require('../../../../assets/images/profil/kanto/040.png'), 0.823),
  P(41, 'Nosferapti', 0, require('../../../../assets/images/profil/kanto/041.png'), 1.056),
  P(42, 'Nosferalto', 41, require('../../../../assets/images/profil/kanto/042.png'), 1.163),
  P(43, 'Mystherbe', 0, require('../../../../assets/images/profil/kanto/043.png'), 0.903),
  P(44, 'Ortide', 43, require('../../../../assets/images/profil/kanto/044.png'), 1.224),
  P(45, 'Rafflesia', 44, require('../../../../assets/images/profil/kanto/045.png'), 1.099),
  P(46, 'Paras', 0, require('../../../../assets/images/profil/kanto/046.png'), 1.22),
  P(47, 'Parasect', 46, require('../../../../assets/images/profil/kanto/047.png'), 1.06),
  P(48, 'Mimitoss', 0, require('../../../../assets/images/profil/kanto/048.png'), 0.853),
  P(49, 'Aéromite', 48, require('../../../../assets/images/profil/kanto/049.png'), 1.531),
  P(50, 'Taupiqueur', 0, require('../../../../assets/images/profil/kanto/050.png'), 1.079),
  P(51, 'Triopikeur', 50, require('../../../../assets/images/profil/kanto/051.png'), 1.034),
  P(52, 'Miaouss', 0, require('../../../../assets/images/profil/kanto/052.png'), 0.76),
  P(53, 'Persian', 52, require('../../../../assets/images/profil/kanto/053.png'), 1.115),
  P(54, 'Psykokwak', 0, require('../../../../assets/images/profil/kanto/054.png'), 0.773),
  P(55, 'Akwakwak', 54, require('../../../../assets/images/profil/kanto/055.png'), 1.014),
  P(56, 'Férosinge', 0, require('../../../../assets/images/profil/kanto/056.png'), 1.415),
  P(57, 'Colossinge', 56, require('../../../../assets/images/profil/kanto/057.png'), 0.96),
  P(58, 'Caninos', 0, require('../../../../assets/images/profil/kanto/058.png'), 0.7),
  P(59, 'Arcanin', 58, require('../../../../assets/images/profil/kanto/059.png'), 1.06),
  P(60, 'Ptitard', 0, require('../../../../assets/images/profil/kanto/060.png'), 1.277),
  P(61, 'Têtarte', 60, require('../../../../assets/images/profil/kanto/061.png'), 1.145),
  P(62, 'Tartard', 61, require('../../../../assets/images/profil/kanto/062.png'), 1.471),
  P(63, 'Abra', 0, require('../../../../assets/images/profil/kanto/063.png'), 1.422),
  P(64, 'Kadabra', 63, require('../../../../assets/images/profil/kanto/064.png'), 0.853),
  P(65, 'Alakazam', 64, require('../../../../assets/images/profil/kanto/065.png'), 1.124),
  P(66, 'Machoc', 0, require('../../../../assets/images/profil/kanto/066.png'), 0.83),
  P(67, 'Machopeur', 66, require('../../../../assets/images/profil/kanto/067.png'), 0.837),
  P(68, 'Mackogneur', 67, require('../../../../assets/images/profil/kanto/068.png'), 0.88),
  P(69, 'Chétiflor', 0, require('../../../../assets/images/profil/kanto/069.png'), 0.86),
  P(70, 'Boustiflor', 69, require('../../../../assets/images/profil/kanto/070.png'), 1.293),
  P(71, 'Empiflor', 70, require('../../../../assets/images/profil/kanto/071.png'), 1.176),
  P(72, 'Tentacool', 0, require('../../../../assets/images/profil/kanto/072.png'), 1.22),
  P(73, 'Tentacruel', 72, require('../../../../assets/images/profil/kanto/073.png'), 1.293),
  P(74, 'Racaillou', 0, require('../../../../assets/images/profil/kanto/074.png'), 2.655),
  P(75, 'Gravalanch', 74, require('../../../../assets/images/profil/kanto/075.png'), 2.013),
  P(76, 'Grolem', 75, require('../../../../assets/images/profil/kanto/076.png'), 1.064),
  P(77, 'Ponyta', 0, require('../../../../assets/images/profil/kanto/077.png'), 0.777),
  P(78, 'Galopa', 77, require('../../../../assets/images/profil/kanto/078.png'), 0.863),
  P(79, 'Ramoloss', 0, require('../../../../assets/images/profil/kanto/079.png'), 1.24),
  P(80, 'Flagadoss', 79, require('../../../../assets/images/profil/kanto/080.png'), 0.907),
  P(81, 'Magnéti', 0, require('../../../../assets/images/profil/kanto/081.png'), 1.829),
  P(82, 'Magnéton', 81, require('../../../../assets/images/profil/kanto/082.png'), 1.095),
  P(83, 'Canarticho', 0, require('../../../../assets/images/profil/kanto/083.png'), 0.837),
  P(84, 'Doduo', 0, require('../../../../assets/images/profil/kanto/084.png'), 0.607),
  P(85, 'Dodrio', 84, require('../../../../assets/images/profil/kanto/085.png'), 0.82),
  P(86, 'Otaria', 0, require('../../../../assets/images/profil/kanto/086.png'), 1.095),
  P(87, 'Lamantine', 86, require('../../../../assets/images/profil/kanto/087.png'), 1.003),
  P(88, 'Tadmorv', 0, require('../../../../assets/images/profil/kanto/088.png'), 1.449),
  P(89, 'Grotadmorv', 88, require('../../../../assets/images/profil/kanto/089.png'), 1.974),
  P(90, 'Kokiyas', 0, require('../../../../assets/images/profil/kanto/090.png'), 1.027),
  P(91, 'Crustabri', 90, require('../../../../assets/images/profil/kanto/091.png'), 1.045),
  P(92, 'Fantominus', 0, require('../../../../assets/images/profil/kanto/092.png'), 1.003),
  P(93, 'Spectrum', 92, require('../../../../assets/images/profil/kanto/093.png'), 1.149),
  P(94, 'Ectoplasma', 93, require('../../../../assets/images/profil/kanto/094.png'), 0.98),
  P(95, 'Onix', 0, require('../../../../assets/images/profil/kanto/095.png'), 0.953),
  P(96, 'Soporifik', 0, require('../../../../assets/images/profil/kanto/096.png'), 0.75),
  P(97, 'Hypnomade', 96, require('../../../../assets/images/profil/kanto/097.png'), 0.937),
  P(98, 'Krabby', 0, require('../../../../assets/images/profil/kanto/098.png'), 1.639),
  P(99, 'Krabboss', 98, require('../../../../assets/images/profil/kanto/099.png'), 1.613),
  P(100, 'Voltorbe', 0, require('../../../../assets/images/profil/kanto/100.png'), 1.024),
  P(101, 'Électrode', 100, require('../../../../assets/images/profil/kanto/101.png'), 0.997),
  P(102, 'Noeunoeuf', 0, require('../../../../assets/images/profil/kanto/102.png'), 1.277),
  P(103, 'Noadkoko', 102, require('../../../../assets/images/profil/kanto/103.png'), 1.02),
  P(104, 'Osselait', 0, require('../../../../assets/images/profil/kanto/104.png'), 0.843),
  P(105, 'Ossatueur', 104, require('../../../../assets/images/profil/kanto/105.png'), 0.827),
  P(106, 'Kicklee', 0, require('../../../../assets/images/profil/kanto/106.png'), 1.154),
  P(107, 'Tygnon', 0, require('../../../../assets/images/profil/kanto/107.png'), 0.753),
  P(108, 'Excelangue', 0, require('../../../../assets/images/profil/kanto/108.png'), 1.079),
  P(109, 'Smogo', 0, require('../../../../assets/images/profil/kanto/109.png'), 1.195),
  P(110, 'Smogogo', 109, require('../../../../assets/images/profil/kanto/110.png'), 1.176),
  P(111, 'Rhinocorne', 0, require('../../../../assets/images/profil/kanto/111.png'), 0.92),
  P(112, 'Rhinoféros', 111, require('../../../../assets/images/profil/kanto/112.png'), 1.21),
  P(113, 'Leveinard', 0, require('../../../../assets/images/profil/kanto/113.png'), 1.136),
  P(114, 'Saquedeneu', 0, require('../../../../assets/images/profil/kanto/114.png'), 1.107),
  P(115, 'Kangourex', 0, require('../../../../assets/images/profil/kanto/115.png'), 0.98),
  P(116, 'Hypotrempe', 0, require('../../../../assets/images/profil/kanto/116.png'), 0.913),
  P(117, 'Hypocéan', 116, require('../../../../assets/images/profil/kanto/117.png'), 1.154),
  P(118, 'Poissirène', 0, require('../../../../assets/images/profil/kanto/118.png'), 1.786),
  P(119, 'Poissoroy', 118, require('../../../../assets/images/profil/kanto/119.png'), 1.071),
  P(120, 'Stari', 0, require('../../../../assets/images/profil/kanto/120.png'), 0.943),
  P(121, 'Staross', 120, require('../../../../assets/images/profil/kanto/121.png'), 1.045),
  P(122, 'M. Mime', 0, require('../../../../assets/images/profil/kanto/122.png'), 1.049),
  P(123, 'Insécateur', 0, require('../../../../assets/images/profil/kanto/123.png'), 0.887),
  P(124, 'Lippoutou', 0, require('../../../../assets/images/profil/kanto/124.png'), 1.23),
  P(125, 'Élektek', 0, require('../../../../assets/images/profil/kanto/125.png'), 1.02),
  P(126, 'Magmar', 0, require('../../../../assets/images/profil/kanto/126.png'), 1.027),
  P(127, 'Scarabrute', 0, require('../../../../assets/images/profil/kanto/127.png'), 0.96),
  P(128, 'Tauros', 0, require('../../../../assets/images/profil/kanto/128.png'), 1.087),
  P(129, 'Magicarpe', 0, require('../../../../assets/images/profil/kanto/129.png'), 0.897),
  P(130, 'Léviator', 129, require('../../../../assets/images/profil/kanto/130.png'), 0.82),
  P(131, 'Lokhlass', 0, require('../../../../assets/images/profil/kanto/131.png'), 1.038),
  P(132, 'Métamorph', 0, require('../../../../assets/images/profil/kanto/132.png'), 1.181),
  P(133, 'Évoli', 0, require('../../../../assets/images/profil/kanto/133.png'), 0.813),
  P(134, 'Aquali', 133, require('../../../../assets/images/profil/kanto/134.png'), 0.913),
  P(135, 'Voltali', 133, require('../../../../assets/images/profil/kanto/135.png'), 0.883),
  P(136, 'Pyroli', 133, require('../../../../assets/images/profil/kanto/136.png'), 1.124),
  P(137, 'Porygon', 0, require('../../../../assets/images/profil/kanto/137.png'), 0.953),
  P(138, 'Amonita', 0, require('../../../../assets/images/profil/kanto/138.png'), 0.877),
  P(139, 'Amonistar', 138, require('../../../../assets/images/profil/kanto/139.png'), 1.136),
  P(140, 'Kabuto', 0, require('../../../../assets/images/profil/kanto/140.png'), 1.357),
  P(141, 'Kabutops', 140, require('../../../../assets/images/profil/kanto/141.png'), 0.887),
  P(142, 'Ptéra', 0, require('../../../../assets/images/profil/kanto/142.png'), 1.604),
  P(143, 'Ronflex', 0, require('../../../../assets/images/profil/kanto/143.png'), 1.255),
  P(144, 'Artikodin', 0, require('../../../../assets/images/profil/kanto/144.png'), 0.887),
  P(145, 'Électhor', 0, require('../../../../assets/images/profil/kanto/145.png'), 1.449),
  P(146, 'Sulfura', 0, require('../../../../assets/images/profil/kanto/146.png'), 2.128),
  P(147, 'Minidraco', 0, require('../../../../assets/images/profil/kanto/147.png'), 1.027),
  P(148, 'Draco', 147, require('../../../../assets/images/profil/kanto/148.png'), 0.92),
  P(149, 'Dracolosse', 148, require('../../../../assets/images/profil/kanto/149.png'), 0.777),
  P(150, 'Mewtwo', 0, require('../../../../assets/images/profil/kanto/150.png'), 0.82),
  P(151, 'Mew', 0, require('../../../../assets/images/profil/kanto/151.png'), 0.987),
];

const RARE = new Set([25, 133, 144, 145, 146, 150, 151]);

const byNumber = new Map(RAW.map((pokemon) => [pokemon.number, pokemon]));

function stageOf(number: number): 0 | 1 | 2 {
  let stage = 0;
  let current = byNumber.get(number);
  while (current && current.from) {
    stage += 1;
    current = byNumber.get(current.from);
  }
  return Math.min(stage, 2) as 0 | 1 | 2;
}

export const kantoId = (number: number) => `kanto-${String(number).padStart(3, '0')}`;

export const KANTO_POKEMON: KantoPokemon[] = RAW.map((pokemon) => ({
  ...pokemon,
  id: kantoId(pokemon.number),
  stage: stageOf(pokemon.number),
  rare: RARE.has(pokemon.number),
}));

export const KANTO_BY_ID = new Map(KANTO_POKEMON.map((pokemon) => [pokemon.id, pokemon]));

/** Évolutions directes d'un Pokémon (ex : Évoli → Aquali, Voltali, Pyroli). */
export function getEvolutions(pokemon: KantoPokemon): KantoPokemon[] {
  return KANTO_POKEMON.filter((candidate) => candidate.from === pokemon.number);
}
