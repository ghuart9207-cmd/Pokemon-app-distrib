import { Pressable, Text } from 'react-native';

type CancelEffectButtonProps = {
  onCancel: () => void;
};

/**
 * Bouton « Annuler l'effet » : visible tant qu'un effet attend un choix
 * (cible d'une attaque, Pokémon à soigner, Invocation à poser…).
 * Il remet la partie comme juste avant le début de l'effet.
 */
export function CancelEffectButton({ onCancel }: CancelEffectButtonProps) {
  return (
    <Pressable onPress={onCancel} style={styles.button}>
      <Text style={styles.buttonText}>✖ ANNULER L'EFFET</Text>
    </Pressable>
  );
}

const styles = {
  button: {
    marginTop: 8,
    marginBottom: 8,
    alignSelf: 'center' as const,
    backgroundColor: '#b3261e',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 10,
    alignItems: 'center' as const,
  },
  buttonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold' as const,
  },
};
