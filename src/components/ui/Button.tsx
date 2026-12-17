import React from 'react';
import {
  Text, TouchableOpacity, StyleSheet, ActivityIndicator, View, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../theme/colors';
import { fontSize, radius, space } from '../../theme/tokens';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

const VARIANTS: Record<Variant, { bg: string; border: string; text: string }> = {
  primary:   { bg: colors.black,   border: colors.black,      text: colors.textOnPrimary },
  secondary: { bg: colors.surface, border: colors.border,     text: colors.textPrimary },
  danger:    { bg: colors.surface, border: colors.dangerBorder, text: colors.dangerText },
  ghost:     { bg: 'transparent',  border: 'transparent',     text: colors.primary },
};

// Botón único para toda la app: la etiqueta dice exactamente lo que hace ("Guardar pedido", no "Enviar")
export default function Button({
  label, onPress, variant = 'primary', icon, loading = false, disabled = false, style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: v.bg, borderColor: v.border }, inactive && styles.inactive, style]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.content}>
          {icon && <Ionicons name={icon} size={18} color={v.text} />}
          <Text style={[styles.label, { color: v.text }]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontSize: fontSize.md, fontWeight: '600' },
  inactive: { opacity: 0.5 },
});
