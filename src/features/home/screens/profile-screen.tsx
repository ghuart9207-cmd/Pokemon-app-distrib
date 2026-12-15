import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import type { Player } from '@/features/auth/types';
import { fetchPublicProfile } from '@/features/messages/api';
import { useMessages } from '@/features/messages/messages-context';
import {
  AVATAR_MAX_ZOOM,
  AVATAR_MIN_ZOOM,
  DEFAULT_CROP,
  buildAvatar,
  getAllGameCards,
  getAvatarChoices,
  normalizeSearch,
  parseAvatar,
  type AvatarCrop,
} from '@/features/auth/avatars';
import { AvatarImage } from '@/features/auth/components/avatar-image';
import { CARD_RATIO, ScaledCard } from '@/features/game/components/cards/scaled-card';
import type { GameCard } from '@/features/game/types';
import { COLORS, FONTS } from '@/features/ui/theme';
import { fetchShop } from '@/features/shop/api';
import type { SkinOwner } from '@/features/shop/skins-context';
import { KANTO_BY_ID } from '@/features/home/data/kanto-pokemon';

import { ProfileScene } from '../components/profile-scene';
import {
  SCENE_BACKGROUNDS,
  SCENE_POKEMON,
  SCENE_TRAINERS,
  decodeScene,
  encodeScene,
  type SceneChoice,
  type SceneItem,
} from '../data/profile-scene';

// =====================================================================
// PROFIL DU JOUEUR
//   en haut à gauche  : image de profil + pseudo (bouton pour changer l'image)
//   en haut à droite  : record d'ELO et ELO actuel
//   (à droite de l'ELO : panneau « Journal de combat »)
//   en bas à gauche   : scène (fond + dresseur + Pokémon choisis)
//   en bas à droite   : jusqu'à 15 cartes choisies, aussi grandes que possible
// =====================================================================

// ---------------------------------------------------------------------
// RÉGLAGES (à modifier ici)
// ---------------------------------------------------------------------
/** Nombre maximum de cartes affichées sur le profil (le serveur limite aussi à 15). */
const SHOWCASE_MAX = 15;
/** Largeur de l'image de profil sur la page. */
const PROFILE_AVATAR_WIDTH = 120;
/** Largeur de l'aperçu pendant le réglage de l'image. */
const PREVIEW_WIDTH = 260;
/** Largeur des vignettes dans les listes de choix. */
const THUMB_WIDTH = 64;
/** Espace entre les cartes affichées. */
const CARD_GAP = 10;
/** Pas du zoom et du décalage (boutons). */
const ZOOM_STEP = 0.1;
const MOVE_STEP = 0.1;
/** En dessous de cette largeur d'écran, les panneaux sont les uns sous les autres. */
const STACK_BELOW_WIDTH = 760;

const ALL_CARDS: GameCard[] = getAllGameCards();

const findCard = (id: string) => ALL_CARDS.find((card) => card.id === id.split('~')[0]) ?? null;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Plus grande taille de carte pour que `count` cartes tiennent dans la zone :
 * on essaie chaque nombre de colonnes et on garde le meilleur.
 */
function bestCardWidth(count: number, width: number, height: number) {
  if (count === 0 || width <= 0 || height <= 0) return { width: 0, columns: 1 };
  let best = { width: 0, columns: 1 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const byWidth = (width - CARD_GAP * (columns - 1)) / columns;
    const byHeight = (height - CARD_GAP * (rows - 1)) / rows / CARD_RATIO;
    const cardWidth = Math.floor(Math.min(byWidth, byHeight));
    if (cardWidth > best.width) best = { width: cardWidth, columns };
  }
  return best;
}

// ---------------------------------------------------------------------
// Les cartes affichées (taille adaptée à leur nombre)
// ---------------------------------------------------------------------
function Showcase({ ids, skinOwner }: { ids: string[]; skinOwner?: SkinOwner }) {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const cards = ids.map(findCard).filter((card): card is GameCard => card !== null);
  const { width: cardWidth, columns } = bestCardWidth(cards.length, area.width, area.height);

  return (
    <View
      style={styles.showcaseArea}
      onLayout={(event: { nativeEvent: { layout: { width: number; height: number } } }) =>
        setArea({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })
      }
    >
      {cards.length === 0 ? (
        <Text style={styles.muted}>Aucune carte choisie.</Text>
      ) : (
        <View
          style={[
            styles.showcaseGrid,
            { width: columns * cardWidth + (columns - 1) * CARD_GAP },
          ]}
        >
          {cards.map((card, index) => (
            <ScaledCard key={`${card.id}-${index}`} card={card} width={cardWidth} skinOwner={skinOwner} />
          ))}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------
// Choix et réglage de l'image de profil
// ---------------------------------------------------------------------
function AvatarEditor({ onClose }: { onClose: () => void }) {
  const { player, updateProfile } = useAuth();
  const choices = useMemo(() => getAvatarChoices(), []);
  const current = parseAvatar(player?.avatarUrl);
  const [key, setKey] = useState(current?.key ?? choices[0]?.key ?? '');
  const [crop, setCrop] = useState<AvatarCrop>(current?.crop ?? DEFAULT_CROP);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewHeight = PREVIEW_WIDTH; // aperçu carré, comme l'image affichée partout
  const cropRef = useRef(crop);
  cropRef.current = crop;
  const dragStartRef = useRef(crop);

  // Glisser l'aperçu pour déplacer l'image (quand elle est zoomée)
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dragStartRef.current = cropRef.current;
        },
        onPanResponderMove: (_event: unknown, gesture: { dx: number; dy: number }) => {
          const start = dragStartRef.current;
          if (start.zoom <= 1) return;
          const spanX = (PREVIEW_WIDTH * (start.zoom - 1)) / 2;
          const spanY = (previewHeight * (start.zoom - 1)) / 2;
          setCrop({
            ...start,
            x: clamp(start.x - gesture.dx / spanX, -1, 1),
            y: clamp(start.y - gesture.dy / spanY, -1, 1),
          });
        },
      }),
    [previewHeight]
  );

  const zoomBy = (delta: number) =>
    setCrop((value) => ({ ...value, zoom: clamp(value.zoom + delta, AVATAR_MIN_ZOOM, AVATAR_MAX_ZOOM) }));
  const moveBy = (dx: number, dy: number) =>
    setCrop((value) => ({ ...value, x: clamp(value.x + dx, -1, 1), y: clamp(value.y + dy, -1, 1) }));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ avatar: buildAvatar(key, crop) });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur.');
    } finally {
      setSaving(false);
    }
  }

  const shown = choices.filter((choice) => normalizeSearch(choice.name).includes(normalizeSearch(search)));

  return (
    <View style={styles.editor}>
      <View style={styles.editorLeft}>
        <Text style={styles.sectionTitle}>Aperçu</Text>
        <View {...pan.panHandlers} style={styles.previewFrame}>
          <AvatarImage avatarUrl={key} width={PREVIEW_WIDTH} height={previewHeight} crop={crop} borderRadius={10} />
        </View>
        <Text style={styles.muted}>
          Zoom ×1 : l'image entière, comme sur la carte. Zoome, puis glisse l'image ou utilise les flèches.
        </Text>

        <View style={styles.controlsRow}>
          <SmallButton label="−" onPress={() => zoomBy(-ZOOM_STEP)} />
          <Text style={styles.zoomText}>Zoom ×{crop.zoom.toFixed(1)}</Text>
          <SmallButton label="+" onPress={() => zoomBy(ZOOM_STEP)} />
        </View>
        <View style={styles.controlsRow}>
          <SmallButton label="←" onPress={() => moveBy(-MOVE_STEP, 0)} />
          <SmallButton label="↑" onPress={() => moveBy(0, -MOVE_STEP)} />
          <SmallButton label="↓" onPress={() => moveBy(0, MOVE_STEP)} />
          <SmallButton label="→" onPress={() => moveBy(MOVE_STEP, 0)} />
        </View>
        <SmallButton label="Réinitialiser" onPress={() => setCrop(DEFAULT_CROP)} />

        <View style={styles.controlsRow}>
          <Pressable onPress={save} disabled={saving} style={[styles.mainButton, saving && styles.disabled]}>
            <Text style={styles.mainButtonText}>{saving ? '…' : 'Enregistrer'}</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.secondaryButton}>
            <Text style={styles.mainButtonText}>Annuler</Text>
          </Pressable>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>

      <View style={styles.editorRight}>
        <Text style={styles.sectionTitle}>Toutes les images ({choices.length})</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher une carte…"
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
        />
        <ScrollView contentContainerStyle={styles.thumbGrid}>
          {shown.map((choice) => (
            <Pressable
              key={choice.key}
              onPress={() => {
                setKey(choice.key);
                setCrop(DEFAULT_CROP);
              }}
              style={[styles.thumb, choice.key === key && styles.thumbSelected]}
            >
              <AvatarImage avatarUrl={choice.key} width={THUMB_WIDTH} height={THUMB_WIDTH} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// Choix des cartes affichées (15 au maximum)
// ---------------------------------------------------------------------
function ShowcaseEditor({ onClose }: { onClose: () => void }) {
  const { player, updateProfile } = useAuth();
  const [selected, setSelected] = useState<string[]>(player?.showcase ?? []);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((list) => {
      if (list.includes(id)) return list.filter((item) => item !== id);
      if (list.length >= SHOWCASE_MAX) return list;
      return [...list, id];
    });
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ showcase: selected });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur.');
    } finally {
      setSaving(false);
    }
  }

  const shown = ALL_CARDS.filter((card) => normalizeSearch(card.name).includes(normalizeSearch(search)));

  return (
    <View style={styles.cardsEditor}>
      <View style={styles.controlsRow}>
        <Text style={styles.sectionTitle}>
          Mes cartes : {selected.length} / {SHOWCASE_MAX}
        </Text>
        <Pressable onPress={save} disabled={saving} style={[styles.mainButton, saving && styles.disabled]}>
          <Text style={styles.mainButtonText}>{saving ? '…' : 'Enregistrer'}</Text>
        </Pressable>
        <Pressable onPress={() => setSelected([])} style={styles.secondaryButton}>
          <Text style={styles.mainButtonText}>Tout retirer</Text>
        </Pressable>
        <Pressable onPress={onClose} style={styles.secondaryButton}>
          <Text style={styles.mainButtonText}>Annuler</Text>
        </Pressable>
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      <Text style={styles.muted}>
        Touche une carte pour l'ajouter ou la retirer. Elles s'affichent dans l'ordre où tu les choisis.
      </Text>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Rechercher une carte…"
        placeholderTextColor={COLORS.textMuted}
        style={styles.input}
      />
      <ScrollView contentContainerStyle={styles.thumbGrid}>
        {shown.map((card) => {
          const position = selected.indexOf(card.id);
          const full = position === -1 && selected.length >= SHOWCASE_MAX;
          return (
            <Pressable
              key={card.id}
              onPress={() => toggle(card.id)}
              style={[styles.cardThumb, position !== -1 && styles.thumbSelected, full && styles.disabled]}
            >
              {card.artwork ? (
                <Image source={card.artwork} style={styles.cardThumbImage} resizeMode="cover" />
              ) : (
                <View style={[styles.cardThumbImage, { backgroundColor: COLORS.background }]} />
              )}
              <Text style={styles.cardThumbName} numberOfLines={1}>
                {card.name}
              </Text>
              {position !== -1 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{position + 1}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------
// Choix de la scène : fond, dresseur, Pokémon
// ---------------------------------------------------------------------
function SceneEditor({ onClose }: { onClose: () => void }) {
  const { player, updateProfile, token } = useAuth();
  const [scene, setScene] = useState<SceneChoice>(decodeScene(player?.profileScene));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Pokémon débloqués dans la boutique (les autres ne sont pas proposés)
  const [collection, setCollection] = useState<string[]>([]);

  useEffect(() => {
    if (!token) return;
    fetchShop(token)
      .then((shop) => setCollection(shop.collection))
      .catch(() => {});
  }, [token]);

  const scenePokemon = SCENE_POKEMON.filter(
    (item) => !KANTO_BY_ID.has(item.id) || collection.includes(item.id)
  );

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ scene: encodeScene(scene) });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Erreur.');
    } finally {
      setSaving(false);
    }
  }

  const picker = (title: string, list: SceneItem[], key: keyof SceneChoice, contain: boolean) => (
    <View style={{ gap: 6 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView horizontal contentContainerStyle={styles.sceneList}>
        {list.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => setScene({ ...scene, [key]: item.id })}
            style={[styles.sceneThumb, scene[key] === item.id && styles.thumbSelected]}
          >
            {item.image ? (
              <Image
                source={item.image as never}
                style={styles.sceneThumbImage}
                resizeMode={contain ? 'contain' : 'cover'}
              />
            ) : (
              <View style={[styles.sceneThumbImage, { alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: COLORS.textMuted, fontSize: 28 }}>∅</Text>
              </View>
            )}
            <Text style={styles.cardThumbName} numberOfLines={1}>
              {item.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.cardsEditor}>
      <View style={styles.controlsRow}>
        <Text style={styles.sectionTitle}>Ma scène</Text>
        <Pressable onPress={save} disabled={saving} style={[styles.mainButton, saving && styles.disabled]}>
          <Text style={styles.mainButtonText}>{saving ? '…' : 'Enregistrer'}</Text>
        </Pressable>
        <Pressable onPress={onClose} style={styles.secondaryButton}>
          <Text style={styles.mainButtonText}>Annuler</Text>
        </Pressable>
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.scenePreview}>
        <ProfileScene scene={scene} />
      </View>
      {picker('Fond', SCENE_BACKGROUNDS, 'background', false)}
      {picker('Dresseur', SCENE_TRAINERS, 'trainer', true)}
      {picker('Pokémon', scenePokemon, 'pokemon', true)}
    </ScrollView>
  );
}

function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.smallButton} accessibilityRole="button">
      <Text style={styles.smallButtonText}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------
// La page
// ---------------------------------------------------------------------
export default function ProfileScreen() {
  const router = useRouter();
  const { player: me } = useAuth();
  const { openChat } = useMessages();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<'view' | 'avatar' | 'cards' | 'scene'>('view');

  // /joueur?id=12 : profil d'un autre joueur (lecture seule)
  const { id } = useLocalSearchParams<{ id?: string }>();
  const otherId = id !== undefined && Number(id) !== me?.id ? Number(id) : null;
  const [other, setOther] = useState<Player | null>(null);
  const [otherError, setOtherError] = useState<string | null>(null);
  useEffect(() => {
    if (otherId === null || !Number.isInteger(otherId)) return;
    setOther(null);
    setOtherError(null);
    fetchPublicProfile(otherId)
      .then(setOther)
      .catch((reason: Error) => setOtherError(reason.message));
  }, [otherId]);

  const editable = otherId === null;
  const player = editable ? me : other;

  if (!editable && !player) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>{otherError ?? 'Chargement…'}</Text>
      </View>
    );
  }

  if (!player) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Connecte-toi pour voir ton profil.</Text>
      </View>
    );
  }

  if (mode === 'avatar') {
    return (
      <View style={styles.container}>
        <AvatarEditor onClose={() => setMode('view')} />
      </View>
    );
  }
  if (mode === 'scene') {
    return (
      <View style={styles.container}>
        <SceneEditor onClose={() => setMode('view')} />
      </View>
    );
  }
  if (mode === 'cards') {
    return (
      <View style={styles.container}>
        <ShowcaseEditor onClose={() => setMode('view')} />
      </View>
    );
  }

  const stacked = width < STACK_BELOW_WIDTH;
  const record = Math.max(player.eloRecord ?? 0, player.elo);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.page, !stacked && { flexGrow: 1 }]}>
        {/* Haut : image + pseudo à gauche, ELO à droite */}
        <View style={[styles.row, stacked && styles.column]}>
          <View style={[styles.panel, styles.leftPanel, stacked && styles.fullWidth]}>
            <View style={styles.identity}>
              <AvatarImage
                avatarUrl={player.avatarUrl}
                width={PROFILE_AVATAR_WIDTH}
                height={PROFILE_AVATAR_WIDTH}
                borderRadius={10}
              />
              <View style={{ flexShrink: 1, gap: 8 }}>
                <Text style={styles.pseudo} numberOfLines={1}>
                  {player.pseudo}
                </Text>
                {editable ? (
                  <Pressable onPress={() => setMode('avatar')} style={styles.secondaryButton}>
                    <Text style={styles.mainButtonText}>🖼️ Changer la photo</Text>
                  </Pressable>
                ) : (
                  me && (
                    <Pressable
                      onPress={() =>
                        openChat({ id: player.id, pseudo: player.pseudo, avatarUrl: player.avatarUrl ?? null })
                      }
                      style={styles.mainButton}
                    >
                      <Text style={styles.mainButtonText}>💬 Envoyer un message</Text>
                    </Pressable>
                  )
                )}
              </View>
            </View>
          </View>

          <View style={[styles.panel, styles.rightPanel, stacked && styles.fullWidth]}>
            <View style={styles.eloRow}>
              <View style={styles.eloBox}>
                <Text style={styles.eloLabel}>🏆 Record d'ELO</Text>
                <Text style={styles.eloValue}>{record}</Text>
              </View>
              <View style={styles.eloBox}>
                <Text style={styles.eloLabel}>ELO actuel</Text>
                <Text style={styles.eloValue}>{player.elo}</Text>
              </View>
              {/* Journal de combat, à droite de l'ELO actuel (seulement sur son propre profil) */}
              {editable && (
              <Pressable
                onPress={() => router.push('/journal')}
                style={({ pressed }: { pressed: boolean }) => [
                  styles.eloBox,
                  styles.journalBox,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.journalTitle}>📜 Journal de combat</Text>
                <Text style={styles.muted}>Tes derniers combats en ligne</Text>
              </Pressable>
              )}
            </View>
            <Text style={styles.muted}>
              {player.wins} victoire{player.wins > 1 ? 's' : ''} · {player.losses} défaite
              {player.losses > 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Bas : scène à gauche, cartes à droite */}
        <View style={[styles.row, styles.bottomRow, stacked && styles.column]}>
          <View style={[styles.panel, styles.scenePanel, stacked && styles.stackedScene]}>
            <View style={styles.cardsHeader}>
              <Text style={styles.sectionTitle}>{editable ? 'Ma scène' : 'Sa scène'}</Text>
              {editable && (
                <Pressable onPress={() => setMode('scene')} style={styles.secondaryButton}>
                  <Text style={styles.mainButtonText}>🎨 Choisir</Text>
                </Pressable>
              )}
            </View>
            <ProfileScene scene={decodeScene(player.profileScene)} />
          </View>

          <View style={[styles.panel, styles.cardsPanel, stacked && styles.stackedCards]}>
            <View style={styles.cardsHeader}>
              <Text style={styles.sectionTitle}>{editable ? 'Mes cartes' : 'Ses cartes'}</Text>
              {editable && (
                <Pressable onPress={() => setMode('cards')} style={styles.secondaryButton}>
                  <Text style={styles.mainButtonText}>✏️ Choisir</Text>
                </Pressable>
              )}
            </View>
            <Showcase
              ids={player.showcase ?? []}
              skinOwner={editable ? 'me' : (player.skins ?? [])}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = {
  container: { flex: 1, backgroundColor: COLORS.background },
  message: { color: COLORS.textMuted, fontSize: 16, marginTop: 40, textAlign: 'center' as const },
  page: { padding: 16, gap: 16 },
  row: { flexDirection: 'row' as const, gap: 16 },
  column: { flexDirection: 'column' as const },
  bottomRow: { flex: 1, minHeight: 420 },
  fullWidth: { width: '100%' as const, flex: undefined },
  panel: {
    padding: 16,
    gap: 10,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  leftPanel: { flex: 1, minWidth: 260 },
  rightPanel: { flex: 2 },
  pressed: { opacity: 0.8 },
  identity: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 16 },
  pseudo: { fontFamily: FONTS.title, fontSize: 32, color: COLORS.text },
  eloRow: { flexDirection: 'row' as const, gap: 16, flexWrap: 'wrap' as const },
  eloBox: {
    flex: 1,
    minWidth: 140,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center' as const,
  },
  eloLabel: { color: COLORS.textMuted, fontSize: 15 },
  eloValue: { fontFamily: FONTS.title, fontSize: 44, color: COLORS.yellow },
  journalBox: { justifyContent: 'center' as const, borderWidth: 2, borderColor: COLORS.yellow },
  journalTitle: { fontFamily: FONTS.button, fontSize: 18, color: COLORS.yellow, textAlign: 'center' as const },
  // la scène et les cartes se partagent le bas à parts égales
  scenePanel: { flex: 1, minHeight: 300 },
  stackedScene: { width: '100%' as const, height: 360, flex: undefined },
  scenePreview: { width: '100%' as const, maxWidth: 900, aspectRatio: 16 / 9, alignSelf: 'center' as const },
  sceneList: { gap: 8, paddingVertical: 4 },
  sceneThumb: { width: 130, padding: 4, borderRadius: 8, borderWidth: 2, borderColor: 'transparent', alignItems: 'center' as const },
  sceneThumbImage: { width: 120, height: 90, borderRadius: 6, backgroundColor: COLORS.background },
  cardsPanel: { flex: 1, minHeight: 300 },
  stackedCards: { width: '100%' as const, height: 520, flex: undefined },
  cardsHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  showcaseArea: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  showcaseGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: CARD_GAP,
    justifyContent: 'center' as const,
  },
  sectionTitle: { fontFamily: FONTS.button, fontSize: 18, color: COLORS.yellow },
  muted: { color: COLORS.textMuted, fontSize: 14 },
  error: { color: COLORS.error, fontSize: 14 },
  mainButton: { backgroundColor: '#2e7d32', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
  secondaryButton: { backgroundColor: '#444444', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
  mainButtonText: { color: 'white', fontWeight: 'bold' as const, fontSize: 15 },
  disabled: { opacity: 0.4 },
  // Réglage de l'image
  editor: { flex: 1, flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 16, padding: 16 },
  editorLeft: { alignItems: 'center' as const, gap: 10, width: PREVIEW_WIDTH + 40 },
  editorRight: { flex: 1, minWidth: 280, gap: 10 },
  previewFrame: { borderRadius: 12, borderWidth: 3, borderColor: COLORS.yellow },
  controlsRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignItems: 'center' as const, gap: 8 },
  zoomText: { color: COLORS.text, fontSize: 16, minWidth: 90, textAlign: 'center' as const },
  smallButton: { backgroundColor: '#444444', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  smallButtonText: { color: 'white', fontWeight: 'bold' as const, fontSize: 16 },
  input: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    fontSize: 16,
  },
  thumbGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, paddingBottom: 24 },
  thumb: { padding: 3, borderRadius: 8, borderWidth: 2, borderColor: 'transparent' },
  thumbSelected: { borderColor: COLORS.yellow, backgroundColor: COLORS.border },
  // Choix des cartes
  cardsEditor: { flex: 1, padding: 16, gap: 10 },
  cardThumb: { width: 92, padding: 4, borderRadius: 8, borderWidth: 2, borderColor: 'transparent', alignItems: 'center' as const },
  cardThumbImage: { width: 80, height: 80, borderRadius: 6 },
  cardThumbName: { color: COLORS.text, fontSize: 12, marginTop: 2, maxWidth: 84 },
  badge: {
    position: 'absolute' as const,
    top: 2,
    right: 2,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.yellow,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  badgeText: { color: COLORS.background, fontWeight: 'bold' as const, fontSize: 12 },
};
