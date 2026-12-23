import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { fonts, fontSize, radius, space, touch } from '../../theme/tokens';

interface SegmentosProps<T> {
  etiqueta: string;
  opciones: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}

// Botones pegados para el filtro principal de una lista: siempre a la vista
export default function Segmentos<T extends string | undefined>({ etiqueta, opciones, value, onChange }: SegmentosProps<T>) {
  return (
    <View style={styles.pista} accessibilityRole="tablist" accessibilityLabel={etiqueta}>
      {opciones.map((o) => {
        const activo = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[styles.segmento, activo && styles.activo]}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: activo }}
          >
            <Text style={[styles.texto, activo && styles.textoActivo]} numberOfLines={1} maxFontSizeMultiplier={1.15}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pista: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: space.xs },
  // Crece según su texto: "Cancelados" necesita más ancho que "Todos"
  segmento: { flexGrow: 1, minHeight: touch.min - space.xs, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: space.xs, borderWidth: 1, borderColor: 'transparent' },
  activo: { backgroundColor: colors.surface, borderColor: colors.border },
  texto: { fontFamily: fonts.sansMedium, fontSize: fontSize.sm, color: colors.textSecondary },
  textoActivo: { color: colors.textPrimary },
});
