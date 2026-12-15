import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

type EndTurnButtonProps = {
  onEndTurn: () => void;
  // Ce que le joueur peut encore faire (sinon : pas d'avertissement)
  canStillAttack: boolean;
  canStillPlayTrainer: boolean;
  buttonStyle: object;
  textStyle: object;
};

/**
 * Bouton « Fin du tour ». S'il reste une attaque ou une carte Dresseur utilisable,
 * on prévient le joueur et on lui demande de confirmer.
 */
export function EndTurnButton({
  onEndTurn,
  canStillAttack,
  canStillPlayTrainer,
  buttonStyle,
  textStyle,
}: EndTurnButtonProps) {
  const [confirming, setConfirming] = useState(false);

  const remaining =
    canStillAttack && canStillPlayTrainer
      ? 'une attaque ou une carte Dresseur'
      : canStillAttack
        ? 'une attaque'
        : canStillPlayTrainer
          ? 'une carte Dresseur'
          : null;

  if (!confirming || !remaining) {
    return (
      <Pressable
        onPress={() => (remaining ? setConfirming(true) : onEndTurn())}
        style={buttonStyle}
      >
        <Text style={textStyle}>FIN DU TOUR</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.confirmBox}>
      <Text style={styles.confirmText}>⚠️ Tu peux encore utiliser {remaining}.</Text>
      <Text style={styles.confirmQuestion}>Finir ton tour quand même ?</Text>
      <View style={styles.row}>
        <Pressable
          onPress={() => {
            setConfirming(false);
            onEndTurn();
          }}
          style={[styles.button, styles.confirmYes]}
        >
          <Text style={styles.buttonText}>OUI, FINIR LE TOUR</Text>
        </Pressable>
        <Pressable onPress={() => setConfirming(false)} style={[styles.button, styles.confirmNo]}>
          <Text style={styles.buttonText}>NON</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = {
  confirmBox: {
    marginTop: 10,
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#242424',
    borderWidth: 2,
    borderColor: '#ffd700',
    alignItems: 'center' as const,
    maxWidth: 460,
  },
  confirmText: {
    color: '#ffd700',
    fontSize: 17,
    fontWeight: 'bold' as const,
    textAlign: 'center' as const,
  },
  confirmQuestion: {
    color: 'white',
    fontSize: 15,
    marginTop: 6,
    textAlign: 'center' as const,
  },
  row: {
    flexDirection: 'row' as const,
    gap: 10,
    marginTop: 4,
  },
  button: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
    alignItems: 'center' as const,
  },
  buttonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold' as const,
  },
  confirmYes: {
    backgroundColor: '#a07a1c',
  },
  confirmNo: {
    backgroundColor: '#444444',
  },
};
