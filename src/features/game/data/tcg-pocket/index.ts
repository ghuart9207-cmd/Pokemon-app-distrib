import type { PokemonCard, TrainerCard } from '@/features/game/types';
import { bulbizarretcg } from './bulbizarre-tcg';
import {  herbizarretcg } from './herbizarre-tcg';
import { florizarreextcg } from './florizarreex-tcg';
import { aspicottcg } from './aspicot-tcg';
import { coconforttcg } from './coconfort-tcg';
import { dardargnanextcg } from './dardagnanex-tcg';
import { noeunoeuftcg } from './noeunoeuf-tcg';
import { papilusiontcg } from './papilusion-tcg';
import { rafflesiaTCG } from './rafflesia-tcg';
import { noadkokoextcg } from './noadkokoex-tcg';
import { fragiladytcg } from './fragilady-tcg';
import { dracaufeutcg } from './dracaufeu-tcg';
import { dracaufeuextcg } from './dracaufeuex-tcg';
import { feunardtcg } from './feunard-tcg';
import { sulfuraextcg } from './sulfuraex-tcg';
import { tortankextcg } from './tortankex-tcg';
import { tartardtcg } from './tartard-tcg';
import { erikatcg } from './erika-tcg';
import { ondinetcg } from './ondine-tcg';
import { potiontcg } from './potion-tcg';
import { vitesseplustcg } from './vitesse+-tcg';
import { pokeballtcg } from './pokeball-tcg';
import { amonistartcg } from './amonistar-tcg';
import { artikodinextcg } from './artikodinex-tcg';
import { amphinobitcg } from './amphinobi-tcg';
import { raichu } from '../pokemon';
import { raichutcg } from './raichu-tcg';
import { voltalitcg } from './voltali-tcg';
import { electhorextcg } from './electhorex-tcg';
import { alakazamtcg } from './alakazam-tcg';
import { ectoplasmatcg } from './ectoplasma-tcg';
import { ectoplasmaextcg } from './ectoplasmaex-tcg';
import { mewtwoextcg } from './mewtwoex-tcg';
import { gardevoirtcg } from './gardevoir-tcg';
import { kabutopstcg } from './kabutops-tcg';
import { grolemtcg } from './grolem-tcg';
import { tadmorvtcg } from './tadmorv-tcg';
import { smogogotcg } from './smogogo-tcg';
import { meltantcg } from './meltan-tcg';
import { meltmetaltcg } from './melmetal-tcg';
import { dracolossetcg } from './dracolosse-tcg';
import { roucarnagetcg } from './roucarnage-tcg';
import { canartichotcg } from './canarticho-tcg';
import { augustetcg } from './auguste-tcg';
import { kogatcg } from './koga-tcg';
import { giovannitcg } from './giovanni-tcg';
import { pierretcg } from './pierre-tcg';
import { morganetcg } from './morgane-tcg';
import { majorbobtcg } from './majorbob-tcg';


// =============================================================
// CARTES POKÉMON TCG POCKET
// =============================================================
// Pour ajouter une carte : crée son fichier dans ce dossier
// (par exemple `pikachu-ex.ts`), importe-la ici, puis ajoute-la
// à la liste correspondante.
//
// IMPORTANT : l'`id` d'une carte TCG Pocket doit être différent
// de tous les id Soleil et Lune. Conseil : commence-les par
// « pocket- » (ex : id: 'pocket-pikachu-ex-001').
// =============================================================

export const POCKET_POKEMON_CARDS: PokemonCard[] = [
bulbizarretcg,
herbizarretcg,
florizarreextcg,
papilusiontcg,
rafflesiaTCG,
noeunoeuftcg,
noadkokoextcg,
fragiladytcg,
aspicottcg,
coconforttcg,
dardargnanextcg,
dracaufeutcg,
dracaufeuextcg,
feunardtcg,
sulfuraextcg,
tortankextcg,
tartardtcg,
amonistartcg,
artikodinextcg,
amphinobitcg,
raichutcg,
voltalitcg,
electhorextcg,
alakazamtcg,
ectoplasmatcg,
ectoplasmaextcg,
mewtwoextcg,
gardevoirtcg,
grolemtcg,
kabutopstcg,
tadmorvtcg,
smogogotcg,
meltantcg,
meltmetaltcg,
dracolossetcg,
roucarnagetcg,
canartichotcg,



];

export const POCKET_TRAINER_CARDS: TrainerCard[] = [
erikatcg,
ondinetcg,
augustetcg,
kogatcg,
giovannitcg,
pierretcg,
morganetcg,
majorbobtcg,
potiontcg,
vitesseplustcg,
pokeballtcg,
];
