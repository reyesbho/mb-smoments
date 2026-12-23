import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Icono from './Icono';
import colors from '../../theme/colors';
import { fonts, fontSize, MAX_ESCALA, radius, space } from '../../theme/tokens';

// Alto que ocupa el botón flotante; las listas lo dejan libre al final para no tapar contenido
export const FAB_CLEARANCE = 96;

export default function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.fab, pressed && styles.presionado]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icono name="plus" size={20} color={colors.textOnPrimary} />
      <Text style={styles.text} maxFontSizeMultiplier={MAX_ESCALA}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: space.lg,
    right: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.black,
    paddingLeft: space.lg,
    paddingRight: space.lg + space.xs,
    minHeight: 52,
    borderRadius: radius.pill,
    // Flota sobre la lista: es lo único de la app que lleva sombra
    elevation: 3,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  presionado: { backgroundColor: colors.blackPressed },
  text: { color: colors.textOnPrimary, fontFamily: fonts.sansMedium, fontSize: fontSize.md },
});
