import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, Text, View } from 'react-native';

import { KANTO_BY_ID } from '@/features/home/data/kanto-pokemon';
import { Coins } from '@/features/shop/coin';
import { BOOSTER_INFO, CARD_SKIN_BY_ID } from '@/features/shop/skins';
import { COLORS, FONTS } from '@/features/ui/theme';

import type { Reward, RewardResult } from './api';

// ---------------------------------------------------------------------
// TAILLES (à modifier ici)
// ---------------------------------------------------------------------
const REVEAL_PACK_HEIGHT = 300;
const REVEAL_CARD_WIDTH = 230;
const REVEAL_POKEMON_SIZE = 200;
const LABEL_BOOSTER_HEIGHT = 54;

export const POKEBALL_IMAGE = require('../../../assets/images/boutique/pokeball.png');

/** Petite étiquette d'une récompense (case du calendrier, quête…). */
export function RewardLabel({ reward, size = 22 }: { reward: Reward; size?: number }) {
  if (reward.coins) return <Coins amount={reward.coins} size={size} />;
  if (reward.pokeball) {
    return (
      <View style={styles.labelRow}>
        <Image source={POKEBALL_IMAGE} style={{ width: size, height: size }} />
        <Text style={styles.labelText}>Pokéball</Text>
      </View>
    );
  }
  if (reward.booster) {
    const info = BOOSTER_INFO[reward.booster];
    return (
      <View style={styles.labelColumn}>
        <Image
          source={info.image as never}
          style={{ height: LABEL_BOOSTER_HEIGHT, width: LABEL_BOOSTER_HEIGHT * 0.55 }}
          resizeMode="contain"
        />
        <Text style={styles.labelSmall}>{info.name}</Text>
      </View>
    );
  }
  return null;
}

/**
 * Fenêtre qui montre ce que le joueur vient d'obtenir :
 * le booster (ou la Pokéball) tremble, puis la carte (ou le Pokémon) apparaît.
 */
export function RewardReveal({ result, onClose }: { result: RewardResult | null; onClose: () => void }) {
  const shake = useRef(new Animated.Value(0)).current;
  const appear = useRef(new Animated.Value(0)).current;
  const [opened, setOpened] = useState(false);

  const hasPack = Boolean(result?.booster || result?.pokeball);

  useEffect(() => {
    if (!result) return;
    setOpened(!hasPack);
    appear.setValue(0);
    shake.setValue(0);
    const pop = () => {
      setOpened(true);
      Animated.spring(appear, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    };
    if (!hasPack) {
      pop();
      return;
    }
    Animated.sequence(
      [0, 1, 2].flatMap(() => [
        Animated.timing(shake, { toValue: 1, duration: 120, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 240, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 120, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(150),
      ])
    ).start(pop);
  }, [result, hasPack, appear, shake]);

  if (!result) return null;

  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const skin = result.skinId ? CARD_SKIN_BY_ID.get(result.skinId) : undefined;
  const pokemon = result.pokemonId ? KANTO_BY_ID.get(result.pokemonId) : undefined;
  const pack = result.booster ? BOOSTER_INFO[result.booster] : null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          {!opened && pack && (
            <Animated.Image
              source={pack.image as never}
              style={{ height: REVEAL_PACK_HEIGHT, width: REVEAL_PACK_HEIGHT * 0.55, transform: [{ rotate }] }}
              resizeMode="contain"
            />
          )}
          {!opened && result.pokeball && (
            <Animated.Image
              source={POKEBALL_IMAGE}
              style={{ width: 160, height: 160, transform: [{ rotate }] }}
            />
          )}

          {opened && (
            <Animated.View style={[styles.revealed, { opacity: appear, transform: [{ scale: appear }] }]}>
              {skin && (
                <>
                  <Image
                    source={skin.image as never}
                    style={{ width: REVEAL_CARD_WIDTH, height: REVEAL_CARD_WIDTH * 1.4, borderRadius: 12 }}
                    resizeMode="stretch"
                  />
                  <Text style={styles.title}>{skin.name}</Text>
                  <Text style={styles.text}>Nouvelle carte spéciale ! Elle remplace la carte normale.</Text>
                </>
              )}
              {pokemon && (
                <>
                  <Image
                    source={pokemon.image as never}
                    style={{ width: REVEAL_POKEMON_SIZE, height: REVEAL_POKEMON_SIZE }}
                    resizeMode="contain"
                  />
                  <Text style={styles.title}>{pokemon.name}</Text>
                  <Text style={styles.text}>Nouveau ! Disponible pour ta scène de profil.</Text>
                </>
              )}
              {!skin && !pokemon && result.coins ? (
                <>
                  <Coins amount={result.coins} size={54} />
                  <Text style={styles.text}>
                    {result.booster
                      ? 'Tu as déjà toutes les cartes de ce booster : tu reçois des pièces à la place.'
                      : result.pokeball
                        ? 'Tu as déjà tous les Pokémon de base : tu reçois des pièces à la place.'
                        : 'Pièces ajoutées !'}
                  </Text>
                </>
              ) : null}
              <Pressable onPress={onClose} style={styles.button}>
                <Text style={styles.buttonText}>SUPER !</Text>
              </Pressable>
            </Animated.View>
          )}
        </View>
      </View>
    </Modal>
  );
}

/** Styles communs aux écrans Calendrier, Quêtes et Classé. */
export const screenStyles = {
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
    maxWidth: 900,
  },
  title: { color: COLORS.yellow, fontFamily: FONTS.title, fontSize: 40 },
  panel: {
    width: '100%' as const,
    maxWidth: 900,
    padding: 16,
    gap: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  panelTitle: { color: COLORS.yellow, fontFamily: FONTS.button, fontSize: 20 },
  small: { color: COLORS.textMuted, fontSize: 13 },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  rowTitle: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 16 },
  claimButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  claimText: { color: 'white', fontFamily: FONTS.button, fontSize: 15 },
  done: { color: '#7CD992', fontFamily: FONTS.button, fontSize: 15 },
  dimmed: { opacity: 0.45 },
};

const styles = {
  labelRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  labelColumn: { alignItems: 'center' as const, gap: 2 },
  labelText: { color: COLORS.text, fontFamily: FONTS.button, fontSize: 15 },
  labelSmall: { color: COLORS.textMuted, fontSize: 11, textAlign: 'center' as const },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 20,
  },
  box: {
    minWidth: 280,
    maxWidth: 420,
    minHeight: 320,
    padding: 20,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  revealed: { alignItems: 'center' as const, gap: 10 },
  title: { color: COLORS.text, fontFamily: FONTS.title, fontSize: 28, textAlign: 'center' as const },
  text: { color: COLORS.textMuted, fontSize: 14, textAlign: 'center' as const },
  button: {
    marginTop: 6,
    backgroundColor: COLORS.red,
    paddingVertical: 10,
    paddingHorizontal: 26,
    borderRadius: 12,
  },
  buttonText: { color: 'white', fontFamily: FONTS.button, fontSize: 16 },
};
