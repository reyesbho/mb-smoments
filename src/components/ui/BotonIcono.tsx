import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Icono, { type NombreIcono } from './Icono';
import colors from '../../theme/colors';
import { radius, touch } from '../../theme/tokens';

interface BotonIconoProps {
  icon: NombreIcono;
  // Obligatoria: sin texto visible, es lo único que oye un lector de pantalla
  label: string;
  onPress: () => void;
  borde?: boolean;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export default function BotonIcono({ icon, label, onPress, borde = false, disabled = false, color, style }: BotonIconoProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.boton, borde && styles.borde, pressed && styles.presionado, disabled && styles.inactivo, style]}
    >
      <Icono name={icon} size={20} color={color ?? colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: { width: touch.min, height: touch.min, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  borde: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  presionado: { backgroundColor: colors.accent },
  inactivo: { opacity: 0.4 },
});
