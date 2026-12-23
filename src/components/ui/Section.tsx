import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import colors from '../../theme/colors';
import { radius, space, type } from '../../theme/tokens';

interface SectionProps {
  title?: string;
  detalle?: string;
  // Acción o dato alineado a la derecha del título (p. ej. "Agregar")
  aside?: React.ReactNode;
  // Sin relleno: para listas cuyos renglones llegan al borde
  alRas?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Bloque de contenido, equivalente al Panel del portal: blanco, borde fino, sin sombra
export default function Section({ title, detalle, aside, alRas = false, children, style }: SectionProps) {
  return (
    <View style={[styles.section, style]}>
      {(title || aside) && (
        <View style={[styles.header, alRas && styles.headerAlRas]}>
          <View style={styles.flex}>
            {!!title && <Text style={type.section} accessibilityRole="header">{title}</Text>}
            {!!detalle && <Text style={[type.meta, type.tabular]}>{detalle}</Text>}
          </View>
          {aside}
        </View>
      )}
      {alRas ? children : <View style={styles.cuerpo}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  headerAlRas: { paddingBottom: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  cuerpo: { padding: space.lg, gap: space.lg },
});
