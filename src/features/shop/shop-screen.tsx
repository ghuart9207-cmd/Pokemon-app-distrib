import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import {
  EVOLVE_PRICE,
  KANTO_BY_ID,
  KANTO_POKEMON,
  getEvolutions,
  type KantoPokemon,
} from '@/features/home/data/kanto-pokemon';
import { COLORS, FONTS } from '@/features/ui/theme';

import { buySkin, claimStarter, evolvePokemon, fetchShop, openPokeball, type ShopState } from './api';
import { CARD_SKINS, type CardSkin } from './skins';
import { useSkins } from './skins-context';
import { Coins } from './coin';

// =====================================================================
// BOUTIQUE
// - La Pokéball du jour (une par jour, renouvelée à 8 h) : un Pokémon de base de Kanto.
// - La collection : les 151 Pokémon, ceux débloqués en couleur.
//   Appuie sur un Pokémon débloqué pour le faire évoluer (10 pièces → niveau 1, 20 pièces → niveau 2).
// =====================================================================

// ---------------------------------------------------------------------
// TAILLES (à modifier ici)
// ---------------------------------------------------------------------
const POKEBALL_SIZE = 160;
const REVEAL_SIZE = 200;
const SLOT_SIZE = 84;
const STARTER_SIZE = 130;

const POKEBALL_IMAGE = require('../../../assets/images/boutique/pokeball.png');

/** « dans 3 h 12 min » */
function timeUntil(timestamp: number) {
  const minutes = Math.max(0, Math.ceil((timestamp - Date.now()) / 60000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${String(minutes % 60).padStart(2, '0')} min` : `${minutes} min`;
}

export default function ShopScreen() {
  const { token } = useAuth();
  const { setOwnedSkins } = useSkins();
  const [shop, setShop] = useState<ShopState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<KantoPokemon | null>(null);
  const [selected, setSelected] = useState<KantoPokemon | null>(null);
  // Pack de départ : starter choisi (validé ensuite avec le bouton)
  const [starterChoice, setStarterChoice] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const shake = useRef(new Animated.Value(0)).current;
  const appear = useRef(new Animated.Value(0)).current;

  const load = useCallback(() => {
    if (!token) {
      setError('Connecte-toi pour accéder à la boutique.');
      return;
    }
    fetchShop(token)
      .then((state) => {
        setShop(state);
        setError(null);
      })
      .catch((reason: Error) => setError(reason.message));
  }, [token]);

  useEffect(load, [load]);

  // Compte à rebours (et nouvelle Pokéball à 8 h)
  useEffect(() => {
    const timer = setInterval(() => {
      setTick((tick: number) => tick + 1);
      if (shop && !shop.canOpenPokeball && shop.remainingBase > 0 && Date.now() >= shop.nextPokeballAt) {
        load();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [shop, load]);

  async function handleOpen() {
    if (!token || busy || !shop?.canOpenPokeball) return;
    setBusy(true);
    setRevealed(null);
    setError(null);

    // La Pokéball tremble 3 fois…
    shake.setValue(0);
    const shakeAnimation = Animated.sequence(
      [0, 1, 2].flatMap(() => [
        Animated.timing(shake, { toValue: 1, duration: 140, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 280, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 140, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(200),
      ])
    );

    try {
      const [result] = await Promise.all([
        openPokeball(token),
        new Promise((resolve) => shakeAnimation.start(resolve)),
      ]);
      setShop(result);
      const pokemon = KANTO_BY_ID.get(result.pokemonId) ?? null;
      setRevealed(pokemon);
      appear.setValue(0);
      Animated.spring(appear, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    } catch (reason) {
      setError((reason as Error).message);
      load();
    } finally {
      setBusy(false);
    }
  }

  async function handleStarter(choice: KantoPokemon) {
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await claimStarter(token, choice.id);
      setShop(result);
      const pokemon = result.pokemonId ? (KANTO_BY_ID.get(result.pokemonId) ?? null) : null;
      setRevealed(pokemon);
      appear.setValue(0);
      Animated.spring(appear, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleBuySkin(skin: CardSkin) {
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await buySkin(token, skin.id);
      setShop(result);
      setOwnedSkins(result.skins ?? []); // la carte change tout de suite dans tes mains
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleEvolve(target: KantoPokemon) {
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await evolvePokemon(token, target.id);
      setShop(result);
      setSelected(target);
      setRevealed(target);
      appear.setValue(0);
      Animated.spring(appear, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!shop) {
    return (
      <View style={styles.container}>
        {error ? (
          <Text style={styles.message}>{error}</Text>
        ) : (
          <ActivityIndicator color={COLORS.yellow} size="large" style={{ marginTop: 40 }} />
        )}
      </View>
    );
  }

  const owned = new Set<string>(shop.collection);
  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-18deg', '18deg'] });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Boutique</Text>
          <Coins amount={shop.coins} size={30} />
        </View>

        {error && <Text style={styles.error}>{error}</Text>}

        {/* ---------------- PACK DE DÉPART (une seule fois) ---------------- */}
        {shop.starterAvailable && (
          <View style={[styles.panel, styles.starterPanel]}>
            <Text style={styles.panelTitle}>🎁 Pack de départ</Text>
            <View style={styles.headerRowCenter}>
              <Text style={styles.info}>Choisis ton premier Pokémon. En bonus :</Text>
              <Coins amount={shop.starterCoins} size={24} />
            </View>
            <View style={styles.starterRow}>
              {shop.starterChoices.map((id: string) => {
                const pokemon = KANTO_BY_ID.get(id);
                if (!pokemon) return null;
                const has = shop.collection.includes(id);
                return (
                  <Pressable
                    key={id}
                    onPress={() => setStarterChoice(id)}
                    disabled={busy || has}
                    style={[
                      styles.starterChoice,
                      starterChoice === id && styles.starterChosen,
                      (busy || has) && styles.dimmed,
                    ]}
                  >
                    <Image
                      source={pokemon.image as never}
                      style={{ width: STARTER_SIZE, height: STARTER_SIZE }}
                      resizeMode="contain"
                    />
                    <Text style={styles.starterName}>{pokemon.name}</Text>
                    <Text style={styles.small}>
                      {has ? 'Déjà débloqué' : starterChoice === id ? '✔ Choisi' : 'Choisir'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {(() => {
              const chosen = starterChoice ? KANTO_BY_ID.get(starterChoice) : null;
              const allOwned = shop.starterChoices.every((id: string) => shop.collection.includes(id));
              return (
                <Pressable
                  onPress={() => {
                    if (chosen) handleStarter(chosen);
                    else if (allOwned) handleStarter(KANTO_BY_ID.get(shop.starterChoices[0])!);
                  }}
                  disabled={busy || (!chosen && !allOwned)}
                  style={[styles.mainButton, (busy || (!chosen && !allOwned)) && styles.dimmed]}
                >
                  <Text style={styles.mainButtonText}>
                    {busy
                      ? '…'
                      : chosen
                        ? `VALIDER : ${chosen.name.toUpperCase()}`
                        : allOwned
                          ? 'RÉCUPÉRER MES PIÈCES'
                          : 'CHOISIS UN POKÉMON'}
                  </Text>
                </Pressable>
              );
            })()}
          </View>
        )}

        {/* ---------------- POKÉBALL DU JOUR ---------------- */}
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Pokéball du jour</Text>

          <View style={styles.pokeballRow}>
            <Pressable onPress={handleOpen} disabled={!shop.canOpenPokeball || busy}>
              <Animated.Image
                source={POKEBALL_IMAGE}
                style={[
                  { width: POKEBALL_SIZE, height: POKEBALL_SIZE, transform: [{ rotate }] },
                  !shop.canOpenPokeball && !busy && styles.dimmed,
                ]}
              />
            </Pressable>

            {revealed && (
              <Animated.View
                style={[styles.reveal, { opacity: appear, transform: [{ scale: appear }] }]}
              >
                <Image
                  source={revealed.image as never}
                  style={{ width: REVEAL_SIZE, height: REVEAL_SIZE }}
                  resizeMode="contain"
                />
                <Text style={styles.revealName}>
                  {revealed.name}
                  {revealed.rare ? '  ★ Rare' : ''}
                </Text>
                <Text style={styles.revealText}>Nouveau ! Disponible pour ta scène de profil.</Text>
              </Animated.View>
            )}
          </View>

          {shop.canOpenPokeball ? (
            <Pressable onPress={handleOpen} disabled={busy} style={[styles.mainButton, busy && styles.dimmed]}>
              <Text style={styles.mainButtonText}>{busy ? '…' : 'OUVRIR LA POKÉBALL'}</Text>
            </Pressable>
          ) : shop.remainingBase === 0 ? (
            <Text style={styles.info}>Tu as déjà tous les Pokémon de base !</Text>
          ) : (
            <Text style={styles.info}>
              Prochaine Pokéball à 8 h (dans {timeUntil(shop.nextPokeballAt)}).
            </Text>
          )}
          <Text style={styles.small}>
            Un Pokémon de base que tu n'as pas encore. Pikachu, Évoli, Artikodin, Électhor, Sulfura,
            Mewtwo et Mew sont 2 fois plus rares.
          </Text>
        </View>

        {/* ---------------- CARTES SPÉCIALES ---------------- */}
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Cartes spéciales</Text>
          <Text style={styles.small}>
            Une fois achetée, la carte s'affiche avec cette image à la place de la carte normale.
          </Text>
          <View style={styles.starterRow}>
            {CARD_SKINS.map((skin) => {
              // cartes des boosters : pas en vente
              if (skin.price === null) return null;
              const price = skin.price;
              const has = (shop.skins ?? []).includes(skin.id);
              const canPay = shop.coins >= price;
              return (
                <View key={skin.id} style={styles.skinItem}>
                  <Image source={skin.image as never} style={styles.skinImage} resizeMode="cover" />
                  <Text style={styles.starterName}>{skin.name}</Text>
                  {has ? (
                    <Text style={styles.info}>✔ Achetée</Text>
                  ) : (
                    <Pressable
                      onPress={() => handleBuySkin(skin)}
                      disabled={busy || !canPay}
                      style={[styles.evolveButton, (busy || !canPay) && styles.dimmed]}
                    >
                      <Text style={styles.evolveButtonText}>Acheter</Text>
                      <Coins amount={price} size={18} />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* ---------------- COLLECTION ---------------- */}
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>
            Ma collection : {shop.collection.length} / {KANTO_POKEMON.length}
          </Text>
          <Text style={styles.small}>
            Appuie sur un Pokémon débloqué pour le faire évoluer (10 pièces pour un niveau 1, 20 pour un
            niveau 2).
          </Text>

          {selected && (
            <EvolvePanel
              pokemon={selected}
              owned={owned}
              coins={shop.coins}
              busy={busy}
              onEvolve={handleEvolve}
              onClose={() => setSelected(null)}
            />
          )}

          <View style={styles.grid}>
            {KANTO_POKEMON.map((pokemon) => {
              const has = owned.has(pokemon.id);
              return (
                <Pressable
                  key={pokemon.id}
                  disabled={!has}
                  onPress={() => setSelected(pokemon)}
                  style={[styles.slot, selected?.id === pokemon.id && styles.slotSelected]}
                >
                  <Image
                    source={pokemon.image as never}
                    resizeMode="contain"
                    style={[
                      { width: SLOT_SIZE - 16, height: SLOT_SIZE - 16 },
                      // pas encore débloqué : silhouette noire
                      !has && { tintColor: '#0b1020', opacity: 0.55 },
                    ]}
                  />
                  <Text style={styles.slotNumber}>
                    {has ? pokemon.name : `n° ${String(pokemon.number).padStart(3, '0')}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Évolutions possibles du Pokémon choisi. */
function EvolvePanel({
  pokemon,
  owned,
  coins,
  busy,
  onEvolve,
  onClose,
}: {
  pokemon: KantoPokemon;
  owned: Set<string>;
  coins: number;
  busy: boolean;
  onEvolve: (target: KantoPokemon) => void;
  onClose: () => void;
}) {
  const evolutions = getEvolutions(pokemon);

  return (
    <View style={styles.evolveBox}>
      <View style={styles.headerRow}>
        <Text style={styles.evolveTitle}>{pokemon.name}</Text>
        <Pressable onPress={onClose}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>
      {evolutions.length === 0 && <Text style={styles.small}>Ce Pokémon n'évolue pas.</Text>}
      {evolutions.map((target) => {
        const price = EVOLVE_PRICE[target.stage as 1 | 2];
        const has = owned.has(target.id);
        const canPay = coins >= price;
        return (
          <View key={target.id} style={styles.evolveRow}>
            <Image source={target.image as never} style={{ width: 56, height: 56 }} resizeMode="contain" />
            <Text style={styles.evolveName}>{target.name}</Text>
            {has ? (
              <Text style={styles.small}>✔ Déjà débloqué</Text>
            ) : (
              <Pressable
                onPress={() => onEvolve(target)}
                disabled={busy || !canPay}
                style={[styles.evolveButton, (!canPay || busy) && styles.dimmed]}
              >
                <Text style={styles.evolveButtonText}>Évoluer</Text>
                <Coins amount={price} size={18} />
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = {
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, gap: 16, alignItems: 'center' as const },
  message: { color: COLORS.textMuted, fontSize: 16, marginTop: 40, textAlign: 'center' as const },
  error: { color: COLORS.error, fontSize: 15, textAlign: 'center' as const },
  headerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 16,
    width: '100%' as const,
    maxWidth: 1000,
  },
  title: { color: COLORS.yellow, fontFamily: FONTS.title, fontSize: 40 },
  panel: {
    width: '100%' as const,
    maxWidth: 1000,
    padding: 16,
    gap: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
  },
  panelTitle: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 20 },
  pokeballRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 30,
    flexWrap: 'wrap' as const,
    minHeight: POKEBALL_SIZE,
  },
  dimmed: { opacity: 0.45 },
  starterPanel: { borderColor: COLORS.yellow },
  headerRowCenter: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 10,
    flexWrap: 'wrap' as const,
  },
  starterRow: {
    flexDirection: 'row' as const,
    gap: 16,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
  },
  starterChoice: {
    alignItems: 'center' as const,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 4,
  },
  starterChosen: { borderColor: COLORS.yellow, backgroundColor: 'rgba(255,203,5,0.15)' },
  skinItem: { alignItems: 'center' as const, gap: 6 },
  skinImage: { width: 140, height: 200, borderRadius: 10 },
  starterName: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 17 },
  reveal: { alignItems: 'center' as const, gap: 4 },
  revealName: { color: COLORS.text, fontFamily: FONTS.title, fontSize: 30 },
  revealText: { color: COLORS.textMuted, fontSize: 14 },
  mainButton: {
    backgroundColor: COLORS.red,
    paddingVertical: 12,
    paddingHorizontal: 26,
    borderRadius: 12,
  },
  mainButtonText: { color: 'white', fontFamily: FONTS.button, fontSize: 17 },
  info: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 16, textAlign: 'center' as const },
  small: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center' as const },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: 8,
    marginTop: 6,
  },
  slot: {
    width: SLOT_SIZE,
    height: SLOT_SIZE + 18,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  slotSelected: { borderColor: COLORS.yellow },
  slotNumber: { color: COLORS.textMuted, fontSize: 11 },
  evolveBox: {
    width: '100%' as const,
    padding: 12,
    gap: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderWidth: 1,
    borderColor: COLORS.yellow,
  },
  evolveTitle: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 18 },
  close: { color: COLORS.textMuted, fontSize: 20, paddingHorizontal: 8 },
  evolveRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  evolveName: { color: COLORS.text, fontSize: 16, flex: 1 },
  evolveButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: '#2E7D32',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  evolveButtonText: { color: 'white', fontFamily: FONTS.button, fontSize: 15 },
};
