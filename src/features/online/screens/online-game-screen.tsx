import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useGame } from '@/features/game/hooks/use-game';
import { GameView } from '@/features/game/screens/game-view';
import { COLORS, FONTS } from '@/features/ui/theme';

import { DockedChat } from '@/features/messages/chat-window';

import { OnlineExtraButtons, PauseOverlay, ProposalDialog } from '../components/online-match-controls';
import { OnlineStatusBar } from '../components/online-status-bar';
import { useOnline } from '../online-context';
import { useOnlineGame } from '../use-online-game';

const META_NOTICE_MS = 5000;

/**
 * Partie en ligne : le même jeu que la partie locale, dont les actions passent par le serveur.
 * Les deux joueurs voient tout (mains comprises) et peuvent inspecter les cartes de l'adversaire.
 * Le serveur gère le chrono (20 min par tour), les demandes (égalité, pause, recommencer)
 * et les abandons (bouton « Quitter », temps du tour écoulé).
 */
export default function OnlineGameScreen() {
  const router = useRouter();
  const { room, meta, metaNotice } = useOnline();
  // Même série de cartes pour les deux joueurs (celle du salon).
  const rawGame = useGame(room?.series);
  const { game, notice, canAct } = useOnlineGame(rawGame, room ? room.you : 1);

  // Annonce du serveur (demande refusée, pause, abandon…) affichée quelques secondes
  const [shownNotice, setShownNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!metaNotice) return;
    setShownNotice(metaNotice);
    const timer = setTimeout(() => setShownNotice(null), META_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [metaNotice]);

  // Partie finie par le serveur avant le combat (ex : abandon pendant le choix des cartes)
  const endedBeforeBattle = Boolean(meta?.finished) && !rawGame.gameOver;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <OnlineStatusBar canAct={canAct} notice={shownNotice ?? notice} />
      <View style={{ flex: 1 }}>
        <GameView
          game={game}
          localPlayer={room ? room.you : undefined}
          extraControls={<OnlineExtraButtons />}
          handSide={<DockedChat />}
        />
      </View>

      <ProposalDialog />
      <PauseOverlay />

      {endedBeforeBattle && (
        <View style={endStyles.overlay}>
          <View style={endStyles.box}>
            <Text style={endStyles.title}>Partie terminée</Text>
            {shownNotice && <Text style={endStyles.text}>{shownNotice}</Text>}
            <Pressable onPress={() => router.replace('/')} style={endStyles.button} accessibilityRole="button">
              <Text style={endStyles.buttonText}>RETOUR À L’ACCUEIL</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const endStyles = {
  overlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    zIndex: 100,
  },
  box: {
    padding: 24,
    gap: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.yellow,
    alignItems: 'center' as const,
    maxWidth: 420,
  },
  title: { fontFamily: FONTS.title, fontSize: 30, color: COLORS.yellow },
  text: { color: COLORS.text, fontSize: 16, textAlign: 'center' as const },
  button: { backgroundColor: '#444444', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 10 },
  buttonText: { color: 'white', fontSize: 15, fontWeight: 'bold' as const },
};
