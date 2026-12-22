import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { fonts, fontSize, radius, space, touch, type } from '../../theme/tokens';

interface ChipProps {
  label: string;
  // Segunda línea: convierte el chip en tarjeta de opción (tamaño y precio)
  detalle?: string;
  selected?: boolean;
  onPress?: () => void;
  // button: abre algo (elegir una fecha). radio: una de varias
  role?: 'radio' | 'button';
}

// Opción seleccionable (filtros, tamaños, forma de pago): relleno cacao cuando está activa
export default function Chip({ label, detalle, selected = false, onPress, role = 'radio' }: ChipProps) {
  const tarjeta = !!detalle;
  return (
    <Pressable
      style={({ pressed }) => [
        tarjeta ? styles.tarjeta : styles.chip,
        pressed && !selected && styles.presionado,
        selected && (tarjeta ? styles.tarjetaActiva : styles.chipActivo),
      ]}
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={detalle ? `${label}, ${detalle}` : label}
      accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
    >
      <Text style={[styles.text, tarjeta && styles.textTarjeta, selected && !tarjeta && styles.textActivo]}>{label}</Text>
      {tarjeta && <Text style={[type.meta, type.tabular]}>{detalle}</Text>}
    </Pressable>
  );
}

// Grupo de opciones que se reparten en varios renglones
export function GrupoChips({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return <View style={styles.grupo} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>{children}</View>;
}

const styles = StyleSheet.create({
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActivo: { backgroundColor: colors.black, borderColor: colors.black },
  tarjeta: {
    minWidth: 96,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tarjetaActiva: { backgroundColor: colors.accent, borderColor: colors.black },
  presionado: { backgroundColor: colors.accent },
  text: { fontFamily: fonts.sansMedium, fontSize: fontSize.sm, lineHeight: 20, color: colors.textSecondary },
  textTarjeta: { fontFamily: fonts.sansSemi, color: colors.textPrimary },
  textActivo: { color: colors.textOnPrimary },
});
