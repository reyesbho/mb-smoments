import React from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import colors from '../../theme/colors';
import { radius, space, type } from '../../theme/tokens';

interface SectionProps {
  title?: string;
  // Acción o dato alineado a la derecha del título (p. ej. "Agregar")
  aside?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
}

// Bloque de contenido: título en oración normal solo cuando aporta, sin etiquetas en mayúsculas
export default function Section({ title, aside, children, style }: SectionProps) {
  return (
    <View style={[styles.section, style]}>
      {(title || aside) && (
        <View style={styles.header}>
          {title ? <Text style={type.section}>{title}</Text> : <View />}
          {aside}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: space.lg,
    marginBottom: space.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.md,
  },
});
