import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../theme/colors';
import { fontSize, radius, space } from '../../theme/tokens';

// Alto que ocupa el botón flotante; las listas lo dejan libre al final para no tapar contenido
export const FAB_CLEARANCE = 96;

export default function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.fab} onPress={onPress} activeOpacity={0.85} accessibilityRole="button">
      <Ionicons name="add" size={20} color={colors.textOnPrimary} />
      <Text style={styles.text}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: space.lg,
    right: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.black,
    paddingLeft: space.md,
    paddingRight: space.lg,
    height: 52,
    borderRadius: radius.pill,
    elevation: 4,
  },
  text: { color: colors.textOnPrimary, fontWeight: '600', fontSize: fontSize.md },
});
