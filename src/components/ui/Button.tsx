import React from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle,
} from 'react-native';
import Icono, { type NombreIcono } from './Icono';
import colors from '../../theme/colors';
import { fonts, fontSize, radius, space, touch } from '../../theme/tokens';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'dangerGhost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: NombreIcono;
  loading?: boolean;
  disabled?: boolean;
  // Más bajo, para acciones dentro de una sección
  compact?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const VARIANTS: Record<Variant, { bg: string; pressed: string; border: string; text: string }> = {
  primary:     { bg: colors.black,      pressed: colors.blackPressed, border: 'transparent',  text: colors.textOnPrimary },
  secondary:   { bg: colors.surface,    pressed: colors.accent,       border: colors.border,  text: colors.textPrimary },
  danger:      { bg: colors.dangerText, pressed: '#94202A',           border: 'transparent',  text: colors.textOnPrimary },
  ghost:       { bg: 'transparent',     pressed: colors.accent,       border: 'transparent',  text: colors.textPrimary },
  dangerGhost: { bg: 'transparent',     pressed: colors.dangerBg,     border: 'transparent',  text: colors.dangerText },
};

// Botón único para toda la app: la etiqueta dice exactamente lo que hace ("Guardar pedido", no "Enviar")
export default function Button({
  label, onPress, variant = 'primary', icon, loading = false, disabled = false, compact = false, accessibilityLabel, style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        inactive && styles.inactive,
        style,
      ]}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {/* Al cargar, la etiqueta sigue ocupando su lugar para que el botón no cambie de tamaño */}
      <View style={[styles.content, loading && styles.oculto]}>
        {icon && <Icono name={icon} size={18} color={v.text} />}
        <Text style={[styles.label, { color: v.text }]}>{label}</Text>
      </View>
      {loading && <ActivityIndicator style={StyleSheet.absoluteFill} color={v.text} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch.control,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: touch.min, paddingHorizontal: space.md },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  oculto: { opacity: 0 },
  label: { flexShrink: 1, fontFamily: fonts.sansMedium, fontSize: fontSize.md, lineHeight: 22, textAlign: 'center' },
  inactive: { opacity: 0.5 },
});
